import { createHmac, timingSafeEqual } from 'node:crypto'
import * as QRCode from 'qrcode'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders, tickets, ticketCategories } from '@/lib/db/schema'
import { getSiteOrigin } from '@/lib/paystack'

export type IssuedTicket = {
  number: number
  total: number
  ticketType: string
  categoryPriceKobo: number
  admission: string
  paymentReference: string
  ticketCode?: string
  qrCode: string
}

function getTicketSigningSecret() {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('Ticket signing is not configured.')
  return secret
}

export function signTicket(reference: string, ticketNumber: number) {
  return createHmac('sha256', getTicketSigningSecret())
    .update(`${reference}:${ticketNumber}`)
    .digest('hex')
}

export function verifyTicketSignature(reference: string, ticketNumber: number, signature: string) {
  if (!/^[a-f\d]{64}$/i.test(signature)) return false

  const expected = Buffer.from(signTicket(reference, ticketNumber), 'hex')
  const received = Buffer.from(signature, 'hex')
  return received.length === expected.length && timingSafeEqual(received, expected)
}

export async function createIssuedTickets(orderId: string, reference: string, quantity: number): Promise<IssuedTicket[]> {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) return []

  const [category] = await db
    .select({
      name: ticketCategories.name,
      priceKobo: ticketCategories.priceKobo,
    })
    .from(jeanCarnivalTicketOrders)
    .innerJoin(ticketCategories, eq(ticketCategories.id, jeanCarnivalTicketOrders.ticketCategoryId))
    .where(eq(jeanCarnivalTicketOrders.id, orderId))
    .limit(1)

  if (!category) return []

  const storedTickets = await db
    .select({
      ticketCode: tickets.ticketCode,
      ticketType: ticketCategories.name,
      holderName: tickets.holderName,
    })
    .from(tickets)
    .innerJoin(ticketCategories, eq(ticketCategories.id, tickets.ticketCategoryId))
    .where(eq(tickets.orderId, orderId))
    .orderBy(asc(tickets.issuedAt), asc(tickets.id))

  if (storedTickets.length > 0) {
    return Promise.all(storedTickets.map(async (ticket, index) => ({
      number: index + 1,
      total: storedTickets.length,
      ticketType: ticket.ticketType,
      categoryPriceKobo: category.priceKobo,
      admission: ticket.ticketType.toLowerCase() === 'table reservation'
        ? ticket.holderName ?? 'Table guest'
        : '1 guest',
      paymentReference: reference,
      ticketCode: ticket.ticketCode,
      qrCode: await QRCode.toDataURL(ticket.ticketCode, {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 240,
        color: { dark: '#160e0b', light: '#ffffff' },
      }),
    })))
  }

  const ticketCount = category.name.toLowerCase() === 'table reservation' ? quantity * 4 : quantity

  return Promise.all(Array.from({ length: ticketCount }, async (_, index) => {
    const number = index + 1
    const verificationUrl = new URL('/api/tickets/verify', getSiteOrigin())
    verificationUrl.searchParams.set('reference', reference)
    verificationUrl.searchParams.set('ticket', String(number))
    verificationUrl.searchParams.set('signature', signTicket(reference, number))

    return {
      number,
      total: ticketCount,
      ticketType: category.name,
      categoryPriceKobo: category.priceKobo,
      admission: category.name.toLowerCase() === 'table reservation' ? `Table guest ${(index % 4) + 1} of 4` : '1 guest',
      paymentReference: reference,
      qrCode: await QRCode.toDataURL(verificationUrl.toString(), {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 240,
        color: { dark: '#160e0b', light: '#ffffff' },
      }),
    }
  }))
}
