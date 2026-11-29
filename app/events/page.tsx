import { getPublicEvents } from '@/lib/api'
import { EventsExplorer } from '@/components/events-explorer'
import { CTA } from '@/components/site'
import { createPageMetadata } from '@/lib/metadata'

export const metadata = createPageMetadata({ title: 'Events', description: 'Discover upcoming Diary TV events and experiences in Nigeria.', path: '/events' })
export const revalidate = 60

export default async function EventsPage() {
 const events = await getPublicEvents()
 return <main id="main-content"><section className="listing-hero"><span className="eyebrow">OUT THERE / IN REAL LIFE</span><h1>Find your<br/><em>next moment.</em></h1><p>From nights out to creative gatherings, discover what&apos;s on the Diary TV calendar.</p><div className="listing-hero-note">EVENTS, EXPERIENCES<br/>& THE PEOPLE IN BETWEEN</div></section><EventsExplorer events={events}/><CTA/></main>
}
