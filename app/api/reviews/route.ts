import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rate-limit'
import { db } from '@/lib/db'
import { jeanCarnivalReviews } from '@/lib/db/schema'
import { readJsonBody } from '@/lib/request-body'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const reviews = await db
      .select({
        id: jeanCarnivalReviews.id,
        displayName: jeanCarnivalReviews.displayName,
        rating: jeanCarnivalReviews.rating,
        reviewText: jeanCarnivalReviews.reviewText,
        createdAt: jeanCarnivalReviews.createdAt,
      })
      .from(jeanCarnivalReviews)
      .where(eq(jeanCarnivalReviews.status, 'approved'))
      .orderBy(desc(jeanCarnivalReviews.createdAt))
      .limit(20)

    return NextResponse.json({ reviews }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Reviews are temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  try {
    const rateLimit = await checkRateLimit(request, {
      scope: 'review-submit',
      limit: 5,
      windowMs: 60 * 60 * 1000,
    })
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: 'Too many reviews submitted. Please try again later.' }, {
        status: 429,
        headers: { 'Cache-Control': 'no-store', 'Retry-After': String(rateLimit.retryAfterSeconds) },
      })
    }

    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return NextResponse.json({ error: 'Please send a JSON review.' }, { status: 415 })
    }

    const parsedBody = await readJsonBody(request, 4096)
    if (!parsedBody.ok) {
      return NextResponse.json({ error: 'Please check your review and try again.' }, {
        status: parsedBody.reason === 'too-large' ? 413 : 400,
      })
    }

    const body = parsedBody.value
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Please check your review and try again.' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    if (typeof input.website === 'string' && input.website.trim()) {
      return NextResponse.json({ received: true }, { status: 202 })
    }

    const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : ''
    const reviewText = typeof input.reviewText === 'string' ? input.reviewText.trim() : ''
    const rating = Number(input.rating)

    if (displayName.length < 2 || displayName.length > 100) {
      return NextResponse.json({ error: 'Enter a name between 2 and 100 characters.' }, { status: 400 })
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Choose a rating from 1 to 5.' }, { status: 400 })
    }
    if (reviewText.length < 8 || reviewText.length > 1200) {
      return NextResponse.json({ error: 'Your review must be between 8 and 1,200 characters.' }, { status: 400 })
    }

    await db.insert(jeanCarnivalReviews).values({
      displayName,
      rating,
      reviewText,
      status: 'pending',
    })

    return NextResponse.json({ received: true }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Your review could not be sent right now.' }, { status: 503 })
  }
}
