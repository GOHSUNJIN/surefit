import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Assign a fresh ID to every page load, then migrate any session that was
// stored under the previous ID so sign-in state survives refreshes.
//
// Why not just reuse the stored ID? When a tab is duplicated the new tab
// inherits sessionStorage — same ID → same BroadcastChannel name → auth
// events in one tab fire onAuthStateChange in the duplicate. Generating a
// fresh ID each load and migrating the session breaks that shared channel
// while keeping the user logged in across normal refreshes.
const tabId = crypto.randomUUID().slice(0, 8)
const prevTabId = sessionStorage.getItem('sf_tab')
if (prevTabId) {
  const prevSession = sessionStorage.getItem(`surefit_auth_${prevTabId}`)
  if (prevSession) {
    sessionStorage.setItem(`surefit_auth_${tabId}`, prevSession)
    sessionStorage.removeItem(`surefit_auth_${prevTabId}`)
  }
}
sessionStorage.setItem('sf_tab', tabId)

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: sessionStorage,
    storageKey: `surefit_auth_${tabId}`,
  },
})
