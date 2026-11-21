import { createHmac } from 'node:crypto'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { ticketPaymentLookupRateLimits } from '@/lib/db/schema'

type RateLimitOptions = {
  scope: string
  limit: number
  windowMs: number
}

export async function checkRateLimit(request: Request, { scope, limit, windowMs }: RateLimitOptions) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('Rate limiting is not configured.')

  const clientAddress = request.headers.get('x-real-ip')?.trim()
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown-client'
  const keyHash = createHmac('sha256', secret).update(`${scope}:${clientAddress}`).digest('hex')
  const now = Date.now()
  const windowStartedAt = new Date(Math.floor(now / windowMs) * windowMs)
  const [result] = await db
    .insert(ticketPaymentLookupRateLimits)
    .values({ keyHash, windowStartedAt, attemptCount: 1, updatedAt: new Date(now) })
    .onConflictDoUpdate({
      target: ticketPaymentLookupRateLimits.keyHash,
      set: {
        windowStartedAt: sql`case when ${ticketPaymentLookupRateLimits.windowStartedAt} < ${windowStartedAt} then ${windowStartedAt} else ${ticketPaymentLookupRateLimits.windowStartedAt} end`,
        attemptCount: sql`case when ${ticketPaymentLookupRateLimits.windowStartedAt} < ${windowStartedAt} then 1 else least(${ticketPaymentLookupRateLimits.attemptCount} + 1, ${limit + 1}) end`,
        updatedAt: new Date(now),
      },
    })
    .returning({ attemptCount: ticketPaymentLookupRateLimits.attemptCount })

  if (!result) throw new Error('Rate limit could not be checked.')

  return {
    allowed: result.attemptCount <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((windowStartedAt.getTime() + windowMs - now) / 1000)),
  }
}
