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

export const dynamic = 'force-dynamic'

export async function generateStaticParams() { return (await getPublicEvents()).map((event) => ({ slug: event.slug })) }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
 const { slug } = await params
 const event = await getPublicEvent(slug)
 return { title: event ? `${event.title} | DIARY TV` : 'Event | DIARY TV', description: event?.description }
}
export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
 const { slug } = await params
 const event = await getPublicEvent(slug)
 if (!event) notFound()
 const ticketCategories = await getAvailableTicketCategories(slug)
 return <main id="main-content"><section className="detail-hero"><img src={event.image} alt={event.imageAlt}/><div className="detail-hero-shade"/><div className="detail-hero-copy"><Link href="/events" className="back-link"><ArrowLeft size={15}/> All events</Link><span className="eyebrow">{event.category} / DIARY TV</span><h1>{event.title}</h1><div className="detail-meta"><span><CalendarDays size={16}/>{event.dateLabel}</span><span><MapPin size={16}/>{event.venue}</span></div></div></section><section className="event-poster-section" aria-labelledby="event-poster-heading"><div className="event-poster-copy"><span className="eyebrow">JEAN CARNIVAL / OFFICIAL POSTER</span><h2 id="event-poster-heading">Nightlife &amp; open decks.</h2><p>Thursday, 4 February 2027 · Golf Club, Lafia</p></div><EventPosterArtwork categories={ticketCategories} /></section><section className="event-detail-content"><div><span className="eyebrow">THE EXPERIENCE</span><h2>Come as you are.<br/>Leave with a story.</h2><p>{event.details}</p><p>{event.description}</p></div><aside className="event-options"><span className="eyebrow">JEAN CARNIVAL / TICKETS</span><h3>Choose your experience.</h3><p className="ticket-note">Select your ticket and continue to secure checkout. Your payment is confirmed after Paystack verification.</p><TicketCheckout categories={ticketCategories} /></aside></section><EventReviews /><section className="detail-contact"><div><span className="eyebrow">QUESTIONS ABOUT THIS EVENT?</span><h2>Let&apos;s talk details.</h2></div><a href="https://wa.me/2349063433516" className="button button-dark" target="_blank" rel="noreferrer">Message Diary TV <ArrowRight size={16}/></a></section><CTA/></main>
}
