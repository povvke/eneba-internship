import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCategories } from '../api/categories'
import Brand from './Brand'

type Props = {
  open: boolean
  onClose: () => void
}

/** Left slide-in panel listing every category, opened from the header's burger button. */
export default function CategoryDrawer({ open, onClose }: Props) {
  // Load categories the first time the drawer opens, then keep them.
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    if (open) setWanted(true)
  }, [open])
  const categories = useCategories(wanted)
  const closeRef = useRef<HTMLButtonElement>(null)

  // While open: Escape closes, the page behind doesn't scroll, focus starts on the close button.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const prevOverflow = document.body.style.overflow
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  return (
    <>
      <div className={`drawer-backdrop${open ? ' drawer-backdrop--open' : ''}`} onClick={onClose} aria-hidden />
      <aside
        id="category-drawer"
        className={`drawer${open ? ' drawer--open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Categories"
        inert={!open}
      >
        <div className="drawer__head">
          <Brand />
          <button ref={closeRef} type="button" className="drawer__close" aria-label="Close categories" onClick={onClose}>
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden>
              <path d="M1 1l13 13M14 1L1 14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav className="drawer__body">
          {categories === null ? (
            <p className="drawer__status">Loading…</p>
          ) : categories.length === 0 ? (
            <p className="drawer__status">Couldn't load categories.</p>
          ) : (
            <ul className="drawer__list">
              <li>
                <Link to="/store" className="drawer__link" onClick={onClose}>
                  All offers
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  {/* PLACEHOLDER: the store page ignores ?category= until filtering is built. */}
                  <Link to={`/store?category=${c.id}`} className="drawer__link" onClick={onClose}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
      </aside>
    </>
  )
}
