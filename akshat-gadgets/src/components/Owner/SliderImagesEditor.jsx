import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchSliderImages,
  getImageUrl,
  saveSliderImages,
  selectHomeSliderImages,
  selectSliderImagesError,
  selectSliderImagesStatus,
  setHomeSliderImages,
} from '../../store/store.js'
import { cleanupUnusedImages, uploadImageFile } from './imageUpload.js'
import './SliderImagesEditor.css'

function SliderImagesEditor() {
  const dispatch = useDispatch()
  const slides = useSelector(selectHomeSliderImages)
  const status = useSelector(selectSliderImagesStatus)
  const loadError = useSelector(selectSliderImagesError)
  const [editing, setEditing] = useState(false)
  const [draftSlides, setDraftSlides] = useState([])
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isCleaningImages, setIsCleaningImages] = useState(false)
  const [pendingImageCleanup, setPendingImageCleanup] = useState([])
  const [cleanupWarning, setCleanupWarning] = useState('')

  const startEditing = () => {
    setDraftSlides(slides.map((slide) => ({ ...slide })))
    setError('')
    setCleanupWarning('')
    setPendingImageCleanup([])
    setEditing(true)
  }

  const addImages = async (event) => {
    const input = event.currentTarget
    const files = input.files
    if (!files?.length) return

    setIsUploading(true)
    setError('')
    try {
      const uploadResults = await Promise.allSettled(
        Array.from(files, async (file) => ({
          name: file.name.replace(/\.[^.]+$/, ''),
          image: await uploadImageFile(file),
        })),
      )
      const uploadedImages = uploadResults
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value)
      const failedUpload = uploadResults.find((result) => result.status === 'rejected')
      const createdAt = Date.now()

      setDraftSlides((currentSlides) => [
        ...currentSlides,
        ...uploadedImages.map((uploadedImage, index) => ({
          id: `slider-${createdAt}-${index}`,
          ...uploadedImage,
        })),
      ])

      if (failedUpload) {
        setError(
          failedUpload.reason instanceof Error
            ? failedUpload.reason.message
            : 'Some images could not be uploaded. Please try again.',
        )
      }
    } finally {
      input.value = ''
      setIsUploading(false)
    }
  }

  const removeImage = (slideId) => {
    const removedImage = draftSlides.find((slide) => slide.id === slideId)?.image
    if (!removedImage) return

    setDraftSlides((currentSlides) => (
      currentSlides.length > 1
        ? currentSlides.filter((slide) => slide.id !== slideId)
        : currentSlides
    ))
    setPendingImageCleanup((images) => (
      images.includes(removedImage) ? images : [...images, removedImage]
    ))
    setError('')
  }

  const saveChanges = async (event) => {
    event.preventDefault()
    const updatedSlides = draftSlides.map((slide) => ({
      ...slide,
      name: slide.name.trim(),
      image: slide.image.trim(),
    }))

    if (updatedSlides.length === 0) {
      setError('The Home slider must have at least one image.')
      return
    }

    if (updatedSlides.some((slide) => !slide.name || !slide.image)) {
      setError('Each slider image needs a name and an uploaded image.')
      return
    }

    setIsSaving(true)
    setError('')
    setCleanupWarning('')
    try {
      const savedSlides = await dispatch(saveSliderImages(
        updatedSlides.map(({ name, image }) => ({ name, image })),
      )).unwrap()
      dispatch(setHomeSliderImages(savedSlides))
      const cleanupFailed = await cleanupUnusedImages(pendingImageCleanup)
      if (cleanupFailed) {
        setCleanupWarning('Slider saved, but some unused images could not be removed from storage.')
      }
      setPendingImageCleanup([])
      setEditing(false)
    } catch (saveError) {
      setError(
        typeof saveError?.message === 'string'
          ? saveError.message
          : 'Could not save slider images. Please try again.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const cancelEditing = async () => {
    setIsCleaningImages(true)
    setCleanupWarning('')
    const savedImageUrls = new Set(slides.map((slide) => slide.image))
    const cleanupCandidates = [
      ...pendingImageCleanup,
      ...draftSlides.map((slide) => slide.image),
    ].filter((image) => !savedImageUrls.has(image))
    const cleanupFailed = await cleanupUnusedImages(cleanupCandidates)
    if (cleanupFailed) {
      setCleanupWarning('Draft closed, but some unused images could not be removed from storage.')
    }
    setPendingImageCleanup([])
    setDraftSlides([])
    setEditing(false)
    setError('')
    setIsCleaningImages(false)
  }

  return (
    <section className="owner-section slider-editor" aria-labelledby="owner-slider-title">
      <div className="owner-section-heading">
        <div>
          <h2 id="owner-slider-title">Home slider images</h2>
          <p>Add or remove the images shown in the Home page carousel.</p>
        </div>
        {!editing && (
          <button
            className="owner-edit-button"
            type="button"
            disabled={status !== 'succeeded'}
            onClick={startEditing}
          >
            Edit
          </button>
        )}
      </div>

      {status === 'loading' && <p>Loading slider images…</p>}
      {status === 'failed' && (
        <p className="owner-form-error" role="alert">
          {loadError || 'Failed to load slider images. Please retry.'}{' '}
          <button type="button" onClick={() => dispatch(fetchSliderImages())}>Retry</button>
        </p>
      )}
      {cleanupWarning && <p className="owner-form-error" role="alert">{cleanupWarning}</p>}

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
                    disabled={isSaving || isCleaningImages || draftSlides.length === 1}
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
              disabled={isUploading || isSaving || isCleaningImages}
              onChange={addImages}
            />
          </label>
          <p className="owner-form-hint">Choose image files up to 5 MB each. Keep at least one slider image.</p>
          {error && <p className="owner-form-error" role="alert">{error}</p>}
          <div className="owner-form-actions">
            <button
              className="owner-primary-button"
              type="submit"
              disabled={isUploading || isSaving || isCleaningImages}
            >
              {isSaving ? 'Saving…' : 'Save images'}
            </button>
            <button
              className="owner-secondary-button"
              type="button"
              disabled={isUploading || isSaving || isCleaningImages}
              onClick={cancelEditing}
            >
              {isCleaningImages ? 'Cleaning…' : 'Cancel'}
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
