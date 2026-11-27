import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Offer, ProductDetail } from '../api/product'
import { lineFromOffer, useCart } from './cart'

/**
 * Add-to-cart and buy-now handlers for one offer. Logged-out users are sent
 * to log in (and back here afterwards). `added` is briefly true after adding,
 * for button feedback.
 */
export function useAddToCart(product: ProductDetail, offer: Offer) {
  const cart = useCart()
  const navigate = useNavigate()
  const [added, setAdded] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const addToCart = () => {
    if (!cart.add(lineFromOffer(product, offer))) return
    setAdded(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAdded(false), 1500)
  }

  const buyNow = () => {
    // Already in the cart: just go and pay for it, don't add another one.
    if (cart.lines.some((l) => l.offerId === offer.id) || cart.add(lineFromOffer(product, offer))) navigate('/checkout')
  }

  return { addToCart, buyNow, added }
}
