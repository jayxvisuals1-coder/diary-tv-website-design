import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { isAuthorizedAdminRequest } from '@/lib/admin-api'
import { db } from '@/lib/db'
import { jeanCarnivalReviews } from '@/lib/db/schema'

export const runtime = 'nodejs'

function authorizationError(request: Request) {
  const result = isAuthorizedAdminRequest(request)
  if (result === 'authorized') return null
  if (result === 'unconfigured') {
    return NextResponse.json({ error: 'Admin API is not configured.' }, { status: 503 })
  }
  return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
}

export async function GET(request: Request) {
  const error = authorizationError(request)
  if (error) return error

  const url = new URL(request.url)
  const status = url.searchParams.get('status') ?? 'pending'
  const limit = Number(url.searchParams.get('limit') ?? 50)
  if (!['pending', 'approved', 'rejected'].includes(status) || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return NextResponse.json({ error: 'Invalid review filter.' }, { status: 400 })
  }

  try {
    const reviews = await db
      .select({
        id: jeanCarnivalReviews.id,
        displayName: jeanCarnivalReviews.displayName,
        rating: jeanCarnivalReviews.rating,
        reviewText: jeanCarnivalReviews.reviewText,
        status: jeanCarnivalReviews.status,
        createdAt: jeanCarnivalReviews.createdAt,
      })
      .from(jeanCarnivalReviews)
      .where(eq(jeanCarnivalReviews.status, status))
      .orderBy(desc(jeanCarnivalReviews.createdAt))
      .limit(limit)

    return NextResponse.json({ reviews }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Reviews are temporarily unavailable.' }, { status: 503 })
  }
}
