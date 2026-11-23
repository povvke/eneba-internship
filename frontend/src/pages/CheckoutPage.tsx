import { Link } from 'react-router-dom'
import { Brand } from '../components/Header'
import { euro, products } from '../data/products'

// PLACEHOLDER: hard-coded cart contents — replace with real cart state.
const cart = [products[0], products[3]]
const subtotal = cart.reduce((s, p) => s + p.price, 0)
const fee = 1.29
const payMethods = ['Card', 'Wallet', 'Bank transfer', 'Crypto', 'Gift balance']

export default function CheckoutPage() {
  return (
    <>
      {/* Checkout uses a minimal header, like the reference site */}
      <header className="checkout-header">
        <div className="container header__bar">
          <Brand />
          <ol className="steps">
            <li className="step"><span className="step__num">1</span>Cart</li>
            <li className="step step--active"><span className="step__num">2</span>Payment</li>
            <li className="step"><span className="step__num">3</span>Receive</li>
          </ol>
          <span className="muted" style={{ fontSize: '1.3rem' }}>🔒 Secure checkout</span>
        </div>
      </header>

      <main className="container page">
        <h1 className="page-title">Your cart</h1>

        <div className="checkout">
          <div>
            <section className="panel">
              <h2 className="panel__title">Items ({cart.length})</h2>
              {cart.map((p) => (
                <div className="cart-item" key={p.id}>
                  {/* PLACEHOLDER: product thumbnail */}
                  <div className={`cart-item__thumb art-${p.art}`} />
                  <div>
                    <div className="cart-item__title">{p.title}</div>
                    <div className="cart-item__meta">{p.platform} · {p.region} · Digital key</div>
                    {/* PLACEHOLDER: quantity stepper — no logic */}
                    <div className="qty"><button type="button">−</button><span>1</span><button type="button">+</button></div>
                  </div>
                  <b>{euro(p.price)}</b>
                </div>
              ))}
            </section>

            <section className="panel">
              <h2 className="panel__title">Payment method</h2>
              {/* PLACEHOLDER: payment method selection — no payment integration */}
              <div className="pay-methods">
                {payMethods.map((m, i) => (
                  <label key={m} className={`pay-method${i === 0 ? ' pay-method--active' : ''}`}>
                    <input type="radio" name="pay" defaultChecked={i === 0} /> {m}
                  </label>
                ))}
              </div>
            </section>

            <section className="panel">
              <h2 className="panel__title">Billing details</h2>
              {/* PLACEHOLDER: billing form — no validation or submit */}
              <form className="form-grid" onSubmit={(e) => e.preventDefault()}>
                <label className="field field--full"><span className="field__label">Email (keys are sent here)</span><input className="input" type="email" placeholder="you@example.com" /></label>
                <label className="field"><span className="field__label">First name</span><input className="input" type="text" placeholder="First name" /></label>
                <label className="field"><span className="field__label">Last name</span><input className="input" type="text" placeholder="Last name" /></label>
                <label className="field field--full"><span className="field__label">Card number</span><input className="input" type="text" inputMode="numeric" placeholder="1234 5678 9012 3456" /></label>
                <label className="field"><span className="field__label">Expiry</span><input className="input" type="text" placeholder="MM / YY" /></label>
                <label className="field"><span className="field__label">CVC</span><input className="input" type="text" inputMode="numeric" placeholder="123" /></label>
                <label className="field field--full"><span className="field__label">Country</span>
                  <select className="select" defaultValue=""><option value="" disabled>Select country</option><option>Lithuania</option><option>Germany</option><option>Other</option></select>
                </label>
              </form>
            </section>
          </div>

          <aside className="buybox">
            <div className="panel panel--raised">
              <h2 className="panel__title">Order summary</h2>
              <div className="summary__row"><span>Subtotal</span><span>{euro(subtotal)}</span></div>
              <div className="summary__row"><span className="muted">Service fee</span><span>{euro(fee)}</span></div>
              {/* PLACEHOLDER: promo code — no logic */}
              <div className="summary__promo">
                <input className="input" type="text" placeholder="Discount code" />
                <button className="btn btn--secondary" type="button">Apply</button>
              </div>
              <div className="summary__row summary__row--total"><span>Total</span><span>{euro(subtotal + fee)}</span></div>
              {/* PLACEHOLDER: pay button — no order submission */}
              <button className="btn btn--primary btn--lg btn--block" type="button" style={{ marginTop: 15 }}>Pay {euro(subtotal + fee)}</button>
              <p className="summary__note">By paying you agree to the Terms and Conditions.</p>
              <div className="trust"><span>⚡ Instant delivery</span><span>↩ Easy refunds</span></div>
            </div>
            <p style={{ marginTop: 15, textAlign: 'center' }}><Link to="/store" className="link">← Continue shopping</Link></p>
          </aside>
        </div>
      </main>
    </>
  )
}
