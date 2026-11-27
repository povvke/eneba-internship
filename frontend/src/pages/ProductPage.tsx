import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { useFavorite } from '../auth/useFavorite'
import { NotFoundError, fetchProduct, fetchSimilar, type ProductDetail } from '../api/product'
import BookmarkIcon from '../components/BookmarkIcon'
import ProductRail from '../components/ProductRail'
import BuyBox from '../components/product/BuyBox'
import Details from '../components/product/Details'
import Gallery from '../components/product/Gallery'
import { HomeIcon, KeyIcon, PlatformIcon, RefundIcon, RegionIcon } from '../components/product/icons'
import OfferRow from '../components/product/OfferRow'
import Reviews from '../components/product/Reviews'
import type { Product } from '../data/products'

// Each result remembers which id it belongs to; a mismatch means "still loading".
type State =
  | { status: 'loading' }
  | { status: 'notfound'; id: number }
  | { status: 'error'; id: number }
  | { status: 'ready'; id: number; product: ProductDetail }

const RECOMMENDED = 2 // offers shown under "Recommended offers"
const OTHERS_PAGE = 3 // other offers shown before "Load more"

function Breadcrumbs({ p }: { p: ProductDetail }) {
  return (
    <ul className="pdp-crumbs">
      <li>
        <Link to="/" aria-label="Home" className="pdp-crumbs__home">
          <HomeIcon />
        </Link>
      </li>
      <li>
        <Link to="/store">Store</Link>
      </li>
      <li>
        <Link to="/store">Categories</Link>
      </li>
      <li>
        <Link to={`/store?category=${p.category.id}`}>{p.category.name}</Link>
      </li>
      <li>
        <Link to={`/store?category=${p.category.id}`}>
          {p.platform.name} {p.category.name}
        </Link>
      </li>
      <li aria-current="page">{p.name}</li>
    </ul>
  )
}

function Facts({ p }: { p: ProductDetail }) {
  // Requirements only apply to PC products (see Details > Requirements).
  const hasReq = !!p.system && !!(p.requirements.minimum?.length || p.requirements.recommended?.length)
  return (
    <div className="pdp-facts">
      <ul className="pdp-facts__grid">
        <li>
          <RegionIcon />
          <div>
            <strong>{p.region}</strong>
            <span>{p.region === 'Global' ? 'Can be activated worldwide' : `Can be activated in ${p.region}`}</span>
            <span>
              {/* PLACEHOLDER: region restrictions page */}
              Check <a href="#">region restrictions</a>
            </span>
          </div>
        </li>
        <li>
          <PlatformIcon />
          <div>
            <strong>{p.platform.name}</strong>
            <span>Activate/redeem on {p.platform.name}</span>
            <span>
              Check <a href="#details">activation guide</a>
            </span>
          </div>
        </li>
        <li>
          <KeyIcon />
          <div>
            <strong>Digital key</strong>
            <span>This is a digital edition of the product (CD-KEY)</span>
            <span className="pdp-facts__ok">Instant delivery</span>
          </div>
        </li>
        <li>
          <RefundIcon />
          <div>
            <strong>Instant refunds</strong>
            <span>Unlike in other marketplaces, get an instant refund for unviewed keys, under the vendor's refund terms.</span>
          </div>
        </li>
      </ul>
      <div className="pdp-works">
        <span className="pdp-works__label">Works on:</span>
        <span>{p.system ?? p.platform.name}</span>
        {hasReq && <a href="#requirements">Check requirements</a>}
      </div>
    </div>
  )
}

function Offers({ p }: { p: ProductDetail }) {
  const [shown, setShown] = useState(OTHERS_PAGE)
  const recommended = p.offers.slice(0, RECOMMENDED)
  const others = p.offers.slice(RECOMMENDED)
  if (p.offers.length === 0) return null

  return (
    <section className="pdp-section" id="offers">
      <h2 className="pdp-h2">Recommended offers</h2>
      <ul className="pdp-offers">
        {recommended.map((o) => (
          <OfferRow key={o.id} product={p} offer={o} best={o.id === p.bestCashbackOfferId} />
        ))}
      </ul>
      {others.length > 0 && (
        <>
          <h2 className="pdp-h2 pdp-h2--others">
            <span>{others.length}</span> other {others.length === 1 ? 'offer' : 'offers'}
          </h2>
          <ul className="pdp-offers">
            {others.slice(0, shown).map((o) => (
              <OfferRow key={o.id} product={p} offer={o} best={o.id === p.bestCashbackOfferId} />
            ))}
          </ul>
          {shown < others.length && (
            <button type="button" className="btn-outline pdp-more" onClick={() => setShown(others.length)}>
              Load {others.length - shown} more {others.length - shown === 1 ? 'offer' : 'offers'}
            </button>
          )}
        </>
      )}
    </section>
  )
}

