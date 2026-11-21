'use client'

import { FormEvent, useState } from 'react'
import { ArrowRight, LoaderCircle } from 'lucide-react'

export function ReviewForm() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setIsSubmitting(true)
    setMessage('')
    setIsSuccess(false)

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          displayName: formData.get('displayName'),
          rating: formData.get('rating'),
          reviewText: formData.get('reviewText'),
          website: formData.get('website'),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Your review could not be sent.')
      form.reset()
      setIsSuccess(true)
      setMessage('Thank you. Your review is awaiting moderation before it appears publicly.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Your review could not be sent. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <label className="review-field">
        <span>Your name</span>
        <input name="displayName" autoComplete="name" minLength={2} maxLength={100} required />
      </label>
      <label className="review-field">
        <span>Rating</span>
        <select name="rating" defaultValue="5" required>
          <option value="5">5 — Loved it</option>
          <option value="4">4 — Great</option>
          <option value="3">3 — Good</option>
          <option value="2">2 — Could be better</option>
          <option value="1">1 — Not for me</option>
        </select>
      </label>
      <label className="review-field">
        <span>Your review</span>
        <textarea name="reviewText" rows={5} minLength={8} maxLength={1200} required />
      </label>
      <label className="review-honeypot" aria-hidden="true" tabIndex={-1}>
        <span>Leave this field empty</span>
        <input name="website" autoComplete="off" tabIndex={-1} />
      </label>
      {message && <p className={`review-message${isSuccess ? ' is-success' : ''}`} role={isSuccess ? 'status' : 'alert'}>{message}</p>}
      <button className="button button-dark" type="submit" disabled={isSubmitting}>
        {isSubmitting ? <><LoaderCircle size={16} className="checkout-spinner" aria-hidden="true" /> Sending review</> : <>Submit for review <ArrowRight size={16} aria-hidden="true" /></>}
      </button>
    </form>
  )
}
