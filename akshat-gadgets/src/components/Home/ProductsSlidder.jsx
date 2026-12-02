import { useSelector } from 'react-redux'
import { getImageUrl, selectHomeSliderImages } from '../../store/store.js'
import './ProductsSlidder.css'

function ProductsSlidder() {
  const slides = useSelector(selectHomeSliderImages)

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
