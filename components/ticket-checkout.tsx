'use client'

import { FormEvent, useRef, useState } from 'react'
import { ArrowRight, LoaderCircle, LockKeyhole } from 'lucide-react'
import type { TicketCategory } from '@/lib/ticketing'

const formatNaira = (amount: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount)

export function TicketCheckout({ categories, showProcessingFeeNote = false }: { categories: TicketCategory[]; showProcessingFeeNote?: boolean }) {
  const [ticketCategoryId, setTicketCategoryId] = useState(categories[0]?.id ?? '')
  const [quantity, setQuantity] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const idempotencyKey = useRef<string | null>(null)
  const selectedCategory = categories.find((category) => category.id === ticketCategoryId) ?? categories[0]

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
          ticketCategoryId,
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
          name="ticketCategoryId"
          value={ticketCategoryId}
          disabled={categories.length === 0}
          onChange={(event) => {
            setTicketCategoryId(event.target.value)
            resetIdempotencyKey()
          }}
        >
          {categories.length === 0
            ? <option value="">No tickets available</option>
            : categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name} — {formatNaira(category.priceKobo / 100)}</option>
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
        <strong>{selectedCategory ? formatNaira((selectedCategory.priceKobo * quantity) / 100) : '—'}</strong>
      </div>
      {message && <p className="checkout-message" role="alert">{message}</p>}
      {showProcessingFeeNote && <p className="checkout-note" style={{ fontSize: '14px' }}><LockKeyhole size={14} aria-hidden="true" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />Secure payment via Paystack. A small processing fee (about ₦150 on a ₦3,000 ticket) is added at checkout.</p>}
      <button className="button button-accent checkout-submit" type="submit" disabled={isSubmitting || !selectedCategory}>
        {isSubmitting ? <><LoaderCircle size={16} className="checkout-spinner" aria-hidden="true" /> Redirecting to Paystack</> : <>Continue to secure checkout <ArrowRight size={16} aria-hidden="true" /></>}
      </button>
      <p className="checkout-note">Payments are processed securely by Paystack. Your ticket is confirmed after payment verification.</p>
    </form>
  )
}
