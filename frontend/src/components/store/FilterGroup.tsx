import { useId, useState, type ReactNode } from 'react'
import type { FacetOption } from '../../api/store'

const VISIBLE = 8 // options shown before "N more"

export function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`chevron${open ? ' chevron--open' : ''}`} width="12" height="8" viewBox="0 0 12 8" aria-hidden>
      <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Collapsible sidebar group: header button + body. */
export function Group({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const bodyId = useId()
  return (
    <div className="sf-group">
      <button type="button" className="sf-group__head" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((v) => !v)}>
        <span>{title}</span>
        {count ? <span className="sf-group__badge">{count}</span> : <span />}
        <Chevron open={open} />
      </button>
      <div id={bodyId} className="sf-group__body" hidden={!open}>
        {children}
      </div>
    </div>
  )
}

type Props = {
  title: string
  name: string // URL key, used for input ids
  options: FacetOption[]
  selected: string[] // option keys (id or name)
  keyOf: (o: FacetOption) => string
  onToggle: (key: string) => void
  searchable?: boolean
  /** Render just the list (no collapsible sidebar header), e.g. inside a filter chip's panel. */
  bare?: boolean
}

/**
 * Checkbox list with counts (from the API). Options with no matches are hidden
 * unless already ticked. Long lists get a search box and "N more".
 */
export default function FilterGroup({ title, name, options, selected, keyOf, onToggle, searchable, bare }: Props) {
  const [showAll, setShowAll] = useState(false)
  const [find, setFind] = useState('')
  const idBase = useId()

  const available = options.filter((o) => o.count > 0 || selected.includes(keyOf(o)))
  if (available.length === 0) return null

  const needle = find.trim().toLowerCase()
  const matching = needle ? available.filter((o) => o.name.toLowerCase().includes(needle)) : available
  const shown = showAll || needle ? matching : matching.slice(0, VISIBLE)
  const hidden = matching.length - shown.length

  const body = (
    <>
      {searchable && available.length > VISIBLE && (
        <div className="sf-find">
          <input
            className="sf-input"
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            aria-label={`Search filter options - ${title}`}
          />
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <circle cx="10.5" cy="10.5" r="7" />
            <path d="m16 16 5 5" strokeLinecap="round" />
          </svg>
        </div>
      )}
      <ul className="sf-options">
        {shown.map((o) => {
          const key = keyOf(o)
          const id = `${idBase}-${name}-${key}`
          const checked = selected.includes(key)
          return (
            <li key={key}>
              <label className="sf-check" htmlFor={id}>
                <input id={id} type="checkbox" checked={checked} onChange={() => onToggle(key)} />
                <span className="sf-check__box" aria-hidden />
                <span className="sf-check__label">{o.name}</span>
                <span className="sf-check__count">{o.count}</span>
              </label>
            </li>
          )
        })}
        {shown.length === 0 && <li className="sf-none">No matching options</li>}
      </ul>
      {!needle && (hidden > 0 || showAll) && matching.length > VISIBLE && (
        <button type="button" className="sf-more" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show less' : `${hidden} more`} <Chevron open={showAll} />
        </button>
      )}
    </>
  )
  return bare ? body : (
    <Group title={title} count={selected.length}>
      {body}
    </Group>
  )
}
