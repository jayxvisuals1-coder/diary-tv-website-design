import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { TrackPaymentForm } from '@/components/track-payment-form'
import { createPageMetadata } from '@/lib/metadata'

export const metadata: Metadata = createPageMetadata({
  title: 'Track my payment',
  description: 'Check a DIARY TV ticket payment with your checkout phone number and ORDER NO., or with your full payment reference.',
  path: '/track',
})

export default function TrackPaymentPage() {
  return (
    <main id="main-content" className="track-payment-page">
      <Link href="/events/jean-carnival" className="back-link"><ArrowLeft size={15} aria-hidden="true" /> Jean Carnival</Link>
      <div className="track-payment-intro">
        <span className="eyebrow">JEAN CARNIVAL / TICKET SUPPORT</span>
        <h1>Track my payment</h1>
        <p>Enter your phone number and ORDER NO., use your phone number to check payment status only, or enter the full payment reference from your receipt.</p>
      </div>
      <div className="track-payment-panel">
        <TrackPaymentForm />
        <p className="track-payment-privacy"><ShieldCheck size={16} aria-hidden="true" /> Phone-only checks show status without tickets. Use your phone with the ORDER NO., or your full payment reference, to access tickets.</p>
      </div>
    </main>
  )
}
