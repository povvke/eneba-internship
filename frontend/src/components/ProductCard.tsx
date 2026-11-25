import { Link } from 'react-router-dom'
import { type Product, discount, euro } from '../data/products'
import BookmarkIcon from './BookmarkIcon'
import CashbackIcon from './CashbackIcon'
import PriceInfo from './PriceInfo'

export default function ProductCard({ product }: { product: Product }) {
  const off = discount(product)
  // PLACEHOLDER: cashback is display only; nothing pays it out yet.
  const cashback = product.cashback
    ? euro(product.cashback)
    : product.cashbackPercent
      ? `${product.cashbackPercent}%`
      : null

  return (
    <Link to={`/product/${product.id}`} className="card">
      <div className="card__media">
        {product.cover ? (
          <img className="card__img" src={product.cover} alt="" loading="lazy" />
        ) : (
          // PLACEHOLDER: gradient stands in when a product has no cover image
          <div className={`card__art art-${product.art}`}>COVER</div>
        )}
        {cashback && (
          <span className="card__cashback">
            <CashbackIcon />
            Cashback
          </span>
        )}
        {/* PLACEHOLDER: wishlist toggle (not implemented); pass saved to BookmarkIcon once it is */}
        <button
          className="card__wish"
          type="button"
          aria-label={`Add to wishlist - ${product.title}`}
          onClick={(e) => e.preventDefault()}
        >
          <BookmarkIcon />
        </button>
        <div className="card__platform">{product.platform}</div>
      </div>

      <div className="card__body">
        <h3 className="card__title">{product.title}</h3>
        <span className="card__region">{product.region}</span>
        <div className="card__prices">
          <div className="price-from">
            From
            {product.oldPrice && (
              <>
                <span className="price-old">{euro(product.oldPrice)}</span>
                <span className="price-off">-{off}%</span>
              </>
            )}
          </div>
          <div className="card__price-row">
            <span className="price">{euro(product.price)}</span>
            <PriceInfo onSale={product.oldPrice != null} />
          </div>
          {cashback && (
            <div className="cashback">
              Cashback: <span className="cashback__value">{cashback}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}
