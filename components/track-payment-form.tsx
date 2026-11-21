'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, LoaderCircle } from 'lucide-react'

type PaymentOrder = {
  reference: string
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  amountNaira: number
  date: string
  ticketType: string
  quantity: number
  ticketsUrl: string | null
}

const genericLookupMessage = 'We couldn’t find a matching payment. Check your details and try again.'
const formatNaira = (amount: number) => new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
}).format(amount)

export function TrackPaymentForm() {
  const [order, setOrder] = useState<PaymentOrder | null>(null)
  const [message, setMessage] = useState('')
  const [isRateLimited, setIsRateLimited] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setOrder(null)
    setMessage('')
    setIsRateLimited(false)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/tickets/track', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          reference: formData.get('reference'),
          contact: formData.get('contact'),
        }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) {
        setMessage(typeof result?.message === 'string' ? result.message : genericLookupMessage)
        setIsRateLimited(response.status === 429)
        return
      }
      setOrder(result.order as PaymentOrder)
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
          <span>Order reference</span>
          <input name="reference" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={120} required />
        </label>
        <label className="checkout-field">
          <span>Email or phone used at checkout</span>
          <input name="contact" type="text" autoComplete="off" maxLength={254} required />
        </label>
        {message && <p className={`track-payment-message${isRateLimited ? ' is-limited' : ''}`} role="alert">{message}</p>}
        <button className="button button-accent track-payment-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? <><LoaderCircle size={16} className="checkout-spinner" aria-hidden="true" /> Checking payment</> : <>Track my payment <ArrowRight size={16} aria-hidden="true" /></>}
        </button>
      </form>

      {order && <section className="track-payment-result" aria-live="polite" aria-labelledby="track-result-heading">
        <div className="track-payment-result-heading">
          <div>
            <span className="eyebrow">PAYMENT DETAILS</span>
            <h2 id="track-result-heading">Your order</h2>
          </div>
          <span className={`track-payment-status is-${order.status}`}>{order.status}</span>
        </div>
        <dl className="track-payment-details">
          <div><dt>Amount</dt><dd>{formatNaira(order.amountNaira)}</dd></div>
          <div><dt>Date</dt><dd><time dateTime={order.date}>{new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }).format(new Date(order.date))}</time></dd></div>
          <div><dt>Ticket type</dt><dd>{order.ticketType}</dd></div>
          <div><dt>Quantity</dt><dd>{order.quantity}</dd></div>
          <div><dt>Reference</dt><dd>{order.reference}</dd></div>
        </dl>
        {order.ticketsUrl && <Link className="button button-dark" href={order.ticketsUrl}>View my tickets <ArrowRight size={16} aria-hidden="true" /></Link>}
      </section>}
    </div>
  )
}
