import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { centsToEuro } from '../api/product'
import { searchProducts, type SearchResult } from '../api/search'

const MIN_CHARS = 2
const DEBOUNCE_MS = 200

/**
 * Header search: typo-tolerant product-name search (GET /api/search) with a
 * quick-results dropdown. Combobox pattern: arrow keys move through the
 * options, Enter opens one, Escape closes. The page behind is blurred while
 * the dropdown is open.
 */
export default function SearchBox() {
  const [query, setQuery] = useState('')
  const [data, setData] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [focused, setFocused] = useState(false)
  const [dismissed, setDismissed] = useState(false) // Escape closes until the user types again
  const [active, setActive] = useState(-1)
  const rootRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const listboxId = `quick-search-listbox-${useId().replace(/:/g, '')}`
  const optionId = (i: number) => `${listboxId}-option-${i}`

  const term = query.trim()
  const results = data?.query === term ? data.results : []
  const total = data?.query === term ? data.total : 0
  const open = focused && !dismissed && term.length >= MIN_CHARS
  const optionCount = results.length + (total > 0 ? 1 : 0) // + "Show all"

  // Debounced fetch; a newer keystroke aborts the previous request.
  useEffect(() => {
    if (term.length < MIN_CHARS) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      setLoading(true)
      searchProducts(term, ctrl.signal)
        .then((d) => {
          setData(d)
          setActive(-1)
        })
        .catch((err: unknown) => {
          if (!ctrl.signal.aborted) console.error('Search failed', err)
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false)
        })
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [term])

  // Close after navigating anywhere (a result, "Show all", back button).
  const route = pathname + search
  const [lastRoute, setLastRoute] = useState(route)
  if (route !== lastRoute) {
    setLastRoute(route)
    setFocused(false)
    setActive(-1)
  }

  const showAllHref = `/store?search=${encodeURIComponent(term)}`

  const close = () => {
    setFocused(false)
    setActive(-1)
    inputRef.current?.blur()
  }

  const go = () => {
    if (term.length < MIN_CHARS) return
    if (active >= 0 && active < results.length) navigate(`/product/${results[active].id}`)
    else navigate(showAllHref) // PLACEHOLDER: the store page ignores ?search= until filtering is built
    close()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      go()
      return
    }
    if (e.key === 'Escape') {
      setDismissed(true)
      setActive(-1)
      return
    }
    if (!open || optionCount === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % optionCount)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i <= 0 ? optionCount - 1 : i - 1))
    }
  }

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    go()
  }

  return (
    <>
      <form
        ref={rootRef}
        className={`search${open ? ' search--open' : ''}`}
        role="search"
        onSubmit={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          // Stay open while focus moves within the search (input ↔ options).
          if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false)
        }}
      >
        <svg className="search__icon" width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden>
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 17L22.7499 22.75" />
            <path d="M1 10.25C1 12.7033 1.97455 15.056 3.70926 16.7907C5.44397 18.5254 7.79675 19.5 10.25 19.5C12.7033 19.5 15.056 18.5254 16.7907 16.7907C18.5254 15.056 19.5 12.7033 19.5 10.25C19.5 7.79675 18.5254 5.44397 16.7907 3.70926C15.056 1.97455 12.7033 1 10.25 1C7.79675 1 5.44397 1.97455 3.70926 3.70926C1.97455 5.44397 1 7.79675 1 10.25Z" />
          </g>
        </svg>
        <input
          ref={inputRef}
          className="search__input"
          type="search"
          placeholder="Search for games, top-ups and more"
          aria-label="Search for games, top-ups and more"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setDismissed(false)
          }}
          onKeyDown={onKeyDown}
        />
        {query && (
          <button
            type="button"
            className="search__clear"
            aria-label="Clear search text"
            title="Clear search text"
            onClick={() => {
              setQuery('')
              setActive(-1)
              inputRef.current?.focus() // keep typing straight away
            }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
              <path
                fill="currentColor"
                fillRule="evenodd"
                d="M14 1.67L12.59.31 7 5.69 1.41.31 0 1.67l5.59 5.37L0 12.42l1.41 1.36L7 8.4l5.59 5.38L14 12.42 8.41 7.04z"
              />
            </svg>
          </button>
        )}

        {open && (
          <div className="search__dropdown" role="listbox" id={listboxId} aria-label="Search results" aria-busy={loading}>
            {results.length > 0 ? (
              <>
                <ul role="presentation">
                  {results.map((r, i) => (
                    <li key={r.id} role="presentation" className="search__item">
                      <Link
                        to={`/product/${r.id}`}
                        id={optionId(i)}
                        role="option"
                        aria-selected={i === active}
                        aria-posinset={i + 1}
                        aria-setsize={optionCount}
                        aria-label={r.name}
                        className={`search__option${i === active ? ' search__option--active' : ''}`}
                        tabIndex={-1}
                        onMouseEnter={() => setActive(i)}
                        onClick={close}
                      >
                        <div className="search__info">
                          {r.cover ? (
                            <img className="search__thumb" src={r.cover} alt="" loading="lazy" />
                          ) : (
                            <span className="search__thumb" aria-hidden />
                          )}
                          <div className="search__text">
                            <span className="search__pill">Digital good</span>
                            <span className="search__name">{r.name}</span>
                          </div>
                        </div>
                        <div className="search__prices">
                          <div className="search__from">
                            From {r.oldPriceCents != null && <s>{centsToEuro(r.oldPriceCents)}</s>}
                          </div>
                          <span className="search__price">{centsToEuro(r.priceCents)}</span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  to={showAllHref}
                  id={optionId(results.length)}
                  role="option"
                  aria-selected={active === results.length}
                  aria-posinset={optionCount}
                  aria-setsize={optionCount}
                  className={`btn-outline search__all${active === results.length ? ' search__all--active' : ''}`}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(results.length)}
                  onClick={close}
                >
                  Show all {total} {total === 1 ? 'result' : 'results'}
                </Link>
              </>
            ) : (
              <p className="search__status" role="presentation">
                {loading || data?.query !== term ? 'Searching…' : `No results for “${term}”`}
              </p>
            )}
          </div>
        )}
      </form>

      {open &&
        createPortal(
          // Blurred, dimmed page behind the open dropdown; clicking it closes the search.
          <div className="search-backdrop" aria-hidden onMouseDown={close} />,
          document.body,
        )}
    </>
  )
}
