import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders, ticketCategories, tickets } from '@/lib/db/schema'
import { createTicketCode } from '@/lib/ticketing'

export type PaymentVerification = 'success' | 'failed' | 'pending' | 'refunded' | 'expired' | 'paid_needs_refund'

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
        requested_amount?: number | string | null
    fees?: number | string | null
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
        ticketCategoryId: jeanCarnivalTicketOrders.ticketCategoryId,
        reservationExpiresAt: jeanCarnivalTicketOrders.reservationExpiresAt,
      })
      .from(jeanCarnivalTicketOrders)
      .where(eq(jeanCarnivalTicketOrders.reference, reference))
      .limit(1)

    if (!order) return 'failed'
    if (order.status === 'refunded') return 'refunded'
    if (order.status === 'paid') return 'success'
    if (order.status === 'paid_needs_refund') return 'paid_needs_refund'

    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) return 'pending'

    const result = (await response.json()) as PaystackVerifyResponse
    const payment = result.data
    if (!result.status || !payment || payment.reference !== reference) return 'pending'

       const paidKobo = Number(payment.amount)
    const requestedKobo = payment.requested_amount == null ? NaN : Number(payment.requested_amount)
    const feesKobo = Number(payment.fees ?? 0)
    const amountMatches =
      Number.isFinite(paidKobo) &&
      paidKobo >= order.amountKobo &&
      (requestedKobo === order.amountKobo ||
        paidKobo === order.amountKobo ||
        (Number.isFinite(feesKobo) && paidKobo - order.amountKobo <= feesKobo))
    const currencyMatches = payment.currency === order.currency
    if (payment.status === 'success' && amountMatches && currencyMatches) {
      const transactionId = Number(payment.id)
      const transactionFields = Number.isSafeInteger(transactionId)
        ? { paystackTransactionId: transactionId }
        : {}

      try {
        return await db.transaction(async (tx) => {
          const [category] = order.ticketCategoryId
            ? await tx
                .select({
                  id: ticketCategories.id,
                  name: ticketCategories.name,
                  available: ticketCategories.available,
                  quantityAvailable: ticketCategories.quantityAvailable,
                  quantitySold: ticketCategories.quantitySold,
                })
                .from(ticketCategories)
                .where(eq(ticketCategories.id, order.ticketCategoryId))
                .for('update')
            : []

          const [currentOrder] = await tx
            .select({
              id: jeanCarnivalTicketOrders.id,
              status: jeanCarnivalTicketOrders.status,
              ticketType: jeanCarnivalTicketOrders.ticketType,
              quantity: jeanCarnivalTicketOrders.quantity,
              fullName: jeanCarnivalTicketOrders.fullName,
              email: jeanCarnivalTicketOrders.email,
              ticketCategoryId: jeanCarnivalTicketOrders.ticketCategoryId,
              reservationExpiresAt: jeanCarnivalTicketOrders.reservationExpiresAt,
            })
            .from(jeanCarnivalTicketOrders)
            .where(eq(jeanCarnivalTicketOrders.reference, reference))
            .for('update')

          if (!currentOrder) return 'failed'
          if (currentOrder.status === 'paid') return 'success'
          if (currentOrder.status === 'paid_needs_refund') return 'paid_needs_refund'
          if (currentOrder.status === 'refunded') return 'refunded'

          const markNeedsRefund = async () => {
            await tx
              .update(jeanCarnivalTicketOrders)
              .set({ status: 'paid_needs_refund', paidAt: new Date(), ...transactionFields })
              .where(eq(jeanCarnivalTicketOrders.id, currentOrder.id))
            return 'paid_needs_refund' as const
          }

          if (
            currentOrder.status !== 'pending' ||
            !category ||
            currentOrder.ticketCategoryId !== category.id ||
            !currentOrder.reservationExpiresAt ||
            currentOrder.reservationExpiresAt.getTime() <= Date.now()
          ) {
            return markNeedsRefund()
          }

          const isTableOrder = category.name.toLowerCase() === 'table reservation'
          const ticketCount = currentOrder.quantity * (isTableOrder ? 4 : 1)
          if (!Number.isInteger(ticketCount) || ticketCount < 1 || !category.available) {
            return markNeedsRefund()
          }

          const [activeReservations] = await tx
            .select({
              quantity: sql<number>`COALESCE(SUM(${jeanCarnivalTicketOrders.quantity}), 0)::integer`,
            })
            .from(jeanCarnivalTicketOrders)
            .where(and(
              eq(jeanCarnivalTicketOrders.ticketCategoryId, category.id),
              eq(jeanCarnivalTicketOrders.status, 'pending'),
              sql`${jeanCarnivalTicketOrders.reservationExpiresAt} > now()`,
            ))

          if (category.quantitySold + Number(activeReservations?.quantity ?? 0) > category.quantityAvailable) {
            return markNeedsRefund()
          }

          const [categorySale] = await tx
            .update(ticketCategories)
            .set({ quantitySold: sql`${ticketCategories.quantitySold} + ${currentOrder.quantity}` })
            .where(and(
              eq(ticketCategories.id, category.id),
              eq(ticketCategories.available, true),
              sql`${ticketCategories.quantitySold} + ${currentOrder.quantity} <= ${ticketCategories.quantityAvailable}`,
            ))
            .returning({ id: ticketCategories.id })

          if (!categorySale) return markNeedsRefund()

          const issuedAt = Date.now()
          for (let ticketIndex = 0; ticketIndex < ticketCount; ticketIndex += 1) {
            let inserted = false

            for (let attempt = 0; attempt < 32; attempt += 1) {
              const ticketCode = createTicketCode()
              const [created] = await tx
                .insert(tickets)
                .values({
                  ticketCategoryId: category.id,
                  orderId: currentOrder.id,
                  ticketCode,
                  holderName: isTableOrder
                    ? `Table guest ${(ticketIndex % 4) + 1} of 4`
                    : currentOrder.fullName,
                  holderEmail: currentOrder.email,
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

          await tx
            .update(jeanCarnivalTicketOrders)
            .set({ status: 'paid', paidAt: new Date(), ...transactionFields })
            .where(eq(jeanCarnivalTicketOrders.id, currentOrder.id))

          return 'success'
        })
      } catch {
        const [marked] = await db
          .update(jeanCarnivalTicketOrders)
          .set({ status: 'paid_needs_refund', paidAt: new Date(), ...transactionFields })
          .where(and(
            eq(jeanCarnivalTicketOrders.reference, reference),
            ne(jeanCarnivalTicketOrders.status, 'paid'),
            ne(jeanCarnivalTicketOrders.status, 'refunded'),
          ))
          .returning({ status: jeanCarnivalTicketOrders.status })

        if (marked) return 'paid_needs_refund'
        const [currentOrder] = await db
          .select({ status: jeanCarnivalTicketOrders.status })
          .from(jeanCarnivalTicketOrders)
          .where(eq(jeanCarnivalTicketOrders.reference, reference))
          .limit(1)
        return currentOrder?.status === 'paid'
          ? 'success'
          : currentOrder?.status === 'refunded'
            ? 'refunded'
            : currentOrder?.status === 'paid_needs_refund'
              ? 'paid_needs_refund'
              : 'pending'
      }
    }

    if (payment.status === 'success' && (!amountMatches || !currencyMatches)) {
      const [updated] = await db
        .update(jeanCarnivalTicketOrders)
        .set({ status: 'paid_needs_refund', paidAt: new Date() })
        .where(and(
          eq(jeanCarnivalTicketOrders.reference, reference),
          ne(jeanCarnivalTicketOrders.status, 'paid'),
          ne(jeanCarnivalTicketOrders.status, 'refunded'),
        ))
        .returning({ status: jeanCarnivalTicketOrders.status })
      if (updated) return 'paid_needs_refund'
      const [currentOrder] = await db
        .select({ status: jeanCarnivalTicketOrders.status })
        .from(jeanCarnivalTicketOrders)
        .where(eq(jeanCarnivalTicketOrders.reference, reference))
        .limit(1)
      return currentOrder?.status === 'paid'
        ? 'success'
        : currentOrder?.status === 'refunded'
          ? 'refunded'
          : currentOrder?.status === 'paid_needs_refund'
            ? 'paid_needs_refund'
            : 'pending'
    }

    if (payment.status === 'failed' || payment.status === 'abandoned') {
      if (!order.reservationExpiresAt || order.reservationExpiresAt.getTime() <= Date.now()) {
        await db
          .update(jeanCarnivalTicketOrders)
          .set({ status: 'expired' })
          .where(and(
            eq(jeanCarnivalTicketOrders.reference, reference),
            eq(jeanCarnivalTicketOrders.status, 'pending'),
          ))
        return 'expired'
      }
      return 'failed'
    }

    if (order.reservationExpiresAt && order.reservationExpiresAt.getTime() <= Date.now()) {
      await db
        .update(jeanCarnivalTicketOrders)
        .set({ status: 'expired' })
        .where(and(
          eq(jeanCarnivalTicketOrders.reference, reference),
          eq(jeanCarnivalTicketOrders.status, 'pending'),
        ))
      return 'expired'
    }

    return 'pending'
  } catch {
    return 'pending'
  }
}
