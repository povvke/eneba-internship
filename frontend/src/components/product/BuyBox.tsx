import { Link } from 'react-router-dom'
import { centsToEuro, discountPct, type ProductDetail } from '../../api/product'
import { paymentMethods } from '../paymentMethods'
import { CartPlusIcon, LockIcon, ShieldIcon, TagIcon } from './icons'
import { CashbackLine, PriceInfoNote } from './OfferRow'

/** Right column: featured (cheapest) offer, safe-checkout panel and deals signup. Sticky on desktop. */
export default function BuyBox({ product }: { product: ProductDetail }) {
  const [featured, ...others] = product.offers
  const fromCents = others.length ? Math.min(...others.map((o) => o.priceCents)) : null

  return (
    <div className="pdp-side__sticky">
      <div className="pdp-buybox">
        {featured ? (
          <>
            <div className="pdp-buybox__label">Featured offer</div>
            {featured.oldPriceCents != null && (
              <div className="pdp-price-old">
                <s>{centsToEuro(featured.oldPriceCents)}</s>
                <span className="pdp-price-off">-{discountPct(featured)}%</span>
              </div>
            )}
            <div className="pdp-buybox__price">
              <span>{centsToEuro(featured.priceCents)}</span>
              <span className="pdp-buybox__note">
                Price is not final <PriceInfoNote />
              </span>
            </div>
            <CashbackLine offer={featured} best={featured.id === product.bestCashbackOfferId} />
            <div className="pdp-buybox__actions">
              <Link to="/checkout" className="pdp-btn-buy pdp-btn-buy--lg">
                Buy now
              </Link>
              {/* PLACEHOLDER: cart isn't implemented */}
              <button type="button" className="pdp-btn-icon pdp-btn-icon--lg" aria-label="Add to cart" title="Add to cart">
                <CartPlusIcon />
              </button>
            </div>
            {fromCents != null && (
              <div className="pdp-buybox__more">
                <a href="#offers">
                  +{others.length} offers from <strong>{centsToEuro(fromCents)}</strong>
                </a>
              </div>
            )}
          </>
        ) : (
          <p className="pdp-buybox__empty">No offers available right now.</p>
        )}
      </div>

      <div className="pdp-safe">
        <div className="pdp-safe__title">
          Safe Checkout <span>Guaranteed</span>
        </div>
        <section className="pdp-safe__section">
          <div className="pdp-safe__label">Trusted payment methods</div>
          <ul className="pdp-safe__pay">
            {paymentMethods.map(([name, svg]) => (
              <li key={name} title={name} aria-label={name}>
                {svg}
              </li>
            ))}
          </ul>
        </section>
        <section className="pdp-safe__section">
          <div className="pdp-safe__label">Data encryption &amp; protection</div>
          <div className="pdp-safe__line">
            <LockIcon /> Encrypted, secure checkout
          </div>
        </section>
        <div className="pdp-safe__line">
          <ShieldIcon /> Instant refunds for unviewed keys
        </div>
      </div>

      <div className="pdp-deals">
        <TagIcon />
        <div>
          <div className="pdp-deals__title">Looking for good deals?</div>
          <div className="pdp-deals__text">Get them delivered to your inbox</div>
          {/* PLACEHOLDER: newsletter signup */}
          <button type="button" className="pdp-btn-buy">
            Subscribe
          </button>
        </div>
      </div>
    </div>
  )
}
