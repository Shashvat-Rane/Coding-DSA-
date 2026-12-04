const imagePathPattern = /^\/api\/images\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i

export const errorResponse = (message, status) => Response.json(
  { error: message },
  { status, headers: { 'Cache-Control': 'no-store' } },
)

export const parseProductImages = (imagesJson, legacyImage) => {
  const parsedImages = JSON.parse(imagesJson || '[]')
  if (!Array.isArray(parsedImages) || parsedImages.some((image) => typeof image !== 'string')) {
    throw new Error('Invalid images data in a product record.')
  }

  if (parsedImages.length > 0) return parsedImages
  return legacyImage ? [legacyImage] : []
}

export const getProductImageKey = (image) => (
  typeof image === 'string' ? image.match(imagePathPattern)?.[1] : null
)

export const mapProduct = (row) => ({
  id: String(row.id),
  name: row.name,
  description: row.description || '',
  price: row.price,
  category: row.category || '',
  minimumOrderQuantity: row.minimum_order_quantity,
  piecesPerUnit: row.pieces_per_unit,
  images: parseProductImages(row.images, row.image),
})

export const validateProductInput = (input) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Send valid product details.' }
  }

  const name = typeof input.name === 'string' ? input.name.trim() : ''
  const category = typeof input.category === 'string' ? input.category.trim() : ''
  const description = input.description === undefined ? '' : input.description
  const { price, minimumOrderQuantity, piecesPerUnit, images } = input

  if (!name || !category || typeof description !== 'string') {
    return { error: 'Product name, category, and description must be valid text.' }
  }
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    return { error: 'Enter a valid product price.' }
  }
  if (!Number.isInteger(minimumOrderQuantity) || minimumOrderQuantity < 1) {
    return { error: 'Minimum order quantity must be a whole number of at least 1.' }
  }
  if (!Number.isInteger(piecesPerUnit) || piecesPerUnit < 1) {
    return { error: 'Pieces per unit must be a whole number of at least 1.' }
  }
  if (
    !Array.isArray(images)
    || images.length === 0
    || images.some((image) => typeof image !== 'string' || !imagePathPattern.test(image))
  ) {
    return { error: 'Upload at least one valid product image before saving.' }
  }

  return {
    product: {
      name,
      description: description.trim(),
      price,
      category,
      minimumOrderQuantity,
      piecesPerUnit,
      images,
    },
  }
}

export const hasStoredProductImages = async (images, bucket) => {
  const keys = images.map(getProductImageKey)
  if (keys.some((key) => !key)) return false
  const storedImages = await Promise.all(keys.map((key) => bucket.head(key)))
  return storedImages.every(Boolean)
}
