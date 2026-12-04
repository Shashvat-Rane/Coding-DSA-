import { requireOwner } from '../../_shared/owner-auth.js'
import {
  errorResponse,
  getProductImageKey,
  parseProductImages,
} from '../../_shared/products.js'

export async function onRequestGet({ params, env }) {
  if (!env.PRODUCT_IMAGES) {
    return new Response('Product image storage is not configured.', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(params.key)) {
    return new Response('Not found.', { status: 404 })
  }

  const image = await env.PRODUCT_IMAGES.get(params.key)
  if (!image) return new Response('Not found.', { status: 404 })

  return new Response(image.body, {
    headers: {
      'Cache-Control': image.httpMetadata?.cacheControl || 'public, max-age=31536000, immutable',
      'Content-Type': image.httpMetadata?.contentType || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function onRequestDelete({ request, params, env }) {
  const authError = await requireOwner(request, env)
  if (authError) return authError

  if (!env.DB || !env.PRODUCT_IMAGES) {
    return errorResponse('Product database or image storage is not configured.', 503)
  }

  const imagePath = `/api/images/${params.key}`
  const key = getProductImageKey(imagePath)
  if (!key) return errorResponse('Image not found.', 404)

  const image = await env.PRODUCT_IMAGES.head(key)
  if (!image) return errorResponse('Image not found.', 404)

  const [products, sliderImages] = await Promise.all([
    env.DB.prepare(`
      SELECT images, image
      FROM products
    `).all(),
    env.DB.prepare(`
      SELECT image
      FROM home_slider_images
    `).all(),
  ])
  const isUsedByProduct = products.results.some((row) => (
    parseProductImages(row.images, row.image).includes(imagePath)
  ))
  const isUsedBySlider = sliderImages.results.some((row) => row.image === imagePath)
  if (isUsedByProduct || isUsedBySlider) {
    return errorResponse('This image is still used by a product or slider.', 409)
  }

  await env.PRODUCT_IMAGES.delete(key)

  return Response.json(
    { deleted: true },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
