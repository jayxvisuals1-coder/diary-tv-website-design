import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowLeft, ArrowRight, CircleCheck, Clock3, CircleX } from 'lucide-react'
import { IssuedTickets } from '@/components/issued-tickets'
import { OrderReference } from '@/components/order-reference'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'
import { createIssuedTickets, type IssuedTicket } from '@/lib/ticket-qr'
import { normalizeTicketPaymentReference, verifyPaystackTransaction } from '@/lib/paystack'
import { createPageMetadata } from '@/lib/metadata'

export const metadata = {
  ...createPageMetadata({ title: 'Ticket payment confirmation', description: 'View your DIARY TV ticket payment status and access issued event tickets.', path: '/checkout/confirmation' }),
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

type ConfirmationStatus = 'success' | 'failed' | 'pending' | 'refunded' | 'expired' | 'paid_needs_refund'

export default async function CheckoutConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; status?: string }>
}) {
  const { reference, status: callbackStatus } = await searchParams
  const safeReference = reference ? normalizeTicketPaymentReference(reference) : ''
  let order: {
    id: string
    reference: string
    status: string
    ticketType: string
    quantity: number
    createdAt: Date
  } | undefined

  if (safeReference) {
    try {
      ;[order] = await db
        .select({
          id: jeanCarnivalTicketOrders.id,
          reference: jeanCarnivalTicketOrders.reference,
          status: jeanCarnivalTicketOrders.status,
          ticketType: jeanCarnivalTicketOrders.ticketType,
          quantity: jeanCarnivalTicketOrders.quantity,
          createdAt: jeanCarnivalTicketOrders.createdAt,
        })
        .from(jeanCarnivalTicketOrders)
        .where(eq(jeanCarnivalTicketOrders.reference, safeReference))
        .limit(1)
    } catch {
      order = undefined
    }
  }

  if (safeReference && (order?.status === 'pending' || order?.status === 'expired')) {
    await verifyPaystackTransaction(safeReference)

    try {
      ;[order] = await db
        .select({
          id: jeanCarnivalTicketOrders.id,
          reference: jeanCarnivalTicketOrders.reference,
          status: jeanCarnivalTicketOrders.status,
          ticketType: jeanCarnivalTicketOrders.ticketType,
          quantity: jeanCarnivalTicketOrders.quantity,
          createdAt: jeanCarnivalTicketOrders.createdAt,
        })
        .from(jeanCarnivalTicketOrders)
        .where(eq(jeanCarnivalTicketOrders.reference, safeReference))
        .limit(1)
    } catch {
      order = undefined
    }
  }

  const status: ConfirmationStatus = order?.status === 'paid'
    ? 'success'
    : order?.status === 'paid_needs_refund' || callbackStatus === 'paid_needs_refund'
      ? 'paid_needs_refund'
      : order?.status === 'expired' || callbackStatus === 'expired'
        ? 'expired'
        : order?.status === 'refunded' || callbackStatus === 'refunded'
          ? 'refunded'
          : order?.status === 'failed' || callbackStatus === 'failed'
            ? 'failed'
            : 'pending'

  const details = {
    success: {
      icon: <CircleCheck size={27} aria-hidden="true" />,
      title: 'Payment confirmed!',
      copy: 'Your payment is verified. Your tickets and gate QR codes are ready below.',
    },
    failed: {
      icon: <CircleX size={27} aria-hidden="true" />,
      title: 'Payment not completed.',
      copy: 'No ticket has been confirmed. You can return to the event page and try checkout again.',
    },
    pending: {
      icon: <Clock3 size={27} aria-hidden="true" />,
      title: 'Payment is being confirmed.',
      copy: 'We have not marked this order as paid yet. Please refresh in a moment or contact Diary TV if the status remains pending.',
    },
    expired: {
      icon: <CircleX size={27} aria-hidden="true" />,
      title: 'This ticket reservation expired.',
      copy: 'If you completed payment, contact Diary TV support with your payment reference so the team can help.',
    },
    paid_needs_refund: {
      icon: <CircleX size={27} aria-hidden="true" />,
      title: 'Your payment needs attention.',
      copy: 'We could not issue tickets for this payment. Please contact Diary TV support with your payment reference.',
    },
    refunded: {
      icon: <CircleX size={27} aria-hidden="true" />,
      title: 'This payment was refunded.',
      copy: 'Tickets from this order are no longer valid. Contact Diary TV if you need help.',
    },
  }[status]

  let issuedTickets: IssuedTicket[] = []
  if (status === 'success' && order) {
    try {
      issuedTickets = await createIssuedTickets(order.id, order.reference, order.quantity)
    } catch {
      issuedTickets = []
    }
  }

  return (
    <main id="main-content" className={`checkout-result is-${status}`}>
      <div className={`checkout-result-icon is-${status}`}>
        {details.icon}
      </div>
      <span className="eyebrow">JEAN CARNIVAL / TICKET CHECKOUT</span>
      <h1>{details.title}</h1>
      <p>{details.copy}</p>
      {safeReference && <OrderReference reference={safeReference} />}
      {status === 'success' && issuedTickets.length > 0 && <IssuedTickets tickets={issuedTickets} />}
      {status === 'success' && issuedTickets.length === 0 && <p className="ticket-generation-notice">Your payment is confirmed. Refresh this page or use payment tracking to load your tickets.</p>}
      <div className="checkout-followup">
        <Link className="button button-dark" href="/events/jean-carnival"><ArrowLeft size={16} aria-hidden="true" /> Return to Jean Carnival</Link>
        <Link className="checkout-track-link" href="/track">Track my payment <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
    </main>
  )
}
