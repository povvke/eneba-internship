// Mock catalogue. All product names, platforms and sellers are fictional.
// PLACEHOLDER: replace with data fetched from the Go backend (e.g. GET /api/products).

export type Product = {
  id: string
  title: string
  platform: string
  region: string
  oldPrice?: number
  price: number
  /** Cashback in euros (shown as an amount). */
  cashback?: number
  /** Cashback as a % of the price; the API sends this instead of an amount when it's under €1. */
  cashbackPercent?: number
  art: 1 | 2 | 3 | 4 | 5 | 6
  /** Real cover image URL; when missing the card shows the gradient placeholder. */
  cover?: string | null
  /** Cheapest offer and its seller (from the API); without them the card has no "Add to cart". */
  offerId?: number
  seller?: { id: number; name: string; avatar: string | null }
}

export const products: Product[] = [
  { id: 'starfall-odyssey', title: 'Starfall Odyssey (PC) Key GLOBAL', platform: 'PC Launcher', region: 'Global', oldPrice: 59.99, price: 17.49, cashback: 1.75, art: 1 },
  { id: 'neon-drift', title: 'Neon Drift: Turbo Edition (PC) Key GLOBAL', platform: 'PC Launcher', region: 'Global', oldPrice: 29.99, price: 9.12, cashback: 0.91, art: 2 },
  { id: 'hollow-crown', title: 'Hollow Crown Deluxe Console Key EUROPE', platform: 'Console', region: 'Europe', oldPrice: 69.99, price: 31.8, art: 3 },
  { id: 'pixel-farmstead', title: 'Pixel Farmstead Gift GLOBAL', platform: 'PC Gift', region: 'Global', oldPrice: 14.99, price: 6.4, cashback: 0.64, art: 4 },
  { id: 'iron-tide', title: 'Iron Tide: Warfront (PC) Key GLOBAL', platform: 'PC Launcher', region: 'Global', price: 24.99, art: 5 },
  { id: 'gift-card-50', title: 'Store Gift Card 50 EUR Key EUROPE', platform: 'Gift Card', region: 'Europe', price: 47.9, cashback: 2.4, art: 6 },
  { id: 'last-ember', title: 'The Last Ember Remastered Console Key GLOBAL', platform: 'Console', region: 'Global', oldPrice: 39.99, price: 12.3, art: 1 },
  { id: 'quiet-orbit', title: 'Quiet Orbit (PC) Key GLOBAL', platform: 'PC Launcher', region: 'Global', oldPrice: 19.99, price: 4.99, cashback: 0.5, art: 3 },
  { id: 'mythic-league-pts', title: 'Mythic League 2800 Points Top-up GLOBAL', platform: 'Mobile', region: 'Global', price: 21.15, art: 2 },
  { id: 'sunken-city', title: 'Sunken City: Depths (PC) Key GLOBAL', platform: 'PC Launcher', region: 'Global', oldPrice: 49.99, price: 22.0, art: 4 },
  { id: 'arcade-pass', title: 'Arcade Pass 3 Months Subscription GLOBAL', platform: 'Subscription', region: 'Global', oldPrice: 29.99, price: 19.99, art: 5 },
  { id: 'rogue-garden', title: 'Rogue Garden (PC) Gift GLOBAL', platform: 'PC Gift', region: 'Global', oldPrice: 12.99, price: 3.85, cashback: 0.39, art: 6 },
]

export const euro = (n: number) => `€${n.toFixed(2)}`
export const discount = (p: Product) =>
  p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0
