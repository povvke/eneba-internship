import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useFavorite } from '../auth/useFavorite'
import { useCart } from '../cart/cart'
import { type Product, discount, euro } from '../data/products'
import BookmarkIcon from './BookmarkIcon'
import CashbackIcon from './CashbackIcon'
import PriceInfo from './PriceInfo'

/**
 * Product card. A full-card link sits underneath the controls (like the
 * reference), so the favorite and cart buttons aren't nested inside a link.
 * On hover (pointer devices) the image darkens and the bottom panel slides
 * up to reveal "Add to cart" and "View offers"; the card itself stays put.
 */
export default function ProductCard({ product }: { product: Product }) {
  const off = discount(product)
  const favorite = useFavorite(Number(product.id))
  const cart = useCart()
  const [added, setAdded] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const href = `/product/${product.id}`
  // PLACEHOLDER: cashback is display only; nothing pays it out yet.
  const cashback = product.cashback ? euro(product.cashback) : product.cashbackPercent ? `${product.cashbackPercent}%` : null

  const addToCart = () => {
    if (product.offerId == null || !product.seller) return
    const ok = cart.add({
      offerId: product.offerId,
      productId: Number(product.id),
      name: product.title,
      cover: product.cover ?? null,
      platform: product.platform,
      region: product.region,
      seller: product.seller,
      priceCents: Math.round(product.price * 100),
      cashbackCents: product.cashback != null ? Math.round(product.cashback * 100) : null,
      cashbackPercent: product.cashbackPercent ?? null,
    })
    if (!ok) return // sent to log in
    setAdded(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div className="card">
      <Link to={href} className="card__link" aria-label={product.title} />

      <div className="card__media">
        {product.cover ? (
          <img className="card__img" src={product.cover} alt="" loading="lazy" />
        ) : (
          // PLACEHOLDER: gradient stands in when a product has no cover image
          <div className={`card__art art-${product.art}`}>COVER</div>
        )}
      </div>

      <button
        className={`card__wish${favorite.saved ? ' card__wish--saved' : ''}`}
        type="button"
        aria-label={`${favorite.saved ? 'Remove from' : 'Add to'} favorites - ${product.title}`}
        aria-pressed={favorite.saved}
        onClick={favorite.onClick}
      >
        <BookmarkIcon saved={favorite.saved} />
      </button>

      <div className="card__panel">
        <div className="card__strip">
          {cashback && (
            <span className="card__cashback">
              <CashbackIcon />
              Cashback
            </span>
          )}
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

        <div className="card__actions">
          {product.offerId != null && (
            <button
              type="button"
              className={`cart-btn cart-btn--primary${added ? ' card__added' : ''}`}
              aria-label={`${added ? 'Added to cart' : 'Add to cart'} - ${product.title}`}
              onClick={addToCart}
            >
              {added ? 'Added ✓' : 'Add to cart'}
            </button>
          )}
          <Link to={href} className="cart-btn cart-btn--outline" aria-label={`View offers - ${product.title}`}>
            View offers
          </Link>
        </div>
      </div>
    </div>
  )
}
