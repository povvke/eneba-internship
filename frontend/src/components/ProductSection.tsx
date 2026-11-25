import { useEffect, useState, type ReactNode } from 'react'
import { fetchSection, type Section } from '../api/products'
import type { Product } from '../data/products'
import ProductRail from './ProductRail'
import SectionTitle from './SectionTitle'

type Props = {
  title: string
  /** Optional tooltip next to the title explaining the section. */
  info?: ReactNode
  section: Section
  limit?: number
  /** Target of the "Show all" button. */
  showAllHref?: string
}

/** A homepage product rail whose cards come from GET /api/products?section=… */
export default function ProductSection({ title, info, section, limit = 12, showAllHref = '/store' }: Props) {
  const [items, setItems] = useState<Product[] | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchSection(section, limit, ctrl.signal)
      .then(setItems)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          console.error(`Failed to load ${section} products`, err)
          setItems([])
        }
      })
    return () => ctrl.abort()
  }, [section, limit])

  if (items === null) {
    return (
      <section className="section" aria-busy="true">
        <SectionTitle title={title} info={info} />
        <div className="rail__track rail__track--loading">
          {Array.from({ length: 5 }, (_, i) => <div key={i} className="card card--skeleton" />)}
        </div>
      </section>
    )
  }
  if (items.length === 0) return null

  return <ProductRail title={title} info={info} items={items} showAllHref={showAllHref} />
}
