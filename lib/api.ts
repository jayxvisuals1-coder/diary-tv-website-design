import { asc, eq, and, isNull } from 'drizzle-orm'
import { db } from './db'
import { events, media } from './db/schema'
import { advertisingPackages, featuredStories, type AdGroup, type EventItem } from './content'

/** Public API boundary for the separately deployed DIARY TV admin system. */
const ADMIN_API_URL = process.env.DIARY_TV_PUBLIC_API_URL

async function requestAdmin<T>(path: string): Promise<T | null> {
  if (!ADMIN_API_URL) return null
  try {
    const response = await fetch(new URL(path, ADMIN_API_URL), { next: { revalidate: 60 } })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

function toEventItem(row: {
  id: string
  slug: string
  title: string
  subtitle: string
  category: string
  description: string
  venue: string | null
  doorsAt: Date | null
  startsAt: Date | null
  endsAt: Date | null
  image: string | null
  imageAlt: string | null
}): EventItem {
  return {
    ...row,
    venue: row.venue ?? '',
    dateISO: row.startsAt?.toISOString() ?? null,
    dateLabel: row.startsAt
      ? new Intl.DateTimeFormat('en-NG', { dateStyle: 'full' }).format(row.startsAt)
      : 'Date to be announced',
    status: row.startsAt && row.startsAt.getTime() < Date.now() ? 'past' : 'upcoming',
    imageAlt: row.imageAlt || `${row.title} event cover`,
    details: row.description,
  }
}

const publicEventSelection = {
  id: events.id,
  slug: events.slug,
  title: events.title,
  subtitle: events.subtitle,
  category: events.category,
  description: events.description,
  venue: events.venue,
  doorsAt: events.doorsAt,
  startsAt: events.startsAt,
  endsAt: events.endsAt,
  image: media.url,
  imageAlt: media.alt,
}

export async function getPublicEvents(): Promise<EventItem[]> {
  const rows = await db
    .select(publicEventSelection)
    .from(events)
    .leftJoin(media, eq(events.coverMediaId, media.id))
    .where(and(eq(events.status, 'published'), isNull(events.deletedAt)))
    .orderBy(asc(events.startsAt), asc(events.title))
  return rows.map(toEventItem)
}

export async function getPublicEvent(slug: string): Promise<EventItem | undefined> {
  const [row] = await db
    .select(publicEventSelection)
    .from(events)
    .leftJoin(media, eq(events.coverMediaId, media.id))
    .where(and(eq(events.slug, slug), eq(events.status, 'published'), isNull(events.deletedAt)))
    .limit(1)
  return row ? toEventItem(row) : undefined
}

export async function getPublicStories() {
  return (await requestAdmin<typeof featuredStories>('/public/stories')) ?? featuredStories
}

export async function getPublicAdvertisingPackages(): Promise<AdGroup[]> {
  return (await requestAdmin<AdGroup[]>('/public/advertising-packages')) ?? advertisingPackages
}
