import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { events, jeanCarnivalTicketOrders, ticketCategories, tickets } from '@/lib/db/schema'
import { createTicketCode, ticketOptions } from '@/lib/ticketing'

export type PaymentVerification = 'success' | 'failed' | 'pending' | 'refunded'

export function normalizeTicketPaymentReference(reference: string) {
  const match = /^JC-([a-f\d]{32})$/i.exec(reference)
  return match ? `JC-${match[1].toLowerCase()}` : ''
}

type PaystackVerifyResponse = {
  status?: boolean
  data?: {
    id?: number | string
    status?: string
    reference?: string
    amount?: number | string
    currency?: string
  }
}

export function getSiteOrigin() {
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  if (process.env.V0_RUNTIME_URL) return process.env.V0_RUNTIME_URL.replace(/\/$/, '')
  if (process.env.NODE_ENV === 'development') return 'http://localhost:3000'
  return process.env.BETTER_AUTH_URL ?? 'https://diarytv.ng'
}

export function isValidPaystackSignature(rawBody: string, signature: string | null) {
  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret || !signature || !/^[a-f\d]{128}$/i.test(signature)) return false

  const expected = createHmac('sha512', secret).update(rawBody).digest()
  const received = Buffer.from(signature, 'hex')
  return received.length === expected.length && timingSafeEqual(received, expected)
}

export async function verifyPaystackTransaction(reference: string): Promise<PaymentVerification> {
  const normalizedReference = normalizeTicketPaymentReference(reference)
  if (!normalizedReference) return 'failed'
  reference = normalizedReference
  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret) return 'pending'

  try {
    const [order] = await db
      .select({
        id: jeanCarnivalTicketOrders.id,
        amountKobo: jeanCarnivalTicketOrders.amountKobo,
        currency: jeanCarnivalTicketOrders.currency,
        status: jeanCarnivalTicketOrders.status,
        fullName: jeanCarnivalTicketOrders.fullName,
        email: jeanCarnivalTicketOrders.email,
        ticketType: jeanCarnivalTicketOrders.ticketType,
        quantity: jeanCarnivalTicketOrders.quantity,
      })
      .from(jeanCarnivalTicketOrders)
      .where(eq(jeanCarnivalTicketOrders.reference, reference))
      .limit(1)

    if (!order) return 'failed'
    if (order.status === 'refunded') return 'refunded'
    if (order.status === 'paid') return 'success'

    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) return 'pending'

    const result = (await response.json()) as PaystackVerifyResponse
    const payment = result.data
    if (!result.status || !payment || payment.reference !== reference) return 'pending'

    const amountMatches = Number(payment.amount) === order.amountKobo
    const currencyMatches = payment.currency === order.currency
    if (payment.status === 'success' && amountMatches && currencyMatches) {
      const transactionId = Number(payment.id)
      const [updated] = await db
        .update(jeanCarnivalTicketOrders)
        .set({
          status: 'paid',
          paidAt: new Date(),
          ...(Number.isSafeInteger(transactionId) ? { paystackTransactionId: transactionId } : {}),
        })
        .where(and(
          eq(jeanCarnivalTicketOrders.reference, reference),
          ne(jeanCarnivalTicketOrders.status, 'paid'),
          ne(jeanCarnivalTicketOrders.status, 'refunded'),
        ))
        .returning({ id: jeanCarnivalTicketOrders.id })

      if (!updated) {
        const [currentOrder] = await db
          .select({ status: jeanCarnivalTicketOrders.status })
          .from(jeanCarnivalTicketOrders)
          .where(eq(jeanCarnivalTicketOrders.reference, reference))
          .limit(1)

        return currentOrder?.status === 'paid'
          ? 'success'
          : currentOrder?.status === 'refunded'
            ? 'refunded'
            : 'pending'
      }

      try {
        await db.transaction(async (tx) => {
          const option = ticketOptions.find((ticket) => ticket.id.replaceAll('-', '_') === order.ticketType)
          const categoryName = option?.label ?? order.ticketType
            .replaceAll(/[-_]+/g, ' ')
            .replace(/\b\w/g, (character) => character.toUpperCase())
          const isTableOrder = categoryName.toLowerCase() === 'table reservation'

          const [category] = await tx
            .select({ id: ticketCategories.id })
            .from(ticketCategories)
            .innerJoin(events, eq(events.id, ticketCategories.eventId))
            .where(and(
              eq(events.slug, 'jean-carnival'),
              eq(ticketCategories.name, categoryName),
            ))
            .limit(1)

          if (!category) throw new Error('The order ticket category does not exist for Jean Carnival.')

          const [categorySale] = await tx
            .update(ticketCategories)
            .set({ quantitySold: sql`${ticketCategories.quantitySold} + ${order.quantity}` })
            .where(and(
              eq(ticketCategories.id, category.id),
              sql`${ticketCategories.quantitySold} + ${order.quantity} <= ${ticketCategories.quantityAvailable}`,
            ))
            .returning({ id: ticketCategories.id })

          if (!categorySale) throw new Error('The ticket category has insufficient inventory.')

          const ticketCount = isTableOrder ? order.quantity * 4 : order.quantity
          const issuedAt = Date.now()
          for (let ticketIndex = 0; ticketIndex < ticketCount; ticketIndex += 1) {
            let inserted = false

            for (let attempt = 0; attempt < 32; attempt += 1) {
              const ticketCode = createTicketCode()
              const [existing] = await tx
                .select({ id: tickets.id })
                .from(tickets)
                .where(eq(tickets.ticketCode, ticketCode))
                .limit(1)

              if (existing) continue

              const [created] = await tx
                .insert(tickets)
                .values({
                  ticketCategoryId: category.id,
                  orderId: updated.id,
                  ticketCode,
                  holderName: isTableOrder
                    ? `Table guest ${(ticketIndex % 4) + 1} of 4`
                    : order.fullName,
                  holderEmail: order.email,
                  issuedAt: new Date(issuedAt + ticketIndex),
                })
                .onConflictDoNothing({ target: tickets.ticketCode })
                .returning({ id: tickets.id })

              if (created) {
                inserted = true
                break
              }
            }

            if (!inserted) throw new Error('Could not create a unique ticket code.')
          }
        })
      } catch {
        // A verified payment stays paid; the confirmation page can issue signed fallback QR codes.
      }

      return 'success'
    }

    if (payment.status === 'failed' || payment.status === 'abandoned' || !amountMatches || !currencyMatches) {
      const [updated] = await db
        .update(jeanCarnivalTicketOrders)
        .set({ status: 'failed' })
        .where(and(
          eq(jeanCarnivalTicketOrders.reference, reference),
          ne(jeanCarnivalTicketOrders.status, 'refunded'),
        ))
        .returning({ status: jeanCarnivalTicketOrders.status })
      return updated ? 'failed' : 'refunded'
    }

    return 'pending'
  } catch {
    return 'pending'
  }
}
