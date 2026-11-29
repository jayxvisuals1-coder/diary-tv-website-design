import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Camera } from 'lucide-react'
import { CTA, EventCard, SectionHeading } from '@/components/site'
import { FeaturedImageCard } from '@/components/featured-image-card'
import { SiteSlotImage } from '@/components/site-slot-image'
import { getPublicEvents, getPublicSiteImages } from '@/lib/api'
import { whatsappCommunityUrl } from '@/lib/content'
import { createPageMetadata } from '@/lib/metadata'

export const metadata = createPageMetadata({ title: 'DIARY TV — Campus WhatsApp TV for Lafia', description: 'Student stories, campus news, entertainment and events from Lafia, Nigeria.', path: '/' })

export const revalidate = 60

const featuredImageKeys = ['home.featured_1', 'home.featured_2', 'home.featured_3'] as const

export default async function HomePage() {
  const [events, siteImages] = await Promise.all([getPublicEvents(), getPublicSiteImages()])
  const upcoming = events.filter((event) => event.status === 'upcoming').slice(0, 2)
  return <main id="main-content">
    <section className="hero"><SiteSlotImage image={siteImages['home.hero']} className="hero-image" placeholderClassName="hero-image-placeholder" label="Home hero image unavailable" loading="eager"/><div className="hero-shade"/><div className="hero-content"><span className="hero-kicker"><i/> THE DIARY TV EXPERIENCE</span><h1>YOUR WORLD.<br/><em>YOUR STORIES.</em><br/>YOUR DIARY.</h1><p>Discover events, entertainment, stories and experiences worth sharing.</p><div className="hero-buttons"><Link className="button button-accent" href="/events">Explore events <ArrowRight size={16}/></Link><Link className="hero-secondary" href="/advertise">Advertise with us <ArrowUpRight size={16}/></Link></div><div className="hero-bottom"><span>CAMPUS CULTURE<br/>DELIVERED ON WHATSAPP</span><a href="#discover" aria-label="Scroll to discover"><ArrowDown size={18}/></a><span>01 — 04<br/>LAFIA / NASARAWA</span></div></div><div className="hero-index">01 <span>/</span> 04</div></section>
    <section className="intro-strip" id="discover"><span className="eyebrow">THE DIARY TV POINT OF VIEW</span><p>We keep our finger on the pulse of <span>campus life.</span></p><Link href="/about" className="text-link">A little about us <ArrowRight size={15}/></Link></section>
    <section className="section stories-section"><SectionHeading eyebrow="DIARY GALLERY" title="Moments worth keeping." copy="Discover the people, style and energy behind Diary TV events." href="/events" linkLabel="Explore events"/><div className="story-grid">{featuredImageKeys.map((key, index) => <FeaturedImageCard key={key} event={events[index]} image={siteImages[key]} index={index}/>)}</div></section>
    <section className="section events-section"><SectionHeading eyebrow="OUT THERE / IN REAL LIFE" title="Make room for a moment." copy="Discover the gatherings, live experiences and cultural moments on the Diary TV calendar." href="/events" linkLabel="All events"/><div className="event-grid">{upcoming.map((event) => <EventCard event={event} key={event.slug}/>)}</div></section>
    <section className="advert-feature"><div className="advert-photo"><SiteSlotImage image={siteImages['home.advertise_banner']} className="advert-banner-image" placeholderClassName="advert-photo-placeholder" label="Advertising banner image unavailable"/></div><div className="advert-copy"><span className="eyebrow">GOOD PEOPLE. GOOD PLACEMENT.</span><h2>Your brand belongs<br/>in the conversation.</h2><p>Bring your business closer to the people, places and culture they care about. Explore flexible advertising opportunities with Diary TV.</p><Link className="button button-dark" href="/advertise">Explore advertising <ArrowRight size={16}/></Link><span className="advert-note">PARTNERSHIPS, PROMOTIONS & MORE</span></div></section>
    <section className="social-section"><div className="social-copy"><span className="eyebrow">THE STORY KEEPS GOING</span><h2>Follow the<br/><em>everyday extraordinary.</em></h2><p>Behind the scenes, out in the city, and wherever the culture takes us.</p><a className="button button-outline" href="https://www.instagram.com/fulafiadiary/" target="_blank" rel="noreferrer"><Camera size={16}/> Follow @fulafiadiary <ArrowUpRight size={15}/></a></div><div className="social-collage"><SiteSlotImage image={siteImages['home.social_collage']} className="social-collage-image" placeholderClassName="social-collage-placeholder" label="Social collage image unavailable"/><a href="https://x.com/fulafiadiary" target="_blank" rel="noreferrer" className="social-x">Follow us on X <ArrowUpRight size={17}/></a><span className="social-note">TIKTOK & YOUTUBE<br/>COMING SOON</span></div></section>
    <section className="community-section"><div className="community-image-wrap"><SiteSlotImage image={siteImages['home.community_banner']} className="community-banner-image" placeholderClassName="community-image-placeholder" label="Community banner image unavailable"/></div><div><span className="eyebrow">YOUR PEOPLE. YOUR PLACE.</span><h2>Good things happen<br/>when we gather.</h2><p>{whatsappCommunityUrl ? 'Join the Diary TV WhatsApp community for updates and moments worth sharing.' : 'The official WhatsApp community link will be added once it is available.'}</p></div>{whatsappCommunityUrl ? <a href={whatsappCommunityUrl} className="button button-accent" target="_blank" rel="noreferrer">Join the community <ArrowUpRight size={16}/></a> : <span className="button button-accent button-disabled" aria-disabled="true">Community link coming soon</span>}</section>
    <CTA/>
  </main>
}
