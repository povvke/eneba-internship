import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchWishlistIds, setFavorite } from '../api/account'
import { useAuth } from './context'
import { WishlistContext, type WishlistState } from './wishlist'

const EMPTY: ReadonlySet<number> = new Set()

export default function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [state, setState] = useState<{ userId: number | null; ids: ReadonlySet<number> }>({ userId: null, ids: EMPTY })
  const [version, setVersion] = useState(0)

  // A different (or no) user: drop the previous user's favorites right away.
  if (state.userId !== userId) setState({ userId, ids: EMPTY })

  useEffect(() => {
    if (userId == null) return
    const ctrl = new AbortController()
    fetchWishlistIds(ctrl.signal)
      .then((ids) => setState((s) => (s.userId === userId ? { userId, ids: new Set(ids) } : s)))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) console.error('Loading favorites failed', err)
      })
    return () => ctrl.abort()
  }, [userId])

  const update = useCallback(
    (productId: number, saved: boolean) =>
      setState((s) => {
        const ids = new Set(s.ids)
        if (saved) ids.add(productId)
        else ids.delete(productId)
        return { ...s, ids }
      }),
    [],
  )

  const toggle = useCallback(
    async (productId: number) => {
      const saved = !state.ids.has(productId)
      update(productId, saved)
      try {
        await setFavorite(productId, saved)
        setVersion((v) => v + 1)
      } catch (err) {
        console.error('Updating favorites failed', err)
        update(productId, !saved)
      }
    },
    [state.ids, update],
  )

  const value = useMemo<WishlistState>(
    () => ({ ids: state.ids, version, isSaved: (id) => state.ids.has(id), toggle }),
    [state.ids, version, toggle],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}
