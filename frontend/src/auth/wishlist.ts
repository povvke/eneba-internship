import { createContext, useContext } from 'react'

export type WishlistState = {
  /** Favorited product ids (empty when logged out). */
  ids: ReadonlySet<number>
  /** Bumped after every change, so lists of favorites know to refetch. */
  version: number
  isSaved: (productId: number) => boolean
  /** Adds or removes a favorite (optimistic; reverts if the request fails). */
  toggle: (productId: number) => Promise<void>
}

export const WishlistContext = createContext<WishlistState | null>(null)

export function useWishlist(): WishlistState {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside <WishlistProvider>')
  return ctx
}
