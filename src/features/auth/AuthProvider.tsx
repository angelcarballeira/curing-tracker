import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import { AuthContext, type AuthState, type Profile } from './useAuth'

// The username is saved on the device too. Without this, opening the app
// offline would fail to load the profile and send you to "choose a username".
const CACHE_PREFIX = 'profile:'

function readCachedProfile(userId: string): Profile | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + userId)
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}

function cacheProfile(profile: Profile) {
  try {
    localStorage.setItem(CACHE_PREFIX + profile.id, JSON.stringify(profile))
  } catch {
    // Storage can be full or blocked. The cache is optional, so we ignore it.
  }
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  // We remember WHICH user the loaded profile belongs to. If the user changes,
  // the profile is automatically treated as "not loaded", with no reset code.
  const [loaded, setLoaded] = useState<{ userId: string; profile: Profile | null } | null>(null)

  // 1. Listen to login, logout and token refresh. It fires once at startup
  //    with the saved session, so we don't need a separate "getSession" call.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  // 2. Whenever the logged-in user changes, load their profile.
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false // ignore the answer if the user changed meanwhile

    supabase
      .from('profiles')
      .select('id, username')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) {
          // Probably offline: use the saved copy instead of assuming "no profile".
          setLoaded({ userId, profile: readCachedProfile(userId) })
          return
        }
        if (data) cacheProfile(data as Profile)
        setLoaded({ userId, profile: data as Profile | null })
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  const profile = userId && loaded?.userId === userId ? loaded.profile : undefined

  const value: AuthState = {
    session,
    profile,

    async signUp(email, password) {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      // With email confirmation on, there is no session until the link is opened.
      return { needsEmailConfirmation: !data.session }
    },

    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    },

    async signOut() {
      await supabase.auth.signOut()
    },

    async saveUsername(username) {
      if (!userId) return
      const { data, error } = await supabase
        .from('profiles')
        .insert({ id: userId, username })
        .select('id, username')
        .single()
      if (error) throw error
      cacheProfile(data as Profile)
      setLoaded({ userId, profile: data as Profile })
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}