import { useFavorite } from '../../auth/useFavorite'
import { useCart, type CartLine } from '../../cart/cart'
import { TrashIcon } from '../CartMenu'

const HeartIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" strokeWidth="1.5" aria-hidden>
    <path
      d="M12,21.844l-9.588-10A5.672,5.672,0,0,1,1.349,5.293h0a5.673,5.673,0,0,1,9.085-1.474L12,5.384l1.566-1.565a5.673,5.673,0,0,1,9.085,1.474h0a5.673,5.673,0,0,1-1.062,6.548Z"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/** Favorite (heart) + remove (bin) for a cart item, with a thin divider between them. */
export default function CartItemActions({ line }: { line: CartLine }) {
  const { remove } = useCart()
  const favorite = useFavorite(line.productId)
  return (
    <div className="cart-item-actions">
      <span className="cart-item-actions__fav">
        <button
          type="button"
          className={favorite.saved ? 'is-saved' : undefined}
          aria-label={`${favorite.saved ? 'Remove from' : 'Add to'} favorites - ${line.name}`}
          aria-pressed={favorite.saved}
          onClick={favorite.onClick}
        >
          <HeartIcon />
        </button>
      </span>
      <button type="button" className="cart-line__remove" aria-label={`Remove ${line.name} from cart`} onClick={() => remove(line.offerId)}>
        <TrashIcon />
      </button>
    </div>
  )
}
