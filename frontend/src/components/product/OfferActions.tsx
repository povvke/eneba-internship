import type { Offer, ProductDetail } from '../../api/product'
import { useAddToCart } from '../../cart/useAddToCart'

const PlusIcon = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
    <path
      fill="currentColor"
      d="M11.76 4.6a.79.79 0 0 0-.58-.24H7.64V.82A.79.79 0 0 0 7.4.24.79.79 0 0 0 6.82 0H5.18a.79.79 0 0 0-.58.24.79.79 0 0 0-.24.58v3.54H.82a.79.79 0 0 0-.58.24.79.79 0 0 0-.24.58v1.64c0 .23.08.42.24.58.16.16.35.24.58.24h3.54v3.54c0 .23.08.42.24.58.16.16.35.24.58.24h1.64c.23 0 .42-.08.58-.24a.79.79 0 0 0 .24-.58V7.64h3.54c.23 0 .42-.08.58-.24a.79.79 0 0 0 .24-.58V5.18a.79.79 0 0 0-.24-.58z"
    />
  </svg>
)

const CartIcon = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
    <g stroke="currentColor">
      <path
        d="M12 12.7499H5.386C5.1498 12.75 4.9212 12.6664 4.74067 12.5139C4.5602 12.3615 4.43953 12.1502 4.4 11.9173L2.642 1.58395C2.60233 1.35119 2.4816 1.13996 2.30113 0.987686C2.12067 0.835406 1.89213 0.7519 1.656 0.751953H1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10.75 14.75C10.8881 14.75 11 14.6381 11 14.5C11 14.3619 10.8881 14.25 10.75 14.25" />
      <path d="M10.75 14.75C10.6119 14.75 10.5 14.6381 10.5 14.5C10.5 14.3619 10.6119 14.25 10.75 14.25" />
      <path d="M5.75 14.75C5.88807 14.75 6 14.6381 6 14.5C6 14.3619 5.88807 14.25 5.75 14.25" />
      <path d="M5.75 14.75C5.61193 14.75 5.5 14.6381 5.5 14.5C5.5 14.3619 5.61193 14.25 5.75 14.25" />
      <path
        d="M4.03141 9.75007H12.0787C12.5247 9.75001 12.9578 9.60094 13.3093 9.32647C13.6608 9.05207 13.9105 8.66801 14.0187 8.23541L14.9854 4.36873C15.0038 4.29499 15.0052 4.21802 14.9895 4.14366C14.9737 4.0693 14.9412 3.99952 14.8944 3.93961C14.8476 3.87971 14.7878 3.83126 14.7194 3.79795C14.6511 3.76465 14.5761 3.74736 14.5001 3.7474H3.01075"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
)

/**
 * Offer row buttons, like the reference: "Buy now" (white outline until the
 * row is hovered, then yellow) and an "Add to cart" button that slides in
 * from the right on hover / keyboard focus (always shown on touch screens).
 */
export default function OfferActions({ product, offer }: { product: ProductDetail; offer: Offer }) {
  const { addToCart, buyNow, added } = useAddToCart(product, offer)
  return (
    <div className="offer-actions">
      <div className="offer-actions__reveal">
        <div className="offer-actions__inner">
          <button
            type="button"
            className={`offer-actions__cart${added ? ' offer-actions__cart--added' : ''}`}
            aria-label={`${added ? 'Added to cart' : 'Add to cart'} - ${offer.seller.name}`}
            title={added ? 'Added to cart' : 'Add to cart'}
            onClick={addToCart}
          >
            {added ? (
              '✓'
            ) : (
              <>
                <PlusIcon />
                <CartIcon />
              </>
            )}
          </button>
        </div>
      </div>
      <button type="button" className="offer-actions__buy" onClick={buyNow}>
        Buy now
      </button>
    </div>
  )
}
