import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// If for some reason the keys are missing in your local env, throw a readable error
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Next.js Supabase environment variables initialization keys.')
}

// Exported client instance used live across the admin layout context
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});