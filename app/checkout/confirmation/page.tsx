import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { ArrowLeft, CircleCheck, Clock3, CircleX } from 'lucide-react'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'

export const dynamic = 'force-dynamic'

export default async function CheckoutConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; status?: string }>
}) {
  const { reference, status: callbackStatus } = await searchParams
  const safeReference = reference && /^[A-Za-z0-9-]{1,120}$/.test(reference) ? reference : ''
  let order: { status: string } | undefined

  if (safeReference) {
    try {
      ;[order] = await db
        .select({ status: jeanCarnivalTicketOrders.status })
        .from(jeanCarnivalTicketOrders)
        .where(eq(jeanCarnivalTicketOrders.reference, safeReference))
        .limit(1)
    } catch {
      order = undefined
    }
  }

  const status = order?.status === 'paid' ? 'success' : callbackStatus === 'failed' ? 'failed' : 'pending'
  const details = {
    success: {
      icon: <CircleCheck size={27} aria-hidden="true" />,
      title: 'You’re on the list.',
      copy: 'Your payment has been verified. Keep your Paystack receipt for your records.',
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
  }[status]

  return (
    <main id="main-content" className="checkout-result">
      <div className={`checkout-result-icon is-${status}`}>{details.icon}</div>
      <span className="eyebrow">JEAN CARNIVAL / TICKET CHECKOUT</span>
      <h1>{details.title}</h1>
      <p>{details.copy}</p>
      {safeReference && <p className="checkout-reference">Reference ending {safeReference.slice(-8)}</p>}
      <Link className="button button-dark" href="/events/jean-carnival"><ArrowLeft size={16} aria-hidden="true" /> Return to Jean Carnival</Link>
    </main>
  )
}
