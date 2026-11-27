import { AuthError, authHeaders } from './auth'

export type PaymentMethodId = 'card' | 'bank' | 'mobile' | 'crypto' | 'giftcard' | 'voucher'

/** Places a paid order (demo: payment always succeeds). Returns the new order id. */
export async function placeOrder(body: {
  items: { offerId: number; quantity: number }[]
  paymentMethod: PaymentMethodId
  cardLast4?: string
}): Promise<number> {
  const r = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(body),
  })
  const data = (await r.json().catch(() => null)) as { orderId?: number; error?: string } | null
  if (!r.ok || data?.orderId == null) throw new AuthError(data?.error ?? `HTTP ${r.status}`, r.status)
  return data.orderId
}
