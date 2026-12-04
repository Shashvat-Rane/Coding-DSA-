import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import './App.css'
import { fetchProducts, fetchSliderImages } from './store/store.js'
import Header from './components/Header.jsx'
import ContactPage from './components/Contact/ContactPage.jsx'
import CartPage from './components/Cart/CartPage.jsx'
import HomePage from './components/Home/HomePage.jsx'
import OwnerPage from './components/Owner/OwnerPage.jsx'
import ShopPage from './components/Shop/ShopPage.jsx'

function App() {
  const dispatch = useDispatch()
  const [currentPage, setCurrentPage] = useState(() => window.location.hash)

  useEffect(() => {
    dispatch(fetchProducts())
    dispatch(fetchSliderImages())
  }, [dispatch])

  useEffect(() => {
    const updatePage = () => setCurrentPage(window.location.hash)
    window.addEventListener('hashchange', updatePage)
    return () => window.removeEventListener('hashchange', updatePage)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [currentPage])

  return (
    <div className="app">
      <Header />
      {currentPage === '#contact'
        ? <ContactPage />
        : currentPage === '#cart'
          ? <CartPage />
          : currentPage === '#shop'
            ? <ShopPage />
            : currentPage === '#owner'
              ? <OwnerPage />
              : <HomePage />}
    </div>
  )
}

export default App
