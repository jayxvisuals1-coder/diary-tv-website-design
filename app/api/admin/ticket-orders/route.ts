import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { isAuthorizedAdminRequest } from '@/lib/admin-api'
import { db } from '@/lib/db'
import { jeanCarnivalTicketOrders } from '@/lib/db/schema'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const authorization = isAuthorizedAdminRequest(request)
  if (authorization === 'unconfigured') {
    return NextResponse.json({ error: 'Admin API is not configured.' }, { status: 503 })
  }
  if (authorization !== 'authorized') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const url = new URL(request.url)
  const status = url.searchParams.get('status')
  const limit = Number(url.searchParams.get('limit') ?? 50)
  if ((status && !['pending', 'paid', 'failed', 'expired', 'paid_needs_refund', 'refunded'].includes(status)) || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return NextResponse.json({ error: 'Invalid order filter.' }, { status: 400 })
  }

  try {
    const columns = {
      id: jeanCarnivalTicketOrders.id,
      reference: jeanCarnivalTicketOrders.reference,
      fullName: jeanCarnivalTicketOrders.fullName,
      email: jeanCarnivalTicketOrders.email,
      phone: jeanCarnivalTicketOrders.phone,
      ticketType: jeanCarnivalTicketOrders.ticketType,
      quantity: jeanCarnivalTicketOrders.quantity,
      amountKobo: jeanCarnivalTicketOrders.amountKobo,
      currency: jeanCarnivalTicketOrders.currency,
      status: jeanCarnivalTicketOrders.status,
      createdAt: jeanCarnivalTicketOrders.createdAt,
      paidAt: jeanCarnivalTicketOrders.paidAt,
    }
    const orders = await db
      .select(columns)
      .from(jeanCarnivalTicketOrders)
      .where(status ? eq(jeanCarnivalTicketOrders.status, status) : undefined)
      .orderBy(desc(jeanCarnivalTicketOrders.createdAt))
      .limit(limit)

    return NextResponse.json({ orders }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Ticket orders are temporarily unavailable.' }, { status: 503 })
  }
}
