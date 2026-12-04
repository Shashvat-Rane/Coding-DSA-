import {
  createOwnerSession,
  isSameOriginRequest,
  ownerSessionCookie,
  ownerSessionDurationSeconds,
} from '../../_shared/owner-auth.js'
import {
  getActiveOwnerLoginAttempts,
  getOwnerLoginClientKey,
  ownerLoginAttemptLimit,
  ownerLoginWindowSeconds,
  recordOwnerLoginFailure,
} from '../../_shared/owner-login-rate-limit.js'

const retryAfterSeconds = (windowStartedAt) => Math.max(
  1,
  windowStartedAt + ownerLoginWindowSeconds - Math.floor(Date.now() / 1000),
)

const tooManyAttemptsResponse = (windowStartedAt) => Response.json(
  { error: 'Too many incorrect attempts. Please wait before trying again.' },
  {
    status: 429,
    headers: {
      'Cache-Control': 'no-store',
      'Retry-After': String(retryAfterSeconds(windowStartedAt)),
    },
  },
)

const equalSecrets = (first, second) => {
  const encoder = new TextEncoder()
  const firstBytes = encoder.encode(first)
  const secondBytes = encoder.encode(second)
  let difference = firstBytes.length ^ secondBytes.length
  const length = Math.max(firstBytes.length, secondBytes.length)

  for (let index = 0; index < length; index += 1) {
    difference |= (firstBytes[index] || 0) ^ (secondBytes[index] || 0)
  }

  return difference === 0
}

export async function onRequestPost({ request, env }) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: 'Request origin is not allowed.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (
    !/^\d{6}$/.test(env.OWNER_ACCESS_CODE || '')
    || !env.OWNER_SESSION_SECRET
    || env.OWNER_SESSION_SECRET.length < 32
  ) {
    return Response.json(
      { error: 'Owner sign-in is not configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (!env.DB) {
    return Response.json(
      { error: 'Owner sign-in rate limiting is not configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const clientKey = await getOwnerLoginClientKey(request, env.OWNER_SESSION_SECRET)
  const activeAttempts = await getActiveOwnerLoginAttempts(env.DB, clientKey)
  if (activeAttempts?.failed_attempts >= ownerLoginAttemptLimit) {
    return tooManyAttemptsResponse(activeAttempts.window_started_at)
  }

  let body
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const invalidCredentials = (
    !body
    || typeof body !== 'object'
    || typeof body.code !== 'string'
    || !/^\d{6}$/.test(body.code)
    || !equalSecrets(body.code, env.OWNER_ACCESS_CODE)
  )

  if (invalidCredentials) {
    const failure = await recordOwnerLoginFailure(env.DB, clientKey)
    if (failure.failed_attempts >= ownerLoginAttemptLimit) {
      return tooManyAttemptsResponse(failure.window_started_at)
    }

    return Response.json(
      { error: 'Wrong code. Please try again.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  await env.DB.prepare(`
    DELETE FROM owner_login_attempts
    WHERE client_key = ?
  `).bind(clientKey).run()

  const session = await createOwnerSession(env.OWNER_SESSION_SECRET)
  return Response.json(
    { authenticated: true },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': ownerSessionCookie(request, session, ownerSessionDurationSeconds),
      },
    },
  )
}
