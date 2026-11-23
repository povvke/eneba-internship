import { Link } from 'react-router-dom'

export function Brand() {
  // Random placeholder brand — not affiliated with any real company.
  return (
    <Link to="/" className="brand">
      <span className="brand__mark" aria-hidden />
      Vexora
    </Link>
  )
}

const navLinks = ['Categories', 'Cheap Games', 'Software', 'eGift Cards', 'Gift Cards', 'Giveaway']

export default function Header() {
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
          {navLinks.map((l) => (
            <li key={l}>
              <Link to="/store" className="subnav__link">{l}</Link>
            </li>
          ))}
          <li><Link to="/store" className="subnav__link subnav__link--hot">BLACK WEEK</Link></li>
        </ul>
      </nav>
    </header>
  )
}
