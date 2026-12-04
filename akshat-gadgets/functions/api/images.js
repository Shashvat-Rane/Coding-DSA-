import { requireOwner } from '../_shared/owner-auth.js'

const maxImageSize = 5 * 1024 * 1024
const allowedImageTypes = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])

export async function onRequestPost({ request, env }) {
  const authError = await requireOwner(request, env)
  if (authError) return authError

  if (!env.PRODUCT_IMAGES) {
    return Response.json(
      { error: 'Product image storage is not configured.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  let formData
  try {
    formData = await request.formData()
  } catch {
    return Response.json(
      { error: 'Upload a valid image file.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const files = formData.getAll('image')
  const [file] = files
  if (files.length !== 1 || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
    return Response.json(
      { error: 'Upload exactly one image file.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (!allowedImageTypes.has(file.type)) {
    return Response.json(
      { error: 'Choose a JPEG, PNG, WebP, GIF, or AVIF image.' },
      { status: 415, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (file.size === 0) {
    return Response.json(
      { error: 'Choose a non-empty image file.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  if (file.size > maxImageSize) {
    return Response.json(
      { error: 'Each image must be 5 MB or smaller.' },
      { status: 413, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const key = crypto.randomUUID()
  await env.PRODUCT_IMAGES.put(key, await file.arrayBuffer(), {
    httpMetadata: {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000, immutable',
    },
  })

  return Response.json(
    { image: `/api/images/${key}` },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
