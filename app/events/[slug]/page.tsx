import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from 'lucide-react'
import { getPublicEvent, getPublicEvents } from '@/lib/api'
import { CTA } from '@/components/site'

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
 return <main id="main-content"><section className="detail-hero"><img src={event.image} alt={event.imageAlt}/><div className="detail-hero-shade"/><div className="detail-hero-copy"><Link href="/events" className="back-link"><ArrowLeft size={15}/> All events</Link><span className="eyebrow">{event.category} / DIARY TV</span><h1>{event.title}</h1><div className="detail-meta"><span><CalendarDays size={16}/>{event.dateLabel}</span><span><MapPin size={16}/>{event.venue}</span></div></div></section><section className="event-detail-content"><div><span className="eyebrow">THE EXPERIENCE</span><h2>Come as you are.<br/>Leave with a story.</h2><p>{event.details}</p><p>{event.description}</p></div><aside className="event-options"><span className="eyebrow">JEAN CARNIVAL / TICKETS</span><h3>Choose your experience.</h3><div className="option-box"><span>01 / EARLY BIRD</span><h4>₦3,000</h4><p>Admits 1 person.</p></div><div className="option-box"><span>02 / TABLE RESERVATION</span><h4>₦50,000</h4><p>Admits 4 people.</p></div><small><strong>Pay point:</strong> Payment location and purchase instructions will be announced. This page does not process payments.</small></aside></section><section className="detail-contact"><div><span className="eyebrow">QUESTIONS ABOUT THIS EVENT?</span><h2>Let&apos;s talk details.</h2></div><a href="https://wa.me/2349063433516" className="button button-dark" target="_blank" rel="noreferrer">Message Diary TV <ArrowRight size={16}/></a></section><CTA/></main>
}
