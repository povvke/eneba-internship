import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { authHeaders } from '../api/auth'
import { RELEVANCE, SORT_OPTIONS, fetchStore, type FacetOption, type StoreResponse } from '../api/store'
import { useAuth } from '../auth/context'
import { useWishlist } from '../auth/wishlist'
import ProductCard from '../components/ProductCard'
import FilterGroup, { Group } from '../components/store/FilterGroup'
import Pagination from '../components/store/Pagination'
import SortMenu from '../components/store/SortMenu'

const FILTER_KEYS = ['search', 'category', 'platform', 'genre', 'os', 'region', 'price_min', 'price_max']
const byId = (o: FacetOption) => String(o.id)
const byName = (o: FacetOption) => o.name

/** Debounced text input bound to one URL parameter (typing doesn't spam history or the API). */
function useUrlText(params: URLSearchParams, key: string, delay: number, apply: (key: string, value: string) => void) {
  const fromUrl = params.get(key) ?? ''
  const [text, setText] = useState(fromUrl)
  // Follow the URL when it changes elsewhere (header search, "Clear all", back button).
  const [lastUrl, setLastUrl] = useState(fromUrl)
  if (fromUrl !== lastUrl) {
    setLastUrl(fromUrl)
    setText(fromUrl)
  }
  useEffect(() => {
    if (text.trim() === fromUrl) return
    const t = setTimeout(() => apply(key, text.trim()), delay)
    return () => clearTimeout(t)
  }, [text, fromUrl, key, delay, apply])
  return [text, setText] as const
}

/**
 * The store listing. variant="wishlist" is the Favorites page: the same
 * filters, sorting and paging, over the logged-in user's favorites only.
 */
