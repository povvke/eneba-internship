import { useId, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { placeOrder, type PaymentMethodId } from '../api/checkout'
import { useAuth } from '../auth/context'
import { cartTotals, useCart } from '../cart/cart'
import { useCartQuote } from '../cart/useCartQuote'
import { digits, formatCardNumber, formatExpiry, validateCard, type CardErrors, type CardForm } from '../checkout/card'
import CartInfoPanel from '../components/checkout/CartInfoPanel'
import CheckoutSteps from '../components/CheckoutSteps'
import { paymentMethods } from '../components/paymentMethods'

// Payment options (generic, no brands). Every one completes the purchase
// immediately: this is a demo store. PLACEHOLDER: no payment provider.
const METHODS: { id: PaymentMethodId; name: string }[] = [
  { id: 'card', name: 'Card' },
  { id: 'bank', name: 'Bank transfer' },
  { id: 'mobile', name: 'Mobile pay' },
  { id: 'crypto', name: 'Crypto' },
  { id: 'giftcard', name: 'Gift card' },
  { id: 'voucher', name: 'Voucher' },
]
const iconFor = (name: string) => paymentMethods.find(([n]) => n === name)?.[1]

const LockIcon = () => (
  <svg viewBox="0 0 17.22 21.88" height="18" aria-hidden>
    <path
      fill="currentColor"
      d="M16.8 9.36a1.38 1.38 0 00-1.02-.41h-.47V6.7a6.44 6.44 0 00-1.98-4.73 6.64 6.64 0 00-9.44 0A6.44 6.44 0 001.9 6.7v2.25h-.48A1.43 1.43 0 000 10.39v10.05a1.43 1.43 0 001.43 1.44h14.35a1.43 1.43 0 001.44-1.44V10.38a1.38 1.38 0 00-.42-1.02zm-4.37-.41H4.78V6.7a3.83 3.83 0 017.65 0z"
    />
  </svg>
)

/** Red error box, as on the reference checkout. */
function ErrorBox({ children }: { children: string }) {
  return (
    <div className="pay-error" role="alert">
      <svg viewBox="0 0 24 24" width="25" height="25" strokeWidth="1.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M0.750 12.000 A11.250 11.250 0 1 0 23.250 12.000 A11.250 11.250 0 1 0 0.750 12.000 Z" />
        <path d="M4.045 19.955L19.955 4.045" />
      </svg>
      <p>{children}</p>
    </div>
  )
}

/** Card details laid out as the front and back of a card. */
function CardFields({ form, errors, onChange }: { form: CardForm; errors: CardErrors; onChange: (f: Partial<CardForm>) => void }) {
  const id = useId()
  return (
    <div className="pay-card">
      <div className="pay-card__faces">
        <div className="pay-card__front">
          <label className="pay-field pay-field--wide" htmlFor={`${id}-number`}>
            <span className="pay-field__label">Card number</span>
            <input
              id={`${id}-number`}
              className={`pay-field__input${errors.number ? ' pay-field__input--invalid' : ''}`}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 5678 9012 3456"
              value={form.number}
              aria-invalid={!!errors.number}
              onChange={(e) => onChange({ number: formatCardNumber(e.target.value) })}
            />
          </label>
          <label className="pay-field" htmlFor={`${id}-holder`}>
            <span className="pay-field__label">Cardholder's name</span>
            <input
              id={`${id}-holder`}
              className={`pay-field__input${errors.holder ? ' pay-field__input--invalid' : ''}`}
              autoComplete="cc-name"
              autoCorrect="off"
              value={form.holder}
              aria-invalid={!!errors.holder}
              onChange={(e) => onChange({ holder: e.target.value })}
            />
          </label>
          <label className="pay-field" htmlFor={`${id}-expiry`}>
            <span className="pay-field__label">Exp. date</span>
            <input
              id={`${id}-expiry`}
              className={`pay-field__input${errors.expiry ? ' pay-field__input--invalid' : ''}`}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM / YY"
              value={form.expiry}
              aria-invalid={!!errors.expiry}
              onChange={(e) => onChange({ expiry: formatExpiry(e.target.value) })}
            />
          </label>
        </div>
        <div className="pay-card__back">
          <label className="pay-field pay-field--cvc" htmlFor={`${id}-cvc`}>
            <span className="pay-field__label">cvc</span>
            <input
              id={`${id}-cvc`}
              className={`pay-field__input${errors.cvc ? ' pay-field__input--invalid' : ''}`}
              inputMode="numeric"
              autoComplete="cc-csc"
              maxLength={4}
              value={form.cvc}
              aria-invalid={!!errors.cvc}
              onChange={(e) => onChange({ cvc: digits(e.target.value).slice(0, 4) })}
            />
          </label>
        </div>
      </div>
      <div className="pay-card__secure">
        <LockIcon />
        <span>Your payment is secure</span>
      </div>
    </div>
  )
}

/** /checkout/payment: choose a payment method and complete the purchase. */
export default function PaymentPage() {
  const auth = useAuth()
  const cart = useCart()
  const location = useLocation()
  const navigate = useNavigate()
  const { quote, checking } = useCartQuote()
  const [method, setMethod] = useState<PaymentMethodId>('card')
  const [card, setCard] = useState<CardForm>({ number: '', holder: '', expiry: '', cvc: '' })
  const [cardErrors, setCardErrors] = useState<CardErrors>({})
  const [orderError, setOrderError] = useState<string | null>(null)
  const [placing, setPlacing] = useState(false)

  if (!auth.loading && !auth.user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const local = cartTotals(cart.lines)
  const subtotal = quote?.subtotalCents ?? local.subtotal
  const fee = quote?.feeCents ?? local.fee
  const total = quote?.totalCents ?? local.total
  const stockProblem = quote?.items.some((i) => i.quantityTooHigh) ?? false

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setOrderError(null)
    if (method === 'card') {
      const errs = validateCard(card)
      setCardErrors(errs)
      if (Object.keys(errs).length) return
    }
    setPlacing(true)
    try {
      const orderId = await placeOrder({
        items: cart.lines.map((l) => ({ offerId: l.offerId, quantity: l.quantity })),
        paymentMethod: method,
        cardLast4: method === 'card' ? digits(card.number).slice(-4) : undefined,
      })
      // Paid: empty the cart and show the order with its keys.
      navigate(`/orders/${orderId}`, { replace: true })
      cart.replace([])
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Something went wrong')
      setPlacing(false)
    }
  }

  return (
    <div className="cart-page">
      <CheckoutSteps current={2} />

      <main className="cart-page__main">
        {placing ? (
          <div className="cart-page__empty" role="status" aria-live="polite">
            <span className="pay-spinner" aria-hidden />
            <h1>Arranging the products...</h1>
            <p>We are carefully packing your products for the delivery.</p>
          </div>
        ) : cart.lines.length === 0 ? (
          <div className="cart-page__empty">
            <h1>Your cart is empty</h1>
            <p>It seems you haven't chosen your products yet</p>
            <Link to="/store" className="cart-btn cart-btn--primary">
              Shop now
            </Link>
          </div>
        ) : (
          <form className="cart-page__layout" onSubmit={(e) => void onSubmit(e)} noValidate>
            <section className="cart-page__items pay-panel" aria-labelledby="pay-title">
              <h1 id="pay-title" className="cart-page__title">
                Checkout
              </h1>

              <ul className="pay-methods__list" role="radiogroup" aria-label="Payment method">
                {METHODS.map((m) => {
                  const selected = method === m.id
                  return (
                    <li key={m.id} className={`pay-method-row${selected ? ' pay-method-row--selected' : ''}`}>
                      <label className="pay-method-row__head">
                        <input
                          type="radio"
                          name="payment-method"
                          value={m.id}
                          checked={selected}
                          onChange={() => {
                            setMethod(m.id)
                            setOrderError(null)
                          }}
                        />
                        <span className="pay-method-row__icon">{iconFor(m.name)}</span>
                        <span className="pay-method-row__name">{m.name}</span>
                        <span className="pay-method-row__radio" aria-hidden />
                      </label>
                      {selected && m.id === 'card' && (
                        <div className="pay-method-row__body">
                          <CardFields
                            form={card}
                            errors={cardErrors}
                            onChange={(f) => {
                              setCard((c) => ({ ...c, ...f }))
                              // Clear a field's error as soon as it's edited.
                              setCardErrors((er) => {
                                const next = { ...er }
                                for (const k of Object.keys(f) as (keyof CardForm)[]) delete next[k]
                                return next
                              })
                            }}
                          />
                          {(['number', 'holder', 'expiry', 'cvc'] as const).map((k) => cardErrors[k] && <ErrorBox key={k}>{cardErrors[k]!}</ErrorBox>)}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>

            <CartInfoPanel
              quote={quote}
              subtotal={subtotal}
              fee={fee}
              total={total}
              submitting={placing}
              disabled={checking || stockProblem}
              buttonLabel={checking ? 'Checking prices…' : 'Continue'}
              notice={
                <>
                  {orderError && <ErrorBox>{orderError}</ErrorBox>}
                  {stockProblem && <ErrorBox>Some quantities exceed the stock. Lower them to continue.</ErrorBox>}
                </>
              }
            />
          </form>
        )}
      </main>
    </div>
  )
}
