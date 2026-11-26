import type { Product } from '../data/products'

export type Section = 'featured' | 'deals' | 'bestsellers' | 'latest'

/** Shape returned by GET /api/products. Prices are in cents. */
export type ApiProduct = {
  id: number
  name: string
  platform: string
  region: string
  cover: string | null
  priceCents: number
  oldPriceCents: number | null
  /** One of these is set when there is cashback: an amount (>= €1) or a percentage. */
  cashbackCents: number | null
  cashbackPercent: number | null
}

export const toProduct = (p: ApiProduct): Product => ({
  id: String(p.id),
  title: p.name,
  platform: p.platform,
  region: p.region,
  price: p.priceCents / 100,
  oldPrice: p.oldPriceCents != null ? p.oldPriceCents / 100 : undefined,
  cashback: p.cashbackCents != null ? p.cashbackCents / 100 : undefined,
  cashbackPercent: p.cashbackPercent ?? undefined,
  cover: p.cover,
  art: ((p.id % 6) + 1) as Product['art'],
})

export async function fetchSection(section: Section, limit: number, signal?: AbortSignal): Promise<Product[]> {
  const r = await fetch(`/api/products?section=${section}&limit=${limit}`, { signal })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const data = (await r.json()) as ApiProduct[]
  return data.map(toProduct)
}
