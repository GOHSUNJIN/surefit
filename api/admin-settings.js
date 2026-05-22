import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function verifyAdmin(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  return (sub?.plan === 'admin' || sub?.plan === 'master') ? user : null
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const admin = await verifyAdmin(token)
  if (!admin) return res.status(403).json({ error: 'Forbidden' })

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin.from('settings').select('*').eq('id', 1).single()
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ settings: data })
  }

  if (req.method === 'PATCH') {
    const allowed = [
      'new_badge_days', 'maintenance_mode', 'business_signups_open', 'size_guide',
      'free_signups_open', 'announcement_enabled', 'announcement_text',
      'tryon_limit_free', 'tryon_limit_member', 'category_images',
    ]
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => allowed.includes(k))
    )
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'No valid fields' })
    const { error } = await supabaseAdmin.from('settings').update(updates).eq('id', 1)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ success: true })
  }

  res.status(405).end()
}
