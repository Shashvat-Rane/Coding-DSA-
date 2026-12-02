import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  formatPrice,
  getImageUrl,
  deleteProduct,
  selectProducts,
  updateProduct,
} from '../../store/store.js'
import { readImageFiles } from './imageUpload.js'
import './ProductsEditor.css'

function ProductsEditor() {
  const dispatch = useDispatch()
  const products = useSelector(selectProducts)
  const [editingProductId, setEditingProductId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const startEditing = (product) => {
    setEditingProductId(product.id)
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

    dispatch(updateProduct({
      id: draft.id,
      name: draft.name.trim(),
      category: draft.category.trim(),
      price,
      minimumOrderQuantity,
      piecesPerUnit,
      images,
    }))
    setEditingProductId(null)
    setDraft(null)
    setError('')
  }

  const cancelEditing = () => {
    setEditingProductId(null)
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
      </div>

      <div className="owner-products-list">
        {products.map((product) => (
          <article className="owner-product" key={product.id}>
            {editingProductId === product.id ? (
              <form className="owner-form owner-product-form" onSubmit={saveProduct}>
                <h3>Edit {product.name}</h3>
                <div className="owner-product-fields">
                  <label>
                    Product name
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(event) => updateDraft('name', event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Category
                    <input
                      type="text"
                      value={draft.category}
                      onChange={(event) => updateDraft('category', event.target.value)}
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
                      onChange={(event) => updateDraft('price', event.target.value)}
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
                      onChange={(event) => updateDraft('minimumOrderQuantity', event.target.value)}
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
                      onChange={(event) => updateDraft('piecesPerUnit', event.target.value)}
                      required
                    />
                  </label>
                </div>
                <div className="owner-product-image-grid">
                  {draft.images.map((image, index) => (
                    <div className="owner-product-image-preview" key={`${product.id}-image-${index}`}>
                      <img
                        src={getImageUrl(image, 300, 80)}
                        alt={`${draft.name} image ${index + 1}`}
                      />
                      <button
                        className="owner-image-delete"
                        type="button"
                        aria-label={`Delete ${draft.name} image ${index + 1}`}
                        title={draft.images.length === 1 ? 'Keep at least one product image' : 'Delete image'}
                        disabled={draft.images.length === 1}
                        onClick={() => removeImage(index)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <label className="owner-file-upload">
                  <span>{isUploading ? 'Adding images…' : 'Add product images from device'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isUploading}
                    onChange={addImages}
                  />
                </label>
                <p className="owner-form-hint">Choose image files up to 5 MB each. Keep at least one product image.</p>
                {error && <p className="owner-form-error" role="alert">{error}</p>}
                <div className="owner-form-actions">
                  <button className="owner-primary-button" type="submit" disabled={isUploading}>
                    Save product
                  </button>
                  <button
                    className="owner-secondary-button"
                    type="button"
                    disabled={isUploading}
                    onClick={cancelEditing}
                  >
                    Cancel
                  </button>
                </div>
              </form>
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
