import { createClient } from '@supabase/supabase-js'
import { deleteUserData } from './_deleteUser.js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

function logActivity(admin, action, target_type, target_id, target_name, metadata = null) {
  supabaseAdmin.from('activity_logs').insert({
    actor_id: admin.user.id,
    actor_email: admin.user.email,
    actor_plan: admin.plan,
    action, target_type, target_id: target_id ? String(target_id) : null, target_name, metadata,
  }).then(() => {}).catch(() => {})
}

async function verifyAdmin(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  const adminPlan = sub?.plan
  if (adminPlan !== 'admin' && adminPlan !== 'master') return null
  return { user, plan: adminPlan }
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const admin = await verifyAdmin(token)
  if (!admin) return res.status(403).json({ error: 'Forbidden' })

  const isMaster = admin.plan === 'master'

  // List users
  if (req.method === 'GET') {
    const [{ data: authData, error }, { data: subs }, { data: profiles }] = await Promise.all([
      supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }),
      supabaseAdmin.from('subscriptions').select('user_id, plan'),
      supabaseAdmin.from('profiles').select('user_id, display_name, avatar_url, created_by, last_seen_at'),
    ])
    if (error) return res.status(500).json({ error: error.message })

    const subsMap = Object.fromEntries((subs || []).map(s => [s.user_id, s.plan]))
    const profilesMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p]))

    const users = (authData?.users || []).map(u => ({
      id: u.id,
      email: u.email,
      display_name: profilesMap[u.id]?.display_name || null,
      avatar_url: profilesMap[u.id]?.avatar_url || null,
      created_by: profilesMap[u.id]?.created_by || null,
      last_seen_at: profilesMap[u.id]?.last_seen_at || null,
      plan: subsMap[u.id] || 'free',
      created_at: u.created_at,
    }))

    return res.status(200).json({ users, adminPlan: admin.plan })
  }

  // Update plan
  if (req.method === 'PATCH') {
    const { userId, plan } = req.body
    if (!userId || !plan) return res.status(400).json({ error: 'Missing userId or plan' })
    const { data: targetSub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', userId).single()
    if (targetSub?.plan === 'master' && !isMaster) return res.status(403).json({ error: 'Cannot modify a master account' })
    const VALID_PLANS = ['free', 'member', 'business', 'admin', 'master']
    if (!VALID_PLANS.includes(plan)) return res.status(400).json({ error: 'Invalid plan' })
    if (plan === 'master' && !isMaster) return res.status(403).json({ error: 'Only master accounts can assign the master plan' })
    const oldPlan = targetSub?.plan || 'free'
    const { error } = await supabaseAdmin.from('subscriptions').upsert(
      { user_id: userId, plan },
      { onConflict: 'user_id' }
    )
    if (error) return res.status(500).json({ error: error.message })
    const { data: targetUser } = await supabaseAdmin.auth.admin.getUserById(userId)
    await logActivity(admin, 'admin.user.plan_changed', 'user', userId, targetUser?.user?.email, { from: oldPlan, to: plan })
    return res.status(200).json({ success: true })
  }

  // Create new user
  if (req.method === 'PUT') {
    const { email, password, plan = 'free', displayName } = req.body
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })
    const { data: { user: newUser }, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email, password, email_confirm: true,
    })
    if (createErr) return res.status(500).json({ error: createErr.message })
    if (plan !== 'free') {
      await supabaseAdmin.from('subscriptions').upsert({ user_id: newUser.id, plan }, { onConflict: 'user_id' })
    }
    const name = displayName?.trim() || null
    await supabaseAdmin.from('profiles').upsert(
      { user_id: newUser.id, display_name: name, created_by: admin.user.id, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    await logActivity(admin, 'admin.user.created', 'user', newUser.id, email, { plan, display_name: name })
    return res.status(200).json({ user: { id: newUser.id, email: newUser.email, display_name: name, avatar_url: null, created_by: admin.user.id, plan, created_at: newUser.created_at } })
  }

  // Generate login link (used by Nav account switcher)
  if (req.method === 'POST') {
    const { userId, redirectTo } = req.body
    if (!userId) return res.status(400).json({ error: 'Missing userId' })
    const { data: targetSub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', userId).single()
    if ((targetSub?.plan === 'master' || targetSub?.plan === 'admin') && !isMaster) return res.status(403).json({ error: 'Cannot impersonate an admin or master account' })
    const { data: { user: target }, error: userErr } = await supabaseAdmin.auth.admin.getUserById(userId)
    if (userErr || !target) return res.status(404).json({ error: 'User not found' })
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: target.email,
      options: { redirectTo: redirectTo || process.env.VITE_APP_URL || '' },
    })
    if (error) return res.status(500).json({ error: error.message })
    await logActivity(admin, 'admin.user.impersonated', 'user', userId, target.email, { target_plan: targetSub?.plan })
    return res.status(200).json({ link: data.properties.action_link })
  }

  // Delete user
  if (req.method === 'DELETE') {
    const { userId } = req.body
    if (!userId) return res.status(400).json({ error: 'Missing userId' })
    const { data: targetSub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', userId).single()
    if (targetSub?.plan === 'master' && !isMaster) return res.status(403).json({ error: 'Cannot delete a master account' })
    const { data: { user: targetUser } } = await supabaseAdmin.auth.admin.getUserById(userId)
    const targetEmail = targetUser?.email
    await deleteUserData(userId, supabaseAdmin)
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (error) return res.status(500).json({ error: error.message })
    await logActivity(admin, 'admin.user.deleted', 'user', userId, targetEmail, { plan: targetSub?.plan })
    return res.status(200).json({ success: true })
  }

  res.status(405).end()
}
