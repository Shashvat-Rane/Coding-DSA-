const maxImageSize = 5 * 1024 * 1024

export async function readImageFiles(files) {
  const selectedFiles = Array.from(files)

  if (selectedFiles.some((file) => !file.type.startsWith('image/'))) {
    throw new Error('Choose image files only.')
  }

  if (selectedFiles.some((file) => file.size > maxImageSize)) {
    throw new Error('Each image must be 5 MB or smaller.')
  }

  return Promise.all(selectedFiles.map((file) => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error(`Could not read ${file.name}. Please try another image.`))
        return
      }

      resolve({
        fileName: file.name,
        dataUrl: reader.result,
      })
    }
    reader.onerror = () => reject(new Error(`Could not read ${file.name}. Please try again.`))
    reader.readAsDataURL(file)
  })))
}
