import { createHmac, timingSafeEqual } from 'node:crypto'
import * as QRCode from 'qrcode'
import { getSiteOrigin } from '@/lib/paystack'
import { ticketOptions } from '@/lib/ticketing'

export type IssuedTicket = {
  number: number
  total: number
  ticketType: string
  admission: string
  referenceSuffix: string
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

export async function createIssuedTickets(reference: string, ticketType: string, quantity: number): Promise<IssuedTicket[]> {
  const option = ticketOptions.find((ticket) => ticket.id.replaceAll('-', '_') === ticketType)
  if (!option || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) return []

  return Promise.all(Array.from({ length: quantity }, async (_, index) => {
    const number = index + 1
    const verificationUrl = new URL('/api/tickets/verify', getSiteOrigin())
    verificationUrl.searchParams.set('reference', reference)
    verificationUrl.searchParams.set('ticket', String(number))
    verificationUrl.searchParams.set('signature', signTicket(reference, number))

    return {
      number,
      total: quantity,
      ticketType: option.label,
      admission: option.id === 'table' ? '4 guests' : '1 guest',
      referenceSuffix: reference.slice(-8),
      qrCode: await QRCode.toDataURL(verificationUrl.toString(), {
        errorCorrectionLevel: 'H',
        margin: 1,
        width: 240,
        color: { dark: '#160e0b', light: '#ffffff' },
      }),
    }
  }))
}
