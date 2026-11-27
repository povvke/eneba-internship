import type { Product } from '../data/products'
import { toProduct, type ApiProduct } from './products'

export type FacetOption = { id?: number; name: string; count: number }

export type StoreResponse = {
  total: number
  page: number
  pages: number
  limit: number
  order: string
  results: Product[]
  facets: {
    categories: FacetOption[]
    platforms: FacetOption[]
    genres: FacetOption[]
    systems: FacetOption[]
    regions: FacetOption[]
  }
}

/** Sort options, in the reference page's order. "relevance" is only offered while searching. */
export const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'date_desc', label: 'Date: Newest First' },
  { value: 'date_asc', label: 'Date: Oldest First' },
  { value: 'most_popular', label: 'Popularity: Most popular' },
  { value: 'name_asc', label: 'Alphabet: A-Z' },
  { value: 'name_desc', label: 'Alphabet: Z-A' },
]
export const RELEVANCE = { value: 'relevance', label: 'Relevance: Best match' }

/**
 * GET /api/store (or /api/wishlist, the same listing limited to the user's
 * favorites) with the page's URL query passed straight through.
 */
export async function fetchStore(
  query: string,
  signal?: AbortSignal,
  { endpoint = '/api/store', headers }: { endpoint?: string; headers?: Record<string, string> } = {},
): Promise<StoreResponse> {
  const r = await fetch(`${endpoint}?${query}`, { signal, headers })
  if (!r.ok) {
    const body = (await r.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? `HTTP ${r.status}`)
  }
  const data = (await r.json()) as Omit<StoreResponse, 'results'> & { results: ApiProduct[] }
  return { ...data, results: data.results.map(toProduct) }
}
