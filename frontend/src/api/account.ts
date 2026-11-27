import { AuthError, authHeaders } from './auth'

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(path, { ...init, headers: { ...authHeaders(), ...init.headers } })
  if (r.status === 204) return undefined as T
  const body = (await r.json().catch(() => null)) as T | { error?: string } | null
  if (!r.ok) throw new AuthError((body as { error?: string } | null)?.error ?? `HTTP ${r.status}`, r.status)
  return body as T
}

/** Ids of every product the user has favorited. */
export const fetchWishlistIds = (signal?: AbortSignal) => call<number[]>('/api/wishlist/ids', { signal })

export const setFavorite = (productId: number, saved: boolean) =>
  call<void>(`/api/wishlist/${productId}`, { method: saved ? 'PUT' : 'DELETE' })

export type OrderItem = {
  productId: number
  name: string
  cover: string | null
  platform: string
  region: string
  seller: string
  unitPriceCents: number
  quantity: number
}

export type Order = {
  id: number
  createdAt: string
  status: 'pending' | 'paid' | 'failed'
  totalCents: number
  items: OrderItem[]
}

export const ORDER_STATUS: Record<Order['status'], string> = { paid: 'Completed', pending: 'Pending payment', failed: 'Failed' }

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export const formatOrderDate = (iso: string) => dateFmt.format(new Date(iso))

export const fetchOrders = (signal?: AbortSignal) => call<Order[]>('/api/orders', { signal })

export type OrderDetailItem = OrderItem & {
  /** order_item id, used to fetch its keys */
  id: number
  /** How many keys were delivered for this item */
  keys: number
}

export type OrderDetail = Omit<Order, 'items'> & {
  paymentProvider: string | null
  paymentRef: string | null
  items: OrderDetailItem[]
}

export const fetchOrder = (id: number, signal?: AbortSignal) => call<OrderDetail>(`/api/orders/${id}`, { signal })

/** The license keys bought with one order item. */
export const fetchItemKeys = (orderId: number, itemId: number) =>
  call<{ keys: string[] }>(`/api/orders/${orderId}/items/${itemId}/keys`).then((r) => r.keys)
