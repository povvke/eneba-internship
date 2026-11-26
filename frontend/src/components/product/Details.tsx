import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { ProductDetail, ReqRow } from '../../api/product'
import Stars from './Stars'

const COLLAPSED = 450 // px, like the reference page

/** Split text into paragraphs on blank lines, keeping single line breaks. */
function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i}>{p}</p>
        ))}
    </>
  )
}

function Tabs<T extends string>({ tabs, active, onChange }: { tabs: { id: T; label: string }[]; active: T; onChange: (t: T) => void }) {
  return (
    <div className="pdp-tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={t.id === active}
          className={`pdp-tab${t.id === active ? ' pdp-tab--active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

function SpecTable({ rows }: { rows: ReqRow[] }) {
  return (
    <ul className="pdp-spec">
      {rows.map((r, i) => (
        <li key={i}>
          <span className="pdp-spec__label">{r.label}</span>
          <span className="pdp-spec__value">{r.value}</span>
        </li>
      ))}
    </ul>
  )
}

function Description({ product }: { product: ProductDetail }) {
  const [tab, setTab] = useState<'description' | 'guide'>('description')
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const s = product.reviewSummary

  // Only offer "Read more" when the text is taller than the collapsed height.
  useLayoutEffect(() => {
    const el = body.current
    if (el) setOverflows(el.scrollHeight > COLLAPSED + 40)
  }, [tab, product.id])

  const collapsed = overflows && !expanded

  return (
    <>
      <Tabs
        tabs={[
          { id: 'description', label: 'Description' },
          { id: 'guide', label: 'Activation guide' },
        ]}
        active={tab}
        onChange={(t) => {
          setTab(t)
          setExpanded(false)
        }}
      />
      <div ref={body} className={`pdp-panel pdp-desc${collapsed ? ' pdp-desc--collapsed' : ''}`}>
        {tab === 'description' ? (
          <>
            <h3>{product.name}</h3>
            {s.count > 0 && (
              <div className="pdp-desc__rating">
                <Stars value={s.average} size={20} />
                <span>
                  <strong>{s.average.toFixed(2)}</strong> / 5 from {s.count} {s.count === 1 ? 'rating' : 'ratings'}
                </span>
              </div>
            )}
            {product.description ? <Paragraphs text={product.description} /> : <p>No description available.</p>}
          </>
        ) : (
          <>
            <h3>How to activate on {product.platform.name}</h3>
            {product.platform.guide ? (
              <ol className="pdp-guide">
                {product.platform.guide
                  .split('\n')
                  .map((l) => l.replace(/^\s*\d+\.\s*/, '').trim())
                  .filter(Boolean)
                  .map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
              </ol>
            ) : (
              <p>No activation guide available.</p>
            )}
          </>
        )}
        {overflows && (
          <button type="button" className="pdp-desc__more" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
    </>
  )
}

function Requirements({ product }: { product: ProductDetail }) {
  const { minimum, recommended } = product.requirements
  // Console keys have no PC requirements (RAWG lists PC specs for every game).
  if (!product.system || (!minimum?.length && !recommended?.length)) return null
  const os = product.system.toUpperCase()

  return (
    <section className="pdp-section" id="requirements">
      <h2 className="pdp-h2">System requirements</h2>
      <div className="pdp-panel pdp-req">
        <div className="pdp-req__tabs">
          <Tabs tabs={[{ id: os, label: os }]} active={os} onChange={() => {}} />
        </div>
        {minimum?.length ? (
          <>
            <h3 className="pdp-req__title">Minimum system requirements</h3>
            <SpecTable rows={minimum} />
          </>
        ) : null}
        {recommended?.length ? (
          <>
            <h3 className="pdp-req__title">Recommended system requirements</h3>
            <SpecTable rows={recommended} />
          </>
        ) : null}
      </div>
    </section>
  )
}

function OtherDetails({ product }: { product: ProductDetail }) {
  const d = product.details
  const rows: ReqRow[] = []
  if (product.releaseDate)
    rows.push({
      label: 'Release date',
      value: new Date(product.releaseDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
    })
  if (d.publishers?.length) rows.push({ label: d.publishers.length > 1 ? 'Publishers' : 'Publisher', value: d.publishers.join(', ') })
  if (d.developers?.length) rows.push({ label: d.developers.length > 1 ? 'Developers' : 'Developer', value: d.developers.join(', ') })
  rows.push({ label: 'Works on', value: product.system ?? product.platform.name })
  if (d.metacritic != null) rows.push({ label: 'Metacritic', value: `${d.metacritic} / 100` })

  return (
    <section className="pdp-section">
      <h2 className="pdp-h2">Other details</h2>
      <div className="pdp-panel pdp-other">
        <ul className="pdp-spec">
          {rows.map((r) => (
            <li key={r.label}>
              <span className="pdp-spec__label">{r.label}</span>
              <span className="pdp-spec__value">{r.value}</span>
            </li>
          ))}
          {d.website && (
            <li>
              <span className="pdp-spec__label">Website</span>
              <span className="pdp-spec__value">
                <a className="pdp-link" href={d.website} target="_blank" rel="noreferrer noopener">
                  {d.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                </a>
              </span>
            </li>
          )}
        </ul>
        {d.ageRating && (
          <span className="pdp-age" title="Age rating">
            {d.ageRating}
          </span>
        )}
      </div>
    </section>
  )
}

/** Product Details (tags + description/guide tabs), system requirements, other details. */
export default function Details({ product }: { product: ProductDetail }) {
  return (
    <>
      <section className="pdp-section">
        <h2 className="pdp-h2">Product Details</h2>
        {product.genres.length > 0 && (
          <ul className="pdp-tags">
            {product.genres.map((g) => (
              <li key={g.id}>
                {/* PLACEHOLDER: the store page ignores ?genre= until filtering is built. */}
                <Link to={`/store?genre=${g.id}`} className="pdp-tag">
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Description product={product} />
      </section>
      <Requirements product={product} />
      <OtherDetails product={product} />
    </>
  )
}
