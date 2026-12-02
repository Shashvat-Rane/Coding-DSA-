import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  getImageUrl,
  selectHomeSliderImages,
  setHomeSliderImages,
} from '../../store/store.js'
import { readImageFiles } from './imageUpload.js'
import './SliderImagesEditor.css'

function SliderImagesEditor() {
  const dispatch = useDispatch()
  const slides = useSelector(selectHomeSliderImages)
  const [editing, setEditing] = useState(false)
  const [draftSlides, setDraftSlides] = useState([])
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const startEditing = () => {
    setDraftSlides(slides.map((slide) => ({ ...slide })))
    setError('')
    setEditing(true)
  }

  const addImages = async (event) => {
    const input = event.currentTarget
    const files = input.files
    if (!files?.length) return

    setIsUploading(true)
    setError('')
    try {
      const uploadedImages = await readImageFiles(files)
      const createdAt = Date.now()
      setDraftSlides((currentSlides) => [
        ...currentSlides,
        ...uploadedImages.map((uploadedImage, index) => ({
          id: `slider-${createdAt}-${index}`,
          name: uploadedImage.fileName.replace(/\.[^.]+$/, ''),
          image: uploadedImage.dataUrl,
        })),
      ])
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      input.value = ''
      setIsUploading(false)
    }
  }

  const removeImage = (slideId) => {
    setDraftSlides((currentSlides) => (
      currentSlides.length > 1
        ? currentSlides.filter((slide) => slide.id !== slideId)
        : currentSlides
    ))
    setError('')
  }

  const saveChanges = (event) => {
    event.preventDefault()
    const updatedSlides = draftSlides.map((slide) => ({
      ...slide,
      image: slide.image.trim(),
    }))

    if (updatedSlides.length === 0) {
      setError('The Home slider must have at least one image.')
      return
    }

    dispatch(setHomeSliderImages(updatedSlides))
    setEditing(false)
    setError('')
  }

  return (
    <section className="owner-section slider-editor" aria-labelledby="owner-slider-title">
      <div className="owner-section-heading">
        <div>
          <h2 id="owner-slider-title">Home slider images</h2>
          <p>Add or remove the images shown in the Home page carousel.</p>
        </div>
        {!editing && (
          <button className="owner-edit-button" type="button" onClick={startEditing}>
            Edit images
          </button>
        )}
      </div>

      {editing ? (
        <form className="owner-form" onSubmit={saveChanges}>
          <div className="owner-slider-edit-grid">
            {draftSlides.map((slide, index) => (
              <div className="owner-slider-edit-item" key={slide.id}>
                <div className="owner-slider-edit-image">
                  <img src={getImageUrl(slide.image, 500, 80)} alt={slide.name} />
                  <button
                    className="owner-image-delete"
                    type="button"
                    aria-label={`Delete slider image ${index + 1}`}
                    title={draftSlides.length === 1 ? 'Keep at least one slider image' : 'Delete image'}
                    disabled={draftSlides.length === 1}
                    onClick={() => removeImage(slide.id)}
                  >
                    ×
                  </button>
                </div>
                <span>Slide {index + 1}: {slide.name}</span>
              </div>
            ))}
          </div>
          <label className="owner-file-upload">
            <span>{isUploading ? 'Adding images…' : 'Add images from device'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={isUploading}
              onChange={addImages}
            />
          </label>
          <p className="owner-form-hint">Choose image files up to 5 MB each. Keep at least one slider image.</p>
          {error && <p className="owner-form-error" role="alert">{error}</p>}
          <div className="owner-form-actions">
            <button className="owner-primary-button" type="submit" disabled={isUploading}>
              Save images
            </button>
            <button
              className="owner-secondary-button"
              type="button"
              disabled={isUploading}
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="owner-slider-preview-grid">
          {slides.map((slide) => (
            <div className="owner-slider-preview" key={slide.id}>
              <img src={getImageUrl(slide.image, 500, 80)} alt={slide.name} />
              <span>{slide.name}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default SliderImagesEditor
