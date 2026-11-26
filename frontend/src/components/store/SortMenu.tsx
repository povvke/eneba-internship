import { useEffect, useId, useRef, useState } from 'react'
import { Chevron } from './FilterGroup'

type Option = { value: string; label: string }

/** "Popularity: Most popular ▾" dropdown with a radio list, like the reference page. */
export default function SortMenu({ options, value, onChange }: { options: Option[]; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  const current = options.find((o) => o.value === value) ?? options[0]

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
    <div className="sort" ref={root}>
      <button
        type="button"
        className="sort__button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <path d="M5 4v16M2 17l3 3 3-3M11 6h10M11 11h7M11 16h4" />
        </svg>
        <span>
          <span className="visually-hidden">Sort by: </span>
          {current.label}
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <fieldset className="sort__menu" id={listId}>
          <legend className="sort__legend">Sort by</legend>
          {options.map((o) => (
            <label key={o.value} className="sort__option">
              <input
                type="radio"
                name={`${listId}-sort`}
                value={o.value}
                checked={o.value === current.value}
                onChange={() => {
                  onChange(o.value)
                  setOpen(false)
                }}
              />
              <span className="sort__radio" aria-hidden />
              {o.label}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  )
}
