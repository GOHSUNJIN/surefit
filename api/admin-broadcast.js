import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export default async function handler(req, res) {
  try {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(403).json({ error: 'Unauthorized' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })

  const { subject, body, segment, imageUrl } = req.body
  if (!subject?.trim() || !body?.trim()) return res.status(400).json({ error: 'Subject and body are required' })
  if (!process.env.RESEND_API_KEY) return res.status(500).json({ error: 'Email service not configured' })

  // ── Fetch target users ─────────────────────────────────────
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

  // Only email users who haven't opted out
  const recipientProfileIds = segmentedProfiles
    .filter(p => p.email_marketing !== false)
    .map(p => p.user_id)

  if (recipientProfileIds.length === 0) return res.status(200).json({ ok: true, sent: 0 })

  // ── Fetch emails from auth ─────────────────────────────────
  const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
  if (listError) return res.status(500).json({ error: `Failed to fetch users: ${listError.message}` })

  const emails = (listData?.users || [])
    .filter(u => recipientProfileIds.includes(u.id) && u.email)
    .map(u => u.email)

  if (emails.length === 0) return res.status(200).json({ ok: true, sent: 0, total: 0 })

  const htmlBody = body.replace(/\n/g, '<br>')

  // ── Send in batches of 50 (Resend limit) ──────────────────
  let sent = 0
  const batchSize = 50
  for (let i = 0; i < emails.length; i += batchSize) {
    const batch = emails.slice(i, i + batchSize)
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'onboarding@resend.dev',
        to: batch,
        subject: subject.trim(),
        html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">
          ${imageUrl ? `<img src="${imageUrl}" alt="" style="max-width:100%;display:block;margin-bottom:24px;">` : ''}
          <p style="margin-bottom:24px">${htmlBody}</p>
          <hr style="border:none;border-top:1px solid #eee;margin:32px 0"/>
          <p style="font-size:11px;color:#999">You're receiving this because you have a SureFit account. To unsubscribe from marketing emails, update your email preferences in your account settings.</p>
        </div>`,
        text: body.trim(),
      }),
    }).catch(() => null)
    if (resp?.ok) sent += batch.length
  }

  supabaseAdmin.from('broadcast_logs').insert({
    sent_by: user.id,
    subject: subject.trim(),
    body: body.trim(),
    segment,
    image_url: imageUrl || null,
    recipient_count: sent,
  }).then(() => {})

  return res.status(200).json({ ok: true, sent, total: emails.length })
  } catch (e) {
    return res.status(500).json({ error: e.message || 'Unexpected server error' })
  }
}
