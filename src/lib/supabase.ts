import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Fail loudly at startup instead of with a confusing error later.
if (!url || !key) {
  throw new Error('Missing Supabase variables. Copy .env.example to .env.local.')
}

// One client for the whole app. It saves the session in localStorage,
// so after the first login the app opens already logged in, even offline.
export const supabase = createClient(url, key)