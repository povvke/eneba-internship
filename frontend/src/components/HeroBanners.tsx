import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

type Banner = {
  id: number
  link: string
  image: string
  title: string | null
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; banners: Banner[] }

/**
 * Full-width row of banners loaded from GET /api/banners.
 * The active one is expanded (~60% width), the others are collapsed strips.
 * Clicking a strip expands it; the button inside is the banner's link.
 */
export default function HeroBanners() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [active, setActive] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    fetch('/api/banners', { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<Banner[]>
      })
      .then((banners) => setState({ status: 'ready', banners }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          console.error('Failed to load banners', err)
          setState({ status: 'error' })
        }
      })
    return () => ctrl.abort()
  }, [])

  if (state.status === 'loading') {
    return (
      <div className="hero hero--loading" aria-busy="true" aria-label="Loading banners">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`hero__slide${i === 0 ? ' hero__slide--active' : ''}`} />
        ))}
      </div>
    )
  }

  if (state.status === 'error' || state.banners.length === 0) return null

  return (
    <div className="hero">
      {state.banners.map((b, i) => {
        const isActive = i === active
        const title = b.title ?? 'Featured deal'
        return (
          <div
            key={b.id}
            className={`hero__slide${isActive ? ' hero__slide--active' : ''}`}
            onClick={() => setActive(i)}
          >
            {/* Fixed-size image layer: widening the slide reveals it instead of rescaling it */}
            <span className="hero__bg" style={{ backgroundImage: `url(${JSON.stringify(b.image)})` }} aria-hidden />
            <div className="hero__content" aria-hidden={!isActive}>
              <span className="hero__kicker">Featured</span>
              <h2 className="hero__title">{title}</h2>
              <Link
                to={b.link}
                className="btn btn--primary btn--lg"
                style={{ alignSelf: 'flex-start' }}
                tabIndex={isActive ? 0 : -1}
              >
                View deal
              </Link>
            </div>
            <button
              type="button"
              className="hero__label"
              aria-label={`Show ${title} banner`}
              tabIndex={isActive ? -1 : 0}
            >
              <span className="hero__label-text">{title}</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
