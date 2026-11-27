import { useId, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthError } from '../api/auth'
import { useAuth } from '../auth/context'
import Brand from '../components/Brand'

type Mode = 'register' | 'login'
type Errors = { email?: string; password?: string; form?: string }

const MIN_PASSWORD = 8 // keep in sync with backend/auth.go
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/ // the backend does the strict check

const Spinner = () => (
  <svg className="auth-spinner" width="15" height="15" viewBox="0 0 32 32" aria-hidden>
    <path
      fill="currentColor"
      d="M16 32c-4.27 0-8.3-1.66-11.31-4.69A15.96 15.96 0 0 1 2.46 7.48a16.06 16.06 0 0 1 6.38-5.8l1.35 2.69A13.04 13.04 0 0 0 3 16c0 7.17 5.83 13 13 13a13.01 13.01 0 0 0 5.81-24.63l1.35-2.68A16.05 16.05 0 0 1 32 16c0 4.27-1.66 8.3-4.69 11.31S20.27 32 16 32z"
    />
  </svg>
)

const Eye = ({ open }: { open: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {!open && <path d="M4 20 20 4" />}
  </svg>
)

/** Registration (/registration) and login (/login), styled after the reference sign-up splash page. */
export default function AuthPage({ mode }: { mode: Mode }) {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Where to go afterwards: the page that sent us here (e.g. Favorites), else home.
  const from = (location.state as { from?: string } | null)?.from
  const target = from?.startsWith('/') && !from.startsWith('//') ? from : '/'
  const ids = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [promotions, setPromotions] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)

  const isRegister = mode === 'register'

  // Already logged in (e.g. back button after registering): nothing to do here.
  if (auth.user && !submitting) return <Navigate to={target} replace />

  async function onSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    // Our own messages instead of the browser's validation bubbles (form is noValidate).
    const next: Errors = {}
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address'
    if (isRegister && [...password].length < MIN_PASSWORD) next.password = `Password must be at least ${MIN_PASSWORD} characters`
    setErrors(next)
    if (next.email || next.password) return

    setSubmitting(true)
    try {
      if (isRegister) await auth.register(email.trim(), password, promotions)
      else await auth.login(email.trim(), password)
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof AuthError && err.field) setErrors({ [err.field]: err.message })
      else setErrors({ form: err instanceof Error ? err.message : 'Something went wrong' })
      setSubmitting(false)
    }
  }

  const fieldError = (key: 'email' | 'password') =>
    errors[key] && (
      <p className="auth-error" id={`${ids}-${key}-error`} role="alert">
        {errors[key]}
      </p>
    )

  return (
    <div className="auth-shell">
      <header className="auth-header">
        <Brand />
      </header>

      <main className="auth-main">
        <p className="auth-slogan" aria-hidden>
          Play more.
          <br />
          Pay less.
        </p>

        <div className="auth-card">
          <div className="auth-card__head">
            <h1 className="auth-card__title">{isRegister ? 'Create account' : 'Log in'}</h1>
            <p className="auth-card__sub">
              {isRegister ? (
                <>
                  Already have an account? <Link to="/login" state={location.state}>Login</Link>
                </>
              ) : (
                <>
                  Don't have an account? <Link to="/registration" state={location.state}>Create account</Link>
                </>
              )}
            </p>
          </div>

          <form onSubmit={onSubmit} noValidate>
            <input
              className={`auth-input${errors.email ? ' auth-input--invalid' : ''}`}
              type="email"
              name="email"
              placeholder="Email"
              aria-label="Email"
              autoComplete={isRegister ? 'username' : 'email'}
              autoCorrect="off"
              autoCapitalize="none"
              required
              value={email}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? `${ids}-email-error` : undefined}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errors.email) setErrors((x) => ({ ...x, email: undefined }))
              }}
            />
            {fieldError('email')}

            <div className="auth-password">
              <input
                className={`auth-input${errors.password ? ' auth-input--invalid' : ''}`}
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Password"
                aria-label="Password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                required
                minLength={isRegister ? MIN_PASSWORD : undefined}
                value={password}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? `${ids}-password-error` : isRegister ? `${ids}-password-hint` : undefined}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (errors.password) setErrors((x) => ({ ...x, password: undefined }))
                }}
              />
              <button
                type="button"
                className="auth-password__toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
              >
                <Eye open={showPassword} />
              </button>
            </div>
            {fieldError('password') ??
              (isRegister && (
                <p className="auth-hint" id={`${ids}-password-hint`}>
                  At least {MIN_PASSWORD} characters.
                </p>
              ))}

            {isRegister && (
              <label className="auth-check" htmlFor={`${ids}-promo`}>
                <input id={`${ids}-promo`} type="checkbox" checked={promotions} onChange={(e) => setPromotions(e.target.checked)} />
                <span>I want to receive custom personalized offers for the very best game deals</span>
              </label>
            )}

            {errors.form && (
              <p className="auth-error auth-error--form" role="alert">
                {errors.form}
              </p>
            )}

            <button className="auth-submit" type="submit" disabled={submitting || !email.trim() || !password}>
              {submitting && <Spinner />}
              <span>{isRegister ? 'Create account' : 'Log in'}</span>
            </button>

            {isRegister && (
              <p className="auth-terms">
                By creating account I confirm I am at least 16 and agree to Vexora{' '}
                {/* PLACEHOLDER: legal pages don't exist yet */}
                <a href="#">Terms and Conditions</a> and <a href="#">Privacy Notice.</a>
              </p>
            )}
          </form>
        </div>
      </main>

      <footer className="auth-footer">
        {/* PLACEHOLDER: language picker, legal and support pages */}
        <button type="button" className="auth-footer__locale">
          <span aria-hidden>🌐</span> English EU
        </button>
        <a href="#">Terms &amp; Conditions</a>
        <a href="#">Privacy notice</a>
        <button type="button">Cookie preferences</button>
        <a href="#">Support</a>
        <div className="auth-footer__copy">Copyright © 2026 Vexora. All Rights Reserved.</div>
      </footer>
    </div>
  )
}
