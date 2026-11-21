import { advertisingPackages, events, featuredStories, type AdGroup, type EventItem } from './content'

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

export async function getPublicEvents(): Promise<EventItem[]> {
  return (await requestAdmin<EventItem[]>('/public/events')) ?? events
}

export async function getPublicEvent(slug: string): Promise<EventItem | undefined> {
  const event = await requestAdmin<EventItem>(`/public/events/${encodeURIComponent(slug)}`)
  return event ?? events.find((item) => item.slug === slug)
}

export async function getPublicStories() {
  return (await requestAdmin<typeof featuredStories>('/public/stories')) ?? featuredStories
}

export async function getPublicAdvertisingPackages(): Promise<AdGroup[]> {
  return (await requestAdmin<AdGroup[]>('/public/advertising-packages')) ?? advertisingPackages
}
