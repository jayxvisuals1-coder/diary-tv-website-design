import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import { getPublicEvent, getPublicEvents } from '@/lib/api'
import { CTA } from '@/components/site'
import { EventReviews } from '@/components/event-reviews'
import { EventPosterArtwork } from '@/components/event-poster-artwork'
import { TicketCheckout } from '@/components/ticket-checkout'
import { getAvailableTicketCategories } from '@/lib/ticketing'
import { createPageMetadata } from '@/lib/metadata'

export const revalidate = 60

const formatEventTime = (date: Date | null) => date
  ? new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit' }).format(date)
  : 'To be announced'

export async function generateStaticParams() {
  return (await getPublicEvents()).map((event) => ({ slug: event.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const event = await getPublicEvent(slug)
  if (!event) return createPageMetadata({ title: 'Event', description: 'Explore events and experiences from DIARY TV in Lafia, Nigeria.', path: `/events/${slug}` })
  return createPageMetadata({
    title: event.title,
    description: event.description,
    path: `/events/${event.slug}`,
    image: event.image,
  })
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const event = await getPublicEvent(slug)
  if (!event) notFound()

  const ticketCategories = await getAvailableTicketCategories(event.id)
  const eventTimes = [
    { label: 'Doors / red carpet', value: formatEventTime(event.doorsAt) },
    { label: 'Event starts', value: formatEventTime(event.startsAt) },
    { label: 'Event ends', value: formatEventTime(event.endsAt) },
  ]

  return <main id="main-content">
    <section className="detail-hero">
      {event.image
        ? <img src={event.image} alt={event.imageAlt}/>
        : <div className="detail-hero-placeholder" role="img" aria-label="No event cover image available"><span>DIARY TV</span></div>}
      <div className="detail-hero-shade"/>
      <div className="detail-hero-copy">
        <Link href="/events" className="back-link"><ArrowLeft size={15}/> All events</Link>
        <span className="eyebrow">{event.category || 'DIARY TV EVENTS'}</span>
        <h1>{event.title}</h1>
        {event.subtitle && <p className="detail-subtitle">{event.subtitle}</p>}
        <div className="detail-meta"><span><CalendarDays size={16}/>{event.dateLabel}</span><span><MapPin size={16}/>{event.venue || 'Venue to be announced'}</span></div>
      </div>
    </section>
    <section className="event-poster-section" aria-labelledby="event-poster-heading">
      <div className="event-poster-copy">
        <span className="eyebrow">{event.category || 'DIARY TV'} / EVENT DETAILS</span>
        <h2 id="event-poster-heading">{event.title}</h2>
        {event.subtitle && <p>{event.subtitle}</p>}
        <div className="event-time-list">{eventTimes.map((item) => <p key={item.label}><strong>{item.label}:</strong> {item.value}</p>)}</div>
      </div>
      <EventPosterArtwork categories={ticketCategories} image={event.image} imageAlt={event.imageAlt}/>
    </section>
    <section className="event-detail-content">
      <div><span className="eyebrow">THE EXPERIENCE</span><h2>{event.title}</h2><p>{event.description}</p></div>
      <aside className="event-options"><span className="eyebrow">{event.title} / TICKETS</span><h3>Choose your experience.</h3><p className="ticket-note">Select your ticket and continue to secure checkout. Your payment is confirmed after Paystack verification.</p><TicketCheckout categories={ticketCategories} showProcessingFeeNote={event.slug === 'jean-carnival'}/></aside>
    </section>
    {event.slug === 'jean-carnival' && <EventReviews/>}
    <section className="detail-contact"><div><span className="eyebrow">QUESTIONS ABOUT THIS EVENT?</span><h2>Let&apos;s talk details.</h2></div><a href="https://wa.me/2349063433516" className="button button-dark" target="_blank" rel="noreferrer">Message Diary TV <ArrowRight size={16}/></a></section>
    <CTA/>
  </main>
}
