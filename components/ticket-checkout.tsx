'use client'

import { FormEvent, useRef, useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { ticketOptions, type TicketType } from '@/lib/ticketing'

const formatNaira = (amount: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount)

export function TicketCheckout() {
  const [ticketType, setTicketType] = useState<TicketType>('early-bird')
  const [quantity, setQuantity] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const idempotencyKey = useRef<string | null>(null)
  const selectedTicket = ticketOptions.find((ticket) => ticket.id === ticketType) ?? ticketOptions[0]

  function resetIdempotencyKey() {
    idempotencyKey.current = null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const requestKey = idempotencyKey.current ?? crypto.randomUUID()
    idempotencyKey.current = requestKey
    setIsSubmitting(true)
    setMessage('')

    try {
      const response = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: requestKey,
          fullName: formData.get('fullName'),
          email: formData.get('email'),
          phone: formData.get('phone'),
          ticketType,
          quantity,
        }),
      })
      const result = await response.json()
      if (!response.ok || typeof result.authorizationUrl !== 'string') {
        throw new Error(typeof result.error === 'string' ? result.error : 'Checkout could not be started. Please try again.')
      }
      window.location.assign(result.authorizationUrl)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Checkout could not be started. Please try again.')
      setIsSubmitting(false)
    }
  }

  return (
    <form className="ticket-checkout" onSubmit={handleSubmit}>
      <label className="checkout-field">
        <span>Ticket type</span>
        <select
          name="ticketType"
          value={ticketType}
          onChange={(event) => {
            setTicketType(event.target.value as TicketType)
            resetIdempotencyKey()
          }}
        >
          {ticketOptions.map((ticket) => (
            <option key={ticket.id} value={ticket.id}>{ticket.label} — {formatNaira(ticket.priceNaira)}</option>
          ))}
        </select>
      </label>
      <label className="checkout-field">
        <span>Quantity</span>
        <select
          name="quantity"
          value={quantity}
          onChange={(event) => {
            setQuantity(Number(event.target.value))
            resetIdempotencyKey()
          }}
        >
          {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
      </label>
      <label className="checkout-field">
        <span>Full name</span>
        <input name="fullName" autoComplete="name" minLength={2} maxLength={120} required onChange={resetIdempotencyKey} />
      </label>
      <label className="checkout-field">
        <span>Email address</span>
        <input name="email" type="email" autoComplete="email" maxLength={254} required onChange={resetIdempotencyKey} />
      </label>
      <label className="checkout-field">
        <span>Phone <small>(optional)</small></span>
        <input name="phone" type="tel" autoComplete="tel" maxLength={32} onChange={resetIdempotencyKey} />
      </label>
      <div className="checkout-total" aria-live="polite">
        <span>Total</span>
        <strong>{formatNaira(selectedTicket.priceNaira * quantity)}</strong>
      </div>
      {message && <p className="checkout-message" role="alert">{message}</p>}
      <button className="button button-accent checkout-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? <><LoaderCircle size={16} className="checkout-spinner" aria-hidden="true" /> Redirecting to Paystack</> : <>Continue to secure checkout <ArrowRight size={16} aria-hidden="true" /></>}
      </button>
      <p className="checkout-note">Payments are processed securely by Paystack. Your ticket is confirmed after payment verification.</p>
    </form>
  )
}
