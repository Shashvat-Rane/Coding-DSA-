import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  addProduct,
  createProduct,
  deleteProduct,
  deleteProductOnServer,
  formatPrice,
  getImageUrl,
  fetchProducts,
  selectProducts,
  selectProductsError,
  selectProductsStatus,
  updateProduct,
  updateProductOnServer,
} from '../../store/store.js'
import { cleanupUnusedImages, uploadImageFile } from './imageUpload.js'
import './ProductsEditor.css'

function ProductForm({
  title,
  draft,
  onDraftChange,
  onImagesSelected,
  onRemoveImage,
  isUploading,
  isSaving,
  isCleaningImages,
  error,
  onSubmit,
  onCancel,
  submitLabel,
}) {
  return (
    <form className="owner-form owner-product-form" onSubmit={onSubmit}>
      <h3>{title}</h3>
      <div className="owner-product-fields">
        <label>
          Product name
          <input
            type="text"
            value={draft.name}
            disabled={isSaving || isCleaningImages}
            onChange={(event) => onDraftChange('name', event.target.value)}
            required
          />
        </label>
        <label>
          Category
          <input
            type="text"
            value={draft.category}
            disabled={isSaving || isCleaningImages}
            onChange={(event) => onDraftChange('category', event.target.value)}
            required
          />
        </label>
        <label>
          Price per unit (₹)
          <input
            type="number"
            min="0"
            step="1"
            value={draft.price}
            disabled={isSaving || isCleaningImages}
            onChange={(event) => onDraftChange('price', event.target.value)}
            required
          />
        </label>
        <label>
          Minimum order quantity
          <input
            type="number"
            min="1"
            step="1"
            value={draft.minimumOrderQuantity}
            disabled={isSaving || isCleaningImages}
            onChange={(event) => onDraftChange('minimumOrderQuantity', event.target.value)}
            required
          />
        </label>
        <label>
          Pieces per unit
          <input
            type="number"
            min="1"
            step="1"
            value={draft.piecesPerUnit}
            disabled={isSaving || isCleaningImages}
            onChange={(event) => onDraftChange('piecesPerUnit', event.target.value)}
            required
          />
        </label>
      </div>
      {draft.images.length > 0 ? (
        <div className="owner-product-image-grid">
          {draft.images.map((image, index) => (
            <div className="owner-product-image-preview" key={`${draft.id || 'new'}-image-${index}`}>
              <img
                src={getImageUrl(image, 300, 80)}
                alt={`${draft.name || 'Product'} image ${index + 1}`}
              />
              <button
                className="owner-image-delete"
                type="button"
                aria-label={`Delete ${draft.name || 'product'} image ${index + 1}`}
                title={draft.images.length === 1 ? 'Keep at least one product image' : 'Delete image'}
                disabled={isSaving || isCleaningImages || draft.images.length === 1}
                onClick={() => onRemoveImage(index)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="owner-form-hint">Add at least one product image to continue.</p>
      )}
      <label className="owner-file-upload">
        <span>{isUploading ? 'Adding images…' : 'Add product images from device'}</span>
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={isUploading || isSaving || isCleaningImages}
          onChange={onImagesSelected}
        />
      </label>
      <p className="owner-form-hint">Choose image files up to 5 MB each. Keep at least one product image.</p>
      {error && <p className="owner-form-error" role="alert">{error}</p>}
      <div className="owner-form-actions">
        <button className="owner-primary-button" type="submit" disabled={isUploading || isSaving || isCleaningImages}>
          {isSaving ? 'Saving…' : submitLabel}
        </button>
        <button
          className="owner-secondary-button"
          type="button"
          disabled={isUploading || isSaving || isCleaningImages}
          onClick={onCancel}
        >
          {isCleaningImages ? 'Cleaning…' : 'Cancel'}
        </button>
      </div>
    </form>
  )
}

function ProductsEditor() {
  const dispatch = useDispatch()
  const products = useSelector(selectProducts)
  const productsError = useSelector(selectProductsError)
  const productsStatus = useSelector(selectProductsStatus)
  const [editingProductId, setEditingProductId] = useState(null)
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isCleaningImages, setIsCleaningImages] = useState(false)
  const [deletingProductId, setDeletingProductId] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [imageCleanupWarning, setImageCleanupWarning] = useState('')
  const [pendingImageCleanup, setPendingImageCleanup] = useState([])

  const startAddingProduct = () => {
    setEditingProductId(null)
    setIsAddingProduct(true)
    setDraft({
      id: '',
      name: '',
      category: '',
      price: '',
      minimumOrderQuantity: 1,
      piecesPerUnit: 1,
      images: [],
    })
    setError('')
    setPendingImageCleanup([])
    setImageCleanupWarning('')
  }

  const startEditing = (product) => {
    setEditingProductId(product.id)
    setIsAddingProduct(false)
    setDraft({
      ...product,
      images: [...product.images],
    })
    setError('')
    setPendingImageCleanup([])
    setImageCleanupWarning('')
  }

  const updateDraft = (field, value) => {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }))
  }

  const getUnreferencedImages = (images, excludedProductId = null) => {
    const referencedImages = new Set(
      products
        .filter((product) => product.id !== excludedProductId)
        .flatMap((product) => product.images),
    )
    return images.filter((image) => !referencedImages.has(image))
  }

  const addImages = async (event) => {
    const input = event.currentTarget
    const files = input.files
    if (!files?.length) return

    setIsUploading(true)
    setError('')
    try {
      const uploadResults = await Promise.allSettled(
        Array.from(files, uploadImageFile),
      )
      const uploadedImages = uploadResults
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value)
      const failedUpload = uploadResults.find((result) => result.status === 'rejected')

      if (uploadedImages.length > 0) {
        setDraft((currentDraft) => ({
          ...currentDraft,
          images: [...currentDraft.images, ...uploadedImages],
        }))
      }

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

  const removeImage = (indexToRemove) => {
    const removedImage = draft.images[indexToRemove]
    if (!removedImage) return

    setDraft((currentDraft) => ({
      ...currentDraft,
      images: currentDraft.images.length > 1
        ? currentDraft.images.filter((_, index) => index !== indexToRemove)
        : currentDraft.images,
    }))
    setPendingImageCleanup((images) => (
      images.includes(removedImage) ? images : [...images, removedImage]
    ))
    setError('')
  }

  const saveProduct = async (event) => {
    event.preventDefault()
    const images = draft.images.filter(Boolean)
    const price = Number(draft.price)
    const minimumOrderQuantity = Number(draft.minimumOrderQuantity)
    const piecesPerUnit = Number(draft.piecesPerUnit)

    if (!draft.name.trim() || !draft.category.trim() || images.length === 0) {
      setError('Add a product name, category, and at least one product image.')
      return
    }

    if (
      !Number.isFinite(price)
      || price < 0
      || !Number.isInteger(minimumOrderQuantity)
      || minimumOrderQuantity < 1
      || !Number.isInteger(piecesPerUnit)
      || piecesPerUnit < 1
    ) {
      setError('Enter a valid price and whole-number quantities of at least 1.')
      return
    }

    const product = {
      name: draft.name.trim(),
      description: draft.description || '',
      category: draft.category.trim(),
      price,
      minimumOrderQuantity,
      piecesPerUnit,
      images,
    }

    setIsSaving(true)
    setError('')
    setImageCleanupWarning('')
    try {
      const request = isAddingProduct
        ? dispatch(createProduct(product))
        : dispatch(updateProductOnServer({ ...product, id: draft.id }))
      const savedProduct = await request.unwrap()
      dispatch(isAddingProduct ? addProduct(savedProduct) : updateProduct(savedProduct))
      const cleanupImages = getUnreferencedImages(
        pendingImageCleanup,
        isAddingProduct ? null : draft.id,
      )
      const cleanupFailed = await cleanupUnusedImages(cleanupImages)
      if (cleanupFailed) {
        setImageCleanupWarning('Product saved, but some unused images could not be removed from storage.')
      }
      setPendingImageCleanup([])
    } catch (saveError) {
      setError(
        typeof saveError?.message === 'string'
          ? saveError.message
          : `Could not ${isAddingProduct ? 'create' : 'update'} the product. Please try again.`,
      )
      return
    } finally {
      setIsSaving(false)
    }

    setEditingProductId(null)
    setIsAddingProduct(false)
    setDraft(null)
    setError('')
  }

  const cancelEditing = async () => {
    setIsCleaningImages(true)
    setImageCleanupWarning('')
    const cleanupImages = getUnreferencedImages([
      ...pendingImageCleanup,
      ...(draft?.images || []),
    ])
    const cleanupFailed = await cleanupUnusedImages(cleanupImages)
    if (cleanupFailed) {
      setImageCleanupWarning('Draft closed, but some unused images could not be removed from storage.')
    }
    setPendingImageCleanup([])
    setEditingProductId(null)
    setIsAddingProduct(false)
    setDraft(null)
    setError('')
    setIsCleaningImages(false)
  }

  const confirmDeleteProduct = async (product) => {
    const confirmed = window.confirm(`Delete "${product.name}" from the shop?`)
    if (!confirmed) return

    setDeleteError('')
    setDeletingProductId(product.id)
    try {
      const result = await dispatch(deleteProductOnServer(product.id)).unwrap()
      dispatch(deleteProduct(product.id))
      if (result.warning) setDeleteError(result.warning)
    } catch (deleteRequestError) {
      setDeleteError(
        typeof deleteRequestError?.message === 'string'
          ? deleteRequestError.message
          : 'Could not delete the product. Please try again.',
      )
    } finally {
      setDeletingProductId(null)
    }
  }

  return (
    <section className="owner-section products-editor" aria-labelledby="owner-products-title">
      <div className="owner-section-heading">
        <div>
          <h2 id="owner-products-title">Shop products</h2>
          <p>Edit product details displayed in the Shop and Cart.</p>
        </div>
        {!isAddingProduct && editingProductId === null && (
          <button
            className="owner-primary-button"
            type="button"
            disabled={deletingProductId !== null}
            onClick={startAddingProduct}
          >
            Add new product
          </button>
        )}
      </div>

      {deleteError && <p className="owner-form-error" role="alert">{deleteError}</p>}
      {imageCleanupWarning && (
        <p className="owner-form-error" role="alert">{imageCleanupWarning}</p>
      )}

      <div className="owner-products-list">
        {productsStatus === 'loading' && <p>Loading products…</p>}
        {productsStatus === 'failed' && (
          <p className="owner-form-error" role="alert">
            {productsError || 'Failed to load products. Please retry.'}{' '}
            <button type="button" onClick={() => dispatch(fetchProducts())}>Retry</button>
          </p>
        )}
        {productsStatus === 'succeeded' && products.length === 0 && !isAddingProduct && (
          <p>No products have been added yet.</p>
        )}
        {isAddingProduct && draft && (
          <article className="owner-product">
            <ProductForm
              title="Add new product"
              draft={draft}
              onDraftChange={updateDraft}
              onImagesSelected={addImages}
              onRemoveImage={removeImage}
              isUploading={isUploading}
              isSaving={isSaving}
              isCleaningImages={isCleaningImages}
              error={error}
              onSubmit={saveProduct}
              onCancel={cancelEditing}
              submitLabel="Add product"
            />
          </article>
        )}

        {products.map((product) => (
          <article className="owner-product" key={product.id}>
            {editingProductId === product.id && draft ? (
              <ProductForm
                title={`Edit ${product.name}`}
                draft={draft}
                onDraftChange={updateDraft}
                onImagesSelected={addImages}
                onRemoveImage={removeImage}
                isUploading={isUploading}
                isSaving={isSaving}
                isCleaningImages={isCleaningImages}
                error={error}
                onSubmit={saveProduct}
                onCancel={cancelEditing}
                submitLabel="Save"
              />
            ) : (
              <>
                <img
                  className="owner-product-image"
                  src={getImageUrl(product.images[0], 300, 80)}
                  alt=""
                />
                <div className="owner-product-details">
                  <p>{product.category}</p>
                  <h3>{product.name}</h3>
                  <span>{formatPrice(product.price)}/unit · MOQ {product.minimumOrderQuantity} · {product.piecesPerUnit} {product.piecesPerUnit === 1 ? 'piece' : 'pieces'}/unit</span>
                </div>
                <div className="owner-product-actions">
                  <button
                    className="owner-edit-button"
                    type="button"
                    disabled={deletingProductId !== null}
                    onClick={() => startEditing(product)}
                  >
                    Edit
                  </button>
                  <button
                    className="owner-delete-product-button"
                    type="button"
                    disabled={deletingProductId !== null}
                    onClick={() => confirmDeleteProduct(product)}
                  >
                    {deletingProductId === product.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

export default ProductsEditor
