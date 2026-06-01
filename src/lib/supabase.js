import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Returns a tab-unique ID and migrates any stored session to the new key.
// Wrapped in a function so Rollup/Vite treats the conditional blocks as
// opaque — module-level const-inside-if blocks can confuse the bundler's
// initialisation ordering and produce TDZ errors in production builds.
//
// Behaviour:
//  • Plain refresh (type='reload'): reuse existing ID so the session survives F5
//  • New navigation (first load, duplicate tab, window.location.href):
//    generate a fresh ID and migrate any session from the old key so the
//    user stays logged in AND each tab gets its own BroadcastChannel name
//    (preventing auth events in one tab firing in another).
function resolveTabId() {
  const navType = window.performance?.getEntriesByType?.('navigation')?.[0]?.type ?? 'navigate'
  const prev = sessionStorage.getItem('sf_tab')
  if (navType === 'reload' && prev) return prev
  const id = crypto.randomUUID().slice(0, 8)
  if (prev) {
    const session = sessionStorage.getItem(`surefit_auth_${prev}`)
    if (session) {
      sessionStorage.setItem(`surefit_auth_${id}`, session)
      sessionStorage.removeItem(`surefit_auth_${prev}`)
    }
  }
  sessionStorage.setItem('sf_tab', id)
  return id
}

const tabId = resolveTabId()

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: sessionStorage,
    storageKey: `surefit_auth_${tabId}`,
  },
})

export async function logActivity(action, target_type, target_id, target_name, metadata = null) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return
  fetch('/api/activity-logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ action, target_type, target_id: target_id ? String(target_id) : null, target_name, metadata }),
  }).catch(() => {})
}
