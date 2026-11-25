import { useCallback, useRef, useState } from 'react'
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

        {/* PLACEHOLDER: search — input only, no search logic */}
        <form className="search" role="search" onSubmit={(e) => e.preventDefault()}>
          <svg className="search__icon" width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden>
            <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 17L22.7499 22.75" />
              <path d="M1 10.25C1 12.7033 1.97455 15.056 3.70926 16.7907C5.44397 18.5254 7.79675 19.5 10.25 19.5C12.7033 19.5 15.056 18.5254 16.7907 16.7907C18.5254 15.056 19.5 12.7033 19.5 10.25C19.5 7.79675 18.5254 5.44397 16.7907 3.70926C15.056 1.97455 12.7033 1 10.25 1C7.79675 1 5.44397 1.97455 3.70926 3.70926C1.97455 5.44397 1 7.79675 1 10.25Z" />
            </g>
          </svg>
          <input className="search__input" type="search" placeholder="Search for games, top-ups and more" />
        </form>

        <div className="header__actions">
          {/* PLACEHOLDER: language / currency picker */}
          <button className="header__locale" type="button">🌐 English EU | EUR</button>
          {/* PLACEHOLDER: wishlist page doesn't exist yet */}
          <a href="#" className="header__icon" aria-label="Wishlist" title="Wishlist">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12,21.844l-9.588-10A5.672,5.672,0,0,1,1.349,5.293h0a5.673,5.673,0,0,1,9.085-1.474L12,5.384l1.566-1.565a5.673,5.673,0,0,1,9.085,1.474h0a5.673,5.673,0,0,1-1.062,6.548Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </a>

          <Link to="/checkout" className="header__icon" aria-label="My shopping cart" title="My shopping cart">
            <svg width="24" height="24" viewBox="0 0 16 16" fill="none" aria-hidden>
              <g stroke="currentColor">
                <path
                  d="M12 12.7499H5.386C5.1498 12.75 4.9212 12.6664 4.74067 12.5139C4.5602 12.3615 4.43953 12.1502 4.4 11.9173L2.642 1.58395C2.60233 1.35119 2.4816 1.13996 2.30113 0.987686C2.12067 0.835406 1.89213 0.7519 1.656 0.751953H1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M10.75 14.75C10.8881 14.75 11 14.6381 11 14.5C11 14.3619 10.8881 14.25 10.75 14.25" />
                <path d="M10.75 14.75C10.6119 14.75 10.5 14.6381 10.5 14.5C10.5 14.3619 10.6119 14.25 10.75 14.25" />
                <path d="M5.75 14.75C5.88807 14.75 6 14.6381 6 14.5C6 14.3619 5.88807 14.25 5.75 14.25" />
                <path d="M5.75 14.75C5.61193 14.75 5.5 14.6381 5.5 14.5C5.5 14.3619 5.61193 14.25 5.75 14.25" />
                <path
                  d="M4.03141 9.75007H12.0787C12.5247 9.75001 12.9578 9.60094 13.3093 9.32647C13.6608 9.05207 13.9105 8.66801 14.0187 8.23541L14.9854 4.36873C15.0038 4.29499 15.0052 4.21802 14.9895 4.14366C14.9737 4.0693 14.9412 3.99952 14.8944 3.93961C14.8476 3.87971 14.7878 3.83126 14.7194 3.79795C14.6511 3.76465 14.5761 3.74736 14.5001 3.7474H3.01075"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
            {/* PLACEHOLDER: cart count */}
            <strong className="header__badge">2</strong>
          </Link>

          {/* PLACEHOLDER: auth pages don't exist yet */}
          <div className="header__account">
            <a href="#" className="header__auth-link">
              <svg width="24" height="24" viewBox="0 0 24 25" fill="none" aria-hidden>
                <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d="M11.667 1.75a5.417 5.417 0 1 0 0 10.834 5.417 5.417 0 0 0 0-10.834Zm-2.77 2.647a3.917 3.917 0 1 1 5.54 5.54 3.917 3.917 0 0 1-5.54-5.54ZM6.07 16.902A7.917 7.917 0 0 1 19.583 22.5a.75.75 0 0 0 1.5 0 9.417 9.417 0 1 0-18.833 0 .75.75 0 0 0 1.5 0c0-2.1.834-4.113 2.319-5.598Z" />
              </svg>
              <span className="header__auth-text">Log in</span>
            </a>
            <span className="header__auth-sep" aria-hidden>
              {'\u00a0|\u00a0'}
            </span>
            <a href="#" className="header__auth-link header__auth-text">
              Register
            </a>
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
