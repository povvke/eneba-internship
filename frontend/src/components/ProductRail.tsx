import { useRef } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../data/products'
import ProductCard from './ProductCard'

type Props = {
  title: string
  items: Product[]
  /** Where the "Show all" button goes. Omit to hide the button. */
  showAllHref?: string
}

/** Section title + horizontally scrollable row of cards (5 visible) + arrow buttons. */
export default function ProductRail({ title, items, showAllHref }: Props) {
  const track = useRef<HTMLDivElement>(null)

  // Scroll by one "page" of visible cards.
  const scroll = (dir: 1 | -1) => {
    const el = track.current
    if (el) el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' })
  }

  return (
    <section className="section">
      <div className="section__head">
        <h2 className="section__title">{title}</h2>
      </div>

      <div className="rail">
        <button type="button" className="rail__btn rail__btn--prev" aria-label="Scroll left" onClick={() => scroll(-1)}>‹</button>
        <div className="rail__track" ref={track}>
          {items.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
        <button type="button" className="rail__btn rail__btn--next" aria-label="Scroll right" onClick={() => scroll(1)}>›</button>
      </div>

      {showAllHref && (
        <Link to={showAllHref} className="show-all" aria-label={`Show all - ${title}`}>Show all</Link>
      )}
    </section>
  )
}
