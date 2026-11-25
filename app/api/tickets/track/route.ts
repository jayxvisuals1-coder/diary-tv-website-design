import { createHmac } from 'node:crypto'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { createIssuedTickets } from '@/lib/ticket-qr'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders, ticketCategories, ticketPaymentLookupRateLimits } from '@/lib/db/schema'

export const runtime = 'nodejs'

const noMatchMessage = 'We couldn’t find a matching payment. Check your details and try again.'
const rateLimitMessage = 'Too many payment checks. Please wait 15 minutes before trying again.'
const lookupWindowMs = 15 * 60 * 1000
const lookupLimit = 12

function noMatch() {
  return NextResponse.json({ message: noMatchMessage }, {
    status: 404,
    headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'strict-origin-when-cross-origin' },
  })
}

function getClientKeyHash(request: Request) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('Payment lookup rate limiting is not configured.')

  const forwardedAddress = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const clientAddress = request.headers.get('x-real-ip')?.trim() || forwardedAddress || 'unknown-client'
  return createHmac('sha256', secret).update(clientAddress).digest('hex')
}

async function registerLookup(request: Request) {
  const now = Date.now()
  const windowStartedAt = new Date(Math.floor(now / lookupWindowMs) * lookupWindowMs)
  const keyHash = getClientKeyHash(request)
  const [result] = await db
    .insert(ticketPaymentLookupRateLimits)
    .values({ keyHash, windowStartedAt, attemptCount: 1, updatedAt: new Date(now) })
    .onConflictDoUpdate({
      target: ticketPaymentLookupRateLimits.keyHash,
      set: {
        windowStartedAt: sql`case when ${ticketPaymentLookupRateLimits.windowStartedAt} < ${windowStartedAt} then ${windowStartedAt} else ${ticketPaymentLookupRateLimits.windowStartedAt} end`,
        attemptCount: sql`case when ${ticketPaymentLookupRateLimits.windowStartedAt} < ${windowStartedAt} then 1 else ${ticketPaymentLookupRateLimits.attemptCount} + 1 end`,
        updatedAt: new Date(now),
      },
    })
    .returning({ attemptCount: ticketPaymentLookupRateLimits.attemptCount })

  return result?.attemptCount ?? lookupLimit + 1
}

function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)

  let nationalNumber = digits.startsWith('234') ? digits.slice(3) : digits
  if (nationalNumber.startsWith('0')) nationalNumber = nationalNumber.slice(1)
  if (nationalNumber.length < 7 || nationalNumber.length > 12) return []

  return [...new Set([
    nationalNumber,
    `0${nationalNumber}`,
    `234${nationalNumber}`,
    `2340${nationalNumber}`,
  ])]
}

function normalizeStatus(status: string): 'pending' | 'paid' | 'failed' | 'refunded' | 'expired' | 'paid_needs_refund' {
  return ['pending', 'paid', 'failed', 'refunded', 'expired', 'paid_needs_refund'].includes(status)
    ? status as 'pending' | 'paid' | 'failed' | 'refunded' | 'expired' | 'paid_needs_refund'
    : 'pending'
}

type TrackedOrder = {
  id: string
  reference: string
  status: string
  amountKobo: number
  ticketType: string
  categoryName: string | null
  quantity: number
  createdAt: Date
  paidAt: Date | null
}

