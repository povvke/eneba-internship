import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { centsToEuro } from '../api/product'
import { useAuth } from '../auth/context'
import { MAX_QUANTITY, cartTotals, lineCashbackCents, useCart, type CartLine } from '../cart/cart'
import { SellerAvatar } from './product/OfferRow'
import InfoTooltip from './InfoTooltip'

const CartIcon = () => (
  <svg width="24" height="24" viewBox="0 0 16 16" fill="none" aria-hidden>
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

const CloseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
    <path fill="currentColor" fillRule="evenodd" d="M14 1.67L12.59.31 7 5.69 1.41.31 0 1.67l5.59 5.37L0 12.42l1.41 1.36L7 8.4l5.59 5.38L14 12.42 8.41 7.04z" />
  </svg>
)

export const TrashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="1.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <line x1="1" y1="5" x2="23" y2="5" />
    <path d="M14.25,1H9.75a1.5,1.5,0,0,0-1.5,1.5V5h7.5V2.5A1.5,1.5,0,0,0,14.25,1Z" />
    <line x1="9.75" y1="17.75" x2="9.75" y2="10.25" />
    <line x1="14.25" y1="17.75" x2="14.25" y2="10.25" />
    <path d="M18.86,21.62A1.49,1.49,0,0,1,17.37,23H6.63a1.49,1.49,0,0,1-1.49-1.38L3.75,5h16.5Z" />
  </svg>
)

/** − n + stepper; also used on the checkout page. */
export function QuantityStepper({ line, max = MAX_QUANTITY }: { line: CartLine; max?: number }) {
  const { setQuantity } = useCart()
  return (
    <div className="qty-stepper">
      <button type="button" aria-label="Reduce the quantity" disabled={line.quantity <= 1} onClick={() => setQuantity(line.offerId, line.quantity - 1)}>
        -
      </button>
      <span aria-label={`Quantity ${line.quantity}`}>{line.quantity}</span>
      <button type="button" aria-label="Increase the quantity" disabled={line.quantity >= max} onClick={() => setQuantity(line.offerId, line.quantity + 1)}>
        +
      </button>
    </div>
  )
}

/** One cart item in the header dropdown. */
function CartLineItem({ line }: { line: CartLine }) {
  const { remove } = useCart()
  const cashback = lineCashbackCents(line)
  const href = `/product/${line.productId}`
  return (
    <li className="cart-line">
      <Link className="cart-line__cover" to={href} aria-label={line.name}>
        {line.cover ? <img src={line.cover} alt="" loading="lazy" /> : <span />}
      </Link>
      <div className="cart-line__body">
        <div className="cart-line__top">
          <div className="cart-line__seller">
            <SellerAvatar id={line.seller.id} name={line.seller.name} src={line.seller.avatar} size={16} />
            {/* PLACEHOLDER: seller pages don't exist yet */}
            <a href="#">{line.seller.name}</a>
          </div>
          <button type="button" className="cart-line__remove" aria-label={`Remove ${line.name} from cart`} title="Remove" onClick={() => remove(line.offerId)}>
            <TrashIcon />
          </button>
        </div>
        <Link className="cart-line__name" to={href}>
          {line.name}
        </Link>
        <div className="cart-line__meta">
          Digital product
          <InfoTooltip label="Digital product" content={`${line.platform} key · ${line.region}. Delivered instantly after payment.`} />
        </div>
        <div className="cart-line__row">
          <QuantityStepper line={line} />
          <strong className="cart-line__price">{centsToEuro(line.priceCents * line.quantity)}</strong>
        </div>
        {cashback > 0 && (
          <div className="cart-cashback">
            Cashback: <span>{centsToEuro(cashback)}</span>
          </div>
        )}
      </div>
    </li>
  )
}

/** Header cart button + dropdown, built from the localStorage cart (no API calls). */
export default function CartMenu() {
  const { user } = useAuth()
  const cart = useCart()
  const { open, setOpen } = cart
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const totals = cartTotals(cart.lines)

  // Close on navigation (View cart, product links, back button…).
  const route = pathname + search
  const [lastRoute, setLastRoute] = useState(route)
  if (route !== lastRoute) {
    setLastRoute(route)
    if (open) setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen])

  return (
    <div className={`cart-menu${open ? ' cart-menu--open' : ''}`} ref={root}>
      <button
        ref={button}
        type="button"
        className="header__icon"
        aria-label={`My shopping cart${totals.count ? ` (${totals.count} ${totals.count === 1 ? 'item' : 'items'})` : ''}`}
        title="My shopping cart"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!user) navigate('/login', { state: { from: route } })
          else setOpen(!open)
        }}
      >
        <CartIcon />
        {totals.count > 0 && <strong className="header__badge">{totals.count}</strong>}
      </button>

      {open && (
        <div className="cart-menu__panel" role="dialog" aria-label="My shopping cart">
          <div className="cart-menu__head">
            <strong>My shopping cart</strong>
            <button type="button" className="cart-menu__close" aria-label="Close" onClick={() => setOpen(false)}>
              <CloseIcon />
            </button>
          </div>

          {cart.lines.length === 0 ? (
            <div className="cart-menu__empty">
              <p>Your cart is empty.</p>
              <Link to="/store" className="btn-outline">
                Browse the store
              </Link>
            </div>
          ) : (
            <>
              <ul className="cart-menu__list">
                {cart.lines.map((l) => (
                  <CartLineItem key={l.offerId} line={l} />
                ))}
              </ul>
              <div className="cart-menu__foot">
                <div className="cart-menu__fee">
                  Service fee: <strong>{centsToEuro(totals.fee)}</strong>
                </div>
                <div className="cart-menu__total">
                  <span>Total</span>
                  <div>
                    <div className="cart-menu__total-value">{centsToEuro(totals.total)}</div>
                    {totals.cashback > 0 && (
                      <div className="cart-cashback cart-cashback--bold">
                        Cashback: <span>{centsToEuro(totals.cashback)}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="cart-menu__actions">
                  <Link to="/checkout" className="cart-btn cart-btn--primary">
                    View cart
                  </Link>
                  <Link to="/checkout/payment" className="cart-btn cart-btn--outline">
                    Checkout now
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {open &&
        createPortal(
          // Same dimmed backdrop as the search and account menu.
          <div className="search-backdrop" aria-hidden />,
          document.body,
        )}
    </div>
  )
}
