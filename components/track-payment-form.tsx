'use client'

import { FormEvent, useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { IssuedTickets } from '@/components/issued-tickets'
import { OrderReference } from '@/components/order-reference'
import type { IssuedTicket } from '@/lib/ticket-qr'

type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'expired' | 'paid_needs_refund'

type PaymentOrder = {
  reference: string
  status: PaymentStatus
  amountNaira: number
  date: string
  ticketType: string
  quantity: number
  tickets: IssuedTicket[]
}

type TrackingResult =
  | { mode: 'order'; order: PaymentOrder }
  | { mode: 'phone-only'; statuses: PaymentStatus[] }

const genericLookupMessage = 'We couldn’t find a matching payment. Check your details and try again.'
const formatNaira = (amount: number) => new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
}).format(amount)

export function TrackPaymentForm() {
  const [result, setResult] = useState<TrackingResult | null>(null)
  const [message, setMessage] = useState('')
  const [isRateLimited, setIsRateLimited] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setResult(null)
    setMessage('')
    setIsRateLimited(false)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/tickets/track', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          phone: formData.get('phone'),
          orderNumber: formData.get('orderNumber'),
          paymentReference: formData.get('paymentReference'),
        }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        setMessage(typeof payload?.message === 'string' ? payload.message : genericLookupMessage)
        setIsRateLimited(response.status === 429)
        return
      }

      if (payload?.result?.mode === 'order' || payload?.result?.mode === 'phone-only') {
        setResult(payload.result as TrackingResult)
      } else {
        setMessage(genericLookupMessage)
      }
    } catch {
      setMessage('Payment tracking is temporarily unavailable. Please try again shortly.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="track-payment-content">
      <form className="track-payment-form" onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <label className="checkout-field">
          <span>Phone number used at checkout</span>
          <input name="phone" type="tel" autoComplete="tel" maxLength={32} />
        </label>
        <label className="checkout-field">
          <span>ORDER NO. (last 8 characters)</span>
          <input name="orderNumber" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={8} />
        </label>
        <div className="track-payment-divider" aria-hidden="true">OR USE YOUR FULL PAYMENT REFERENCE</div>
        <label className="checkout-field track-payment-field-wide">
          <span>Full payment reference</span>
          <input name="paymentReference" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={120} />
        </label>
        {message && <p className={`track-payment-message${isRateLimited ? ' is-limited' : ''}`} role="alert">{message}</p>}
        <button className="button button-accent track-payment-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? <><LoaderCircle size={16} className="checkout-spinner" aria-hidden="true" /> Checking payment</> : <>Check payment <ArrowRight size={16} aria-hidden="true" /></>}
        </button>
      </form>

      {result?.mode === 'phone-only' && <section className="track-payment-phone-result" aria-live="polite" aria-labelledby="track-status-heading">
        <span className="eyebrow">PAYMENT LOOKUP</span>
        <h2 id="track-status-heading">Payment status</h2>
        <ul className="track-payment-status-list">
          {result.statuses.map((status, index) => <li key={`${status}-${index}`}><span className={`track-payment-status is-${status}`}>{status}</span></li>)}
        </ul>
      </section>}

      {result?.mode === 'order' && <section className="track-payment-result" aria-live="polite" aria-labelledby="track-result-heading">
        <div className="track-payment-result-heading">
          <div>
            <span className="eyebrow">PAYMENT DETAILS</span>
            <h2 id="track-result-heading">Your order</h2>
          </div>
          <span className={`track-payment-status is-${result.order.status}`}>{result.order.status}</span>
        </div>
        <OrderReference reference={result.order.reference} />
        <dl className="track-payment-details">
          <div><dt>Amount</dt><dd>{formatNaira(result.order.amountNaira)}</dd></div>
          <div><dt>Date</dt><dd><time dateTime={result.order.date}>{new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }).format(new Date(result.order.date))}</time></dd></div>
          <div><dt>Ticket type</dt><dd>{result.order.ticketType}</dd></div>
          <div><dt>Quantity</dt><dd>{result.order.quantity}</dd></div>
        </dl>
        {result.order.status === 'paid' && result.order.tickets.length > 0 && <IssuedTickets tickets={result.order.tickets} showReminder={false} />}
        {result.order.status === 'paid' && result.order.tickets.length === 0 && <p className="ticket-generation-notice">Your payment is confirmed. Tickets are not available yet.</p>}
        {result.order.status === 'paid_needs_refund' && <p className="ticket-generation-notice">We could not issue tickets for this payment. Please contact Diary TV support with your payment reference.</p>}
        {result.order.status === 'expired' && <p className="ticket-generation-notice">This ticket reservation expired. If you completed payment, contact Diary TV support with your payment reference.</p>}
      </section>}
    </div>
  )
}
