import { requireOwner } from '../_shared/owner-auth.js'
import {
  errorResponse,
  hasStoredProductImages,
  mapProduct,
  validateProductInput,
} from '../_shared/products.js'

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(`
    SELECT
      id,
      name,
      description,
      price,
      image,
      category,
      images,
      minimum_order_quantity,
      pieces_per_unit
    FROM products
    ORDER BY id ASC
  `).all()

  return Response.json({ products: results.map(mapProduct) })
}

export async function onRequestPost({ request, env }) {
  const authError = await requireOwner(request, env)
  if (authError) return authError

  if (!env.DB || !env.PRODUCT_IMAGES) {
    return errorResponse('Product database or image storage is not configured.', 503)
  }

  let input
  try {
    input = await request.json()
  } catch {
    return errorResponse('Send product details as valid JSON.', 400)
  }

  const validation = validateProductInput(input)
  if (validation.error) return errorResponse(validation.error, 400)

  const { product } = validation
  if (!await hasStoredProductImages(product.images, env.PRODUCT_IMAGES)) {
    return errorResponse('One or more product images are missing. Upload them again.', 400)
  }

  const row = await env.DB.prepare(`
    INSERT INTO products (
      name,
      description,
      price,
      image,
      category,
      images,
      minimum_order_quantity,
      pieces_per_unit
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING
      id,
      name,
      description,
      price,
      image,
      category,
      images,
      minimum_order_quantity,
      pieces_per_unit
  `).bind(
    product.name,
    product.description,
    product.price,
    product.images[0],
    product.category,
    JSON.stringify(product.images),
    product.minimumOrderQuantity,
    product.piecesPerUnit,
  ).first()

  if (!row) return errorResponse('The product could not be created.', 500)

  return Response.json(
    { product: mapProduct(row) },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  )
}
