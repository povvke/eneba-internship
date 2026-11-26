import { useState } from 'react'
import type { ProductDetail, Review } from '../../api/product'
import { ThumbDownIcon, ThumbUpIcon } from './icons'
import Stars from './Stars'

const PAGE = 5
const CLAMP = 220 // characters before "Read more"

function ReviewCard({ review }: { review: Review }) {
  const [expanded, setExpanded] = useState(false)
  const text = review.text ?? ''
  const long = text.length > CLAMP
  const date = new Date(review.createdAt).toLocaleDateString('en-US')

  return (
    <li className="pdp-review">
      <div className="pdp-review__head">
        <Stars value={review.rating} size={16} label={`${review.rating} out of 5 stars`} />
        <span className="pdp-review__avatar" aria-hidden>
          {review.user[0]?.toUpperCase()}
        </span>
        <strong className="pdp-review__name">{review.user}</strong>
        <span className="pdp-review__date">{date}</span>
        <div className="pdp-review__votes">
          {/* PLACEHOLDER: voting isn't implemented */}
          <button type="button" className="pdp-review__vote" aria-label="Mark review as helpful" title="Helpful">
            <ThumbUpIcon />
          </button>
          <button type="button" className="pdp-review__vote" aria-label="Mark review as not helpful" title="Not helpful">
            <ThumbDownIcon />
          </button>
          <strong className={`pdp-review__score${review.score < 0 ? ' pdp-review__score--neg' : ''}`}>
            {review.score > 0 ? `+${review.score}` : review.score}
          </strong>
        </div>
      </div>
      {text && (
        <p className="pdp-review__text">
          {long && !expanded ? `${text.slice(0, CLAMP).trimEnd()}… ` : `${text} `}
          {long && (
            <button type="button" className="pdp-link" onClick={() => setExpanded((v) => !v)}>
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </p>
      )}
    </li>
  )
}

export default function Reviews({ product }: { product: ProductDetail }) {
  const { reviewSummary: s, reviews } = product
  const [shown, setShown] = useState(PAGE)

  return (
    <section className="pdp-section" id="reviews">
      <h2 className="pdp-h2">Reviews: {s.count}</h2>
      <div className="pdp-reviews">
        <div className="pdp-reviews__summary">
          <div className="pdp-reviews__avg">
            <Stars value={s.average} size={24} />
            <span>
              <strong>{s.count ? s.average.toFixed(2) : '–'}</strong> / 5
            </span>
          </div>
          <ul className="pdp-reviews__dist" aria-label="Rating breakdown">
            {[5, 4, 3, 2, 1].map((n) => (
              <li key={n}>
                <Stars value={n} size={14} label={`${n} star`} />
                <span>
                  {s.distribution[n - 1]} {s.distribution[n - 1] === 1 ? 'review' : 'reviews'}
                </span>
              </li>
            ))}
          </ul>
          {/* PLACEHOLDER: writing reviews isn't implemented */}
          <a href="#" className="btn-outline pdp-reviews__cta">
            Review now
          </a>
        </div>

        {reviews.length === 0 ? (
          <p className="pdp-reviews__empty">No reviews yet. Be the first to review this product.</p>
        ) : (
          <ul className="pdp-reviews__list">
            {reviews.slice(0, shown).map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </ul>
        )}
        {shown < reviews.length && (
          <button type="button" className="btn-outline pdp-more" onClick={() => setShown((n) => n + PAGE)}>
            Load more
          </button>
        )}
      </div>
    </section>
  )
}