async function createOrderResult(order: TrackedOrder) {
  const status = normalizeStatus(order.status)
  const tickets = status === 'paid'
    ? await createIssuedTickets(order.id, order.reference, order.quantity)
    : []

  return {
    mode: 'order' as const,
    order: {
      reference: order.reference,
      status,
      amountNaira: order.amountKobo / 100,
      date: (order.paidAt ?? order.createdAt).toISOString(),
      ticketType: order.categoryName ?? 'Ticket',
      quantity: order.quantity,
      tickets,
    },
  }
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > 4096) return noMatch()

  let rawBody: string
  let input: unknown
  try {
    rawBody = await request.text()
    if (Buffer.byteLength(rawBody, 'utf8') > 4096) return noMatch()
    input = JSON.parse(rawBody)
  } catch {
    return noMatch()
  }

  if (!input || typeof input !== 'object') return noMatch()
  const body = input as Record<string, unknown>
  const paymentReference = typeof body.paymentReference === 'string'
    ? body.paymentReference.trim().toUpperCase()
    : typeof body.reference === 'string'
      ? body.reference.trim().toUpperCase()
      : ''
  const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim().toUpperCase() : ''
  const phone = typeof body.phone === 'string'
    ? body.phone.trim()
    : typeof body.contact === 'string'
      ? body.contact.trim()
      : ''

  try {
    const attemptCount = await registerLookup(request)
    if (attemptCount > lookupLimit) {
      return NextResponse.json({ message: rateLimitMessage }, {
        status: 429,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': '900' },
      })
    }

    if (paymentReference) {
      if (!/^JC-[A-F0-9]{32}$/.test(paymentReference)) return noMatch()

      const [order] = await db
        .select({
          id: jeanCarnivalTicketOrders.id,
          reference: jeanCarnivalTicketOrders.reference,
          status: jeanCarnivalTicketOrders.status,
          amountKobo: jeanCarnivalTicketOrders.amountKobo,
          ticketType: jeanCarnivalTicketOrders.ticketType,
          categoryName: ticketCategories.name,
          quantity: jeanCarnivalTicketOrders.quantity,
          createdAt: jeanCarnivalTicketOrders.createdAt,
          paidAt: jeanCarnivalTicketOrders.paidAt,
        })
        .from(jeanCarnivalTicketOrders)
        .leftJoin(ticketCategories, eq(ticketCategories.id, jeanCarnivalTicketOrders.ticketCategoryId))
        .where(eq(jeanCarnivalTicketOrders.reference, paymentReference))
        .limit(1)

      if (!order) return noMatch()
      return NextResponse.json({ result: await createOrderResult(order) }, {
        headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'strict-origin-when-cross-origin' },
      })
    }

    if (!phone || phone.length > 32) return noMatch()
    if (orderNumber && !/^[A-F0-9]{8}$/.test(orderNumber)) return noMatch()

    const phones = normalizePhone(phone)
    if (!phones.length) return noMatch()

    const phoneCondition = inArray(
      sql<string>`regexp_replace(coalesce(${jeanCarnivalTicketOrders.phone}, ''), '[^0-9]', '', 'g')`,
      phones,
    )

    if (orderNumber) {
      const [order] = await db
        .select({
          id: jeanCarnivalTicketOrders.id,
          reference: jeanCarnivalTicketOrders.reference,
          status: jeanCarnivalTicketOrders.status,
          amountKobo: jeanCarnivalTicketOrders.amountKobo,
          ticketType: jeanCarnivalTicketOrders.ticketType,
          categoryName: ticketCategories.name,
          quantity: jeanCarnivalTicketOrders.quantity,
          createdAt: jeanCarnivalTicketOrders.createdAt,
          paidAt: jeanCarnivalTicketOrders.paidAt,
        })
        .from(jeanCarnivalTicketOrders)
        .leftJoin(ticketCategories, eq(ticketCategories.id, jeanCarnivalTicketOrders.ticketCategoryId))
        .where(and(
          phoneCondition,
          sql`upper(right(${jeanCarnivalTicketOrders.reference}, 8)) = ${orderNumber}`,
        ))
        .limit(1)

      if (!order) return noMatch()
      return NextResponse.json({ result: await createOrderResult(order) }, {
        headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'strict-origin-when-cross-origin' },
      })
    }

    const matches = await db
      .select({ status: jeanCarnivalTicketOrders.status })
      .from(jeanCarnivalTicketOrders)
      .where(phoneCondition)
      .orderBy(desc(jeanCarnivalTicketOrders.createdAt))
      .limit(10)

    if (matches.length === 0) return noMatch()

    return NextResponse.json({
      result: {
        mode: 'phone-only',
        statuses: matches.map((match) => normalizeStatus(match.status)),
      },
    }, { headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'strict-origin-when-cross-origin' } })
  } catch {
    return NextResponse.json({ message: 'Payment tracking is temporarily unavailable. Please try again shortly.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
