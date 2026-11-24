import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import { products } from '../data/products'

// PLACEHOLDER: static filter options — selecting them does nothing yet.
const filterGroups: { title: string; options: [string, number][]; searchable?: boolean }[] = [
  { title: 'Type', options: [['Game', 68213], ['DLC', 24196], ['eGift Cards', 1912], ['Game points', 1507], ['Subscription', 259]] },
  { title: 'Operating system', options: [['Windows', 28090], ['Mac', 6999], ['Linux', 4617]] },
  { title: 'Platforms', searchable: true, options: [['PC Launcher', 46961], ['Console', 11432], ['PC Gift', 1621], ['Mobile', 874]] },
  { title: 'Genres', searchable: true, options: [['Single Player', 37212], ['Action', 22221], ['Adventure', 20428], ['Indie', 17935], ['RPG', 8988]] },
  { title: 'Regions', searchable: true, options: [['Global', 46478], ['Europe', 20656], ['North America', 11856], ['Asia', 357]] },
]

export default function StorePage() {
  return (
    <main className="container page">
      <ul className="crumbs">
        <li><Link to="/">Home</Link></li>
        <li><Link to="/store">Store</Link></li>
        <li>Games</li>
      </ul>
      <h1 className="page-title">Buy the best video game keys at the best price!</h1>

      <div className="store">
        {/* PLACEHOLDER: filter sidebar — UI only, no filtering logic */}
        <aside>
          <form className="filters" onSubmit={(e) => e.preventDefault()}>
            <div className="filters__top">
              Sort and filter
              <button type="button" className="link">Clear all</button>
            </div>

            <div className="filter">
              <button type="button" className="filter__head">Price range (EUR) <span /> <span>▾</span></button>
              <div className="filter__body">
                {/* PLACEHOLDER: price range inputs */}
                <div className="filter__range">
                  <input className="input" type="text" inputMode="decimal" placeholder="From" />
                  <span className="muted">–</span>
                  <input className="input" type="text" inputMode="decimal" placeholder="To" />
                </div>
              </div>
            </div>

            {filterGroups.map((g) => (
              <div className="filter" key={g.title}>
                <button type="button" className="filter__head">
                  {g.title}
                  {g.title === 'Type' ? <span className="filter__badge">1</span> : <span />}
                  <span>▾</span>
                </button>
                <div className="filter__body">
                  {/* PLACEHOLDER: in-filter search input */}
                  {g.searchable && <input className="input" type="text" placeholder={`Search ${g.title.toLowerCase()}`} />}
                  {g.options.map(([label, count], i) => (
                    <label className="check" key={label}>
                      <input type="checkbox" defaultChecked={g.title === 'Type' && i === 0} />
                      {label}
                      <span className="check__count">{count.toLocaleString()}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <div className="filters__cta">
              <button type="submit" className="btn btn--primary btn--block">Show results (10000+)</button>
            </div>
          </form>
        </aside>

        <section>
          <div className="results__bar">
            <span className="results__count">Results found:<strong>10000+</strong></span>
            {/* PLACEHOLDER: sort dropdown — no sorting logic */}
            <select className="select" defaultValue="most_popular" aria-label="Sort by">
              <option value="most_popular">Popularity: Most popular</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="date_desc">Date: Newest First</option>
              <option value="name_asc">Alphabet: A-Z</option>
            </select>
          </div>

          {/* PLACEHOLDER: active filter chips */}
          <div className="chips">
            <span className="chip">Type: Game <span className="chip__x">✕</span></span>
            <span className="chip">Regions (5) <span className="chip__x">✕</span></span>
          </div>

          <div className="grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>

          {/* PLACEHOLDER: pagination — no paging logic */}
          <nav className="pager">
            <button className="pager__btn pager__btn--active">1</button>
            <button className="pager__btn">2</button>
            <button className="pager__btn">3</button>
            <button className="pager__btn">…</button>
            <button className="pager__btn">›</button>
          </nav>
        </section>
      </div>
    </main>
  )
}