export default function StorePage({ variant = 'store' }: { variant?: 'store' | 'wishlist' }) {
  const isWishlist = variant === 'wishlist'
  const auth = useAuth()
  const { version } = useWishlist()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const qs = params.toString()
  // What the results depend on besides the URL: who is asking, and (for
  // favorites) every add/remove, so un-favorited cards drop off the page.
  const userId = auth.user?.id ?? null
  const fetchKey = isWishlist ? `${qs}#${userId}#${version}` : qs
  const [result, setResult] = useState<{ key: string; data?: StoreResponse; error?: string } | null>(null)
  const topRef = useRef<HTMLDivElement>(null)

  const list = (key: string) => params.getAll(key).flatMap((v) => v.split(',')).filter(Boolean)

  // Change URL params; filters and sorting go back to page 1.
  const update = (mutate: (p: URLSearchParams) => void, { keepPage = false, replace = false } = {}) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        mutate(next)
        if (!keepPage) next.delete('page')
        return next
      },
      { replace },
    )

  const toggle = (key: string, value: string) =>
    update((p) => {
      const current = p.getAll(key).flatMap((v) => v.split(',')).filter(Boolean)
      const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
      p.delete(key)
      if (next.length) p.set(key, next.join(','))
    })

  // Text inputs write their param without adding history entries.
  const setText = useCallback(
    (key: string, value: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (value) next.set(key, value)
          else next.delete(key)
          next.delete('page')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  const [search, setSearch] = useUrlText(params, 'search', 300, setText)
  const [priceMin, setPriceMin] = useUrlText(params, 'price_min', 600, setText)
  const [priceMax, setPriceMax] = useUrlText(params, 'price_max', 600, setText)

  // Fetch whenever the URL query changes; keep showing the previous page meanwhile.
  useEffect(() => {
    if (isWishlist && userId == null) return // redirected to login below
    const ctrl = new AbortController()
    const opts = isWishlist ? { endpoint: '/api/wishlist', headers: authHeaders() } : {}
    const key = fetchKey
    fetchStore(qs, ctrl.signal, opts)
      .then((data) => setResult({ key, data }))
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        console.error('Store request failed', err)
        setResult({ key, error: err instanceof Error ? err.message : 'Request failed' })
      })
    return () => ctrl.abort()
  }, [qs, fetchKey, isWishlist, userId])

  const data = result?.data
  const loading = result?.key !== fetchKey
  const searching = (params.get('search') ?? '').trim().length >= 2
  const sortOptions = searching ? [RELEVANCE, ...SORT_OPTIONS] : SORT_OPTIONS
  const order = data?.order ?? params.get('order') ?? (searching ? 'relevance' : 'most_popular')
  const anyFilter = FILTER_KEYS.some((k) => params.has(k))
  const page = data?.page ?? 1

  if (isWishlist && !auth.loading && !auth.user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  // No favorites at all (not just none matching the filters).
  const noFavorites = isWishlist && data && data.total === 0 && !anyFilter && !loading

  const goToPage = (p: number) => {
    update((n) => (p > 1 ? n.set('page', String(p)) : n.delete('page')), { keepPage: true })
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="container store-page">
      <div ref={topRef} className="store-page__top">
        <h1 className="store-page__title">
          {isWishlist
            ? searching
              ? `Favorites matching “${params.get('search')}”`
              : 'Favorites'
            : searching
              ? `Results for “${params.get('search')}”`
              : 'Games, Gift Cards, Top-Ups & More | Best Deals'}
        </h1>
      </div>

      <div className="store-layout">
        <aside className="store-filters" aria-label="Filters">
          <Group title="Search">
            <div className="sf-find sf-find--main">
              <input
                className="sf-input"
                type="search"
                placeholder="Product name"
                aria-label="Search products by name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <circle cx="10.5" cy="10.5" r="7" />
                <path d="m16 16 5 5" strokeLinecap="round" />
              </svg>
            </div>
          </Group>

          <Group title="Price range (EUR)">
            <div className="sf-range">
              <input
                className="sf-input"
                inputMode="decimal"
                aria-label="Price range - Minimum value"
                value={priceMin}
                onChange={(e) => setPriceMin(e.target.value.replace(/[^\d.,]/g, ''))}
              />
              <strong>-</strong>
              <input
                className="sf-input"
                inputMode="decimal"
                aria-label="Price range - Maximum value"
                value={priceMax}
                onChange={(e) => setPriceMax(e.target.value.replace(/[^\d.,]/g, ''))}
              />
            </div>
          </Group>

          {data && (
            <>
              <FilterGroup title="Product type" name="category" options={data.facets.categories} selected={list('category')} keyOf={byId} onToggle={(v) => toggle('category', v)} searchable />
              <FilterGroup title="Operating system" name="os" options={data.facets.systems} selected={list('os')} keyOf={byId} onToggle={(v) => toggle('os', v)} />
              <FilterGroup title="Platforms" name="platform" options={data.facets.platforms} selected={list('platform')} keyOf={byId} onToggle={(v) => toggle('platform', v)} searchable />
              <FilterGroup title="Genres" name="genre" options={data.facets.genres} selected={list('genre')} keyOf={byId} onToggle={(v) => toggle('genre', v)} searchable />
              <FilterGroup title="Regions" name="region" options={data.facets.regions} selected={list('region')} keyOf={byName} onToggle={(v) => toggle('region', v)} searchable />
            </>
          )}
        </aside>

        <section className="store-results" aria-busy={loading}>
          <div className="store-results__bar">
            <span className="store-results__count">
              Results found: <strong>{data ? data.total : '…'}</strong>
              {anyFilter && (
                <button type="button" className="pdp-link store-results__clear" onClick={() => update((p) => FILTER_KEYS.forEach((k) => p.delete(k)))}>
                  Clear all filters
                </button>
              )}
            </span>
            <SortMenu
              options={sortOptions}
              value={order}
              onChange={(v) => update((p) => (v === (searching ? 'relevance' : 'most_popular') ? p.delete('order') : p.set('order', v)))}
            />
          </div>

          {result?.error && result.key === fetchKey ? (
            <div className="store-empty">
              <p>Couldn't load products: {result.error}</p>
            </div>
          ) : noFavorites ? (
            <div className="store-empty">
              <p>You haven't added any favorites yet. Tap the heart on any product to save it here.</p>
              <Link to="/store" className="btn-outline">
                Browse the store
              </Link>
            </div>
          ) : data && data.results.length === 0 && !loading ? (
            <div className="store-empty">
              <p>No products match your filters.</p>
              {anyFilter && (
                <button type="button" className="btn-outline" onClick={() => update((p) => FILTER_KEYS.forEach((k) => p.delete(k)))}>
                  Clear all filters
                </button>
              )}
            </div>
          ) : (
            <div className={`store-grid${loading ? ' store-grid--loading' : ''}`}>
              {data
                ? data.results.map((p) => <ProductCard key={p.id} product={p} />)
                : Array.from({ length: 8 }, (_, i) => <div key={i} className="card card--skeleton" />)}
            </div>
          )}

          {data && <Pagination page={page} pages={data.pages} onPage={goToPage} />}
        </section>
      </div>
    </main>
  )
}
