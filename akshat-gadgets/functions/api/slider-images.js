import { requireOwner } from '../_shared/owner-auth.js'
import {
  errorResponse,
  getProductImageKey,
  hasStoredProductImages,
} from '../_shared/products.js'

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(`
    SELECT id, name, image
    FROM home_slider_images
    ORDER BY position ASC, id ASC
  `).all()

  const images = results.map((row) => ({
    id: String(row.id),
    name: row.name,
    image: row.image,
  }))

  return Response.json(
    { images },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function onRequestPut({ request, env }) {
  const authError = await requireOwner(request, env)
  if (authError) return authError

  if (!env.DB || !env.PRODUCT_IMAGES) {
    return errorResponse('Product database or image storage is not configured.', 503)
  }

  let input
  try {
    input = await request.json()
  } catch {
    return errorResponse('Send slider images as valid JSON.', 400)
  }

  if (!input || typeof input !== 'object' || Array.isArray(input) || !Array.isArray(input.images)) {
    return errorResponse('Send a list of slider images.', 400)
  }
  if (input.images.length === 0) {
    return errorResponse('The Home slider must have at least one image.', 400)
  }

  const images = []
  for (const image of input.images) {
    if (
      !image
      || typeof image.name !== 'string'
      || !image.name.trim()
      || typeof image.image !== 'string'
      || !getProductImageKey(image.image)
    ) {
      return errorResponse('Each slider image needs a name and a valid uploaded image.', 400)
    }

    images.push({ name: image.name.trim(), image: image.image })
  }

  if (!await hasStoredProductImages(images.map((image) => image.image), env.PRODUCT_IMAGES)) {
    return errorResponse('One or more slider images are missing. Upload them again.', 400)
  }

  const statements = [
    env.DB.prepare('DELETE FROM home_slider_images'),
    ...images.map((image, position) => env.DB.prepare(`
      INSERT INTO home_slider_images (name, image, position)
      VALUES (?, ?, ?)
    `).bind(image.name, image.image, position)),
  ]
  await env.DB.batch(statements)

  const { results } = await env.DB.prepare(`
    SELECT id, name, image
    FROM home_slider_images
    ORDER BY position ASC, id ASC
  `).all()

  return Response.json(
    {
      images: results.map((row) => ({
        id: String(row.id),
        name: row.name,
        image: row.image,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
