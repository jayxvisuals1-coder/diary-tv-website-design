import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'
import { getSiteOrigin } from '@/lib/paystack'
import { getTicketOption } from '@/lib/ticketing'

export const runtime = 'nodejs'

function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  return !origin || origin === new URL(request.url).origin
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Checkout request was not accepted.' }, { status: 403 })
  }

  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret) {
    return NextResponse.json({ error: 'Secure checkout is temporarily unavailable.' }, { status: 503 })
  }

  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Please check your details and try again.' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : ''
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
    const phone = typeof input.phone === 'string' ? input.phone.trim() : ''
    const ticketType = typeof input.ticketType === 'string' ? input.ticketType : ''
    const quantity = Number(input.quantity)
    const idempotencyKey = typeof input.idempotencyKey === 'string' ? input.idempotencyKey : ''
    const ticket = getTicketOption(ticketType)

    if (fullName.length < 2 || fullName.length > 120) {
      return NextResponse.json({ error: 'Enter your full name to continue.' }, { status: 400 })
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }
    if (phone.length > 32 || (phone && !/^[+\d()\s.-]{7,32}$/.test(phone))) {
      return NextResponse.json({ error: 'Enter a valid phone number or leave it blank.' }, { status: 400 })
    }
    if (!ticket || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return NextResponse.json({ error: 'Choose a valid ticket and quantity.' }, { status: 400 })
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
      return NextResponse.json({ error: 'Refresh the checkout and try again.' }, { status: 400 })
    }

    const amountKobo = ticket.priceNaira * quantity * 100
    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return NextResponse.json({ error: 'The ticket total is invalid.' }, { status: 400 })
    }

    const reference = `JC-${idempotencyKey.replaceAll('-', '')}`
    let [order] = await db
      .select()
      .from(jeanCarnivalTicketOrders)
      .where(eq(jeanCarnivalTicketOrders.reference, reference))
      .limit(1)

    if (order && (
      order.email !== email ||
      order.fullName !== fullName ||
      order.ticketType !== ticketType ||
      order.quantity !== quantity ||
      order.amountKobo !== amountKobo
    )) {
      return NextResponse.json({ error: 'This checkout request has already been used. Refresh to start a new one.' }, { status: 409 })
    }

    if (!order) {
      const [created] = await db
        .insert(jeanCarnivalTicketOrders)
        .values({
          reference,
          fullName,
          email,
          phone: phone || null,
          ticketType,
          quantity,
          amountKobo,
          currency: 'NGN',
          status: 'pending',
        })
        .onConflictDoNothing({ target: jeanCarnivalTicketOrders.reference })
        .returning()

      order = created ?? (await db
        .select()
        .from(jeanCarnivalTicketOrders)
        .where(eq(jeanCarnivalTicketOrders.reference, reference))
        .limit(1))[0]
    }

    if (!order) {
      return NextResponse.json({ error: 'Checkout could not be started. Please try again.' }, { status: 503 })
    }
    if (order.status === 'paid') {
      return NextResponse.json({ authorizationUrl: `${getSiteOrigin()}/checkout/confirmation?reference=${encodeURIComponent(reference)}` })
    }
    if (order.authorizationUrl) {
      return NextResponse.json({ authorizationUrl: order.authorizationUrl })
    }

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
            { display_name: 'Ticket', variable_name: 'ticket_type', value: ticket.label },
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

    await db
      .update(jeanCarnivalTicketOrders)
      .set({ authorizationUrl: authorizationUrl.toString() })
      .where(eq(jeanCarnivalTicketOrders.reference, reference))

    return NextResponse.json({ authorizationUrl: authorizationUrl.toString() })
  } catch {
    return NextResponse.json({ error: 'Checkout could not be started right now. Please try again.' }, { status: 503 })
  }
}
