import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { TrackPaymentForm } from '@/components/track-payment-form'

export const metadata: Metadata = {
  title: 'Track my payment',
  description: 'Securely check your DIARY TV ticket payment using your order reference and checkout email or phone.',
}

export default function TrackPaymentPage() {
  return (
    <main id="main-content" className="track-payment-page">
      <Link href="/events/jean-carnival" className="back-link"><ArrowLeft size={15} aria-hidden="true" /> Jean Carnival</Link>
      <div className="track-payment-intro">
        <span className="eyebrow">JEAN CARNIVAL / TICKET SUPPORT</span>
        <h1>Track my payment</h1>
        <p>Enter your order reference and the email address or phone number you used at checkout.</p>
      </div>
      <div className="track-payment-panel">
        <TrackPaymentForm />
        <p className="track-payment-privacy"><ShieldCheck size={16} aria-hidden="true" /> We only show an order when both details match the original checkout.</p>
      </div>
    </main>
  )
}
