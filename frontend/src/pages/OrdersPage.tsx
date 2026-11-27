import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ORDER_STATUS, fetchOrders, formatOrderDate, type Order } from '../api/account'
import { useAuth } from '../auth/context'
import { euro } from '../data/products'

/** The logged-in user's orders, newest first, one row per order. */
export default function OrdersPage() {
  const auth = useAuth()
  const location = useLocation()
  const userId = auth.user?.id ?? null
  const [result, setResult] = useState<{ userId: number; orders?: Order[]; error?: string } | null>(null)

  useEffect(() => {
    if (userId == null) return
    const ctrl = new AbortController()
    fetchOrders(ctrl.signal)
      .then((orders) => setResult({ userId, orders }))
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        console.error('Orders request failed', err)
        setResult({ userId, error: err instanceof Error ? err.message : 'Request failed' })
      })
    return () => ctrl.abort()
  }, [userId])

  if (!auth.loading && !auth.user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const current = result?.userId === userId ? result : null
  const orders = current?.orders

  return (
    <main className="container orders-page">
      <h1 className="store-page__title">Orders</h1>

      {current?.error ? (
        <div className="store-empty">
          <p>Couldn't load your orders: {current.error}</p>
        </div>
      ) : !orders ? (
        <ul className="orders" aria-busy>
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="order order--skeleton" />
          ))}
        </ul>
      ) : orders.length === 0 ? (
        <div className="store-empty">
          <p>You haven't placed any orders yet.</p>
          <Link to="/store" className="btn-outline">
            Browse the store
          </Link>
        </div>
      ) : (
        <ul className="orders">
          {orders.map((o) => {
            const count = o.items.reduce((n, i) => n + i.quantity, 0)
            return (
              <li key={o.id} className="order">
                <div className="order__thumbs" aria-hidden>
                  {o.items.slice(0, 3).map((i, n) =>
                    i.cover ? <img key={n} src={i.cover} alt="" loading="lazy" /> : <span key={n} className="order__thumb-blank" />,
                  )}
                </div>

                <div className="order__main">
                  <div className="order__id">
                    Order #{o.id} · {count} {count === 1 ? 'item' : 'items'}
                  </div>
                  <ul className="order__items">
                    {o.items.map((i, n) => (
                      <li key={n}>
                        <Link to={`/product/${i.productId}`}>{i.name}</Link>
                        <span className="order__meta">
                          {' '}
                          {i.platform} · {i.region}
                          {i.quantity > 1 && ` · ×${i.quantity}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <time className="order__date" dateTime={o.createdAt}>
                  {formatOrderDate(o.createdAt)}
                </time>
                <span className={`order__status order__status--${o.status}`}>{ORDER_STATUS[o.status]}</span>
                <strong className="order__total">{euro(o.totalCents / 100)}</strong>
                <Link to={`/orders/${o.id}`} className="btn-outline order__details" aria-label={`Details - order #${o.id}`}>
                  Details
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
