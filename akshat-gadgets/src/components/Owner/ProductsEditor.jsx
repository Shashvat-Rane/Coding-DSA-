import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  addProduct,
  deleteProduct,
  formatPrice,
  getImageUrl,
  selectProducts,
  updateProduct,
} from '../../store/store.js'
import { readImageFiles } from './imageUpload.js'
import './ProductsEditor.css'

const createProductId = () => {
  const uniqueId = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `product-${uniqueId}`
}

function ProductForm({
  title,
  draft,
  onDraftChange,
  onImagesSelected,
  onRemoveImage,
  isUploading,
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
            onChange={(event) => onDraftChange('name', event.target.value)}
            required
          />
        </label>
        <label>
          Category
          <input
            type="text"
            value={draft.category}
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
                disabled={draft.images.length === 1}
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
          disabled={isUploading}
          onChange={onImagesSelected}
        />
      </label>
      <p className="owner-form-hint">Choose image files up to 5 MB each. Keep at least one product image.</p>
      {error && <p className="owner-form-error" role="alert">{error}</p>}
      <div className="owner-form-actions">
        <button className="owner-primary-button" type="submit" disabled={isUploading}>
          {submitLabel}
        </button>
        <button
          className="owner-secondary-button"
          type="button"
          disabled={isUploading}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function ProductsEditor() {
  const dispatch = useDispatch()
  const products = useSelector(selectProducts)
  const [editingProductId, setEditingProductId] = useState(null)
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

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
  }

  const startEditing = (product) => {
    setEditingProductId(product.id)
    setIsAddingProduct(false)
    setDraft({
      ...product,
      images: [...product.images],
    })
    setError('')
  }

  const updateDraft = (field, value) => {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }))
  }

  const addImages = async (event) => {
    const input = event.currentTarget
    const files = input.files
    if (!files?.length) return

    setIsUploading(true)
    setError('')
    try {
      const uploadedImages = await readImageFiles(files)
      setDraft((currentDraft) => ({
        ...currentDraft,
        images: [...currentDraft.images, ...uploadedImages.map((image) => image.dataUrl)],
      }))
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      input.value = ''
      setIsUploading(false)
    }
  }

  const removeImage = (indexToRemove) => {
    setDraft((currentDraft) => ({
      ...currentDraft,
      images: currentDraft.images.length > 1
        ? currentDraft.images.filter((_, index) => index !== indexToRemove)
        : currentDraft.images,
    }))
    setError('')
  }

  const saveProduct = (event) => {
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
      id: isAddingProduct ? createProductId() : draft.id,
      name: draft.name.trim(),
      category: draft.category.trim(),
      price,
      minimumOrderQuantity,
      piecesPerUnit,
      images,
    }

    dispatch(isAddingProduct ? addProduct(product) : updateProduct(product))
    setEditingProductId(null)
    setIsAddingProduct(false)
    setDraft(null)
    setError('')
  }

  const cancelEditing = () => {
    setEditingProductId(null)
    setIsAddingProduct(false)
    setDraft(null)
    setError('')
  }

  const confirmDeleteProduct = (product) => {
    const confirmed = window.confirm(`Delete "${product.name}" from the shop?`)
    if (confirmed) dispatch(deleteProduct(product.id))
  }

  return (
    <section className="owner-section products-editor" aria-labelledby="owner-products-title">
      <div className="owner-section-heading">
        <div>
          <h2 id="owner-products-title">Shop products</h2>
          <p>Edit product details displayed in the Shop and Cart.</p>
        </div>
        {!isAddingProduct && editingProductId === null && (
          <button className="owner-primary-button" type="button" onClick={startAddingProduct}>
            Add new product
          </button>
        )}
      </div>

      <div className="owner-products-list">
        {isAddingProduct && draft && (
          <article className="owner-product">
            <ProductForm
              title="Add new product"
              draft={draft}
              onDraftChange={updateDraft}
              onImagesSelected={addImages}
              onRemoveImage={removeImage}
              isUploading={isUploading}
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
                    onClick={() => startEditing(product)}
                  >
                    Edit
                  </button>
                  <button
                    className="owner-delete-product-button"
                    type="button"
                    onClick={() => confirmDeleteProduct(product)}
                  >
                    Delete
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
