import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal-page'
import { createPageMetadata } from '@/lib/metadata'

export const metadata: Metadata = createPageMetadata({ title: 'Refund Policy', description: 'Diary TV ticket refund terms for campus events.', path: '/refund' })

export default function RefundPage() {
  return <LegalPage title="Refund Policy" intro="Please review this policy before purchasing a Diary TV event ticket." sections={[
    { heading: 'General policy', paragraphs: ['Tickets are non-refundable once purchased, except when the event is cancelled or rescheduled.'] },
    { heading: 'Cancelled or rescheduled events', paragraphs: ['If an event is cancelled or rescheduled, contact Diary TV with your order reference using WhatsApp TV or Instagram @fulafiadiary. We will share the available refund or ticket options for that event.', 'Payments are processed by Paystack. Any approved refund is sent through the payment route and timing supported by Paystack and the original payment method.'] },
    { heading: 'Contact', paragraphs: ['For a payment or ticket question, include your order number or payment reference. Do not send your full card details.'] },
  ]} />
}
