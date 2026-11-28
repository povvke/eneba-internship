import { paymentMethods } from '../paymentMethods'

/** Slim footer for the cart page: payment methods ribbon, a support note and the legal line. */
export default function CheckoutFooter() {
  return (
    <footer className="checkout-footer">
      <div className="footer__payments">
        <ul aria-label="Payment methods">
          {paymentMethods.map(([name, svg]) => (
            <li key={name} className="pay-chip">
              {svg}
              <span>{name}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="checkout-footer__body">
        <h4 className="checkout-footer__title">Shopping on Vexora is risk-free &amp; easy!</h4>
        <p className="checkout-footer__help">
          If you may experience any inconvenience, our Support Team is happy to help.{' '}
          {/* PLACEHOLDER: support page doesn't exist yet */}
          <a href="#" className="footer__link-inline">
            Create a ticket
          </a>{' '}
          and we’ll contact you as soon as possible.
        </p>
        <p className="checkout-footer__legal">
          Copyright © 2026 Vexora. All Rights Reserved. Demo storefront — not a real shop.{' '}
          {/* PLACEHOLDER: legal pages don't exist yet */}
          <a href="#" className="footer__link-inline">
            Terms and Conditions
          </a>
          ,{' '}
          <a href="#" className="footer__link-inline">
            Privacy notice
          </a>
          ,{' '}
          <button type="button" className="footer__link-inline">
            Cookie preferences
          </button>
          .
        </p>
      </div>
    </footer>
  )
}
