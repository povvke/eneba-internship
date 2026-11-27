import type { Offer, ProductDetail } from '../../api/product'
import { useAddToCart } from '../../cart/useAddToCart'
import { CartCheckIcon, CartPlusIcon } from './icons'

/** Buy box: Buy now + add-to-cart icon button for the featured offer. */
export default function BuyActions({ product, offer }: { product: ProductDetail; offer: Offer }) {
  const { addToCart, buyNow, added } = useAddToCart(product, offer)
  const cartButton = (
    <button
      type="button"
      className={`pdp-btn-icon pdp-btn-icon--lg${added ? ' pdp-btn-icon--added' : ''}`}
      aria-label={added ? `Added to cart - ${offer.seller.name}` : `Add to cart - ${offer.seller.name}`}
      title={added ? 'Added to cart' : 'Add to cart'}
      onClick={addToCart}
    >
      {added ? <CartCheckIcon /> : <CartPlusIcon />}
    </button>
  )
  const buyButton = (
    <button type="button" className="pdp-btn-buy pdp-btn-buy--lg" onClick={buyNow}>
      Buy now
    </button>
  )
  return (
    <>
      {buyButton}
      {cartButton}
    </>
  )
}
