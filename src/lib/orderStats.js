import { supabase } from './supabase.js'

// Public order stats without reading the orders table. The two functions come
// from sql/supabase_security_guards_2_add.sql. Until that file is run, the old
// direct reads still work, so the site keeps working either way.

export async function fitFeedbackFor(productIds) {
  const ids = productIds.map(String)
  const { data, error } = await supabase.rpc('product_fit_feedback', { p_ids: ids })
  if (!error) return data || []
  const old = await supabase.from('orders').select('product_id, fit_feedback, fit_note')
    .in('product_id', ids).not('fit_feedback', 'is', null)
  return old.data || []
}

export async function verifiedBuyersFor(productId) {
  const { data, error } = await supabase.rpc('product_verified_buyers', { p_id: String(productId) })
  if (!error) return new Set((data || []).map(r => r.user_id))
  const old = await supabase.from('orders').select('user_id')
    .eq('product_id', productId).eq('status', 'delivered')
  return new Set((old.data || []).map(o => o.user_id))
}
