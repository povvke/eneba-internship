import type { ApiProduct } from './products'

/** GET /api/search response. Prices are in cents. */
export type SearchResult = {
  query: string
  total: number
  results: ApiProduct[]
}

export async function searchProducts(q: string, signal?: AbortSignal): Promise<SearchResult> {
  const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, { signal })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return (await r.json()) as SearchResult
}
