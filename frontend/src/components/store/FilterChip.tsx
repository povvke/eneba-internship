import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Chevron } from './FilterGroup'

type Props = {
  /** Chip text, e.g. "Regions"; also the panel title. */
  label: string
  /** Number of selected options, shown as "Regions (2)". */
  count?: number
  /** Extra text after the label instead of a count, e.g. a price range. */
  detail?: string
  /** Removes this filter entirely. */
  onClear: () => void
  children: ReactNode
}

/** An active filter shown as a chip above the results; it expands into a panel to adjust or clear it. */
export default function FilterChip({ label, count, detail, onClear, children }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLLIElement>(null)
  const panelId = useId()

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <li className="filter-chip" ref={root}>
      <button
        type="button"
        className={`filter-chip__button${open ? ' filter-chip__button--open' : ''}`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span>
          {label}
          {detail ? `: ${detail}` : count ? ` (${count})` : ''}
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <div className="filter-chip__panel" id={panelId} role="dialog" aria-label={label}>
          <div className="filter-chip__head">
            <span>{label}</span>
            <button type="button" className="filter-chip__close" aria-label="Close" onClick={() => setOpen(false)}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
                <path d="M1 1l12 12M13 1 1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="filter-chip__body">{children}</div>
          <div className="filter-chip__foot">
            <button
              type="button"
              className="filter-chip__clear"
              onClick={() => {
                onClear()
                setOpen(false)
              }}
            >
              Clear all
            </button>

          </div>
        </div>
      )}
    </li>
  )
}
