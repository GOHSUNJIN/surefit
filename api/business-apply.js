import { supabaseAdmin, sendEmail, esc, rateLimit } from './_lib.js'


export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(403).json({ error: 'Unauthorized' })

  // Check user isn't already a business/admin
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  if (['business', 'admin', 'master'].includes(sub?.plan)) {
    return res.status(400).json({ error: 'You already have a business or admin account.' })
  }

  // Check business applications are open
  const { data: settings } = await supabaseAdmin.from('settings').select('business_signups_open').eq('id', 1).single()
  if (settings?.business_signups_open === false) {
    return res.status(403).json({ error: 'Business applications are currently closed.' })
  }

  const { brandName, category, website, pitch } = req.body
  if (!brandName?.trim()) return res.status(400).json({ error: 'Brand name is required.' })
  if (!pitch?.trim()) return res.status(400).json({ error: 'Please tell us about your brand.' })
  if (String(brandName).length > 80 || String(pitch).length > 2000 || String(website || '').length > 200) {
    return res.status(400).json({ error: 'Please shorten your answers.' })
  }
  if (rateLimit(`apply:${user.id}`, 3, 24 * 3600 * 1000)) return res.status(429).json({ error: 'You have already applied today.' })

  // Store application in notifications for admin review
  const { data: admins } = await supabaseAdmin
    .from('subscriptions').select('user_id').in('plan', ['admin', 'master'])

  const body = [
    `Brand: ${brandName}`,
    category ? `Category: ${category}` : null,
    website ? `Website: ${website}` : null,
    `About: ${pitch}`,
    `Applicant email: ${user.email}`,
  ].filter(Boolean).join('\n')

  for (const a of admins || []) {
    await supabaseAdmin.from('notifications').insert({
      user_id: a.user_id,
      type: 'business_application',
      title: `New business application: ${brandName}`,
      body,
    })
  }

  // Confirm to the applicant
  await supabaseAdmin.from('notifications').insert({
    user_id: user.id,
    type: 'business_application_sent',
    title: 'Application received',
    body: `We've received your application for ${brandName}. Our team will review it and get back to you within a few days.`,
  })

  // Email admin if configured
  const adminEmail = process.env.ADMIN_EMAIL || process.env.FROM_EMAIL
  if (adminEmail) {
    await sendEmail(
      adminEmail,
      `New business application: ${brandName}`,
      `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
        <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit · Business Application</p>
        <h2 style="font-weight:300;font-size:22px;margin-bottom:16px">${esc(brandName)}</h2>
        <pre style="font-size:13px;color:#333;white-space:pre-wrap;line-height:1.7;background:#f7f7f5;padding:16px;margin:0">${esc(body)}</pre>
        <p style="color:#aaa;font-size:11px;margin-top:32px">Review this application in the SureFit admin panel → Users.</p>
      </div>`
    )
  }

  return res.status(200).json({ ok: true })
}
