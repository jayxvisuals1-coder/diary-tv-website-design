'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, Check } from 'lucide-react'

export function ContactForm() {
 const [submitted, setSubmitted] = useState(false)
 function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  const name = String(form.get('name') ?? '').trim()
  const email = String(form.get('email') ?? '').trim()
  const message = String(form.get('message') ?? '').trim()
  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return
  const body = encodeURIComponent(`Hello DIARY TV, my name is ${name}. ${message} (Email: ${email})`)
  window.open(`https://wa.me/2349063433516?text=${body}`, '_blank', 'noopener,noreferrer')
  setSubmitted(true)
 }
 return <form className="contact-form" onSubmit={handleSubmit}><span className="eyebrow">SEND A NOTE</span><h2>Let&apos;s start a conversation.</h2><label>Your name<input name="name" autoComplete="name" required placeholder="How should we call you?"/></label><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>What&apos;s on your mind?<textarea name="message" required rows={4} placeholder="Tell us a little about it..."/></label><button className="button button-accent" type="submit">{submitted ? <>Opening your email app <Check size={16}/></> : <>Send your enquiry <ArrowRight size={16}/></>}</button><small>This form opens your email app to send the message. It does not store or transmit your details to a server.</small></form>
}
