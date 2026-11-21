import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, ne } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'

export type PaymentVerification = 'success' | 'failed' | 'pending' | 'refunded'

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
  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret) return 'pending'

  try {
    const [order] = await db
      .select({
        amountKobo: jeanCarnivalTicketOrders.amountKobo,
        currency: jeanCarnivalTicketOrders.currency,
        status: jeanCarnivalTicketOrders.status,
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
          ne(jeanCarnivalTicketOrders.status, 'refunded'),
        ))
        .returning({ status: jeanCarnivalTicketOrders.status })
      return updated ? 'success' : 'refunded'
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
