import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal-page'
import { createPageMetadata } from '@/lib/metadata'

export const metadata: Metadata = createPageMetadata({ title: 'Terms of Service', description: 'Simple terms for using Diary TV campus event ticketing.', path: '/terms' })

export default function TermsPage() {
  return <LegalPage title="Terms of Service" intro="These terms apply when you use Diary TV to discover events or purchase tickets." sections={[
    { heading: 'Tickets and event details', paragraphs: ['Check the event details, date, venue and ticket type before completing your order. A ticket is for the event and ticket category shown in your confirmation.', 'Keep your ticket or order reference safe and present it as requested by the event organiser. Do not resell or duplicate tickets without the organiser’s permission.'] },
    { heading: 'Payments and refunds', paragraphs: ['Payments are processed by Paystack. Diary TV never stores your card details. Tickets are non-refundable unless the event is cancelled or rescheduled, as described in our Refund Policy.'] },
    { heading: 'Event changes', paragraphs: ['Event organisers may change event details. Diary TV will share important updates where contact details are available. These terms do not limit rights that cannot be excluded under applicable law.'] },
  ]} />
}
