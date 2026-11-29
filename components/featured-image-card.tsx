import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { EventItem } from '@/lib/content'
import type { PublicSiteImage } from '@/lib/api'
import { SiteSlotImage } from '@/components/site-slot-image'

export function FeaturedImageCard({
  event,
  image,
  index,
}: {
  event?: EventItem
  image?: PublicSiteImage
  index: number
}) {
  const title = event?.title || image?.caption || `Featured image ${index + 1}`
  const imagePosition = (
    <SiteSlotImage
      image={image}
      className="featured-slot-image"
      placeholderClassName="story-image-placeholder"
      label={`Featured image ${index + 1} unavailable`}
    />
  )

  return (
    <article className="story-card">
      {event ? (
        <Link href={`/events/${event.slug}`} className="story-image">{imagePosition}</Link>
      ) : (
        <div className="story-image">{imagePosition}</div>
      )}
      <span className="eyebrow">{event?.category || 'DIARY GALLERY'}</span>
      <h3>{event ? <Link href={`/events/${event.slug}`}>{title}</Link> : title}</h3>
      {event?.subtitle && <p>{event.subtitle}</p>}
      {event && <Link href={`/events/${event.slug}`} className="text-link">View event <ArrowRight size={15}/></Link>}
    </article>
  )
}
