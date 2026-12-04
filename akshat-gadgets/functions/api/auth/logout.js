import { isSameOriginRequest, ownerSessionCookie } from '../../_shared/owner-auth.js'

export function onRequestPost({ request }) {
  if (!isSameOriginRequest(request)) {
    return Response.json(
      { error: 'Request origin is not allowed.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return Response.json(
    { authenticated: false },
    {
      headers: {
        'Cache-Control': 'no-store',
        'Set-Cookie': ownerSessionCookie(request, '', 0),
      },
    },
  )
}
