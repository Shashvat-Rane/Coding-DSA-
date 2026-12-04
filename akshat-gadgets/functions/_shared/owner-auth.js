const cookieName = 'ag_owner_session'
export const ownerSessionDurationSeconds = 3 * 60 * 60

const encodeBase64Url = (bytes) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

const decodeBase64Url = (value) => {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

const getSigningKey = (secret) => crypto.subtle.importKey(
  'raw',
  new TextEncoder().encode(secret),
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign', 'verify'],
)

const getCookie = (request) => {
  const cookie = request.headers.get('Cookie')
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
  return cookie?.slice(cookieName.length + 1)
}

export const isSameOriginRequest = (request) => {
  const origin = request.headers.get('Origin')
  if (!origin) return false

  try {
    return new URL(origin).origin === new URL(request.url).origin
  } catch {
    return false
  }
}

export const createOwnerSession = async (secret) => {
  const issuedAt = Math.floor(Date.now() / 1000)
  const payload = encodeBase64Url(
    new TextEncoder().encode(JSON.stringify({
      iat: issuedAt,
      exp: issuedAt + ownerSessionDurationSeconds,
    })),
  )
  const signature = await crypto.subtle.sign(
    'HMAC',
    await getSigningKey(secret),
    new TextEncoder().encode(payload),
  )

  return `${payload}.${encodeBase64Url(new Uint8Array(signature))}`
}

export const hasOwnerSession = async (request, env) => {
  const secret = env.OWNER_SESSION_SECRET
  const token = getCookie(request)
  if (!secret || secret.length < 32 || !token) return false

  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra !== undefined) return false

  try {
    const validSignature = await crypto.subtle.verify(
      'HMAC',
      await getSigningKey(secret),
      decodeBase64Url(signature),
      new TextEncoder().encode(payload),
    )
    if (!validSignature) return false

    const session = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload)))
    const now = Math.floor(Date.now() / 1000)
    return Number.isInteger(session.iat)
      && Number.isInteger(session.exp)
      && session.iat <= now
      && session.exp === session.iat + ownerSessionDurationSeconds
      && session.exp > now
  } catch {
    return false
  }
}

export const requireOwner = async (request, env) => {
  if (!env.OWNER_SESSION_SECRET || env.OWNER_SESSION_SECRET.length < 32) {
    return Response.json(
      { error: 'Owner session is not configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: 'Request origin is not allowed.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  if (!await hasOwnerSession(request, env)) {
    return Response.json(
      { error: 'Owner sign-in is required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return null
}

export const ownerSessionCookie = (request, value, maxAge) => {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''
  return `${cookieName}=${value}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${maxAge}${secure}`
}
