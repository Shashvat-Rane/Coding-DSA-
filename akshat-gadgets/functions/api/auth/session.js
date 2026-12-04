import { hasOwnerSession } from '../../_shared/owner-auth.js'

export async function onRequestGet({ request, env }) {
  return Response.json(
    { authenticated: await hasOwnerSession(request, env) },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
