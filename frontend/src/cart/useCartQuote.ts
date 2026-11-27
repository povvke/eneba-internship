import { useEffect, useRef, useState } from 'react'
import { fetchQuote, type Quote } from '../api/cart'
import { useAuth } from '../auth/context'
import { useCart, type CartLine } from './cart'

/** The cart's offers + quantities: the quote request and its cache key. */
const quoteKey = (lines: CartLine[]) => lines.map((l) => `${l.offerId}x${l.quantity}`).join(',')

/**
 * Confirms the localStorage cart with the backend (POST /api/cart/quote):
 * current prices, stock and totals. Debounced, refetched only when offers or
 * quantities change. The answer is folded back into the stored cart (fresh
 * prices, offers that no longer exist removed and listed in `removed`).
 */
export function useCartQuote() {
  const { user } = useAuth()
  const cart = useCart()
  const key = quoteKey(cart.lines)
  const [result, setResult] = useState<{ key: string; data?: Quote; error?: string } | null>(null)
  const [removed, setRemoved] = useState<string[]>([])

  // Latest cart for the async callback.
  const latest = useRef({ lines: cart.lines, replace: cart.replace })
  useEffect(() => {
    latest.current = { lines: cart.lines, replace: cart.replace }
  })

  useEffect(() => {
    if (!user || key === '') return
    const ctrl = new AbortController()
    const t = window.setTimeout(() => {
      const items = key.split(',').map((s) => {
        const [offerId, quantity] = s.split('x').map(Number)
        return { offerId, quantity }
      })
      fetchQuote(items, ctrl.signal)
        .then((data) => {
          setResult({ key, data })
          const { lines, replace } = latest.current
          const fresh = new Map(data.items.map((i) => [i.offerId, i]))
          const gone = lines.filter((l) => !fresh.has(l.offerId))
          const next = lines
            .filter((l) => fresh.has(l.offerId))
            .map((l) => {
              const q = fresh.get(l.offerId)!
              const seller = { id: q.seller.id, name: q.seller.name, avatar: q.seller.avatar }
              return { ...l, name: q.name, cover: q.cover, priceCents: q.priceCents, seller }
            })
          const changed =
            gone.length > 0 ||
            next.some((l, i) => l.priceCents !== lines[i].priceCents || l.name !== lines[i].name)
          if (gone.length) setRemoved(gone.map((l) => l.name))
          if (changed) replace(next)
        })
        .catch((err: unknown) => {
          if (ctrl.signal.aborted) return
          console.error('Cart quote failed', err)
          setResult({ key, error: err instanceof Error ? err.message : 'Request failed' })
        })
    }, 300)
    return () => {
      window.clearTimeout(t)
      ctrl.abort()
    }
  }, [user, key])

  const current = result?.key === key ? result : null
  return {
    quote: current?.data,
    error: current?.error,
    /** Waiting for the first answer for the current cart */
    checking: key !== '' && !current,
    removed,
  }
}
