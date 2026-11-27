import type { Product } from '../data/products'
import { toProduct, type ApiProduct } from './products'

/** Shapes returned by GET /api/products/{id}. Prices are in cents. */
export type Seller = {
  id: number
  name: string
  verified: boolean
  rating: number | null // 0–5
  saleCount: number
  avatar: string | null
}

export type Offer = {
  id: number
  seller: Seller
  priceCents: number
  oldPriceCents: number | null
  cashbackCents: number | null
  cashbackPercent: number | null
}

export type Review = {
  id: number
  user: string
  avatar: string | null
  text: string | null
  language: string | null
  rating: number // overall
  details: ReviewDetails
  score: number
  createdAt: string
}

/** Per-category ratings (1-5), next to the overall one */
export type ReviewDetails = { gameplay: number; story: number; graphics: number; soundtrack: number }

export type ReqRow = { label: string; value: string }

export type ProductDetail = {
  id: number
  name: string
  region: string
  description: string | null
  cover: string | null
  images: string[]
  releaseDate: string | null
  timesBought: number
  likes: number
  category: { id: number; name: string }
  platform: { id: number; name: string; guide: string | null }
  system: string | null
  genres: { id: number; name: string }[]
  requirements: { minimum: ReqRow[] | null; recommended: ReqRow[] | null }
  details: {
    developers: string[] | null
    publishers: string[] | null
    ageRating: string | null
    metacritic: number | null
    website: string | null
  }
  offers: Offer[] // cheapest first
  bestCashbackOfferId: number | null
  reviewSummary: {
    count: number
    average: number
    distribution: number[] // [1★ … 5★]
    categories: ReviewDetails // averages
  }
  reviews: Review[] // most helpful first
}

export class NotFoundError extends Error {}

export async function fetchProduct(id: number, signal?: AbortSignal): Promise<ProductDetail> {
  const r = await fetch(`/api/products/${id}`, { signal })
  if (r.status === 404) throw new NotFoundError('Product not found')
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return (await r.json()) as ProductDetail
}

export async function fetchSimilar(id: number, signal?: AbortSignal): Promise<Product[]> {
  const r = await fetch(`/api/products/${id}/similar`, { signal })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return ((await r.json()) as ApiProduct[]).map(toProduct)
}

/** €12.34 from cents */
export const centsToEuro = (cents: number) => `€${(cents / 100).toFixed(2)}`

/** Discount percentage, e.g. 72 for -72% */
export const discountPct = (o: { priceCents: number; oldPriceCents: number | null }) =>
  o.oldPriceCents ? Math.round((1 - o.priceCents / o.oldPriceCents) * 100) : 0
