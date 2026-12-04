import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ProductCard from './ProductCard.jsx'
import './ShopPage.css'
import {
  fetchProducts,
  formatPrice,
  selectProducts,
  selectProductsError,
  selectProductsStatus,
} from '../../store/store.js'

function ShopPage() {
  const dispatch = useDispatch()
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [priceSort, setPriceSort] = useState('')
  const products = useSelector(selectProducts)
  const productsStatus = useSelector(selectProductsStatus)
  const productsError = useSelector(selectProductsError)
  const categories = [...new Set(products.map((product) => product.category))]
  const normalizedSearch = search.trim().toLowerCase()
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch = `${product.name} ${product.category}`
        .toLowerCase()
        .includes(normalizedSearch)
      const matchesCategory = selectedCategory === 'all'
        || product.category === selectedCategory
      return matchesSearch && matchesCategory
    })
    .sort((first, second) => {
      if (priceSort === 'low-to-high') return first.price - second.price
      if (priceSort === 'high-to-low') return second.price - first.price
      return 0
    })

  return (
    <main id="shop" className="shop-page">
      <section className="shop-intro" aria-labelledby="shop-title">
        <p className="shop-eyebrow">THE AKSHAT GADGETS COLLECTION</p>
        <h1 id="shop-title">Find your next favorite.</h1>
      </section>

      <section className="shop-products" aria-label="Products">
        <div className="shop-products-heading">
          <h2>Our products</h2>
        </div>
        <div className="shop-filters">
          <label className="shop-search">
            <span className="shop-filter-label">Search</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or category"
            />
          </label>
          <label className="shop-filter">
            <span className="shop-filter-label">Category</span>
            <select
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className="shop-filter">
            <span className="shop-filter-label">Sort by price</span>
            <select
              value={priceSort}
              onChange={(event) => setPriceSort(event.target.value)}
            >
              <option value="">Featured</option>
              <option value="low-to-high">Low to high</option>
              <option value="high-to-low">High to low</option>
            </select>
          </label>
        </div>
        <div className="shop-product-grid">
          {productsStatus === 'loading' ? (
            <p className="shop-empty-state">Loading products…</p>
          ) : productsStatus === 'failed' ? (
            <div className="shop-empty-state" role="alert">
              <p>{productsError || 'Failed to load products. Please retry.'}</p>
              <button type="button" onClick={() => dispatch(fetchProducts())}>
                Retry
              </button>
            </div>
          ) : filteredProducts.length > 0 ? (
            filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                {...product}
                price={formatPrice(product.price)}
              />
            ))
          ) : (
            <p className="shop-empty-state">
              {products.length === 0
                ? 'No products have been added yet.'
                : 'No products match your filters.'}
            </p>
          )}
        </div>
      </section>
    </main>
  )
}

export default ShopPage
