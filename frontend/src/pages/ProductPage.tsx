import { Link, useParams } from 'react-router-dom'
import ProductRail from '../components/ProductRail'
import { discount, euro, products } from '../data/products'

const reviews = [
  { name: 'Akstar', date: '3/1/2026', text: 'Key arrived instantly and activated without problems. Great price.' },
  { name: 'Mwh', date: '3/2/2026', text: 'Smooth purchase, will buy again.' },
  { name: 'wilouf', date: '4/13/2026', text: 'Took a minute to show up but worked fine.' },
]

export default function ProductPage() {
  const { id } = useParams()
  const product = products.find((p) => p.id === id) ?? products[0]
  const off = discount(product)

  return (
    <main className="container page">
      <ul className="crumbs">
        <li><Link to="/">Home</Link></li>
        <li><Link to="/store">Store</Link></li>
        <li>Games</li>
        <li>{product.title}</li>
      </ul>

      <div className="pdp">
        <div>
          <div className="pdp__hero">
            {/* PLACEHOLDER: product cover image */}
            <div className={`pdp__cover art-${product.art}`}><div className="card__art">COVER</div></div>
            <div>
              <h1 className="pdp__title">{product.title}</h1>
              <p className="pdp__watch"><strong>5 people</strong> watching this product</p>
              <div className="facts">
                <div className="fact"><span className="fact__icon">🌍</span><div><div className="fact__title fact__title--ok">{product.region}</div>Can be activated in <b>your country</b></div></div>
                <div className="fact"><span className="fact__icon">🖥️</span><div><div className="fact__title">{product.platform}</div>Check <a className="link" href="#">activation guide</a></div></div>
                <div className="fact"><span className="fact__icon">🔑</span><div><div className="fact__title">Digital key</div>This is a digital edition of the product (CD-KEY)</div></div>
                <div className="fact"><span className="fact__icon">⚡</span><div><div className="fact__title">Instant delivery</div>Instant refunds</div></div>
              </div>
              <div className="os-list">Works on: <span className="os-tag">Windows</span><span className="os-tag">Mac</span><span className="os-tag">Linux</span></div>
            </div>
          </div>

          {/* PLACEHOLDER: screenshot gallery */}
          <div className="gallery">
            {[1, 2, 3, 4, 5].map((n) => <div key={n} className={`gallery__item art-${((n + product.art) % 6) + 1}`} />)}
          </div>

          <section className="section">
            <div className="panel">
              <h2 className="panel__title">Other offers</h2>
              {[product.price + 0.42, product.price + 1.1, product.price + 2.85].map((price, i) => (
                <div className="offer" key={i}>
                  <span><b>Seller{i + 2}</b> <span className="muted">· 99.{8 - i}% positive</span></span>
                  <b>{euro(price)}</b>
                  <button className="btn btn--secondary" type="button">Add to cart</button>
                </div>
              ))}
            </div>
          </section>

          <section className="section">
            <h2 className="section__title" style={{ marginBottom: 20 }}>Reviews: 7</h2>
            <div className="panel">
              <div className="review-summary">
                <div><div className="score">4.6</div><div className="stars">★★★★★</div></div>
                <div className="bars">
                  {[['Gameplay', 92], ['Story', 78], ['Graphics', 70], ['Soundtrack', 85]].map(([l, v]) => (
                    <div className="bar" key={l}>{l}<div className="bar__track"><div className="bar__fill" style={{ width: `${v}%` }} /></div></div>
                  ))}
                </div>
                {/* PLACEHOLDER: write review */}
                <button className="btn btn--outline" type="button">Review now</button>
              </div>
              {reviews.map((r) => (
                <div className="review" key={r.name}>
                  <div className="review__head"><span className="review__name">{r.name}</span><span className="muted">{r.date}</span><span className="stars">★★★★★</span></div>
                  <p>{r.text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="section">
            <h2 className="section__title" style={{ marginBottom: 20 }}>Product Details</h2>
            <div className="tags" style={{ marginBottom: 20 }}>
              {['Action', 'Single Player', 'Multiplayer', 'Co-op', 'Indie', 'RPG'].map((t) => <a key={t} href="#" className="tag">{t}</a>)}
            </div>
            <div className="panel">
              {/* PLACEHOLDER: tabs are static */}
              <div className="tabs"><button className="tab tab--active">Description</button><button className="tab">Activation guide</button></div>
              <div className="prose">
                <p>An open-ended adventure set in a world of drifting islands. Build, explore and survive alongside friends — or go it alone.</p>
                <ol>
                  <li>Open the gift link</li>
                  <li>Log in to your account</li>
                  <li>Accept the gift</li>
                  <li>Confirm activation</li>
                </ol>
              </div>
            </div>

            <div className="panel">
              <h3 className="panel__title">Minimum system requirements</h3>
              <dl>
                {[['OS', 'Windows 10, 11'], ['Processor', 'Dual Core 2.8GHz'], ['Memory', '4 GB RAM'], ['Graphics', 'Integrated, 1 GB VRAM'], ['Storage', '3 GB']].map(([k, v]) => (
                  <div className="spec" key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
            </div>
          </section>
        </div>

        <aside className="buybox">
          <div className="panel panel--raised">
            <div className="buybox__seller"><span className="buybox__avatar" /><div><b>Seller1</b><div className="buybox__rating">99.9% positive</div></div></div>
            {product.oldPrice && (
              <div className="price-from"><span className="price-old">{euro(product.oldPrice)}</span><span className="price-off">-{off}%</span></div>
            )}
            <div className="price price--xl">{euro(product.price)}</div>
            {product.cashback && <div className="cashback">Cashback: {euro(product.cashback)}</div>}
            {/* PLACEHOLDER: cart actions — no cart logic */}
            <div className="buybox__actions">
              <Link to="/checkout" className="btn btn--primary btn--lg btn--block">Buy now</Link>
              <button className="btn btn--outline btn--lg btn--block" type="button">Add to cart</button>
            </div>
          </div>
        </aside>
      </div>

      <ProductRail title="You might also like" items={products.filter((p) => p.id !== product.id)} showAllHref="/store" />
    </main>
  )
}
