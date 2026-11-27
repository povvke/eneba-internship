import { useEffect, useId, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { fetchProduct, fetchSimilar, type ProductDetail } from '../api/product'
import { toProduct } from '../api/products'
import { MIN_REVIEW_TEXT, REVIEW_LANGUAGES, createReview, fetchMyReview, type NewReview, type ReviewField } from '../api/reviews'
import { useAuth } from '../auth/context'
import ProductCard from '../components/ProductCard'
import RatingInput from '../components/product/RatingInput'
import type { Product } from '../data/products'

const CATEGORIES: { key: 'overall' | 'gameplay' | 'story' | 'graphics' | 'soundtrack'; label: string }[] = [
  { key: 'overall', label: 'Overall rating' },
  { key: 'gameplay', label: 'Gameplay' },
  { key: 'story', label: 'Story' },
  { key: 'graphics', label: 'Graphics' },
  { key: 'soundtrack', label: 'Soundtrack' },
]

/** The product as a store card (from the detail response's cheapest offer). */
function cardFromDetail(p: ProductDetail): Product | null {
  const o = p.offers[0]
  if (!o) return null
  return toProduct({
    id: p.id,
    name: p.name,
    platform: p.platform.name,
    region: p.region,
    cover: p.cover,
    priceCents: o.priceCents,
    oldPriceCents: o.oldPriceCents,
    cashbackCents: o.cashbackCents,
    cashbackPercent: o.cashbackPercent,
    offerId: o.id,
    seller: { id: o.seller.id, name: o.seller.name, avatar: o.seller.avatar },
  })
}

/** /product/:id/review: write a review with detailed ratings (reference "Detailed rating" + "Review" form). */
export default function ReviewPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const ids = useId()
  const { id: idParam } = useParams()
  const productId = /^\d+$/.test(idParam ?? '') ? Number(idParam) : null

  const [product, setProduct] = useState<{ id: number; data?: ProductDetail; similar?: Product[]; error?: string } | null>(null)
  const [already, setAlready] = useState<{ id: number; reviewed: boolean } | null>(null)
  const [form, setForm] = useState<NewReview>({ overall: 0, gameplay: 0, story: 0, graphics: 0, soundtrack: 0, nickname: '', language: 'en', text: '' })
  const [nicknameTouched, setNicknameTouched] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<ReviewField | 'form', string>>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (productId == null) return
    const ctrl = new AbortController()
    Promise.all([fetchProduct(productId, ctrl.signal), fetchSimilar(productId, ctrl.signal).catch(() => [] as Product[])])
      .then(([data, similar]) => setProduct({ id: productId, data, similar }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setProduct({ id: productId, error: err instanceof Error ? err.message : 'Request failed' })
      })
    return () => ctrl.abort()
  }, [productId])

  const userId = auth.user?.id ?? null
  useEffect(() => {
    if (productId == null || userId == null) return
    const ctrl = new AbortController()
    fetchMyReview(productId, ctrl.signal)
      .then((r) => setAlready({ id: productId, reviewed: r.reviewed }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) console.error('Checking existing review failed', err)
      })
    return () => ctrl.abort()
  }, [productId, userId])

  if (productId == null) return <Navigate to="/store" replace />
  if (!auth.loading && !auth.user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const p = product?.id === productId ? product : null
  const detail = p?.data
  const card = detail ? cardFromDetail(detail) : null
  const reviewed = already?.id === productId && already.reviewed
  // Nickname starts as the account name until the user edits it.
  const nickname = nicknameTouched ? form.nickname : (auth.user?.name ?? '')
  const textLength = [...form.text.trim()].length

  const set = <K extends keyof NewReview>(key: K, value: NewReview[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }))
  }

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const review = { ...form, nickname: nickname.trim() }
    const next: typeof errors = {}
    for (const c of CATEGORIES) if (!review[c.key]) next[c.key] = 'Choose a rating'
    if ([...review.nickname].length < 2) next.nickname = 'Nickname must be at least 2 characters'
    if (textLength < MIN_REVIEW_TEXT) next.text = `Your review must contain at least ${MIN_REVIEW_TEXT} characters`
    setErrors(next)
    if (Object.keys(next).length) return

    setSaving(true)
    try {
      await createReview(productId, review)
      navigate(`/product/${productId}#reviews`, { replace: true })
    } catch (err) {
      const field = (err as { reviewField?: ReviewField }).reviewField
      const message = err instanceof Error ? err.message : 'Something went wrong'
      setErrors(field ? { [field]: message } : { form: message })
      setSaving(false)
    }
  }

  return (
    <main className="container review-page">
      <Link to={`/product/${productId}`} className="od-back">
        <svg width="9" height="15" viewBox="0 0 9 15" aria-hidden>
          <path
            fill="currentColor"
            d="M8.35 14.36c.2-.2.2-.51 0-.7L1.76 7.5l6.59-6.17c.2-.19.2-.5 0-.7a.55.55 0 0 0-.75 0L.65 7.14c-.1.1-.15.22-.15.35 0 .13.05.26.15.35l6.95 6.5c.2.21.54.21.75.02z"
          />
        </svg>
        {detail ? detail.name : 'Back to product'}
      </Link>

      <div className="review-page__layout">
        {p?.error ? (
          <div className="store-empty">
            <p>Couldn't load the product: {p.error}</p>
          </div>
        ) : reviewed ? (
          <div className="store-empty">
            <p>You have already reviewed this product. Thank you!</p>
            <Link to={`/product/${productId}#reviews`} className="btn-outline">
              See reviews
            </Link>
          </div>
        ) : (
          <form className="review-form" onSubmit={(e) => void onSubmit(e)} noValidate>
            <section className="review-form__ratings">
              <h2>Detailed rating</h2>
              {CATEGORIES.map((c) => (
                <RatingInput key={c.key} name={c.key} label={c.label} value={form[c.key]} invalid={!!errors[c.key]} onChange={(v) => set(c.key, v)} />
              ))}
              {CATEGORIES.some((c) => errors[c.key]) && (
                <p className="review-form__error review-form__error--wide" role="alert">
                  Rate every category from 1 to 5 stars.
                </p>
              )}

              <div className="review-form__field review-form__field--wide">
                <label htmlFor={`${ids}-nickname`}>
                  Nickname<span aria-hidden>*</span>
                </label>
                <input
                  id={`${ids}-nickname`}
                  className={`review-form__input${errors.nickname ? ' review-form__input--invalid' : ''}`}
                  type="text"
                  required
                  maxLength={40}
                  autoComplete="off"
                  value={nickname}
                  onChange={(e) => {
                    setNicknameTouched(true)
                    set('nickname', e.target.value)
                  }}
                />
                {errors.nickname && (
                  <p className="review-form__error" role="alert">
                    {errors.nickname}
                  </p>
                )}
              </div>
              <div className="review-form__field review-form__field--wide">
                <label htmlFor={`${ids}-language`}>
                  Language<span aria-hidden>*</span>
                </label>
                <select
                  id={`${ids}-language`}
                  className="review-form__input review-form__select"
                  required
                  value={form.language}
                  onChange={(e) => set('language', e.target.value)}
                >
                  {REVIEW_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            <section className="review-form__text">
              <h2>Review</h2>
              <p>
                Help other gamers choose! This review should contain your personal opinion of the game in terms of its{' '}
                <strong>gameplay, graphics, soundtrack &amp; story</strong>.
              </p>
              <p>
                Your review must contain at least <strong>{MIN_REVIEW_TEXT} characters</strong>.
              </p>
              <textarea
                id={`${ids}-review`}
                aria-label="Review"
                className={`review-form__textarea${errors.text ? ' review-form__input--invalid' : ''}`}
                required
                minLength={MIN_REVIEW_TEXT}
                maxLength={5000}
                value={form.text}
                onChange={(e) => set('text', e.target.value)}
              />
              <div className={`review-form__count${textLength >= MIN_REVIEW_TEXT ? ' review-form__count--ok' : ''}`} aria-live="polite">
                {textLength} / {MIN_REVIEW_TEXT}
              </div>
              {errors.text && (
                <p className="review-form__error" role="alert">
                  {errors.text}
                </p>
              )}
              {errors.form && (
                <p className="review-form__error" role="alert">
                  {errors.form}
                </p>
              )}
              <button type="submit" className="cart-btn cart-btn--primary review-form__submit" disabled={saving}>
                {saving ? 'Saving…' : 'Confirm'}
              </button>
            </section>
          </form>
        )}

        <aside className="review-page__side">
          {card && <ProductCard product={card} />}
          {p?.similar && p.similar.length > 0 && (
            <div className="review-page__also">
              <h2>You may also like</h2>
              <ul>
                {p.similar.slice(0, 5).map((s) => (
                  <li key={s.id}>
                    <ProductCard product={s} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
