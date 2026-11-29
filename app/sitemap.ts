import type { MetadataRoute } from 'next'
import { getPublicEvents } from '@/lib/api'
import { siteUrl } from '@/lib/metadata'

const staticPaths = ['/', '/events', '/about', '/advertise', '/contact', '/articles', '/track', '/privacy', '/terms', '/refund']

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await getPublicEvents()
  return [
    ...staticPaths.map((path) => ({ url: new URL(path, siteUrl).toString(), changeFrequency: 'weekly' as const })),
    ...events.map((event) => ({
      url: new URL(`/events/${event.slug}`, siteUrl).toString(),
      lastModified: event.startsAt ?? undefined,
      changeFrequency: 'weekly' as const,
    })),
  ]
}
