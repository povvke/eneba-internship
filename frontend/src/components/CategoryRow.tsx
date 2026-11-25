import { Link } from 'react-router-dom'
import { useCategories } from '../api/categories'
import CategoryIcon from './CategoryIcon'

/** Homepage category row, loaded from GET /api/categories. */
export default function CategoryRow() {
  const categories = useCategories()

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
