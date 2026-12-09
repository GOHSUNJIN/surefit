import { supabaseAdmin, rateLimit, clientIp } from './_lib.js'


async function getAuthedUser(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  return { user, plan: sub?.plan || 'free' }
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const authed = await getAuthedUser(token)
  if (!authed) return res.status(401).json({ error: 'Unauthorized' })

  // GET: fetch logs (admin/master only)
  if (req.method === 'GET') {
    if (authed.plan !== 'admin' && authed.plan !== 'master') {
      return res.status(403).json({ error: 'Forbidden' })
    }
    const page = parseInt(req.query.page || '1', 10)
    const limit = parseInt(req.query.limit || '50', 10)
    const sort = req.query.sort === 'asc' ? true : false
    const actionPrefix = req.query.action_prefix || null
    const search = req.query.search?.trim() || null
    const from = req.query.from || null

    let query = supabaseAdmin
      .from('activity_logs')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: sort })
      .range((page - 1) * limit, page * limit - 1)

    if (actionPrefix) query = query.like('action', `${actionPrefix}%`)
    if (from) query = query.gte('created_at', from)
    if (search) {
      query = query.or(`actor_email.ilike.%${search}%,target_name.ilike.%${search}%`)
    }

    const { data, count, error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ logs: data || [], total: count || 0 })
  }

  // POST: insert a log entry (any authenticated user, rate-limited)
  if (req.method === 'POST') {
    if (rateLimit(`log:${clientIp(req)}`, 30)) return res.status(429).json({ error: 'Too many requests' })

    const { action, target_type, target_id, target_name, metadata } = req.body
    if (!action) return res.status(400).json({ error: 'Missing action' })
    // People can only log actions for their own role, so a shopper can't
    // write a fake "admin" entry.
    const prefix = String(action).split('.')[0]
    const allowed = { user: true, business: ['business', 'admin', 'master'].includes(authed.plan), admin: ['admin', 'master'].includes(authed.plan) }
    if (!allowed[prefix] || String(action).length > 80) return res.status(400).json({ error: 'Invalid action' })
    if (metadata && JSON.stringify(metadata).length > 2000) return res.status(400).json({ error: 'Details too long' })

    const { error } = await supabaseAdmin.from('activity_logs').insert({
      actor_id: authed.user.id,
      actor_email: authed.user.email,
      actor_plan: authed.plan,
      action,
      target_type: target_type || null,
      target_id: target_id ? String(target_id) : null,
      target_name: target_name ? String(target_name).slice(0, 200) : null,
      metadata: metadata || null,
    })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ success: true })
  }

  res.status(405).end()
}
