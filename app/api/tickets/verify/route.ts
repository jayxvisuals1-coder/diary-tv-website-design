import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders, tickets, ticketCategories } from '@/lib/db/schema'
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
  const ticketCode = url.searchParams.get('ticket_code') ?? ''
  const reference = url.searchParams.get('reference') ?? ''
  const ticketNumber = Number(url.searchParams.get('ticket'))
  const signature = url.searchParams.get('signature') ?? ''

  try {
    if (ticketCode) {
      if (!/^DTV-[-JC23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[-JC23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/.test(ticketCode)) {
        return invalidTicket()
      }

      const [storedTicket] = await db
        .select({
          ticketCode: tickets.ticketCode,
          ticketStatus: tickets.status,
          categoryName: ticketCategories.name,
          orderStatus: jeanCarnivalTicketOrders.status,
        })
        .from(tickets)
        .innerJoin(ticketCategories, eq(ticketCategories.id, tickets.ticketCategoryId))
        .innerJoin(jeanCarnivalTicketOrders, eq(jeanCarnivalTicketOrders.id, tickets.orderId))
        .where(eq(tickets.ticketCode, ticketCode))
        .limit(1)

      if (!storedTicket || storedTicket.ticketStatus !== 'valid' || storedTicket.orderStatus !== 'paid') {
        return invalidTicket()
      }

      return NextResponse.json({
        valid: true,
        event: 'Jean Carnival',
        ticketType: storedTicket.categoryName,
        ticketCode: storedTicket.ticketCode,
      }, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (!/^JC-[a-f\d]{32}$/i.test(reference) || !Number.isInteger(ticketNumber) || ticketNumber < 1) {
      return invalidTicket()
    }

    if (!verifyTicketSignature(reference, ticketNumber, signature)) return invalidTicket()

    const [order] = await db
      .select({ status: jeanCarnivalTicketOrders.status, quantity: jeanCarnivalTicketOrders.quantity, ticketType: jeanCarnivalTicketOrders.ticketType })
      .from(jeanCarnivalTicketOrders)
      .where(and(
        eq(jeanCarnivalTicketOrders.reference, reference),
        eq(jeanCarnivalTicketOrders.status, 'paid'),
      ))
      .limit(1)

    if (!order) return invalidTicket()

    const option = ticketOptions.find((ticket) => ticket.id.replaceAll('-', '_') === order.ticketType)
    const ticketCount = order.quantity * (option?.id === 'table' ? 4 : 1)
    if (!option || ticketNumber > ticketCount) return invalidTicket()

    return NextResponse.json({ valid: true, event: 'Jean Carnival', ticketType: option.label, ticketNumber, quantity: ticketCount }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch {
    return NextResponse.json({ valid: false, message: 'Ticket verification is temporarily unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
