import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { CTA } from '@/components/site'
import { getAboutContent } from '@/lib/site-content'
import { getPublicSiteImages } from '@/lib/api'
import { SiteSlotImage } from '@/components/site-slot-image'
import { createPageMetadata } from '@/lib/metadata'

export const metadata = createPageMetadata({ title: 'About DIARY TV', description: 'Learn about DIARY TV, a campus WhatsApp TV sharing student stories, news, entertainment and events in Lafia.', path: '/about' })
export const revalidate = 60

export default async function AboutPage() {
 const [content, siteImages] = await Promise.all([getAboutContent(), getPublicSiteImages()])
 return <main id="main-content"><section className="page-hero about-hero"><SiteSlotImage image={siteImages['about.header']} className="about-page-hero-image" placeholderClassName="about-page-hero-placeholder" label="About header image unavailable" loading="eager"/><div className="page-hero-shade"/><div className="page-hero-copy"><span className="eyebrow">WHO WE ARE / WHAT WE LOVE</span><h1>A diary of<br/><em>the moments</em><br/>that move us.</h1><p>DIARY TV is a campus WhatsApp TV for Lafia, sharing student stories, news, entertainment and events that bring campus culture together.</p></div></section><section className="about-intro section"><span className="eyebrow">ABOUT DIARY TV</span><div><h2>{content.heading}</h2><p>{content.intro}</p><p>{content.storyNote}</p></div></section><section className="mission-section"><div className="mission-block"><span className="eyebrow">OUR MISSION</span><h2>{content.mission}</h2></div><div className="mission-block mission-secondary"><span className="eyebrow">OUR VISION</span><h2>{content.vision}</h2></div></section><section className="section what-we-do"><span className="eyebrow">WHAT WE DO</span><div className="what-grid"><article><span>01</span><h3>{content.whatWeDo[0].title}</h3><p>{content.whatWeDo[0].body}</p></article><article><span>02</span><h3>{content.whatWeDo[1].title}</h3><p>{content.whatWeDo[1].body}</p></article><article><span>03</span><h3>{content.whatWeDo[2].title}</h3><p>{content.whatWeDo[2].body}</p></article></div></section><section className="about-image-band"><SiteSlotImage image={siteImages['about.image_band']} className="about-band-image" placeholderClassName="about-image-placeholder" label="About feature image unavailable"/><span>THE CULTURE IS HAPPENING NOW.</span></section><div className="about-cta"><p>Have a moment, a story or an idea for us?</p><Link className="text-link" href="/contact">Let&apos;s talk <ArrowRight size={16}/></Link></div><CTA dark/></main>
}
