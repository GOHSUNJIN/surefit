import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function verifyPortalUser(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  const plan = sub?.plan
  if (!['admin', 'master', 'business'].includes(plan)) return null
  return { user, plan }
}

const VALID_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const caller = await verifyPortalUser(token)
  if (!caller) return res.status(403).json({ error: 'Forbidden' })

  const isAdmin = caller.plan === 'admin' || caller.plan === 'master'

  if (req.method === 'GET') {
    let query = supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false })
    if (!isAdmin) query = query.eq('owner_id', caller.user.id)
    const { data, error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ orders: data || [] })
  }

  if (req.method === 'PATCH') {
    const { orderId, status } = req.body
    if (!orderId || !status) return res.status(400).json({ error: 'Missing orderId or status' })
    if (!VALID_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' })

    if (!isAdmin) {
      const { data: order } = await supabaseAdmin.from('orders').select('owner_id').eq('id', orderId).single()
      if (!order || order.owner_id !== caller.user.id) return res.status(403).json({ error: 'Forbidden' })
    }

    const { error } = await supabaseAdmin.from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
