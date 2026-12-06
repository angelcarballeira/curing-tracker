import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export interface Profile {
  id: string
  username: string
}

export interface AuthState {
  // undefined = still checking, null = checked and there is nothing.
  // Using three states avoids flashing the login screen while we load.
  session: Session | null | undefined
  profile: Profile | null | undefined
  // true while the user came from a "reset password" email link and has
  // not chosen a new password yet.
  isRecovering: boolean
  signUp: (email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  saveUsername: (username: string) => Promise<void>
  sendPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}