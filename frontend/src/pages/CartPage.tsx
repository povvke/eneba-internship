import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { centsToEuro, fetchSimilar } from '../api/product'
import { useAuth } from '../auth/context'
import { MAX_QUANTITY, SERVICE_FEE_CENTS, cartTotals, useCart, type CartLine } from '../cart/cart'
import { useCartQuote } from '../cart/useCartQuote'
import { QuantityStepper } from '../components/CartMenu'
import CartItemActions from '../components/checkout/CartItemActions'
import CheckoutFooter from '../components/checkout/CheckoutFooter'
import CheckoutSteps from '../components/CheckoutSteps'
import InfoTooltip from '../components/InfoTooltip'
import { SellerAvatar } from '../components/product/OfferRow'
import ProductCard from '../components/ProductCard'
import type { Product } from '../data/products'

/** One cart item, laid out like the reference cart page: cover | sold by + actions, name, digital product + quantity + price. */
function CartPageItem({ line, max, children }: { line: CartLine; max: number; children?: ReactNode }) {
  const href = `/product/${line.productId}`
  return (
    <li className="cart-item-lg">
      <Link className="cart-item-lg__cover" to={href} aria-label={line.name}>
        {line.cover ? <img src={line.cover} alt="" loading="lazy" /> : <span />}
      </Link>
      <div className="cart-item-lg__body">
        <div className="cart-item-lg__head">
          <div className="cart-item-lg__top">
            <div className="cart-item-lg__seller">
              <span className="cart-item-lg__sold">Sold by</span>
              <SellerAvatar id={line.seller.id} name={line.seller.name} src={line.seller.avatar} size={16} />
              {/* PLACEHOLDER: seller pages don't exist yet */}
              <a href="#">{line.seller.name}</a>
            </div>
            <CartItemActions line={line} />
          </div>
          <Link className="cart-item-lg__name" to={href}>
            {line.name}
          </Link>
        </div>
        <div className="cart-item-lg__row">
          <span className="cart-item-lg__digital">
            Digital product
            <InfoTooltip label="Digital product" content={`${line.platform} key · ${line.region}. Delivered instantly after payment.`} />
          </span>
          <div className="cart-item-lg__buy">
            <QuantityStepper line={line} max={max} />
            <strong className="cart-item-lg__price">{centsToEuro(line.priceCents * line.quantity)}</strong>
          </div>
        </div>
        {children}
      </div>
    </li>
  )
}

/** "Inspired by your picks": products similar to the first item in the cart. */
function Suggestions({ productId, exclude }: { productId: number; exclude: number[] }) {
  const [result, setResult] = useState<{ id: number; items: Product[] } | null>(null)
  useEffect(() => {
    const ctrl = new AbortController()
    fetchSimilar(productId, ctrl.signal)
      .then((items) => setResult({ id: productId, items }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) console.error('Suggestions failed', err)
      })
    return () => ctrl.abort()
  }, [productId])

  const items = (result?.id === productId ? result.items : []).filter((p) => !exclude.includes(Number(p.id))).slice(0, 5)
  if (items.length === 0) return null
  return (
    <section className="cart-page__suggest">
      <h2 className="cart-page__h2">
        Inspired by your picks{' '}
        <InfoTooltip
          label="About these suggestions"
          content="These suggestions are based on the items in your cart and what other customers often purchase together with them"
        />
      </h2>
      <div className="cart-page__suggest-grid">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  )
}

/** /checkout: the cart page (the reference site's "Your cart"). Payment is /checkout/payment. */
export default function CartPage() {
  const auth = useAuth()
  const cart = useCart()
  const location = useLocation()
  const { quote, error, checking, removed } = useCartQuote()

  if (!auth.loading && !auth.user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const local = cartTotals(cart.lines)
  const byOffer = new Map(quote?.items.map((i) => [i.offerId, i]))
  const stockProblem = quote?.items.some((i) => i.quantityTooHigh) ?? false
  // The server's numbers once checked; until then the local estimate.
  const subtotal = quote?.subtotalCents ?? local.subtotal
  const fee = quote?.feeCents ?? local.fee
  const total = quote?.totalCents ?? local.total
  const canProceed = !checking && !stockProblem
  const proceed = (extra = '') =>
    canProceed ? (
      <div className={`cart-summary__action${extra}`}>
        <Link to="/checkout/payment" className="cart-btn cart-btn--primary">
          Proceed to checkout
        </Link>
      </div>
    ) : (
      <div className={`cart-summary__action${extra}`}>
        <button type="button" className="cart-btn cart-btn--primary" disabled>
          {checking ? 'Checking prices…' : 'Proceed to checkout'}
        </button>
      </div>
    )

  return (
    <div className="cart-page">
      <CheckoutSteps current={1} />

      <main className="cart-page__main">
        {cart.lines.length === 0 ? (
          <div className="cart-page__empty">
            <h1>Your cart is empty</h1>
            <p>It seems you haven't chosen your products yet</p>
            <Link to="/" className="cart-btn cart-btn--primary">
              Back to Homepage
            </Link>
          </div>
        ) : (
          <div className="cart-page__layout">
            <section className="cart-page__items cart-page__items--cart" aria-labelledby="cart-title">
              <h1 id="cart-title" className="cart-page__title">
                My cart
              </h1>

              {removed.length > 0 && (
                <p className="cart-page__notice" role="status">
                  Cart update required. No longer available and removed: {removed.join(', ')}.
                </p>
              )}
              {error && (
                <p className="cart-page__notice cart-page__notice--error" role="alert">
                  Couldn't check prices and stock: {error}
                </p>
              )}

              <ul className="cart-page__list">
                {cart.lines.map((l) => {
                  const q = byOffer.get(l.offerId)
                  const max = q ? Math.max(1, Math.min(MAX_QUANTITY, q.available)) : MAX_QUANTITY
                  return (
                    <CartPageItem key={l.offerId} line={l} max={max}>
                      {q?.quantityTooHigh && (
                        <p className="cart-page__stock" role="alert">
                          {q.available === 0 ? 'Sold out' : `Only ${q.available} ${q.available === 1 ? 'key' : 'keys'} in stock.`}
                        </p>
                      )}
                    </CartPageItem>
                  )
                })}
              </ul>
            </section>

            <aside className="cart-page__summary" aria-label="Summary">
              <div className="cart-summary">
                <h2 className="cart-summary__title">Summary</h2>
                {proceed()}
                <ul className="cart-summary__rows">
                  <li>
                    {local.count} {local.count === 1 ? 'product' : 'products'}
                    <strong>{centsToEuro(subtotal)}</strong>
                  </li>
                  <li>
                    Service fee
                    <InfoTooltip label="About the service fee" content={`A ${centsToEuro(SERVICE_FEE_CENTS)} service fee is added to every purchase.`} />
                    <strong>{centsToEuro(fee)}</strong>
                  </li>
                </ul>
                <div className="cart-summary__total">
                  Total:
                  <div className="cart-summary__total-value">
                    {centsToEuro(total)}
                  </div>
                </div>
                {/* Phones: the button moves below the total */}
                {proceed(' cart-summary__action--mobile')}
              </div>
            </aside>
          </div>
        )}

        {cart.lines.length > 0 && <Suggestions productId={cart.lines[0].productId} exclude={cart.lines.map((l) => l.productId)} />}
      </main>

      <CheckoutFooter />
    </div>
  )
}
