import { randomInt } from 'node:crypto'
import { and, asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { events, ticketCategories } from '@/lib/db/schema'

const ticketCodeAlphabet = 'JC-23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function createTicketCode() {
  const body = Array.from({ length: 8 }, () => ticketCodeAlphabet.charAt(randomInt(ticketCodeAlphabet.length))).join('')
  return `DTV-${body.slice(0, 4)}-${body.slice(4)}`
}

export type TicketCategory = {
  id: string
  name: string
  description: string
  priceKobo: number
  salesStart: Date | null
  salesEnd: Date | null
}

export async function getAvailableTicketCategories(eventSlug: string): Promise<TicketCategory[]> {
  return db
    .select({
      id: ticketCategories.id,
      name: ticketCategories.name,
      description: ticketCategories.description,
      priceKobo: ticketCategories.priceKobo,
      salesStart: ticketCategories.salesStart,
      salesEnd: ticketCategories.salesEnd,
    })
    .from(ticketCategories)
    .innerJoin(events, eq(events.id, ticketCategories.eventId))
    .where(and(eq(events.slug, eventSlug), eq(ticketCategories.available, true)))
    .orderBy(asc(ticketCategories.sortOrder), asc(ticketCategories.name))
}
