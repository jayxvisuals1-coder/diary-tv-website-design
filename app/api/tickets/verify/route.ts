import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'
import { verifyTicketSignature } from '@/lib/ticket-qr'
import { ticketOptions } from '@/lib/ticketing'

export const runtime = 'nodejs'

function invalidTicket() {
  return NextResponse.json({ valid: false, message: 'Ticket is not valid.' }, {
    status: 404,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const reference = url.searchParams.get('reference') ?? ''
  const ticketNumber = Number(url.searchParams.get('ticket'))
  const signature = url.searchParams.get('signature') ?? ''

  if (!/^JC-[a-f\d]{32}$/i.test(reference) || !Number.isInteger(ticketNumber) || ticketNumber < 1) {
    return invalidTicket()
  }

  try {
    if (!verifyTicketSignature(reference, ticketNumber, signature)) return invalidTicket()

    const [order] = await db
      .select({ status: jeanCarnivalTicketOrders.status, quantity: jeanCarnivalTicketOrders.quantity, ticketType: jeanCarnivalTicketOrders.ticketType })
      .from(jeanCarnivalTicketOrders)
      .where(and(
        eq(jeanCarnivalTicketOrders.reference, reference),
        eq(jeanCarnivalTicketOrders.status, 'paid'),
      ))
      .limit(1)

    if (!order || ticketNumber > order.quantity) return invalidTicket()

    const ticketType = ticketOptions.find((ticket) => ticket.id.replaceAll('-', '_') === order.ticketType)?.label ?? 'Ticket'
    return NextResponse.json({ valid: true, event: 'Jean Carnival', ticketType, ticketNumber, quantity: order.quantity }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch {
    return NextResponse.json({ valid: false, message: 'Ticket verification is temporarily unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
