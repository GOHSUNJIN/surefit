import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Give each tab a unique ID so Supabase's BroadcastChannel instances don't
// cross-talk between tabs — without this, a sign-in in Tab B still fires
// auth state changes in Tab A even when using sessionStorage.
const tabId = sessionStorage.getItem('sf_tab') || crypto.randomUUID().slice(0, 8)
sessionStorage.setItem('sf_tab', tabId)

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: sessionStorage,
    storageKey: `surefit_auth_${tabId}`,
  },
})
