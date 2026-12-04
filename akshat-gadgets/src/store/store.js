import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit'

const fetchProductsFromApi = async () => {
  let response
  try {
    response = await fetch('/api/products')
  } catch (error) {
    console.error('Products API request failed.', error)
    throw new Error('Failed to load products. Please retry.', { cause: error })
  }

  let result

  try {
    result = await response.json()
  } catch (error) {
    console.error('Products API returned invalid JSON.', error)
    throw new Error('Failed to load products. Please retry.', { cause: error })
  }

  if (!response.ok) {
    console.error('Products API request was unsuccessful.', {
      status: response.status,
      error: result?.error,
    })
    throw new Error('Failed to load products. Please retry.')
  }
  if (!Array.isArray(result?.products)) {
    console.error('Products API response is missing its products list.')
    throw new Error('Failed to load products. Please retry.')
  }

  return result.products
}

const fetchSliderImagesFromApi = async () => {
  let response
  try {
    response = await fetch('/api/slider-images')
  } catch (error) {
    console.error('Slider images API request failed.', error)
    throw new Error('Failed to load slider images. Please retry.', { cause: error })
  }

  let result

  try {
    result = await response.json()
  } catch (error) {
    console.error('Slider images API returned invalid JSON.', error)
    throw new Error('Failed to load slider images. Please retry.', { cause: error })
  }

  if (!response.ok) {
    console.error('Slider images API request was unsuccessful.', {
      status: response.status,
      error: result?.error,
    })
    throw new Error('Failed to load slider images. Please retry.')
  }
  if (
    !Array.isArray(result?.images)
    || result.images.some((image) => (
      !image
      || typeof image.id !== 'string'
      || typeof image.name !== 'string'
      || typeof image.image !== 'string'
    ))
  ) {
    console.error('Slider images API response is missing valid image data.')
    throw new Error('Failed to load slider images. Please retry.')
  }

  return result.images
}

const saveSliderImagesToApi = async (images) => {
  const response = await fetch('/api/slider-images', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ images }),
  })
  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('The slider images API returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(result?.error || `Could not save slider images (${response.status}).`)
  }
  if (
    !Array.isArray(result?.images)
    || result.images.some((image) => (
      !image
      || typeof image.id !== 'string'
      || typeof image.name !== 'string'
      || typeof image.image !== 'string'
    ))
  ) {
    throw new Error('The slider images API response is missing valid saved images.')
  }

  return result.images
}

const saveProductToApi = async (url, method, product, operation) => {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  })
  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('The products API returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(result?.error || `Could not ${operation} product (${response.status}).`)
  }
  if (!result?.product || typeof result.product.id !== 'string') {
    throw new Error('The products API response is missing the saved product.')
  }

  return result.product
}

const createProductInApi = (product) => (
  saveProductToApi('/api/products', 'POST', product, 'create')
)

const updateProductInApi = (product) => (
  saveProductToApi(
    `/api/products/${encodeURIComponent(product.id)}`,
    'PUT',
    product,
    'update',
  )
)

const deleteProductFromApi = async (productId) => {
  const response = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  })
  let result

  try {
    result = await response.json()
  } catch {
    throw new Error('The products API returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(result?.error || `Could not delete product (${response.status}).`)
  }
  if (result?.deleted !== true) {
    throw new Error('The products API did not confirm product deletion.')
  }

  return result
}

export const fetchProducts = createAsyncThunk(
  'shopping/fetchProducts',
  fetchProductsFromApi,
  {
    condition: (_, { getState }) => (
      getState().productsStatus === 'idle'
      || getState().productsStatus === 'failed'
    ),
  },
)

export const fetchSliderImages = createAsyncThunk(
  'shopping/fetchSliderImages',
  fetchSliderImagesFromApi,
  {
    condition: (_, { getState }) => (
      getState().sliderImagesStatus === 'idle'
      || getState().sliderImagesStatus === 'failed'
    ),
  },
)

export const saveSliderImages = createAsyncThunk(
  'shopping/saveSliderImages',
  saveSliderImagesToApi,
)

export const createProduct = createAsyncThunk(
  'shopping/createProduct',
  createProductInApi,
)

export const updateProductOnServer = createAsyncThunk(
  'shopping/updateProduct',
  updateProductInApi,
)

export const deleteProductOnServer = createAsyncThunk(
  'shopping/deleteProductOnServer',
  deleteProductFromApi,
)

const initialState = {
  products: [],
  productsStatus: 'idle',
  productsError: null,
  homeSliderImages: [],
  sliderImagesStatus: 'idle',
  sliderImagesError: null,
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
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.productsStatus = 'loading'
        state.productsError = null
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.products = action.payload
        state.productsStatus = 'succeeded'
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.productsStatus = 'failed'
        state.productsError = action.error.message
      })
      .addCase(fetchSliderImages.pending, (state) => {
        state.sliderImagesStatus = 'loading'
        state.sliderImagesError = null
      })
      .addCase(fetchSliderImages.fulfilled, (state, action) => {
        state.homeSliderImages = action.payload
        state.sliderImagesStatus = 'succeeded'
      })
      .addCase(fetchSliderImages.rejected, (state, action) => {
        state.sliderImagesStatus = 'failed'
        state.sliderImagesError = action.error.message
      })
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
export const selectProductsStatus = (state) => state.productsStatus
export const selectProductsError = (state) => state.productsError
export const selectCartItems = (state) => state.cartItems
export const selectHomeSliderImages = (state) => state.homeSliderImages
export const selectSliderImagesStatus = (state) => state.sliderImagesStatus
export const selectSliderImagesError = (state) => state.sliderImagesError
export const selectCartItemCount = (state) => (
  Object.values(state.cartItems).reduce((total, quantity) => total + quantity, 0)
)
export const getImageUrl = (image, width = 1000, quality = 85) => (
  /^(https?:\/\/|data:image\/|\/api\/images\/)/i.test(image)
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
