import { timingSafeEqual } from 'node:crypto'

export function isAuthorizedAdminRequest(request: Request) {
  const expectedToken = process.env.DIARY_TV_ADMIN_API_TOKEN
  if (!expectedToken) return 'unconfigured' as const

  const authorization = request.headers.get('authorization') ?? ''
  const providedToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''
  const expected = Buffer.from(expectedToken)
  const provided = Buffer.from(providedToken)

  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return 'unauthorized' as const
  }

  return 'authorized' as const
}
