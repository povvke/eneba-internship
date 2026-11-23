import { useState } from 'react'
import { Link } from 'react-router-dom'

// PLACEHOLDER: static banner content — replace with campaign data / images.
const banners = [
  { label: 'Black Week', kicker: 'Black Week', title: 'Up to 90% off top games', sub: 'Digital keys delivered instantly.', cta: 'Shop deals' },
  { label: 'Mega Giveaway', kicker: 'Giveaway', title: 'Win a mystery bundle', sub: 'New prizes every day this week.', cta: 'Join now' },
  { label: 'Cheap Games', kicker: 'Cheap games', title: 'Everything under €10', sub: 'Hundreds of games on a budget.', cta: 'Browse' },
  { label: 'Leadup Deals', kicker: 'Leadup', title: 'Early deals are live', sub: 'Grab them before they are gone.', cta: 'See deals' },
]

/** One row of banners: the active one is expanded (~60% width), the others are collapsed. */
export default function HeroBanners() {
  const [active, setActive] = useState(0)
  // PLACEHOLDER: no autoplay timer

  return (
    <div className="hero">
      {banners.map((b, i) => {
        const isActive = i === active
        return (
          <div
            key={b.label}
            className={`hero__slide hero__slide--${i + 1}${isActive ? ' hero__slide--active' : ''}`}
            onClick={() => setActive(i)}
          >
            <div className="hero__content" aria-hidden={!isActive}>
              <span className="hero__kicker">{b.kicker}</span>
              <h2 className="hero__title">{b.title}</h2>
              <p className="muted">{b.sub}</p>
              <Link to="/store" className="btn btn--primary btn--lg" style={{ alignSelf: 'flex-start' }} tabIndex={isActive ? 0 : -1}>
                {b.cta}
              </Link>
            </div>
            <button type="button" className="hero__label" aria-label={`Show ${b.label} banner`} tabIndex={isActive ? -1 : 0}>
              {b.label}
            </button>
          </div>
        )
      })}
    </div>
  )
}
