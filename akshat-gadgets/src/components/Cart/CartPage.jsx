import { useDispatch, useSelector } from 'react-redux'
import {
  formatPrice,
  getImageUrl,
  selectCartItems,
  selectProducts,
  setCartQuantity,
} from '../../store/store.js'
import './CartPage.css'

function CartPage() {
  const dispatch = useDispatch()
  const cartItems = useSelector(selectCartItems)
  const products = useSelector(selectProducts)
  const items = products.filter((product) => cartItems[product.id] > 0)
  const total = items.reduce(
    (sum, product) => sum + product.price * cartItems[product.id],
    0,
  )

  if (items.length === 0) {
    return (
      <main className="cart-page cart-page-empty">
        <section className="cart-empty-state" aria-labelledby="cart-title">
          <div className="cart-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 48 48" fill="none">
              <path d="M7 9h4l4.5 22h21L42 16H13" />
              <circle cx="19" cy="38" r="2" />
              <circle cx="35" cy="38" r="2" />
            </svg>
          </div>
          <h1 id="cart-title">No items added to the cart</h1>
          <p>Your cart is waiting for something good.</p>
          <a className="cart-continue-shopping" href="#shop">Explore the shop</a>
        </section>
      </main>
    )
  }

  return (
    <main className="cart-page">
      <div className="cart-heading">
        <p className="cart-eyebrow">YOUR SELECTION</p>
        <h1 id="cart-title">Shopping cart</h1>
      </div>

      <section className="cart-content" aria-labelledby="cart-title">
        <div className="cart-items">
          {items.map((product) => {
            const quantity = cartItems[product.id]
            const lineTotal = product.price * quantity

            return (
              <article className="cart-item" key={product.id}>
                <img
                  className="cart-item-image"
                  src={getImageUrl(product.images[0], 240, 80)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <div className="cart-item-details">
                  <p className="cart-item-category">{product.category}</p>
                  <h2>{product.name}</h2>
                  <div className="cart-item-meta">
                    <div className="cart-quantity-control" aria-label={`${product.name} quantity`}>
                      <button
                        type="button"
                        aria-label={quantity <= product.minimumOrderQuantity
                          ? `Remove ${product.name} from cart`
                          : `Remove one ${product.name}`}
                        onClick={() => dispatch(setCartQuantity({
                          productId: product.id,
                          quantity: quantity <= product.minimumOrderQuantity ? 0 : quantity - 1,
                        }))}
                      >
                        −
                      </button>
                      <span aria-live="polite">
                        {quantity} {quantity === 1 ? 'unit' : 'units'}
                      </span>
                      <button
                        type="button"
                        aria-label={`Add one ${product.name}`}
                        onClick={() => dispatch(setCartQuantity({
                          productId: product.id,
                          quantity: quantity + 1,
                        }))}
                      >
                        +
                      </button>
                    </div>
                    <span className="cart-item-unit-price">{formatPrice(product.price)}/unit</span>
                  </div>
                </div>
                <p className="cart-item-price">{formatPrice(lineTotal)}</p>
              </article>
            )
          })}
        </div>

        <div className="cart-summary">
          <span>Total</span>
          <strong>{formatPrice(total)}</strong>
        </div>

        <div className="cart-actions">
          <a className="cart-continue-shopping" href="#shop">Continue shopping</a>
          <button className="cart-place-order" type="button" disabled>
            Place order
          </button>
        </div>
      </section>
    </main>
  )
}

export default CartPage
