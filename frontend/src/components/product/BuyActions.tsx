import type { Offer, ProductDetail } from '../../api/product'
import { useAddToCart } from '../../cart/useAddToCart'
import { CartCheckIcon, CartPlusIcon } from './icons'

/** Buy now + add-to-cart icon button for one offer. */
export default function BuyActions({ product, offer, large }: { product: ProductDetail; offer: Offer; large?: boolean }) {
  const { addToCart, buyNow, added } = useAddToCart(product, offer)
  const cartButton = (
    <button
      type="button"
      className={`pdp-btn-icon${large ? ' pdp-btn-icon--lg' : ''}${added ? ' pdp-btn-icon--added' : ''}`}
      aria-label={added ? `Added to cart - ${offer.seller.name}` : `Add to cart - ${offer.seller.name}`}
      title={added ? 'Added to cart' : 'Add to cart'}
      onClick={addToCart}
    >
      {added ? <CartCheckIcon /> : <CartPlusIcon />}
    </button>
  )
  const buyButton = (
    <button type="button" className={`pdp-btn-buy${large ? ' pdp-btn-buy--lg' : ''}`} onClick={buyNow}>
      Buy now
    </button>
  )
  // The buy box shows Buy now first; offer rows show the cart icon first.
  return large ? (
    <>
      {buyButton}
      {cartButton}
    </>
  ) : (
    <>
      {cartButton}
      {buyButton}
    </>
  )
}
