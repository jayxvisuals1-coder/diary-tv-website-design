import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { isAuthorizedAdminRequest } from '@/lib/admin-api'
import { db } from '@/lib/db'
import { jeanCarnivalReviews } from '@/lib/db/schema'

export const runtime = 'nodejs'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = isAuthorizedAdminRequest(request)
  if (authorization === 'unconfigured') {
    return NextResponse.json({ error: 'Admin API is not configured.' }, { status: 503 })
  }
  if (authorization !== 'authorized') {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  const { id } = await params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Invalid review ID.' }, { status: 400 })
  }

  try {
    const body: unknown = await request.json()
    const status = body && typeof body === 'object' ? (body as Record<string, unknown>).status : undefined
    if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
      return NextResponse.json({ error: 'Status must be pending, approved, or rejected.' }, { status: 400 })
    }

    const [review] = await db
      .update(jeanCarnivalReviews)
      .set({ status, moderatedAt: status === 'pending' ? null : new Date() })
      .where(eq(jeanCarnivalReviews.id, id))
      .returning({ id: jeanCarnivalReviews.id, status: jeanCarnivalReviews.status })

    if (!review) return NextResponse.json({ error: 'Review not found.' }, { status: 404 })
    return NextResponse.json({ review }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Review could not be updated.' }, { status: 503 })
  }
}
