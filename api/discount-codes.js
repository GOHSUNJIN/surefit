import { supabaseAdmin, rateLimit, clientIp, getUser, effectivePrice, listAllUsers } from './_lib.js'
import { validDiscount } from './_orderRules.js'


export default async function handler(req, res) {
  const { action } = req.method === 'GET' ? req.query : (req.body || {})

  // ── Validate a code (any user, no auth required) ──────────
  if (action === 'validate') {
    if (rateLimit(`code:${clientIp(req)}`, 20)) return res.status(429).json({ error: 'Too many requests. Please wait a moment.' })
    const { code, items } = req.body || {}
    if (!code) return res.status(400).json({ error: 'No code provided' })

    const { data, error } = await supabaseAdmin
      .from('discount_codes')
      .select('*')
      .eq('code', String(code).trim().toUpperCase())
      .eq('active', true)
      .limit(1)
      .single()

    if (error || !data) return res.status(404).json({ error: 'Invalid or expired code' })
    if (data.expires_at && new Date(data.expires_at) < new Date()) return res.status(400).json({ error: 'This code has expired' })
    if (data.max_uses !== null && data.used_count >= data.max_uses) return res.status(400).json({ error: 'This code has reached its usage limit' })

    const allItems = items || []
    const scope = data.scope === 'global' ? 'global' : 'business'

    const applicableItems = scope === 'global'
      ? allItems
      : allItems.filter(i => i?.product?.owner_id === data.owner_id)

    if (scope === 'business' && applicableItems.length === 0) {
      return res.status(400).json({ error: 'This code is not valid for the items in your cart' })
    }

    if (data.once_per_user) {
      const shopper = await getUser(req)
      if (shopper) {
        const { count } = await supabaseAdmin.from('orders').select('id', { count: 'exact', head: true })
          .eq('user_id', shopper.id).eq('discount_code', data.code).neq('status', 'cancelled')
        if ((count || 0) > 0) return res.status(400).json({ error: 'You have already used this code' })
      }
    }
    // Display only: checkout recomputes this from database prices.
    const applicableSubtotal = applicableItems.reduce((s, i) => s + (Number(effectivePrice(i.product || {})) || 0) * (Number(i.qty) || 0), 0)
    const discountAmt = data.discount_type === 'percent'
      ? parseFloat((applicableSubtotal * data.discount_value / 100).toFixed(2))
      : Math.min(parseFloat(data.discount_value), applicableSubtotal)

    return res.status(200).json({
      ok: true,
      code: { id: data.id, discount_type: data.discount_type, discount_value: data.discount_value, scope: data.scope, owner_id: data.owner_id },
      discountAmt,
      scope,
      applicableOwnerId: data.owner_id,
    })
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

  // ── List business users (admin/master only, for scoped code creation) ──
  if (action === 'list-businesses') {
    if (!['admin', 'master'].includes(plan)) return res.status(403).json({ error: 'Forbidden' })
    const { data: bizSubs } = await supabaseAdmin
      .from('subscriptions')
      .select('user_id, plan')
      .eq('plan', 'business')
    if (!bizSubs?.length) return res.status(200).json({ businesses: [] })
    const bizIds = bizSubs.map(s => s.user_id)
    const [{ data: profiles }, authUsers] = await Promise.all([
      supabaseAdmin.from('profiles').select('user_id, display_name, avatar_url').in('user_id', bizIds),
      listAllUsers(),
    ])
    const businesses = bizIds.map(id => {
      const p = profiles?.find(x => x.user_id === id)
      const au = authUsers?.find(u => u.id === id)
      const label = p?.display_name || au?.email?.split('@')[0] || id
      return { user_id: id, label, email: au?.email || null, avatar_url: p?.avatar_url || null }
    }).sort((a, b) => a.label.localeCompare(b.label))
    return res.status(200).json({ businesses })
  }

  // ── Create a code ──────────────────────────────────────────
  if (action === 'create') {
    if (!['business', 'admin', 'master'].includes(plan)) return res.status(403).json({ error: 'Forbidden' })
    const { code, discount_type, discount_value, max_uses, expires_at, scope, target_owner_id, once_per_user } = req.body
    if (!code || !discount_type || !discount_value) return res.status(400).json({ error: 'Missing fields' })
    const cleanCode = String(code).trim().toUpperCase()
    if (!/^[A-Z0-9_-]{3,24}$/.test(cleanCode)) return res.status(400).json({ error: 'Codes are 3 to 24 letters, numbers, dashes or underscores' })
    if (!validDiscount(discount_type, discount_value)) {
      return res.status(400).json({ error: discount_type === 'percent' ? 'Percent off must be from 1 to 90' : 'Amount off must be more than S$0' })
    }
    const maxUses = max_uses ? parseInt(max_uses, 10) : null
    if (maxUses !== null && !(maxUses >= 1)) return res.status(400).json({ error: 'Max uses must be 1 or more' })

    let codeScope = 'business'
    let ownerId = user.id

    if (['admin', 'master'].includes(plan)) {
      codeScope = scope === 'global' ? 'global' : 'business'
      if (codeScope === 'business' && target_owner_id) {
        ownerId = target_owner_id
      }
    }

    const { data, error } = await supabaseAdmin.from('discount_codes').insert({
      code: cleanCode,
      discount_type,
      discount_value: parseFloat(discount_value),
      max_uses: maxUses,
      ...(once_per_user ? { once_per_user: true } : {}),
      expires_at: expires_at || null,
      owner_id: ownerId,
      scope: codeScope,
      active: true,
      used_count: 0,
    }).select().single()
    if (error?.code === '23505') return res.status(409).json({ error: `The code ${cleanCode} is already taken. Pick another.` })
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
    const { id } = req.body
    const active = req.body.active === true
    const query = plan === 'business'
      ? supabaseAdmin.from('discount_codes').update({ active }).eq('id', id).eq('owner_id', user.id)
      : supabaseAdmin.from('discount_codes').update({ active }).eq('id', id)
    const { error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  return res.status(400).json({ error: 'Unknown action' })
}
