import { useEffect, useMemo, useState, type ReactNode } from 'react'
import * as api from '../api/auth'
import { AuthContext, type AuthState } from './context'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<api.User | null>(null)
  const [loading, setLoading] = useState(() => api.getToken() !== null)

  // Restore the session from a stored token.
  useEffect(() => {
    if (!api.getToken()) return
    const ctrl = new AbortController()
    api
      .fetchMe(ctrl.signal)
      .then(setUser)
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        // Revoked, expired or user deleted: forget the token. Network errors keep it.
        if (err instanceof api.AuthError && err.status === 401) api.setToken(null)
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      register: async (email, password, getPromotions) => {
        const r = await api.register(email, password, getPromotions)
        api.setToken(r.token)
        setUser(r.user)
      },
      login: async (email, password) => {
        const r = await api.login(email, password)
        api.setToken(r.token)
        setUser(r.user)
      },
      logout: async () => {
        try {
          await api.logout() // blacklists the token server-side
        } catch (err) {
          console.error('Logout request failed', err)
        } finally {
          api.setToken(null)
          setUser(null)
        }
      },
    }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
