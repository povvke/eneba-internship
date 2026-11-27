export type User = { id: number; name: string; email: string; avatar: string | null; createdAt: string }
type AuthResponse = { token: string; user: User }

/** API error with the offending form field, when the backend names one. */
export class AuthError extends Error {
  status: number
  field?: 'email' | 'password'
  constructor(message: string, status: number, field?: 'email' | 'password') {
    super(message)
    this.status = status
    this.field = field
  }
}

const TOKEN_KEY = 'vexora.token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage blocked (private mode etc.): the session just won't persist
  }
}

/** Headers for requests that need the logged-in user. */
export function authHeaders(): Record<string, string> {
  const t = getToken()
  return t ? { Authorization: `Bearer ${t}` } : {}
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`/api/auth/${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...init.headers },
  })
  if (r.status === 204) return undefined as T
  const body = (await r.json().catch(() => null)) as { error?: string; field?: 'email' | 'password' } | null
  if (!r.ok) throw new AuthError(body?.error ?? `HTTP ${r.status}`, r.status, body?.field)
  return body as T
}

export const register = (email: string, password: string, getPromotions: boolean) =>
  request<AuthResponse>('register', { method: 'POST', body: JSON.stringify({ email, password, getPromotions }) })

export const login = (email: string, password: string) =>
  request<AuthResponse>('login', { method: 'POST', body: JSON.stringify({ email, password }) })

export const logout = () => request<void>('logout', { method: 'POST' })

export const fetchMe = (signal?: AbortSignal) => request<User>('me', { signal })
