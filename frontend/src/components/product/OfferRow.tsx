import { Link } from 'react-router-dom'
import { centsToEuro, discountPct, type Offer } from '../../api/product'
import InfoTooltip from '../InfoTooltip'
import { CartPlusIcon, CashbackSmallIcon, VerifiedIcon } from './icons'

/** Word for a 0–5 seller rating. */
function ratingWord(r: number) {
  if (r >= 4.8) return 'Superb'
  if (r >= 4.5) return 'Excellent'
  if (r >= 4) return 'Very good'
  if (r >= 3.5) return 'Good'
  return 'Fair'
}

/** Seller initials on a colour derived from the seller id (sellers have no avatars yet). */
export function SellerAvatar({ id, name, src, size = 40 }: { id: number; name: string; src: string | null; size?: number }) {
  if (src) return <img className="pdp-avatar" src={src} alt="" width={size} height={size} />
  const initials = name.replace(/[^A-Za-z0-9 ]/g, '').split(/(?=[A-Z])| /).filter(Boolean).slice(0, 2).map((w) => w[0]).join('')
  return (
    <span className="pdp-avatar" style={{ width: size, height: size, background: `hsl(${(id * 47) % 360} 55% 45%)` }} aria-hidden>
      {initials.toUpperCase() || '?'}
    </span>
  )
}

export function CashbackLine({ offer, best }: { offer: Offer; best: boolean }) {
  const text =
    offer.cashbackPercent != null
      ? `${offer.cashbackPercent}%`
      : offer.cashbackCents != null
        ? centsToEuro(offer.cashbackCents)
        : null
  if (!text) return null
  return (
    <div className="pdp-cashback">
      <span className="pdp-cashback__value">
        <CashbackSmallIcon />
        {text} Cashback
      </span>
      {best && <span className="pdp-best-pill">Best cashback</span>}
    </div>
  )
}

export function PriceInfoNote() {
  return <InfoTooltip label="Price information" content="Price is not final. Service fee applies at checkout." />
}

type Props = {
  offer: Offer
  best: boolean
}

/** One seller's offer: seller on the left, price and actions on the right. */
export default function OfferRow({ offer, best }: Props) {
  const { seller } = offer
  const off = discountPct(offer)

  return (
    <li className="pdp-offer">
      <div className="pdp-offer__seller">
        <SellerAvatar id={seller.id} name={seller.name} src={seller.avatar} />
        <div>
          <div className="pdp-offer__name">
            {/* PLACEHOLDER: seller pages don't exist yet */}
            <a href="#">{seller.name}</a>
            {seller.verified && <VerifiedIcon />}
          </div>
          {seller.rating != null && (
            <div className="pdp-offer__rating">
              <span className="pdp-offer__star" aria-hidden>
                ★
              </span>{' '}
              {seller.rating.toFixed(2)} <strong>{ratingWord(seller.rating)}</strong> rating ·{' '}
              {seller.saleCount.toLocaleString('en-US')} sales
            </div>
          )}
        </div>
      </div>

      <div className="pdp-offer__buy">
        <div className="pdp-offer__prices">
          {offer.oldPriceCents != null && (
            <div className="pdp-price-old">
              <s>{centsToEuro(offer.oldPriceCents)}</s>
              <span className="pdp-price-off">-{off}%</span>
            </div>
          )}
          <div className="pdp-offer__price">
            {centsToEuro(offer.priceCents)}
            <PriceInfoNote />
          </div>
          <CashbackLine offer={offer} best={best} />
        </div>
        <div className="pdp-offer__actions">
          {/* PLACEHOLDER: cart isn't implemented */}
          <button type="button" className="pdp-btn-icon" aria-label={`Add to cart - ${seller.name}`} title="Add to cart">
            <CartPlusIcon />
          </button>
          <Link to="/checkout" className="pdp-btn-buy">
            Buy now
          </Link>
        </div>
      </div>
    </li>
  )
}
