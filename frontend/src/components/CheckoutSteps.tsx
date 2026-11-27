import { Link } from 'react-router-dom'
import Brand from './Brand'

const STEPS = [
  { label: 'Cart', to: '/checkout' },
  { label: 'Payment', to: '/checkout/payment' },
  { label: 'Get your product', to: null }, // reached after paying, never by link
] as const

/**
 * Cart / checkout header: logo, the numbered step map and the locale picker.
 * `current` is the 1-based active step. Earlier steps get a tick, the
 * current one is highlighted; on phones only the current step's name shows.
 */
export default function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <header className="co-header">
      <div className="co-header__bar">
        <Brand />
        <ol className="co-steps">
          {STEPS.map((s, i) => {
            const n = i + 1
            const state = n < current ? 'done' : n === current ? 'current' : 'todo'
            const content = (
              <>
                <span className="co-step__num" aria-hidden>
                  {state === 'done' ? '' : n}
                </span>
                <span className="co-step__label">{s.label}</span>
              </>
            )
            return (
              <li key={s.label} className={`co-step co-step--${state}`}>
                {/* Phones: the small logo mark sits before the step name */}
                {n === 1 && (
                  <Link to="/" className="co-step__home" aria-label="Vexora home">
                    <span className="brand__mark" aria-hidden />
                  </Link>
                )}
                {s.to ? (
                  <Link to={s.to} className="co-step__link" aria-current={state === 'current' ? 'step' : undefined}>
                    {content}
                  </Link>
                ) : (
                  <span className="co-step__link" aria-disabled="true">
                    {content}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
        {/* PLACEHOLDER: language / currency picker */}
        <button type="button" className="co-header__locale" title="Settings" aria-label="Settings">
          <span aria-hidden>🌐</span>
          <span className="co-header__lang">English EU</span>
          <span className="co-header__sep" aria-hidden />
          <span>EUR</span>
        </button>
      </div>
    </header>
  )
}
