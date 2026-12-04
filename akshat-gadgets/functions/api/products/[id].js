import { requireOwner } from '../../_shared/owner-auth.js'
import {
  errorResponse,
  getProductImageKey,
  hasStoredProductImages,
  mapProduct,
  parseProductImages,
  validateProductInput,
} from '../../_shared/products.js'

export async function onRequestPut({ request, env, params }) {
  const authError = await requireOwner(request, env)
  if (authError) return authError

  if (!env.DB || !env.PRODUCT_IMAGES) {
    return errorResponse('Product database or image storage is not configured.', 503)
  }

  const productId = Number(params.id)
  if (!/^[1-9]\d*$/.test(params.id) || !Number.isSafeInteger(productId)) {
    return errorResponse('Product not found.', 404)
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
    UPDATE products
    SET
      name = ?,
      description = ?,
      price = ?,
      image = ?,
      category = ?,
      images = ?,
      minimum_order_quantity = ?,
      pieces_per_unit = ?
    WHERE id = ?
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
    productId,
  ).first()

  if (!row) return errorResponse('Product not found.', 404)

  return Response.json(
    { product: mapProduct(row) },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function onRequestDelete({ request, env, params }) {
  const authError = await requireOwner(request, env)
  if (authError) return authError

  if (!env.DB || !env.PRODUCT_IMAGES) {
    return errorResponse('Product database or image storage is not configured.', 503)
  }

  const productId = Number(params.id)
  if (!/^[1-9]\d*$/.test(params.id) || !Number.isSafeInteger(productId)) {
    return errorResponse('Product not found.', 404)
  }

  const deletedProduct = await env.DB.prepare(`
    DELETE FROM products
    WHERE id = ?
    RETURNING images, image
  `).bind(productId).first()

  if (!deletedProduct) return errorResponse('Product not found.', 404)

  let warning
  try {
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
    const referencedKeys = new Set([
      ...products.results
        .flatMap((row) => parseProductImages(row.images, row.image))
        .map(getProductImageKey)
        .filter(Boolean),
      ...sliderImages.results.map((row) => getProductImageKey(row.image)).filter(Boolean),
    ])
    const keysToDelete = [...new Set(
      parseProductImages(deletedProduct.images, deletedProduct.image)
        .map(getProductImageKey)
        .filter((key) => key && !referencedKeys.has(key)),
    )]

    if (keysToDelete.length > 0) {
      await env.PRODUCT_IMAGES.delete(keysToDelete)
    }
  } catch (error) {
    console.error('Product was deleted, but R2 image cleanup failed.', error)
    warning = 'Product was deleted, but some images could not be removed from storage.'
  }

  return Response.json(
    { deleted: true, ...(warning ? { warning } : {}) },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
