export const ticketOptions = [
  {
    id: 'early-bird',
    label: 'Early Bird',
    priceNaira: 3000,
    description: 'Admits one person.',
  },
  {
    id: 'gate',
    label: 'At the Gate',
    priceNaira: 5000,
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
