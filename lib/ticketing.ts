import { randomInt } from 'node:crypto'

const ticketCodeAlphabet = 'JC-23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function createTicketCode() {
  const body = Array.from({ length: 8 }, () => ticketCodeAlphabet.charAt(randomInt(ticketCodeAlphabet.length))).join('')
  return `DTV-${body.slice(0, 4)}-${body.slice(4)}`
}

export const ticketOptions = [
  {
    id: 'early-bird',
    label: 'Early Bird',
    priceNaira: 3000,
    description: 'Admits one person.',
  },
  {
    id: 'table',
    label: 'Table Reservation',
    priceNaira: 50000,
    description: 'One table admits four guests.',
  },
] as const

export type TicketType = (typeof ticketOptions)[number]['id']

export function getTicketOption(ticketType: string) {
  return ticketOptions.find((option) => option.id === ticketType)
}
