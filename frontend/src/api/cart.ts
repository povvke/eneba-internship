import type { Seller } from './product'
import { AuthError, authHeaders } from './auth'

export type QuoteLine = {
  offerId: number
  productId: number
  name: string
  cover: string | null
  platform: string
  region: string
  seller: Seller
  priceCents: number
  oldPriceCents: number | null
  /** Per unit, raw cents (0 = none) */
  cashbackCents: number
  quantity: number
  /** Unsold keys right now; nothing is reserved for the cart */
  available: number
  lineTotalCents: number
  lineCashbackCents: number
  quantityTooHigh: boolean
}

export type Quote = {
  items: QuoteLine[]
  /** Offers that no longer exist */
  missing: number[]
  subtotalCents: number
  feeCents: number
  totalCents: number
  cashbackCents: number
}

/** Current prices, stock and totals for the cart (called from checkout only). */
export async function fetchQuote(items: { offerId: number; quantity: number }[], signal?: AbortSignal): Promise<Quote> {
  const r = await fetch('/api/cart/quote', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ items }),
  })
  const body = (await r.json().catch(() => null)) as Quote | { error?: string } | null
  if (!r.ok) throw new AuthError((body as { error?: string } | null)?.error ?? `HTTP ${r.status}`, r.status)
  return body as Quote
}
