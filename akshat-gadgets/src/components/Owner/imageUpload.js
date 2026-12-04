const maxImageSize = 5 * 1024 * 1024
const allowedImageTypes = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
])
const imagePathPattern = /^\/api\/images\/([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i

export async function uploadImageFile(file) {
  if (!allowedImageTypes.has(file.type)) {
    throw new Error('Choose a JPEG, PNG, WebP, GIF, or AVIF image.')
  }

  if (file.size === 0 || file.size > maxImageSize) {
    throw new Error('Each image must be larger than 0 bytes and no larger than 5 MB.')
  }

  const formData = new FormData()
  formData.append('image', file)

  let response
  try {
    response = await fetch('/api/images', {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error('Could not reach image storage. Check your connection and try again.')
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('Image storage returned an invalid response.')
  }

  if (!result || typeof result !== 'object') {
    throw new Error('Image storage returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(typeof result.error === 'string' ? result.error : 'Could not upload image.')
  }

  if (typeof result.image !== 'string') {
    throw new Error('Image storage did not return an image URL.')
  }

  return result.image
}

export async function deleteUnusedImage(image) {
  const key = typeof image === 'string' ? image.match(imagePathPattern)?.[1] : null
  if (!key) return false

  let response
  try {
    response = await fetch(`/api/images/${key}`, { method: 'DELETE' })
  } catch {
    throw new Error('Could not reach image storage to clean up an unused image.')
  }

  if (response.status === 404 || response.status === 409) return false

  let result
  try {
    result = await response.json()
  } catch {
    throw new Error('Image storage returned an invalid cleanup response.')
  }

  if (!response.ok) {
    throw new Error(result?.error || `Could not remove image (${response.status}).`)
  }
  if (result?.deleted !== true) {
    throw new Error('Image storage did not confirm image cleanup.')
  }

  return true
}

export async function cleanupUnusedImages(images) {
  const results = await Promise.allSettled(
    [...new Set(images)].map(deleteUnusedImage),
  )
  return results.some((result) => result.status === 'rejected')
}
