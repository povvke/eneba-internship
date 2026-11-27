import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { CartContext, MAX_LINES, MAX_QUANTITY, type CartLine, type CartState } from './cart'

const storageKey = (userId: number) => `vexora.cart.${userId}`

const isLine = (v: unknown): v is CartLine => {
  const l = v as CartLine
  return (
    typeof l === 'object' && l !== null &&
    Number.isInteger(l.offerId) && Number.isInteger(l.productId) && typeof l.name === 'string' &&
    Number.isInteger(l.priceCents) && Number.isInteger(l.quantity) && l.quantity >= 1 &&
    typeof l.seller === 'object' && l.seller !== null
  )
}

function load(userId: number | null): CartLine[] {
  if (userId == null) return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter(isLine).slice(0, MAX_LINES).map((l) => ({ ...l, quantity: Math.min(l.quantity, MAX_QUANTITY) }))
      : []
  } catch {
    return [] // corrupt or blocked storage: start empty
  }
}

function save(userId: number, lines: CartLine[]) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(lines))
  } catch {
    // storage full or blocked: the cart still works for this page view
  }
}

/** Cart state for the logged-in user, kept in localStorage. Must sit inside the router. */
export default function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState(() => ({ userId, lines: load(userId) }))
  const [open, setOpen] = useState(false)

  // Logged in as someone else (or out): show that user's cart.
  if (state.userId !== userId) {
    setState({ userId, lines: load(userId) })
    setOpen(false)
  }

  // Keep tabs in sync: another tab changed this user's cart.
  useEffect(() => {
    if (userId == null) return
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey(userId)) setState({ userId, lines: load(userId) })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [userId])

  const commit = useCallback(
    (change: (lines: CartLine[]) => CartLine[]) =>
      setState((s) => {
        if (s.userId == null) return s
        const lines = change(s.lines)
        save(s.userId, lines)
        return { ...s, lines }
      }),
    [],
  )

  const value = useMemo<CartState>(() => {
    const from = location.pathname + location.search
    return {
      lines: state.lines,
      open,
      setOpen,
      add: (line, opts) => {
        if (userId == null) {
          navigate('/login', { state: { from } })
          return false
        }
        commit((lines) => {
          const existing = lines.find((l) => l.offerId === line.offerId)
          if (existing) {
            return lines.map((l) =>
              l.offerId === line.offerId ? { ...l, ...line, quantity: Math.min(l.quantity + 1, MAX_QUANTITY) } : l,
            )
          }
          return [...lines, { ...line, quantity: 1 }].slice(-MAX_LINES)
        })
        if (opts?.open) setOpen(true)
        return true
      },
      setQuantity: (offerId, quantity) =>
        commit((lines) =>
          lines.map((l) => (l.offerId === offerId ? { ...l, quantity: Math.max(1, Math.min(quantity, MAX_QUANTITY)) } : l)),
        ),
      remove: (offerId) => commit((lines) => lines.filter((l) => l.offerId !== offerId)),
      replace: (lines) => commit(() => lines),
    }
  }, [state.lines, open, userId, navigate, location.pathname, location.search, commit])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
