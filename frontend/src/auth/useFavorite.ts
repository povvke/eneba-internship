import type { MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context'
import { useWishlist } from './wishlist'

/** Saved state + click handler for a product's favorite (bookmark) button. */
export function useFavorite(productId: number) {
  const { user } = useAuth()
  const wishlist = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()

  const onClick = (e: MouseEvent) => {
    e.preventDefault() // cards are links
    e.stopPropagation()
    if (!user) {
      // Log in first, then come back here.
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    void wishlist.toggle(productId)
  }

  return { saved: wishlist.isSaved(productId), onClick }
}
