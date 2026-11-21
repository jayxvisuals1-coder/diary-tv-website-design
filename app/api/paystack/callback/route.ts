import { NextResponse } from 'next/server'
import { getSiteOrigin, verifyPaystackTransaction } from '@/lib/paystack'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const reference = requestUrl.searchParams.get('reference') ?? requestUrl.searchParams.get('trxref') ?? ''
  const safeReference = /^[A-Za-z0-9-]{1,120}$/.test(reference) ? reference : ''
  const status = safeReference ? await verifyPaystackTransaction(safeReference) : 'failed'
  const destination = new URL('/checkout/confirmation', getSiteOrigin())

  if (safeReference) destination.searchParams.set('reference', safeReference)
  destination.searchParams.set('status', status)

  return NextResponse.redirect(destination, 303)
}
