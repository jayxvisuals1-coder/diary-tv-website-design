import { and, eq, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { events, jeanCarnivalTicketOrders, ticketCategories } from '@/lib/db/schema'
import { getSiteOrigin } from '@/lib/paystack'


export const runtime = 'nodejs'

function isV0PreviewOrigin(origin: string) {
  try {
    const url = new URL(origin)
    return url.protocol === 'https:' && /^diary-tv-website-design-[a-z0-9-]+\.v0\.build$/i.test(url.hostname)
  } catch {
    return false
  }
}

function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) return true

  const trustedOrigins = new Set([new URL(request.url).origin])
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()

  if (forwardedHost && (forwardedProtocol === 'http' || forwardedProtocol === 'https')) {
    try {
      trustedOrigins.add(new URL(`${forwardedProtocol}://${forwardedHost}`).origin)
    } catch {
      // Ignore malformed proxy headers and continue checking configured origins.
    }
  }

  const configuredOrigins = [
    getSiteOrigin(),
    process.env.V0_RUNTIME_URL,
    process.env.V0_DEV_APP_URL,
    process.env.V0_BUILD_URL,
    process.env.V0_SANDBOX_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ]

  for (const configuredOrigin of configuredOrigins) {
    if (!configuredOrigin) continue

    try {
      trustedOrigins.add(new URL(configuredOrigin).origin)
    } catch {
      continue
    }
  }

  try {
    return trustedOrigins.has(new URL(origin).origin) || isV0PreviewOrigin(origin)
  } catch {
    return false
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Checkout request was not accepted.' }, { status: 403 })
  }

  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret) {
    return NextResponse.json({ error: 'Secure checkout is temporarily unavailable.' }, { status: 503 })
  }

  let step = 'parse-json'
  try {
    const body: unknown = await request.json()
    step = 'validate-input'
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Please check your details and try again.' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : ''
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
    const phone = typeof input.phone === 'string' ? input.phone.trim() : ''
    const ticketCategoryId = typeof input.ticketCategoryId === 'string' ? input.ticketCategoryId : ''
    const quantity = input.quantity
    const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey : ''

    if (fullName.length < 2 || fullName.length > 120) {
      return NextResponse.json({ error: 'Enter your full name to continue.' }, { status: 400 })
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }
    if (phone.length > 32 || (phone && !/^[+\d()\s.-]{7,32}$/.test(phone))) {
      return NextResponse.json({ error: 'Enter a valid phone number or leave it blank.' }, { status: 400 })
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ticketCategoryId) || typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return NextResponse.json({ error: 'Choose a valid ticket and quantity.' }, { status: 400 })
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
      return NextResponse.json({ error: 'Refresh the checkout and try again.' }, { status: 400 })
    }

    step = 'category-lookup'
    const [category] = await db
      .select({
        id: ticketCategories.id,
        name: ticketCategories.name,
        priceKobo: ticketCategories.priceKobo,
        available: ticketCategories.available,
        salesStart: ticketCategories.salesStart,
        salesEnd: ticketCategories.salesEnd,
      })
      .from(ticketCategories)
      .innerJoin(events, eq(events.id, ticketCategories.eventId))
      .where(and(
        eq(ticketCategories.id, ticketCategoryId),
        eq(events.slug, 'jean-carnival'),
      ))
      .limit(1)

    if (!category) {
      return NextResponse.json({ error: 'This ticket category does not exist.' }, { status: 409 })
    }
    if (!category.available) {
      return NextResponse.json({ error: 'This ticket category is not available.' }, { status: 409 })
    }
    const now = Date.now()
    if (category.salesStart && category.salesStart.getTime() > now) {
      return NextResponse.json({ error: 'Sales have not started yet.' }, { status: 409 })
    }
    if (category.salesEnd && category.salesEnd.getTime() <= now) {
      return NextResponse.json({ error: `${category.name} sales have ended.` }, { status: 409 })
    }

    const normalizedCategoryName = category.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 32) || 'ticket'
    const storedTicketType = category.name.toLowerCase() === 'table reservation'
      ? 'table'
      : normalizedCategoryName
    const amountKobo = category.priceKobo * quantity
    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return NextResponse.json({ error: 'The ticket total is invalid.' }, { status: 400 })
    }

    const reference = `JC-${idempotencyKey.replaceAll('-', '')}`

    step = 'existing-order-lookup'
    let [order] = await db
      .select()
      .from(jeanCarnivalTicketOrders)
      .where(eq(jeanCarnivalTicketOrders.reference, reference))
      .limit(1)

    if (order && (
      order.email !== email ||
      order.fullName !== fullName ||
      order.ticketType !== storedTicketType ||
      order.quantity !== quantity ||
      order.amountKobo !== amountKobo ||
      (order.ticketCategoryId && order.ticketCategoryId !== category.id)
    )) {
      return NextResponse.json({ error: 'This checkout request has already been used. Refresh to start a new one.' }, { status: 409 })
    }

    if (!order) {
      step = 'reserve'
      const reservation = await db.execute(sql`
        SELECT result, remaining, order_id
        FROM reserve_jean_carnival_order(
          ${reference},
          ${fullName},
          ${email},
          ${phone},
          ${category.id},
          ${storedTicketType},
          ${quantity},
          ${amountKobo}
        )
      `)
      const reservationResult = reservation.rows[0] as {
        result: string
        remaining: number
        order_id: string | null
      } | undefined

      if (reservationResult?.result === 'sold_out' || reservationResult?.result === 'insufficient') {
        const remaining = Number(reservationResult.remaining)
        return NextResponse.json({
          error: remaining > 0 ? `Only ${remaining} left.` : 'Sold out.',
        }, { status: 409 })
      }
      if (!reservationResult || !['reserved', 'exists'].includes(reservationResult.result)) {
        return NextResponse.json({ error: 'Checkout could not be reserved. Please try again.' }, { status: 503 })
      }

      step = 'order-lookup'
      ;[order] = await db
        .select()
        .from(jeanCarnivalTicketOrders)
        .where(eq(jeanCarnivalTicketOrders.reference, reference))
        .limit(1)
    }

    if (!order) {
      return NextResponse.json({ error: 'Checkout could not be started. Please try again.' }, { status: 503 })
    }
    if (order.status === 'pending' && (!order.reservationExpiresAt || order.reservationExpiresAt.getTime() <= Date.now())) {
      step = 'expiry-update'
      await db
        .update(jeanCarnivalTicketOrders)
        .set({ status: 'expired' })
        .where(and(
          eq(jeanCarnivalTicketOrders.reference, reference),
          eq(jeanCarnivalTicketOrders.status, 'pending'),
        ))
      return NextResponse.json({ error: 'This ticket reservation expired. Start a new checkout.' }, { status: 409 })
    }
    if (order.status === 'paid_needs_refund') {
      return NextResponse.json({ error: 'Your payment needs attention. Please contact support.' }, { status: 409 })
    }
    if (order.status !== 'pending' && order.status !== 'paid') {
      return NextResponse.json({ error: 'This checkout is no longer available. Start a new checkout.' }, { status: 409 })
    }
    if (order.status === 'paid') {
      return NextResponse.json({ authorizationUrl: `${getSiteOrigin()}/checkout/confirmation?reference=${encodeURIComponent(reference)}` })
    }
    if (order.authorizationUrl) {
      return NextResponse.json({ authorizationUrl: order.authorizationUrl })
    }

    step = 'paystack-fetch'
    const callbackUrl = new URL('/api/paystack/callback', getSiteOrigin()).toString()
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountKobo,
        currency: 'NGN',
        reference,
        callback_url: callbackUrl,
        metadata: {
          custom_fields: [
            { display_name: 'Event', variable_name: 'event', value: 'Jean Carnival' },
            { display_name: 'Ticket', variable_name: 'ticket_type', value: category.name },
            { display_name: 'Quantity', variable_name: 'quantity', value: String(quantity) },
          ],
        },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })

    const result: unknown = await response.json().catch(() => null)
    if (!response.ok || !result || typeof result !== 'object' || !('status' in result) || result.status !== true || !('data' in result)) {
      return NextResponse.json({ error: 'Paystack could not start checkout. Please try again.' }, { status: 502 })
    }

    const data = result.data
    if (!data || typeof data !== 'object' || !('authorization_url' in data) || typeof data.authorization_url !== 'string') {
      return NextResponse.json({ error: 'Paystack returned an invalid checkout link.' }, { status: 502 })
    }

    const authorizationUrl = new URL(data.authorization_url)
    if (authorizationUrl.protocol !== 'https:' || authorizationUrl.hostname !== 'checkout.paystack.com') {
      return NextResponse.json({ error: 'Paystack returned an invalid checkout link.' }, { status: 502 })
    }

    step = 'save-url'
    await db
      .update(jeanCarnivalTicketOrders)
      .set({ authorizationUrl: authorizationUrl.toString() })
      .where(eq(jeanCarnivalTicketOrders.reference, reference))

    return NextResponse.json({ authorizationUrl: authorizationUrl.toString() })
  } catch (error) {
    const redactSensitiveValues = (value: string | undefined) => {
      if (!value) return value
      return [secret, process.env.DATABASE_URL]
        .filter((sensitiveValue): sensitiveValue is string => Boolean(sensitiveValue))
        .reduce((redacted, sensitiveValue) => redacted.split(sensitiveValue).join('[REDACTED]'), value)
    }
    const errorName = error instanceof Error ? error.name : typeof error
    const message = error instanceof Error ? error.message : String(error)
    const stack = error instanceof Error ? error.stack : undefined

    console.error('Checkout initialization failed', {
      step,
      errorName: redactSensitiveValues(errorName),
      message: redactSensitiveValues(message),
      stack: redactSensitiveValues(stack),
    })
    return NextResponse.json({ error: 'Checkout could not be started right now. Please try again.' }, { status: 503 })
  }
}
