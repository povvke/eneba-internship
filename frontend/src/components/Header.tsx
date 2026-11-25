import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Brand from './Brand'
import CategoryDrawer from './CategoryDrawer'

const navLinks = ['Cheap Games', 'Software', 'eGift Cards', 'Gift Cards', 'Giveaway']

export default function Header() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const burgerRef = useRef<HTMLButtonElement>(null)
  const { pathname, search } = useLocation()

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    burgerRef.current?.focus() // hand focus back to the button that opened it
  }, [])

  // Close if the route changes some other way (back button etc.).
  useEffect(() => setDrawerOpen(false), [pathname, search])

  return (
    <header className="header">
      <div className="container header__bar">
        <Brand />

        {/* PLACEHOLDER: search — input only, no search logic */}
        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <span className="search__icon" aria-hidden>⌕</span>
          <input className="search__input" type="search" placeholder="Search for games, top-ups and more" />
        </form>

        <div className="header__actions">
          {/* PLACEHOLDER: language / currency picker */}
          <button className="header__locale" type="button">🌐 English EU | EUR</button>
          {/* PLACEHOLDER: wishlist */}
          <button className="icon-btn" type="button" aria-label="Wishlist">♡</button>
          <Link to="/checkout" className="icon-btn" aria-label="Cart">
            🛒<span className="icon-btn__badge">2</span>
          </Link>
          {/* PLACEHOLDER: auth links */}
          <span className="header__auth">
            <a href="#">Log in</a> | <a href="#">Register</a>
          </span>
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
