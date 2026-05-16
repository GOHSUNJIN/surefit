import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function getUser(req) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user } } = await supabaseAdmin.auth.getUser(token)
  return user || null
}

export default async function handler(req, res) {
  const { action } = req.method === 'GET' ? req.query : (req.body || {})

  // ── Validate a code (any signed-in user) ──────────────────
  if (action === 'validate') {
    const { code, items } = req.body || {}
    if (!code) return res.status(400).json({ error: 'No code provided' })

    const { data, error } = await supabaseAdmin
      .from('discount_codes')
      .select('*')
      .ilike('code', code.trim())
      .eq('active', true)
      .limit(1)
      .single()

    if (error || !data) return res.status(404).json({ error: 'Invalid or expired code' })
    if (data.expires_at && new Date(data.expires_at) < new Date()) return res.status(400).json({ error: 'This code has expired' })
    if (data.max_uses !== null && data.used_count >= data.max_uses) return res.status(400).json({ error: 'This code has reached its usage limit' })

    const subtotal = (items || []).reduce((s, i) => s + i.product.price * i.qty, 0)
    const discountAmt = data.discount_type === 'percent'
      ? parseFloat((subtotal * data.discount_value / 100).toFixed(2))
      : Math.min(parseFloat(data.discount_value), subtotal)

    return res.status(200).json({ ok: true, code: data, discountAmt })
  }

  const user = await getUser(req)
  if (!user) return res.status(403).json({ error: 'Unauthorized' })

  const { data: sub } = await supabaseAdmin
    .from('subscriptions')
    .select('plan')
    .eq('user_id', user.id)
    .single()

  const plan = sub?.plan || 'free'

  // ── List codes (business owner, admin, master) ─────────────
  if (req.method === 'GET' || action === 'list') {
    if (!['business', 'admin', 'master'].includes(plan)) return res.status(403).json({ error: 'Forbidden' })
    const query = plan === 'business'
      ? supabaseAdmin.from('discount_codes').select('*').eq('owner_id', user.id).order('created_at', { ascending: false })
      : supabaseAdmin.from('discount_codes').select('*').order('created_at', { ascending: false })
    const { data, error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ codes: data })
  }

  // ── Create a code ──────────────────────────────────────────
  if (action === 'create') {
    if (!['business', 'admin', 'master'].includes(plan)) return res.status(403).json({ error: 'Forbidden' })
    const { code, discount_type, discount_value, max_uses, expires_at } = req.body
    if (!code || !discount_type || !discount_value) return res.status(400).json({ error: 'Missing fields' })
    const { data, error } = await supabaseAdmin.from('discount_codes').insert({
      code: code.trim().toUpperCase(),
      discount_type,
      discount_value: parseFloat(discount_value),
      max_uses: max_uses ? parseInt(max_uses, 10) : null,
      expires_at: expires_at || null,
      owner_id: user.id,
      active: true,
      used_count: 0,
    }).select().single()
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true, code: data })
  }

  // ── Delete a code ──────────────────────────────────────────
  if (action === 'delete') {
    if (!['business', 'admin', 'master'].includes(plan)) return res.status(403).json({ error: 'Forbidden' })
    const { id } = req.body
    const query = plan === 'business'
      ? supabaseAdmin.from('discount_codes').delete().eq('id', id).eq('owner_id', user.id)
      : supabaseAdmin.from('discount_codes').delete().eq('id', id)
    const { error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  // ── Toggle active ──────────────────────────────────────────
  if (action === 'toggle') {
    if (!['business', 'admin', 'master'].includes(plan)) return res.status(403).json({ error: 'Forbidden' })
    const { id, active } = req.body
    const { error } = await supabaseAdmin.from('discount_codes').update({ active }).eq('id', id)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  return res.status(400).json({ error: 'Unknown action' })
}
