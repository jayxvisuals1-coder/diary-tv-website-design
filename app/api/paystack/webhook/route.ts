import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'
import { isValidPaystackSignature, verifyPaystackTransaction } from '@/lib/paystack'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > 1_000_000) {
    return NextResponse.json({ error: 'Payload too large.' }, { status: 413 })
  }

  const rawBody = await request.text()
  if (Buffer.byteLength(rawBody, 'utf8') > 1_000_000) {
    return NextResponse.json({ error: 'Payload too large.' }, { status: 413 })
  }
  if (!isValidPaystackSignature(rawBody, request.headers.get('x-paystack-signature'))) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 })
  }

  try {
    const payload: unknown = JSON.parse(rawBody)
    if (!payload || typeof payload !== 'object') {
      return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 })
    }

    const event = payload as {
      event?: unknown
      data?: {
        reference?: unknown
        transaction_reference?: unknown
        transaction?: { reference?: unknown }
      }
    }

    if (event.event === 'refund.processed') {
      const reference = typeof event.data?.transaction_reference === 'string'
        ? event.data.transaction_reference
        : typeof event.data?.transaction?.reference === 'string'
          ? event.data.transaction.reference
          : typeof event.data?.reference === 'string'
            ? event.data.reference
            : ''

      if (/^JC-[a-f\d]{32}$/i.test(reference)) {
        await db
          .update(jeanCarnivalTicketOrders)
          .set({ status: 'refunded' })
          .where(eq(jeanCarnivalTicketOrders.reference, reference))
      }
    } else if ((event.event === 'charge.success' || event.event === 'charge.failed') && typeof event.data?.reference === 'string') {
      await verifyPaystackTransaction(event.data.reference)
    }

    return NextResponse.json({ received: true })
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 })
  }
}
