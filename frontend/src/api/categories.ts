import { useEffect, useState } from 'react'

export type Category = {
  id: number
  name: string
  icon: string | null
}

// One request per page load, shared by every component that needs categories.
let cached: Promise<Category[]> | null = null

export function fetchCategories(): Promise<Category[]> {
  if (!cached) {
    cached = fetch('/api/categories')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<Category[]>
      })
      .catch((err: unknown) => {
        cached = null // allow a retry next time
        throw err
      })
  }
  return cached
}

/**
 * Categories from GET /api/categories.
 * Returns null while loading (or until `enabled`), [] if loading failed.
 */
export function useCategories(enabled = true): Category[] | null {
  const [categories, setCategories] = useState<Category[] | null>(null)

  useEffect(() => {
    if (!enabled) return
    let active = true
    fetchCategories()
      .then((c) => active && setCategories(c))
      .catch((err: unknown) => {
        console.error('Failed to load categories', err)
        if (active) setCategories([])
      })
    return () => {
      active = false
    }
  }, [enabled])

  return categories
}
