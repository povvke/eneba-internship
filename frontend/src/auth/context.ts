import { createContext, useContext } from 'react'
import type { User } from '../api/auth'

export type AuthState = {
  user: User | null
  /** True until the stored token has been checked with the backend. */
  loading: boolean
  register: (email: string, password: string, getPromotions: boolean) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
