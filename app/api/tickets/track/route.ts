import { createHmac } from 'node:crypto'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders, ticketPaymentLookupRateLimits } from '@/lib/db/schema'
import { ticketOptions } from '@/lib/ticketing'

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

  const candidates = new Set([digits])
  if (digits.startsWith('0') && digits.length === 11) candidates.add(`234${digits.slice(1)}`)
  if (digits.startsWith('234') && digits.length === 13) candidates.add(`0${digits.slice(3)}`)

  return [...candidates].filter((candidate) => candidate.length >= 7 && candidate.length <= 15)
}

function ticketLabel(ticketType: string) {
  return ticketOptions.find((ticket) => ticket.id.replaceAll('-', '_') === ticketType)?.label ?? 'Ticket'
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
  const reference = typeof body.reference === 'string' ? body.reference.trim().toUpperCase() : ''
  const contact = typeof body.contact === 'string' ? body.contact.trim() : ''
  if (!/^JC-[A-F\d]{32}$/.test(reference) || !contact || contact.length > 254) return noMatch()

  try {
    const attemptCount = await registerLookup(request)
    if (attemptCount > lookupLimit) {
      return NextResponse.json({ message: rateLimitMessage }, {
        status: 429,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': '900' },
      })
    }

    let contactCondition
    if (contact.includes('@')) {
      const email = contact.toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return noMatch()
      contactCondition = eq(sql<string>`lower(${jeanCarnivalTicketOrders.email})`, email)
    } else {
      const phones = normalizePhone(contact)
      if (!phones.length) return noMatch()
      contactCondition = inArray(
        sql<string>`regexp_replace(coalesce(${jeanCarnivalTicketOrders.phone}, ''), '[^0-9]', '', 'g')`,
        phones,
      )
    }

    const [order] = await db
      .select({
        reference: jeanCarnivalTicketOrders.reference,
        status: jeanCarnivalTicketOrders.status,
        amountKobo: jeanCarnivalTicketOrders.amountKobo,
        ticketType: jeanCarnivalTicketOrders.ticketType,
        quantity: jeanCarnivalTicketOrders.quantity,
        createdAt: jeanCarnivalTicketOrders.createdAt,
        paidAt: jeanCarnivalTicketOrders.paidAt,
      })
      .from(jeanCarnivalTicketOrders)
      .where(and(eq(jeanCarnivalTicketOrders.reference, reference), contactCondition))
      .limit(1)

    if (!order) return noMatch()

    const status = ['pending', 'paid', 'failed', 'refunded'].includes(order.status)
      ? order.status as 'pending' | 'paid' | 'failed' | 'refunded'
      : 'pending'

    return NextResponse.json({
      order: {
        reference: order.reference,
        status,
        amountNaira: order.amountKobo / 100,
        date: (order.paidAt ?? order.createdAt).toISOString(),
        ticketType: ticketLabel(order.ticketType),
        quantity: order.quantity,
        ticketsUrl: status === 'paid' ? `/checkout/confirmation?reference=${encodeURIComponent(order.reference)}` : null,
      },
    }, { headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'strict-origin-when-cross-origin' } })
  } catch {
    return NextResponse.json({ message: 'Payment tracking is temporarily unavailable. Please try again shortly.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
