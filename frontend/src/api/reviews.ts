import { AuthError, authHeaders } from './auth'

export type Vote = 1 | -1 | 0

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...authHeaders(), ...init.headers } })
  const body = (await r.json().catch(() => null)) as (T & { error?: string }) | null
  if (!r.ok) throw new AuthError(body?.error ?? `HTTP ${r.status}`, r.status)
  return body as T
}

/** Sets this user's vote on a review (0 removes it). Returns the new score. */
export const voteReview = (reviewId: number, value: Vote) =>
  call<{ score: number; myVote: Vote }>(`/api/reviews/${reviewId}/vote`, { method: 'PUT', body: JSON.stringify({ value }) })

/** The user's votes on a product's reviews, and which reviews are their own. */
export const fetchMyVotes = (productId: number, signal?: AbortSignal) =>
  call<{ votes: Record<string, 1 | -1>; own: number[] }>(`/api/products/${productId}/my-votes`, { signal })

/** Languages offered by the review form (same as backend/review_write.go). */
export const REVIEW_LANGUAGES: { code: string; label: string }[] = [
  { code: 'en', label: 'English EU' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'it', label: 'Italiano' },
  { code: 'lt', label: 'Lietuvių' },
  { code: 'pl', label: 'Polski' },
  { code: 'pt', label: 'Português' },
]

export const MIN_REVIEW_TEXT = 150

export type NewReview = {
  overall: number
  gameplay: number
  story: number
  graphics: number
  soundtrack: number
  nickname: string
  language: string
  text: string
}

export type ReviewField = keyof NewReview

/** Posts a review. Errors carry the offending field when the backend names one. */
export async function createReview(productId: number, review: NewReview): Promise<number> {
  const r = await fetch(`/api/products/${productId}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(review),
  })
  const body = (await r.json().catch(() => null)) as { id?: number; error?: string; field?: ReviewField } | null
  if (!r.ok || body?.id == null) {
    const err = new AuthError(body?.error ?? `HTTP ${r.status}`, r.status) as AuthError & { reviewField?: ReviewField }
    err.reviewField = body?.field
    throw err
  }
  return body.id
}

/** Whether the logged-in user has already reviewed the product. */
export const fetchMyReview = (productId: number, signal?: AbortSignal) =>
  call<{ reviewed: boolean }>(`/api/products/${productId}/my-review`, { signal })
