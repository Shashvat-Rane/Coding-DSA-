import { useDispatch, useSelector } from 'react-redux'
import {
  fetchSliderImages,
  getImageUrl,
  selectHomeSliderImages,
  selectSliderImagesError,
  selectSliderImagesStatus,
} from '../../store/store.js'
import './ProductsSlidder.css'

function ProductsSlidder() {
  const dispatch = useDispatch()
  const slides = useSelector(selectHomeSliderImages)
  const status = useSelector(selectSliderImagesStatus)
  const error = useSelector(selectSliderImagesError)

  if (status === 'failed') {
    return (
      <div className="product-slider-error" role="alert">
        <span>{error || 'Could not load the home slider images.'}</span>
        <button type="button" onClick={() => dispatch(fetchSliderImages())}>Retry</button>
      </div>
    )
  }

  if (slides.length === 0) return null

  return (
    <a className="product-slider" href="#shop" aria-label="Explore products in the shop">
      <div className="product-slider-heading">
        <span>A peek at what’s in store</span>
        <span className="product-slider-link" aria-hidden="true">Explore the shop →</span>
      </div>
      <div className="product-slider-window">
        <div className="product-slider-track" aria-hidden="true">
          {[0, 1].map((group) => (
            <div className="product-slider-group" key={group}>
              {slides.map((slide) => (
                <div className="product-slide" key={slide.id}>
                  <img
                    src={getImageUrl(slide.image, 700, 80)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  <span>{slide.name}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </a>
  )
}

export default ProductsSlidder
