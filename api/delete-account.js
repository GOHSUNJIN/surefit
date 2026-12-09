import { deleteUserData, openOrdersFor } from './_deleteUser.js'
import { supabaseAdmin } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(401).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(401).json({ error: 'Unauthorized' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  if (sub?.plan === 'master') {
    const { count } = await supabaseAdmin.from('subscriptions').select('user_id', { count: 'exact', head: true }).eq('plan', 'master')
    if ((count || 0) <= 1) return res.status(409).json({ error: 'You are the only master account. Make someone else master before deleting yours.' })
  }
  const open = await openOrdersFor(user.id, supabaseAdmin)
  if (open > 0) return res.status(409).json({ error: `You have ${open} open order${open !== 1 ? 's' : ''}. Cancel or finish ${open !== 1 ? 'them' : 'it'} before deleting your account.` })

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
    }).then(() => {}, () => {})

    res.status(200).json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}
