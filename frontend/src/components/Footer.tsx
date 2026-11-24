import { useEffect, useState } from 'react'

const cols: [string, string[]][] = [
  ['About', ['About us', 'Contact us', 'Careers', 'Trust & Transparency']],
  ['Buy', ['How to buy', 'Collections', 'Loyalty program', 'Discounts']],
  ['Help', ['FAQ', 'How to activate', 'Create a ticket', 'Return policy']],
  ['Community', ['Gaming news', 'Giveaways', 'Become affiliate']],
  ['Business', ['Sell with us', 'Advertise with us']],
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
      <div className="container">
        <div className="footer__cols">
          {cols.map(([title, links]) => (
            <div key={title}>
              <h4 className="footer__title">{title}</h4>
              <ul className="footer__list">
                {links.map((l) => <li key={l}><a href="#">{l}</a></li>)}
              </ul>
            </div>
          ))}
          <div>
            <h4 className="footer__title">Get personalized game deals</h4>
            {/* PLACEHOLDER: newsletter signup — no submit logic */}
            <form className="footer__news" onSubmit={(e) => e.preventDefault()}>
              <input className="input" type="email" placeholder="Your email" />
              <button className="btn btn--primary" type="submit">Subscribe</button>
            </form>
            <p className="muted" style={{ fontSize: '1.2rem' }}>You can unsubscribe at any time.</p>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© 2026 Vexora. Demo storefront — not a real shop.</span>
          <span className="api-status">API: {api} · DB: {db}</span>
        </div>
      </div>
    </footer>
  )
}