/** Favorite button with the product's like count, kept in step with this user's clicks. */
function WishButton({ id, name, likes }: { id: number; name: string; likes: number }) {
  const { user } = useAuth()
  const favorite = useFavorite(id)
  const [delta, setDelta] = useState(0)
  const count = Math.max(0, likes + delta)
  return (
    <div className="pdp-wish">
      <button
        type="button"
        className={`card__wish pdp-wish__btn${favorite.saved ? ' card__wish--saved' : ''}`}
        aria-pressed={favorite.saved}
        aria-label={`${favorite.saved ? 'Remove from' : 'Add to'} favorites - ${name} (${count} ${count === 1 ? 'person has' : 'people have'} favorited this)`}
        onClick={(e) => {
          if (user) setDelta((d) => d + (favorite.saved ? -1 : 1))
          favorite.onClick(e)
        }}
      >
        <BookmarkIcon saved={favorite.saved} count={count} />
      </button>
    </div>
  )
}

export default function ProductPage() {
  const { id: idParam } = useParams()
  const id = /^\d+$/.test(idParam ?? '') ? Number(idParam) : null
  const [result, setResult] = useState<State>({ status: 'loading' })
  const [similarResult, setSimilarResult] = useState<{ id: number; items: Product[] } | null>(null)
  const state: State = result.status !== 'loading' && result.id === id ? result : { status: 'loading' }
  const { hash } = useLocation()
  const ready = state.status === 'ready'

  // Links like /product/1#reviews (e.g. after writing a review): jump there once loaded.
  useEffect(() => {
    if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [ready, hash, id])
  const similar = similarResult?.id === id ? similarResult.items : []

  useEffect(() => {
    window.scrollTo(0, 0)
    if (id == null) return
    const ctrl = new AbortController()
    fetchProduct(id, ctrl.signal)
      .then((product) => {
        setResult({ status: 'ready', id, product })
        document.title = `${product.name} | Vexora`
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        if (err instanceof NotFoundError) setResult({ status: 'notfound', id })
        else {
          console.error('Failed to load product', err)
          setResult({ status: 'error', id })
        }
      })
    fetchSimilar(id, ctrl.signal)
      .then((items) => setSimilarResult({ id, items }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) console.error('Failed to load similar products', err)
      })
    return () => ctrl.abort()
  }, [id])

  if (id == null || state.status === 'notfound') {
    return (
      <main className="pdp-wrap pdp-message">
        <h1>Product not found</h1>
        <p>This product doesn't exist or is no longer available.</p>
        <Link to="/store" className="btn-outline">
          Browse the store
        </Link>
      </main>
    )
  }
  if (state.status === 'error') {
    return (
      <main className="pdp-wrap pdp-message">
        <h1>Couldn't load this product</h1>
        <p>Please try again in a moment.</p>
        <button type="button" className="btn-outline" onClick={() => window.location.reload()}>
          Retry
        </button>
      </main>
    )
  }
  if (state.status === 'loading') {
    return (
      <main className="pdp-wrap" aria-busy="true">
        <div className="pdp-skeleton pdp-skeleton--crumbs" />
        <div className="pdp-grid">
          <div className="pdp-cover pdp-skeleton" />
          <div className="pdp-title">
            <div className="pdp-skeleton pdp-skeleton--title" />
          </div>
          <aside className="pdp-side">
            <div className="pdp-skeleton pdp-skeleton--buybox" />
          </aside>
        </div>
      </main>
    )
  }

  const p = state.product
  return (
    <main className="pdp-wrap">
      <Breadcrumbs p={p} />
      <div className="pdp-grid">
        <div className="pdp-cover">{p.cover && <img src={p.cover} alt={p.name} />}</div>

        <div className="pdp-title">
          <div>
            {p.bestCashbackOfferId != null && <span className="pdp-badge">Cashback deal</span>}
            <h1>{p.name}</h1>
          </div>
          <WishButton key={p.id} id={p.id} name={p.name} likes={p.likes} />
        </div>

        <Facts p={p} />

        <aside className="pdp-side">
          <BuyBox product={p} />
        </aside>

        <div className="pdp-gallery-wrap">
          <Gallery images={p.images} name={p.name} />
        </div>

        <div className="pdp-main" id="details">
          <Offers p={p} />
          {similar.length > 0 && <ProductRail title="Gamers also viewed" items={similar} />}
          <Reviews product={p} />
          <Details product={p} />
        </div>
      </div>
    </main>
  )
}
