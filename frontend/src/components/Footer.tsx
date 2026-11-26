import { useEffect, useState, type ReactNode } from 'react'
import { paymentMethods } from './paymentMethods'

const cols: [string, string[]][] = [
  ['About', ['About us', 'Contact us', 'Careers', 'Trust & Transparency']],
  ['Buy', ['How to buy', 'Collections', 'Loyalty program', 'Discounts']],
  ['Help', ['FAQ', 'How to activate', 'Create a ticket', 'Return policy', 'Content reporting']],
  ['Community', ['Gaming news', 'Giveaways', 'Become affiliate']],
]


// Generic social icons — no real network logos. PLACEHOLDER: real profile links.
const social: { name: string; icon: ReactNode }[] = [
  { name: 'Community chat', icon: <path d="M4 5h16v11H9l-5 4z" /> },
  {
    name: 'Photos',
    icon: (
      <>
        <rect x="3" y="6" width="18" height="14" rx="3" />
        <circle cx="12" cy="13" r="3.5" />
        <path d="M8 6l1.5-2h5L16 6" />
      </>
    ),
  },
  {
    name: 'Videos',
    icon: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="3" />
        <path d="M10 9l5 3-5 3z" />
      </>
    ),
  },
  {
    name: 'News',
    icon: (
      <>
        <path d="M3 10v4l11 5V5z" />
        <path d="M14 8a4 4 0 0 1 0 8M6 14l1 5h3l-1-4" />
      </>
    ),
  },
  {
    name: 'Forum',
    icon: (
      <>
        <circle cx="8" cy="9" r="3" />
        <circle cx="16" cy="9" r="3" />
        <path d="M2.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M13 14.5c.9-.3 1.9-.5 3-.5 3 0 5.5 2 5.5 5" />
      </>
    ),
  },
]

export default function Footer() {
  const [api, setApi] = useState('connecting…')
  const [db, setDb] = useState('connecting…')

  useEffect(() => {
    fetch('/api/hello')
      .then((r) => r.json() as Promise<{ message: string }>)
      .then((d) => setApi(d.message))
      .catch(() => setApi('offline'))

    // Round-trip through the Go backend to Neon Postgres.
    fetch('/api/db')
      .then((r) => r.json() as Promise<{ status: string; database?: string }>)
      .then((d) => setDb(d.status === 'ok' ? `connected (${d.database})` : 'error'))
      .catch(() => setDb('offline'))
  }, [])

  return (
    <footer className="footer">
      {/* Payment methods ribbon */}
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

      <div className="container footer__inner">
        <div className="footer__cols">
          {cols.map(([title, links]) => (
            <ul key={title} className="footer__col">
              <li>
                <span className="footer__title">{title}</span>
              </li>
              {links.map((l) => (
                <li key={l}>
                  {/* PLACEHOLDER: these pages don't exist yet */}
                  <a href="#" className="footer__link">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          ))}


          <ul className="footer__col">
            <li>
              <span className="footer__title">Business</span>
            </li>
            <li>
              <a href="#" className="footer__link">
                Sell with us
              </a>
            </li>
            <li>
              <a href="#" className="footer__link">
                Advertise with us
              </a>
            </li>
          </ul>

          <div className="footer__col">
            <span className="footer__title">Follow us</span>
            <ul className="footer__social">
              {social.map(({ name, icon: paths }) => (
                <li key={name}>
                  <a href="#" title={name} aria-label={name}>
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      {paths}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__col">
            <span className="footer__title">See our reviews on</span>
            {/* PLACEHOLDER: review site link + real rating */}
            <a href="#" className="footer__reviews" aria-label="Customer reviews">
              <span className="footer__reviews-stars" aria-hidden>
                ★★★★★
              </span>
              <span>
                <strong>4.8</strong> / 5 · 12,000+ reviews
              </span>
            </a>
          </div>
        </div>

        <div className="footer__row">
          <div className="footer__news">
            <div className="footer__news-title">Get personalized game deals</div>
            {/* PLACEHOLDER: newsletter signup — no submit logic */}
            <form className="footer__news-form" onSubmit={(e) => e.preventDefault()}>
              <input aria-label="Enter your email" required type="email" name="email" placeholder="Enter your email" />
              <button className="btn-outline" type="submit">
                Subscribe
              </button>
            </form>
            <p className="footer__fine">
              You can unsubscribe at any time. Visit{' '}
              <a href="#" className="footer__link-inline">
                Privacy notice
              </a>{' '}
              for more information
            </p>
          </div>

          {/* PLACEHOLDER: language / currency picker */}
          <button className="btn-outline footer__locale" type="button" aria-label="Settings" title="Settings">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z" />
            </svg>
            English EU
            <span className="footer__locale-sep" aria-hidden />
            EUR
          </button>
        </div>

        <p className="footer__fine footer__copy">
          Copyright © 2026 Vexora. Demo storefront — not a real shop.{' '}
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
          <span className="api-status">
            API: {api} · DB: {db}
          </span>
        </p>
      </div>
    </footer>
  )
}
