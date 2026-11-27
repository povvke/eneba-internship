import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { User } from '../api/auth'
import { useAuth } from '../auth/context'
import { useWishlist } from '../auth/wishlist'
import Avatar from './Avatar'

const iconProps = { width: 16, height: 16, className: 'user-menu__icon', 'aria-hidden': true } as const

const HeartIcon = () => (
  <svg {...iconProps} viewBox="0 0 24 24" strokeWidth="1.5">
    <path
      d="M12,21.844l-9.588-10A5.672,5.672,0,0,1,1.349,5.293h0a5.673,5.673,0,0,1,9.085-1.474L12,5.384l1.566-1.565a5.673,5.673,0,0,1,9.085,1.474h0a5.673,5.673,0,0,1-1.062,6.548Z"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const OrdersIcon = () => (
  <svg {...iconProps} viewBox="0 0 24 24" strokeWidth="1.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.019,4.1,10.084,9.35a1.016,1.016,0,0,1-1.531.109L6.519,7.425" />
    <path d="M4.500 20.968 A1.875 1.875 0 1 0 8.250 20.968 A1.875 1.875 0 1 0 4.500 20.968 Z" />
    <path d="M12.000 20.968 A1.875 1.875 0 1 0 15.750 20.968 A1.875 1.875 0 1 0 12.000 20.968 Z" />
    <path d="M.75,7.093,3.079,14.98a1.5,1.5,0,0,0,1.45,1.113H15.347A1.5,1.5,0,0,0,16.8,14.98L20.038,2.826a2.249,2.249,0,0,1,2.174-1.67H23.25" />
  </svg>
)

const LogoutIcon = () => (
  <svg {...iconProps} viewBox="0 0 24 24" strokeWidth="1.5" fill="none">
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="M20.25 18.75V20.25C20.25 20.6478 20.092 21.0294 19.8107 21.3107C19.5294 21.592 19.1478 21.75 18.75 21.75H14.25" />
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="M14.25 3.75H18.75C19.1478 3.75 19.5294 3.90804 19.8107 4.18934C20.092 4.47064 20.25 4.85218 20.25 5.25V6.75" />
    <path
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M10.39 23.24L1.39004 22C1.21075 21.9734 1.04714 21.8828 0.929485 21.7449C0.811829 21.607 0.748085 21.4312 0.750044 21.25V3.71996C0.752918 3.55104 0.812743 3.38803 0.919826 3.25735C1.02691 3.12667 1.17498 3.03598 1.34004 2.99996L10.34 0.779962C10.4493 0.7561 10.5625 0.756981 10.6714 0.782539C10.7803 0.808096 10.8821 0.857684 10.9694 0.927671C11.0566 0.997659 11.1271 1.08627 11.1757 1.18702C11.2242 1.28778 11.2496 1.39812 11.25 1.50996V22.51C11.25 22.6173 11.2266 22.7233 11.1816 22.8207C11.1365 22.9181 11.0707 23.0045 10.9889 23.0739C10.9071 23.1434 10.8112 23.1942 10.7078 23.2229C10.6043 23.2515 10.4959 23.2574 10.39 23.24V23.24Z"
    />
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="M20.25 9.75L23.25 12.75H15" />
    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" d="M20.25 15.75L23.25 12.75" />
    <path stroke="currentColor" d="M7.375 12.3442C7.16789 12.3442 7 12.1763 7 11.9692C7 11.7621 7.16789 11.5942 7.375 11.5942" />
    <path stroke="currentColor" d="M7.375 12.3442C7.58211 12.3442 7.75 12.1763 7.75 11.9692C7.75 11.7621 7.58211 11.5942 7.375 11.5942" />
  </svg>
)

// Pages that only make sense logged in; logging out from them goes home.
const PRIVATE = ['/wishlist', '/orders']

/** Header avatar; opens the account menu (favorites, orders, log out). */
export default function UserMenu({ user }: { user: User }) {
  const { logout } = useAuth()
  const { ids } = useWishlist()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menuId = useId()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  // Close when the route changes (a menu link was followed, back button, …).
  const route = pathname + search
  const [lastRoute, setLastRoute] = useState(route)
  if (route !== lastRoute) {
    setLastRoute(route)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={`user-menu${open ? ' user-menu--open' : ''}`} ref={root}>
      <button
        ref={button}
        type="button"
        className="user-menu__avatar"
        aria-label="User menu"
        title="User menu"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar user={user} size={32} />
      </button>

      {open && (
        <div className="user-menu__panel" id={menuId}>
          <ul className="user-menu__list">
            <li>
              {/* PLACEHOLDER: account page doesn't exist yet */}
              <div className="user-menu__user">
                <Avatar user={user} size={32} />
                <div className="user-menu__name">{user.name}</div>
                <div className="user-menu__email">{user.email}</div>
              </div>
            </li>
            <li>
              <hr className="user-menu__sep" />
            </li>
            <li>
              <Link className="user-menu__item" to="/wishlist">
                <HeartIcon />
                <span>Favorites</span>
                <span className="user-menu__count">{ids.size}</span>
              </Link>
            </li>
            <li>
              <hr className="user-menu__sep" />
            </li>
            <li>
              <Link className="user-menu__item" to="/orders">
                <OrdersIcon />
                <span>Orders</span>
              </Link>
            </li>
            <li>
              <button
                type="button"
                className="user-menu__item user-menu__logout"
                onClick={() => {
                  setOpen(false)
                  if (PRIVATE.includes(pathname)) navigate('/')
                  void logout()
                }}
              >
                <LogoutIcon />
                Logout
              </button>
            </li>
          </ul>
        </div>
      )}

      {open &&
        createPortal(
          // Same dimmed backdrop as the header search; clicks on it close the menu
          // through the outside-click handler above.
          <div className="search-backdrop" aria-hidden />,
          document.body,
        )}
    </div>
  )
}
