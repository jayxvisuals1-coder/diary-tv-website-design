import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal-page'
import { createPageMetadata } from '@/lib/metadata'

export const metadata: Metadata = createPageMetadata({ title: 'Privacy Policy', description: 'How Diary TV handles information when you browse events and buy campus event tickets.', path: '/privacy' })

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" intro="A short note on the information used when you browse Diary TV or book an event." sections={[
    { heading: 'Information we use', paragraphs: ['When you buy a ticket or contact us, we may use the details you provide, such as your name, phone number, email address and order information, to process your request, issue tickets and provide support.', 'We use this information to operate our campus event ticketing service and communicate important event updates.'] },
    { heading: 'Payments', paragraphs: ['Payments are processed by Paystack. Diary TV does not store your card details. Paystack handles payment information under its own terms and privacy practices.'] },
    { heading: 'Keeping information', paragraphs: ['We keep information only as needed to manage orders, meet applicable requirements and resolve support requests. Contact Diary TV if you have a question about information connected to your order.'] },
  ]} />
}
