import { Link } from 'react-router-dom'
import { type Product, discount, euro } from '../data/products'

export default function ProductCard({ product }: { product: Product }) {
  const off = discount(product)

  return (
    <Link to={`/product/${product.id}`} className="card">
      <div className="card__media">
        {product.cover ? (
          <img className="card__img" src={product.cover} alt="" loading="lazy" />
        ) : (
          // PLACEHOLDER: gradient stands in when a product has no cover image
          <div className={`card__art art-${product.art}`}>COVER</div>
        )}
        {product.cashback && <span className="card__cashback">CASHBACK</span>}
        {/* PLACEHOLDER: wishlist toggle (not implemented) */}
        <button className="card__wish" type="button" aria-label="Add to wishlist" onClick={(e) => e.preventDefault()}>
          ♡
        </button>
        <div className="card__platform">{product.platform}</div>
      </div>

      <div className="card__body">
        <h3 className="card__title">{product.title}</h3>
        <span className="card__region">{product.region}</span>
        <div className="card__prices">
          {product.oldPrice && (
            <div className="price-from">
              From <span className="price-old">{euro(product.oldPrice)}</span>
              <span className="price-off">-{off}%</span>
            </div>
          )}
          <div className="price">{euro(product.price)}</div>
          {product.cashback && <div className="cashback">Cashback: {euro(product.cashback)}</div>}
        </div>
      </div>
    </Link>
  )
}
