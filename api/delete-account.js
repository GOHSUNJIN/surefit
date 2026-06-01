import { createClient } from '@supabase/supabase-js'
import { deleteUserData } from './_deleteUser.js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(401).json({ error: 'Unauthorized' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()

  try {
    await deleteUserData(user.id, supabaseAdmin)

    const { error } = await supabaseAdmin.auth.admin.deleteUser(user.id)
    if (error) return res.status(500).json({ error: error.message })

    await supabaseAdmin.from('activity_logs').insert({
      actor_id: null,
      actor_email: user.email,
      actor_plan: sub?.plan || 'free',
      action: 'user.account.deleted',
      target_type: 'user',
      target_id: user.id,
      target_name: user.email,
      metadata: { self_delete: true },
    }).catch(() => {})

    res.status(200).json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
