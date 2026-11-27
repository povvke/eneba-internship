import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { ProductDetail, Review } from '../../api/product'
import { REVIEW_LANGUAGES, fetchMyVotes, voteReview, type Vote } from '../../api/reviews'
import { useAuth } from '../../auth/context'
import { ThumbDownIcon, ThumbUpIcon } from './icons'
import Stars from './Stars'

const PAGE = 5
const CLAMP = 220 // characters before "Read more"

type VoteProps = {
  score: number
  myVote: Vote
  own: boolean
  busy: boolean
  onVote: (value: 1 | -1) => void
}

function ReviewCard({ review, vote }: { review: Review; vote: VoteProps }) {
  const [expanded, setExpanded] = useState(false)
  const text = review.text ?? ''
  const long = text.length > CLAMP
  const date = new Date(review.createdAt).toLocaleDateString('en-US')
  const lang = REVIEW_LANGUAGES.find((l) => l.code === review.language)

  return (
    <li className="pdp-review">
      <div className="pdp-review__head">
        <Stars value={review.rating} size={20} label={`${review.rating} out of 5 stars`} />
        {lang && (
          <span className="pdp-review__lang" title={lang.label} aria-label={`Language: ${lang.label}`}>
            {lang.code.toUpperCase()}
          </span>
        )}
        <strong className="pdp-review__name">{review.user}</strong>
        <span className="pdp-review__date">{date}</span>
        <div className="pdp-review__votes">
          <button
            type="button"
            className={`pdp-review__vote${vote.myVote === 1 ? ' pdp-review__vote--up' : ''}`}
            aria-label="Mark review as helpful"
            aria-pressed={vote.myVote === 1}
            title={vote.own ? "You can't vote on your own review" : vote.myVote === 1 ? 'Remove your vote' : 'Helpful'}
            disabled={vote.own || vote.busy}
            onClick={() => vote.onVote(1)}
          >
            <ThumbUpIcon />
          </button>
          <button
            type="button"
            className={`pdp-review__vote${vote.myVote === -1 ? ' pdp-review__vote--down' : ''}`}
            aria-label="Mark review as not helpful"
            aria-pressed={vote.myVote === -1}
            title={vote.own ? "You can't vote on your own review" : vote.myVote === -1 ? 'Remove your vote' : 'Not helpful'}
            disabled={vote.own || vote.busy}
            onClick={() => vote.onVote(-1)}
          >
            <ThumbDownIcon />
          </button>
          <strong className={`pdp-review__score${vote.score < 0 ? ' pdp-review__score--neg' : ''}`} aria-label={`Score ${vote.score}`}>
            {vote.score > 0 ? `+${vote.score}` : vote.score}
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

/**
 * This user's votes: loaded once per product/user, changed optimistically on
 * click and corrected with the score the server returns.
 */
function useReviewVotes(productId: number) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const userId = user?.id ?? null
  const key = `${productId}#${userId}`
  const [mine, setMine] = useState<{ key: string; votes: Record<number, Vote>; own: Set<number> } | null>(null)
  const [scores, setScores] = useState<Record<number, number>>({}) // server scores after voting
  const [busy, setBusy] = useState<Set<number>>(new Set())

  useEffect(() => {
    if (userId == null) return
    const ctrl = new AbortController()
    fetchMyVotes(productId, ctrl.signal)
      .then((r) => setMine({ key, votes: Object.fromEntries(Object.entries(r.votes).map(([id, v]) => [Number(id), v])), own: new Set(r.own) }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) console.error('Loading review votes failed', err)
      })
    return () => ctrl.abort()
  }, [productId, userId, key])

  const current = userId != null && mine?.key === key ? mine : null

  const vote = async (review: Review, clicked: 1 | -1) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    const before = current?.votes[review.id] ?? 0
    const next: Vote = before === clicked ? 0 : clicked // same thumb again takes the vote back
    const baseScore = scores[review.id] ?? review.score
    setMine((m) => m && { ...m, votes: { ...m.votes, [review.id]: next } })
    setScores((sc) => ({ ...sc, [review.id]: baseScore - before + next }))
    setBusy((b) => new Set(b).add(review.id))
    try {
      const r = await voteReview(review.id, next)
      setScores((sc) => ({ ...sc, [review.id]: r.score }))
    } catch (err) {
      console.error('Voting failed', err)
      setMine((m) => m && { ...m, votes: { ...m.votes, [review.id]: before } })
      setScores((sc) => ({ ...sc, [review.id]: baseScore }))
    } finally {
      setBusy((b) => {
        const n = new Set(b)
        n.delete(review.id)
        return n
      })
    }
  }

  const voteFor = (review: Review): VoteProps => ({
    score: scores[review.id] ?? review.score,
    myVote: current?.votes[review.id] ?? 0,
    own: current?.own.has(review.id) ?? false,
    busy: busy.has(review.id),
    onVote: (v) => void vote(review, v),
  })
  return { voteFor, own: current?.own ?? null }
}

export default function Reviews({ product }: { product: ProductDetail }) {
  const { reviewSummary: s, reviews } = product
  const [shown, setShown] = useState(PAGE)
  const { voteFor, own } = useReviewVotes(product.id)
  // The user's own review first, so they see it right after writing it.
  const ordered = own?.size ? [...reviews].sort((a, b) => Number(own.has(b.id)) - Number(own.has(a.id))) : reviews

  return (
    <section className="pdp-section" id="reviews">
      <h2 className="pdp-h2">Reviews: {s.count}</h2>
      <div className="pdp-reviews">
        {/* Average per category, rounded to a quarter star, and the "Review now" button */}
        <div className="pdp-reviews__bar">
          {(
            [
              ['Gameplay', s.categories.gameplay],
              ['Story', s.categories.story],
              ['Graphics', s.categories.graphics],
              ['Soundtrack', s.categories.soundtrack],
            ] as const
          ).map(([label, avg]) => (
            <div key={label} className="pdp-reviews__cat">
              {label}
              <Stars value={Math.round(avg * 4) / 4} size={20} label={`${label}: ${avg.toFixed(1)} out of 5 stars`} />
            </div>
          ))}
          <Link to={`/product/${product.id}/review`} className="btn-outline pdp-reviews__cta">
            Review now
          </Link>
        </div>

        {reviews.length === 0 ? (
          <p className="pdp-reviews__empty">No reviews yet. Be the first to review this product.</p>
        ) : (
          <ul className="pdp-reviews__list">
            {ordered.slice(0, shown).map((r) => (
              <ReviewCard key={r.id} review={r} vote={voteFor(r)} />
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
