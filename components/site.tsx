'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowDownRight, ArrowRight, Menu, X, CalendarDays, MapPin } from 'lucide-react'
import type { EventItem } from '@/lib/content'
import type { PublicSiteImage } from '@/lib/api'

const links = [
  { href: '/', label: 'Home' }, { href: '/about', label: 'About' }, { href: '/events', label: 'Events' }, { href: '/advertise', label: 'Advertise' }, { href: '/contact', label: 'Contact' },
]

export function Header({ logo }: { logo?: PublicSiteImage }) {
  const [open, setOpen] = useState(false)
  return <header className="site-header"><div className="site-utility"><span>STORIES · ENTERTAINMENT · EVENTS</span><a href="https://www.instagram.com/fulafiadiary/" target="_blank" rel="noreferrer">@fulafiadiary <ArrowRight size={13}/></a></div><div className="site-header-main"><Link className="wordmark" href="/" aria-label="Diary TV home">{logo?.url ? <img className="wordmark-logo" src={logo.url} alt={logo.alt || 'Diary TV'} /> : <span className="wordmark-logo-placeholder" role="img" aria-label="Site logo image not configured" />}</Link><nav className={open ? 'nav-links nav-open' : 'nav-links'} aria-label="Main navigation">{links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>)}<a className="nav-mobile-cta" href="https://wa.me/2349063433516" target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowRight size={15}/></a></nav><a className="header-cta" href="https://wa.me/2349063433516" target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowRight size={15}/></a><button className="menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div></header>
}

export function Footer() {
 return <footer className="footer"><div className="footer-top"><div><Link className="wordmark footer-brand" href="/" aria-label="Diary TV home"><span className="wordmark-name">DIARY</span><span className="wordmark-tv">TV</span></Link><p>Culture in motion. Stories worth keeping.</p></div><div className="footer-nav"><div><span className="eyebrow">EXPLORE</span><Link href="/about">About us</Link><Link href="/events">Events</Link><Link href="/articles">Articles</Link><Link href="/track">Track my payment</Link><Link href="/advertise">Advertise</Link><Link href="/contact">Contact</Link><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Service</Link><Link href="/refund">Refund Policy</Link></div><div><span className="eyebrow">FOLLOW ALONG</span><a href="https://www.instagram.com/fulafiadiary/" target="_blank" rel="noreferrer">Instagram <ArrowDownRight size={14}/></a><a href="https://x.com/fulafiadiary" target="_blank" rel="noreferrer">X / Twitter <ArrowDownRight size={14}/></a><a href="https://wa.me/2349063433516" target="_blank" rel="noreferrer">WhatsApp <ArrowDownRight size={14}/></a><span>TikTok · coming soon</span></div></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} DIARY TV. All rights reserved.</span><span>Made for the moments that matter.</span><span>Lafia, Nigeria</span></div></footer>
}

export function SectionHeading({ eyebrow, title, copy, href, linkLabel }: { eyebrow: string; title: string; copy?: string; href?: string; linkLabel?: string }) {
 return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{copy && <p>{copy}</p>}</div>{href && <Link className="text-link" href={href}>{linkLabel ?? 'Explore'} <ArrowRight size={16}/></Link>}</div>
}

export function EventCard({ event }: { event: EventItem }) {
 return <article className="event-card"><Link href={`/events/${event.slug}`} className="event-image-wrap">{event.image ? <img src={event.image} alt={event.imageAlt} loading="lazy"/> : <span className="event-image-placeholder" aria-label="No event cover image available">DIARY TV</span>}<span className="event-tag">{event.category}</span><span className="event-arrow"><ArrowDownRight size={20}/></span></Link><div className="event-card-body"><div className="event-meta"><span><CalendarDays size={14}/>{event.dateLabel}</span><span><MapPin size={14}/>{event.venue || 'Venue to be announced'}</span></div><h3><Link href={`/events/${event.slug}`}>{event.title}</Link></h3>{event.subtitle && <p className="event-subtitle">{event.subtitle}</p>}<p>{event.description}</p><Link className="text-link" href={`/events/${event.slug}`}>View event <ArrowRight size={15}/></Link></div></article>
}

export function CTA({ dark = false }: { dark?: boolean }) {
 return <section className={`cta-band${dark ? ' cta-dark' : ''}`}><div><span className="eyebrow">LET&apos;S MAKE IT A MOMENT</span><h2>Have a story to tell<br/>or a brand to grow?</h2></div><div className="cta-actions"><p>Let&apos;s create something worth talking about.</p><Link className="button button-light" href="/contact">Start a conversation <ArrowRight size={16}/></Link></div></section>
}
