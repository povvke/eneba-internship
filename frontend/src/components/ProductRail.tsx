import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../data/products'
import ProductCard from './ProductCard'
import SectionTitle from './SectionTitle'

type Props = {
  title: string
  /** Optional tooltip next to the title explaining the section. */
  info?: ReactNode
  items: Product[]
  /** Where the "Show all" button goes. Omit to hide the button. */
  showAllHref?: string
}

/** Section title + horizontally scrollable row of cards (5 visible) + arrow buttons. */
export default function ProductRail({ title, info, items, showAllHref }: Props) {
  const track = useRef<HTMLDivElement>(null)
  // Disable the back button at the start of the row and forward at the end.
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  const updateEnds = useCallback(() => {
    const el = track.current
    if (!el) return
    setAtStart(el.scrollLeft <= 1)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1)
  }, [])

  useEffect(() => {
    updateEnds()
    window.addEventListener('resize', updateEnds)
    return () => window.removeEventListener('resize', updateEnds)
  }, [updateEnds, items])

  // Scroll by one "page" of visible cards.
  const scroll = (dir: 1 | -1) => {
    const el = track.current
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' })
  }

  return (
    <section className="section">
      <SectionTitle title={title} info={info} />

      <div className="rail">
        <button
          type="button"
          className="rail__btn rail__btn--prev"
          aria-label="Scroll left"
          disabled={atStart}
          onClick={() => scroll(-1)}
        >
          <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
            <path
              fill="currentColor"
              d="M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z"
            />
          </svg>
        </button>
        <div className="rail__track" ref={track} onScroll={updateEnds}>
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <button
          type="button"
          className="rail__btn rail__btn--next"
          aria-label="Scroll right"
          disabled={atEnd}
          onClick={() => scroll(1)}
        >
          <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
            <path
              fill="currentColor"
              d="M.65.64c-.2.2-.2.51 0 .7L7.24 7.5.65 13.66c-.2.19-.2.5 0 .7.21.19.55.19.75 0l6.95-6.5c.1-.1.15-.22.15-.35a.49.49 0 0 0-.15-.35L1.4.66A.54.54 0 0 0 .65.64z"
            />
          </svg>
        </button>
      </div>

      {showAllHref && (
        <Link to={showAllHref} className="show-all" aria-label={`Show all - ${title}`}>Show all</Link>
      )}
    </section>
  )
}
