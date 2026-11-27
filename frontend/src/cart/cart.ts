import { createContext, useContext } from 'react'
import type { Offer, ProductDetail } from '../api/product'

/**
 * One cart line. The cart lives in localStorage (per user, no reservations),
 * so each line keeps a snapshot of what it shows; the checkout page refreshes
 * prices and stock from the backend (POST /api/cart/quote).
 */
export type CartLine = {
  offerId: number
  productId: number
  name: string
  cover: string | null
  platform: string
  region: string
  seller: { id: number; name: string; avatar: string | null }
  priceCents: number
  /** Cashback per unit as shown on the offer: an amount (>= €1) or a percentage. */
  cashbackCents: number | null
  cashbackPercent: number | null
  quantity: number
}

export const MAX_QUANTITY = 10 // per line; keep in sync with backend/cart.go
export const MAX_LINES = 50

/** Flat €1.30 service fee per purchase (same as backend/cart.go). */
export const SERVICE_FEE_CENTS = 130
export const serviceFeeCents = (subtotal: number) => (subtotal > 0 ? SERVICE_FEE_CENTS : 0)

/** Cashback for a line, in cents (approximate for percentage cashback; the quote is exact). */
export const lineCashbackCents = (l: Pick<CartLine, 'priceCents' | 'cashbackCents' | 'cashbackPercent' | 'quantity'>) =>
  l.cashbackCents != null
    ? l.cashbackCents * l.quantity
    : l.cashbackPercent != null
      ? Math.round((l.priceCents * l.cashbackPercent) / 100) * l.quantity
      : 0

export function cartTotals(lines: CartLine[]) {
  const subtotal = lines.reduce((s, l) => s + l.priceCents * l.quantity, 0)
  const fee = serviceFeeCents(subtotal)
  return {
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal,
    fee,
    total: subtotal + fee,
    cashback: lines.reduce((s, l) => s + lineCashbackCents(l), 0),
  }
}

/** Snapshot of an offer for the cart. */
export const lineFromOffer = (product: ProductDetail, offer: Offer): Omit<CartLine, 'quantity'> => ({
  offerId: offer.id,
  productId: product.id,
  name: product.name,
  cover: product.cover,
  platform: product.platform.name,
  region: product.region,
  seller: { id: offer.seller.id, name: offer.seller.name, avatar: offer.seller.avatar },
  priceCents: offer.priceCents,
  cashbackCents: offer.cashbackCents,
  cashbackPercent: offer.cashbackPercent,
})

export type CartState = {
  lines: CartLine[]
  /** Adds one unit (or a new line). Logged-out users are sent to log in instead. */
  add: (line: Omit<CartLine, 'quantity'>, opts?: { open?: boolean }) => boolean
  setQuantity: (offerId: number, quantity: number) => void
  remove: (offerId: number) => void
  /** Replaces lines wholesale, e.g. with fresh prices from the quote. */
  replace: (lines: CartLine[]) => void
  /** Header dropdown visibility (opened after adding an item). */
  open: boolean
  setOpen: (open: boolean) => void
}

export const CartContext = createContext<CartState | null>(null)

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
