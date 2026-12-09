import { listAllUsers, esc, supabaseAdmin } from './_lib.js'


async function verifyAdmin(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  return (sub?.plan === 'admin' || sub?.plan === 'master') ? { user, plan: sub.plan } : null
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const authed = await verifyAdmin(token)
  if (!authed) return res.status(403).json({ error: 'Forbidden' })
  const { user } = authed

  // ── GET: fetch settings ───────────────────────────────────
  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin.from('settings').select('*').eq('id', 1).single()
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ settings: data })
  }

  // ── PATCH: update settings ────────────────────────────────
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

  // ── POST: send broadcast email ────────────────────────────
  if (req.method === 'POST') {
    try {
      const { subject, body, segment, imageUrl } = req.body
      if (!subject?.trim() || !body?.trim()) return res.status(400).json({ error: 'Subject and body are required' })
      if (!process.env.RESEND_API_KEY) return res.status(500).json({ error: 'Email service not configured' })

      const [{ data: allProfiles }, { data: allSubs }] = await Promise.all([
        supabaseAdmin.from('profiles').select('user_id, email_marketing'),
        supabaseAdmin.from('subscriptions').select('user_id, plan'),
      ])

      const subsMap = Object.fromEntries((allSubs || []).map(s => [s.user_id, s.plan]))
      const segmentedProfiles = (allProfiles || []).filter(p => {
        const plan = subsMap[p.user_id] || 'free'
        if (segment === 'members')  return plan === 'member'
        if (segment === 'business') return plan === 'business'
        if (segment === 'free')     return plan === 'free' || !subsMap[p.user_id]
        return true
      })

      const recipientIds = segmentedProfiles
        .filter(p => p.email_marketing !== false)
        .map(p => p.user_id)

      if (recipientIds.length === 0) return res.status(200).json({ ok: true, sent: 0 })

      let authUsers
      try { authUsers = await listAllUsers() } catch (e) { return res.status(500).json({ error: `Failed to fetch users: ${e.message}` }) }
      const wanted = new Set(recipientIds)
      const emails = authUsers.filter(u => wanted.has(u.id) && u.email).map(u => u.email)

      if (emails.length === 0) return res.status(200).json({ ok: true, sent: 0, total: 0 })

      const safeImage = /^https:\/\//.test(imageUrl || '') ? esc(imageUrl) : ''
      const html = `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">
              ${safeImage ? `<img src="${safeImage}" alt="" style="max-width:100%;display:block;margin-bottom:24px;">` : ''}
              <p style="margin-bottom:24px">${esc(body.trim()).replace(/\n/g, '<br>')}</p>
              <hr style="border:none;border-top:1px solid #eee;margin:32px 0"/>
              <p style="font-size:11px;color:#999">You're receiving this because you have a SureFit account. To unsubscribe, update your email preferences in account settings.</p>
            </div>`
      // Each person gets their own email, so nobody sees anyone else's address.
      // Resend's batch endpoint takes up to 100 separate emails per call.
      let sent = 0
      for (let i = 0; i < emails.length; i += 100) {
        const batch = emails.slice(i, i + 100).map(to => ({
          from: process.env.FROM_EMAIL || 'onboarding@resend.dev',
          to: [to], subject: subject.trim(), html, text: body.trim(),
        }))
        const resp = await fetch('https://api.resend.com/emails/batch', {
          method: 'POST',
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(batch),
        }).catch(() => null)
        if (resp?.ok) sent += batch.length
      }

      supabaseAdmin.from('broadcast_logs').insert({
        sent_by: user.id, subject: subject.trim(), body: body.trim(),
        segment, image_url: imageUrl || null, recipient_count: sent,
      }).then(() => {})

      return res.status(200).json({ ok: true, sent, total: emails.length })
    } catch (e) {
      return res.status(500).json({ error: e.message || 'Unexpected server error' })
    }
  }

  res.status(405).end()
}
