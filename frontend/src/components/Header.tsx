import { useCallback, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/context'
import Brand from './Brand'
import CartMenu from './CartMenu'
import CategoryDrawer from './CategoryDrawer'
import SearchBox from './SearchBox'
import UserMenu from './UserMenu'

const userIcon = (
  <svg width="24" height="24" viewBox="0 0 24 25" fill="none" aria-hidden>
    <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d="M11.667 1.75a5.417 5.417 0 1 0 0 10.834 5.417 5.417 0 0 0 0-10.834Zm-2.77 2.647a3.917 3.917 0 1 1 5.54 5.54 3.917 3.917 0 0 1-5.54-5.54ZM6.07 16.902A7.917 7.917 0 0 1 19.583 22.5a.75.75 0 0 0 1.5 0 9.417 9.417 0 1 0-18.833 0 .75.75 0 0 0 1.5 0c0-2.1.834-4.113 2.319-5.598Z" />
  </svg>
)

const navLinks = ['Cheap Games', 'Software', 'eGift Cards', 'Gift Cards', 'Giveaway']

export default function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const burgerRef = useRef<HTMLButtonElement>(null)
  const { pathname, search } = useLocation()
  const { user, loading } = useAuth()

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    burgerRef.current?.focus() // hand focus back to the button that opened it
  }, [])

  // Close if the route changes some other way (back button etc.).
  const route = pathname + search
  const [lastRoute, setLastRoute] = useState(route)
  if (route !== lastRoute) {
    setLastRoute(route)
    setDrawerOpen(false)
  }

  return (
    <header className="header">
      <div className="container header__bar">
        <Brand />

        <SearchBox />

        <div className="header__actions">
          {/* PLACEHOLDER: language / currency picker */}
          <button className="header__locale" type="button">🌐 English EU | EUR</button>
          <div className='header__user__controls'>

            <Link to="/wishlist" className="header__icon" aria-label="Favorites" title="Favorites">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M12,21.844l-9.588-10A5.672,5.672,0,0,1,1.349,5.293h0a5.673,5.673,0,0,1,9.085-1.474L12,5.384l1.566-1.565a5.673,5.673,0,0,1,9.085,1.474h0a5.673,5.673,0,0,1-1.062,6.548Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>

            <CartMenu />

            {user ? (
              <UserMenu user={user} />
            ) : (
              <div className="header__account">
                <Link to="/login" className="header__auth-link" aria-disabled={loading || undefined}>
                  {userIcon}
                  <span className="header__auth-text">Log in</span>
                </Link>
                <span className="header__auth-sep" aria-hidden>
                  {'\u00a0|\u00a0'}
                </span>
                <Link to="/registration" className="header__auth-link header__auth-text">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <nav className="subnav">
        <ul className="container subnav__list">
          <li>
            <button
              ref={burgerRef}
              type="button"
              className={`subnav__link subnav__burger${drawerOpen ? ' subnav__link--active' : ''}`}
              aria-expanded={drawerOpen}
              aria-controls="category-drawer"
              onClick={() => setDrawerOpen(true)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M2.25 6h19.5M2.25 12h19.5M2.25 18h19.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Categories
            </button>
          </li>
          {navLinks.map((l) => (
            <li key={l}>
              <Link to="/store" className="subnav__link">{l}</Link>
            </li>
          ))}
          <li><Link to="/store" className="subnav__link subnav__link--hot">BLACK WEEK</Link></li>
        </ul>
      </nav>

      <CategoryDrawer open={drawerOpen} onClose={closeDrawer} />
    </header>
  )
}
