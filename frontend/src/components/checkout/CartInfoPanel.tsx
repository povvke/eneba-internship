import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Quote } from '../../api/cart'
import { centsToEuro } from '../../api/product'
import { MAX_QUANTITY, SERVICE_FEE_CENTS, useCart, type CartLine } from '../../cart/cart'
import { QuantityStepper } from '../CartMenu'
import InfoTooltip from '../InfoTooltip'
import { SellerAvatar } from '../product/OfferRow'
import CartItemActions from './CartItemActions'

const feeTip = <InfoTooltip label="About the service fee" content={`A ${centsToEuro(SERVICE_FEE_CENTS)} service fee is added to every purchase.`} />

/** One item: "Sold by" seller, cover, name with favorite + remove, quantity and price. */
function Item({ line, max }: { line: CartLine; max: number }) {
  const href = `/product/${line.productId}`
  return (
    <li className="pay-cart-item">
      <div className="pay-cart-item__seller">
        <span className="pay-cart-item__sold">Sold by</span>
        <SellerAvatar id={line.seller.id} name={line.seller.name} src={line.seller.avatar} size={16} />
        {/* PLACEHOLDER: seller pages don't exist yet */}
        <a href="#">{line.seller.name}</a>
      </div>
      <Link className="cart-line__cover" to={href} aria-label={line.name}>
        {line.cover ? <img src={line.cover} alt="" loading="lazy" /> : <span />}
      </Link>
      <div className="pay-cart-item__body">
        <div className="pay-cart-item__top">
          <Link className="cart-line__name" to={href}>
            {line.name}
          </Link>
          <CartItemActions line={line} />
        </div>
        <div className="cart-line__meta">
          Digital product
          <InfoTooltip label="Digital product" content={`${line.platform} key · ${line.region}. Delivered instantly after payment.`} />
        </div>
        <div className="cart-line__row">
          <QuantityStepper line={line} max={max} />
          <strong className="cart-line__price">{centsToEuro(line.priceCents * line.quantity)}</strong>
        </div>
      </div>
    </li>
  )
}

type Props = {
  quote?: Quote
  subtotal: number
  fee: number
  total: number
  /** Error / stock messages shown above the button */
  notice?: ReactNode
  submitting: boolean
  disabled: boolean
  buttonLabel: string
}

/**
 * Right column of the payment page: the reference's "Cart information" panel.
 * On phones it collapses behind a "Cart information" toggle.
 */
export default function CartInfoPanel({ quote, subtotal, fee, total, notice, submitting, disabled, buttonLabel }: Props) {
  const { lines } = useCart()
  const [open, setOpen] = useState(false)
  const byOffer = new Map(quote?.items.map((i) => [i.offerId, i]))
  const sellers = [...new Set(lines.map((l) => l.seller.name))]

  return (
    <aside className={`pay-cart${open ? ' pay-cart--open' : ''}`} aria-label="Cart information">
      <button type="button" className="pay-cart__toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span>Cart information</span>
        <span className="pay-cart__chevron" aria-hidden />
      </button>
      <div className="pay-cart__body">
        <ul className="pay-cart__items">
          {lines.map((l) => {
            const q = byOffer.get(l.offerId)
            return <Item key={l.offerId} line={l} max={q ? Math.max(1, Math.min(MAX_QUANTITY, q.available)) : MAX_QUANTITY} />
          })}
        </ul>
        <ul className="pay-cart__rows">
          <li>
            Sub-total
            <strong>{centsToEuro(subtotal)}</strong>
          </li>
          <li>
            Service fee
            {feeTip}
            <strong>{centsToEuro(fee)}</strong>
          </li>
        </ul>
      </div>
      {/* Phones, panel collapsed: the fee stays visible above the total */}
      <div className="pay-cart__fee">
        Service fee
        {feeTip}
        <strong>{centsToEuro(fee)}</strong>
      </div>
      <div className="pay-cart__total">
        Total:
        <div className="pay-cart__total-value">{centsToEuro(total)}</div>
      </div>
      <div className="pay-cart__sellers">Payment collected on behalf of {sellers.join(', ')}</div>
      <div className="pay-cart__action">
        {notice}
        <button type="submit" className="cart-btn cart-btn--primary" disabled={disabled || submitting}>
          {buttonLabel}
        </button>
      </div>
      <div className="pay-cart__terms">
        {/* PLACEHOLDER: legal pages don't exist yet */}
        By clicking "Continue" I acknowledge I have read and accepted the <a href="#">Terms and Conditions</a> including the{' '}
        <a href="#">Privacy Notice</a> and <a href="#">Cookies</a>. I also have read and accepted{' '}
        {sellers.map((s, i) => (
          <span key={s}>
            {i > 0 && ', '}
            <a href="#">{s}'s T/C &amp; Refund Policy</a>
          </span>
        ))}
      </div>
    </aside>
  )
}
