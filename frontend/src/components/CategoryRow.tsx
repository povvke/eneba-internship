import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryIcon from './CategoryIcon'

type Category = {
  id: number
  name: string
  icon: string | null
}

/** Homepage category row, loaded from GET /api/categories. */
export default function CategoryRow() {
  const [categories, setCategories] = useState<Category[] | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    fetch('/api/categories', { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<Category[]>
      })
      .then(setCategories)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          console.error('Failed to load categories', err)
          setCategories([])
        }
      })
    return () => ctrl.abort()
  }, [])

  // Keep the row's height while loading so the page doesn't jump.
  if (categories === null) return <nav className="cat-row cat-row--loading" aria-busy="true" />
  if (categories.length === 0) return null

  return (
    <nav className="cat-row">
      {categories.map((c) => (
        // PLACEHOLDER: the store page ignores ?category= until filtering is built.
        <Link key={c.id} to={`/store?category=${c.id}`} className="cat-row__item">
          <CategoryIcon name={c.icon} />
          {c.name}
        </Link>
      ))}
    </nav>
  )
}
