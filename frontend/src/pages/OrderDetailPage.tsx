import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { AuthError } from '../api/auth'
import { ORDER_STATUS, fetchItemKeys, fetchOrder, formatOrderDate, type OrderDetail, type OrderDetailItem } from '../api/account'
import { useAuth } from '../auth/context'
import { euro } from '../data/products'

type KeyState = { status: 'hidden' } | { status: 'loading' } | { status: 'shown'; keys: string[] } | { status: 'error'; message: string }

/** "View key" for one purchased item: fetches its keys on demand and shows them with a copy button. */
function ItemKeys({ order, item }: { order: OrderDetail; item: OrderDetailItem }) {
  const [state, setState] = useState<KeyState>({ status: 'hidden' })
  const [copied, setCopied] = useState<string | null>(null)
  const plural = item.keys > 1

  if (order.status !== 'paid') {
    return <p className="od-keys__note">{order.status === 'pending' ? 'Keys are delivered once payment completes.' : 'Payment failed, no keys were delivered.'}</p>
  }
  if (item.keys === 0) return <p className="od-keys__note">Key delivery is still in progress.</p>

  const reveal = async () => {
    setState({ status: 'loading' })
    try {
      setState({ status: 'shown', keys: await fetchItemKeys(order.id, item.id) })
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : 'Request failed' })
    }
  }

  const copy = async (key: string, el: HTMLElement | null) => {
    let ok = false
    try {
      await navigator.clipboard.writeText(key)
      ok = true
    } catch {
      // Clipboard API unavailable (insecure context, unfocused page…): copy the
      // selected key text the old way. Either way the key is left selected.
      if (el) {
        const range = document.createRange()
        range.selectNodeContents(el)
        const sel = window.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
        ok = document.execCommand('copy')
      }
    }
    if (!ok) return
    setCopied(key)
    setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500)
  }

  if (state.status === 'shown') {
    return (
      <div className="od-keys">
        <ul className="od-keys__list">
          {state.keys.map((k, i) => (
            <li key={i} className="od-key">
              <code className="od-key__value">{k}</code>
              <button type="button" className="od-key__copy" onClick={(e) => void copy(k, e.currentTarget.previousElementSibling as HTMLElement | null)} aria-label={`Copy key ${i + 1} for ${item.name}`}>
                {copied === k ? 'Copied' : 'Copy'}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="od-keys__hide" onClick={() => setState({ status: 'hidden' })}>
          Hide {plural ? 'keys' : 'key'}
        </button>
      </div>
    )
  }

  return (
    <div className="od-keys">
      <button type="button" className="od-keys__view" disabled={state.status === 'loading'} onClick={() => void reveal()}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2 2" />
        </svg>
        {state.status === 'loading' ? 'Loading…' : plural ? `View keys (${item.keys})` : 'View key'}
      </button>
      {state.status === 'error' && (
        <p className="od-keys__error" role="alert">
          {state.message}
        </p>
      )}
    </div>
  )
}

/** /orders/:id — one order with its items; each paid item can reveal its keys. */
export default function OrderDetailPage() {
  const auth = useAuth()
  const location = useLocation()
  const { id: idParam } = useParams()
  const id = /^\d+$/.test(idParam ?? '') ? Number(idParam) : null
  const userId = auth.user?.id ?? null
  const [result, setResult] = useState<{ key: string; order?: OrderDetail; error?: string; notFound?: boolean } | null>(null)
  const key = `${id}#${userId}`

  useEffect(() => {
    if (id == null || userId == null) return
    const ctrl = new AbortController()
    const k = `${id}#${userId}`
    fetchOrder(id, ctrl.signal)
      .then((order) => setResult({ key: k, order }))
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        if (err instanceof AuthError && err.status === 404) return setResult({ key: k, notFound: true })
        console.error('Order request failed', err)
        setResult({ key: k, error: err instanceof Error ? err.message : 'Request failed' })
      })
    return () => ctrl.abort()
  }, [id, userId])

  if (!auth.loading && !auth.user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const current = result?.key === key ? result : null
  const order = current?.order

  return (
    <main className="container orders-page">
      <Link to="/orders" className="od-back">
        <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
          <path
            fill="currentColor"
            d="M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z"
          />
        </svg>
        All orders
      </Link>

      {id == null || current?.notFound ? (
        <div className="store-empty">
          <p>Order not found.</p>
        </div>
      ) : current?.error ? (
        <div className="store-empty">
          <p>Couldn't load the order: {current.error}</p>
        </div>
      ) : !order ? (
        <div className="order order--skeleton" aria-busy />
      ) : (
        <>
          <h1 className="store-page__title">Order #{order.id}</h1>

          <dl className="od-summary">
            <div>
              <dt>Date</dt>
              <dd>
                <time dateTime={order.createdAt}>{formatOrderDate(order.createdAt)}</time>
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <span className={`order__status order__status--${order.status}`}>{ORDER_STATUS[order.status]}</span>
              </dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>
                {order.paymentProvider ? order.paymentProvider.charAt(0).toUpperCase() + order.paymentProvider.slice(1) : '—'}
                {order.paymentRef && <span className="order__meta"> · {order.paymentRef}</span>}
              </dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd className="od-summary__total">{euro(order.totalCents / 100)}</dd>
            </div>
          </dl>

          <h2 className="od-heading">
            {order.items.length} {order.items.length === 1 ? 'product' : 'products'}
          </h2>
          <ul className="od-items">
            {order.items.map((it) => (
              <li key={it.id} className="od-item">
                <Link to={`/product/${it.productId}`} className="od-item__cover" tabIndex={-1} aria-hidden>
                  {it.cover ? <img src={it.cover} alt="" loading="lazy" /> : <span className="order__thumb-blank" />}
                </Link>
                <div className="od-item__info">
                  <Link to={`/product/${it.productId}`} className="od-item__name">
                    {it.name}
                  </Link>
                  <div className="order__meta">
                    {it.platform} · {it.region} · Digital key
                  </div>
                  <div className="order__meta">Sold by {it.seller}</div>
                </div>
                <div className="od-item__price">
                  <strong>{euro((it.unitPriceCents * it.quantity) / 100)}</strong>
                  {it.quantity > 1 && (
                    <span className="order__meta">
                      {it.quantity} × {euro(it.unitPriceCents / 100)}
                    </span>
                  )}
                </div>
                <div className="od-item__keys">
                  <ItemKeys order={order} item={it} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
