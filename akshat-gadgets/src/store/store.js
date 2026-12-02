import { configureStore, createSlice } from '@reduxjs/toolkit'

const initialState = {
  products: [
    {
      id: 'wireless-headphones',
      name: 'Wireless Headphones',
      category: 'Audio',
      minimumOrderQuantity: 3,
      piecesPerUnit: 1,
      price: 2499,
      images: [
        'photo-1505740420928-5e560c06d30e',
        'photo-1546435770-a3e426bf472b',
        'photo-1484704849700-f032a568e944',
      ],
    },
    {
      id: 'everyday-smartwatch',
      name: 'Everyday Smartwatch',
      category: 'Wearables',
      minimumOrderQuantity: 1,
      piecesPerUnit: 1,
      price: 3999,
      images: [
        'photo-1523275335684-37898b6baf30',
        'photo-1524592094714-0f0654e20314',
        'photo-1508685096489-7aacd43bd3b1',
      ],
    },
    {
      id: 'wireless-earbuds',
      name: 'Wireless Earbuds',
      category: 'Audio',
      minimumOrderQuantity: 5,
      piecesPerUnit: 1,
      price: 1799,
      images: [
        'photo-1606220945770-b5b6c2c55bf1',
        'photo-1590658268037-6bf12165a8df',
        'photo-1608161260366-7c6fef8d5f17',
      ],
    },
    {
      id: 'portable-speaker',
      name: 'Portable Speaker',
      category: 'Audio',
      minimumOrderQuantity: 1,
      piecesPerUnit: 1,
      price: 2199,
      images: [
        'photo-1608043152269-423dbba4e7e1',
        'photo-1608539073028-4a3e8f89d2f3',
        'photo-1589003077984-894e133d0a6e',
      ],
    },
  ],
  homeSliderImages: [
    { id: 'slider-headphones', name: 'Wireless headphones', image: 'photo-1505740420928-5e560c06d30e' },
    { id: 'slider-watch', name: 'Everyday smartwatch', image: 'photo-1523275335684-37898b6baf30' },
    { id: 'slider-earbuds', name: 'Wireless earbuds', image: 'photo-1606220945770-b5b6c2c55bf1' },
    { id: 'slider-speaker', name: 'Portable speaker', image: 'photo-1608043152269-423dbba4e7e1' },
  ],
  cartItems: {},
}

const shoppingSlice = createSlice({
  name: 'shopping',
  initialState,
  reducers: {
    setCartQuantity(state, action) {
      const { productId, quantity } = action.payload

      if (quantity <= 0) {
        delete state.cartItems[productId]
        return
      }

      state.cartItems[productId] = quantity
    },
    setHomeSliderImages(state, action) {
      if (action.payload.length > 0) {
        state.homeSliderImages = action.payload
      }
    },
    updateProduct(state, action) {
      const updatedProduct = action.payload
      if (updatedProduct.images.length === 0) return

      const productIndex = state.products.findIndex(
        (product) => product.id === updatedProduct.id,
      )

      if (productIndex === -1) return

      state.products[productIndex] = updatedProduct

      const cartQuantity = state.cartItems[updatedProduct.id]
      if (cartQuantity && cartQuantity < updatedProduct.minimumOrderQuantity) {
        state.cartItems[updatedProduct.id] = updatedProduct.minimumOrderQuantity
      }
    },
    addProduct(state, action) {
      const newProduct = action.payload

      if (
        newProduct.images.length === 0
        || state.products.some((product) => product.id === newProduct.id)
      ) {
        return
      }

      state.products.push(newProduct)
    },
    deleteProduct(state, action) {
      const productId = action.payload
      state.products = state.products.filter((product) => product.id !== productId)
      delete state.cartItems[productId]
    },
  },
})

export const {
  setCartQuantity,
  setHomeSliderImages,
  updateProduct,
  addProduct,
  deleteProduct,
} = shoppingSlice.actions

export const selectProducts = (state) => state.products
export const selectCartItems = (state) => state.cartItems
export const selectHomeSliderImages = (state) => state.homeSliderImages
export const selectCartItemCount = (state) => (
  Object.values(state.cartItems).reduce((total, quantity) => total + quantity, 0)
)
export const getImageUrl = (image, width = 1000, quality = 85) => (
  /^(https?:\/\/|data:image\/)/i.test(image)
    ? image
    : `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=${quality}`
)

export const formatPrice = (price) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(price)

export const store = configureStore({
  reducer: shoppingSlice.reducer,
})
