import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function sendEmail(to, subject, html, text) {
  if (!process.env.RESEND_API_KEY || !to) return
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'noreply@surefit.co',
      to, subject, html, text,
    }),
  }).catch(() => {})
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Forbidden' })

  const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !caller) return res.status(403).json({ error: 'Forbidden' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', caller.id).single()
  if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })

  const { productId, feature } = req.body
  if (!productId) return res.status(400).json({ error: 'Missing productId' })

  const featuring = feature !== false

  // Use service role to bypass RLS — regular client may be blocked by owner-only policies
  const updatePayload = { featured: featuring }
  if (featuring) updatePayload.updated_at = new Date().toISOString()
  await supabaseAdmin.from('products').update(updatePayload).eq('id', productId)

  if (!featuring) return res.status(200).json({ ok: true })

  const { data: product } = await supabaseAdmin.from('products')
    .select('id, name, brand, owner_id').eq('id', productId).single()
  if (!product?.owner_id) return res.status(200).json({ ok: true })

  const { data: { user: owner } } = await supabaseAdmin.auth.admin.getUserById(product.owner_id)
  if (!owner?.email) return res.status(200).json({ ok: true })

  await sendEmail(
    owner.email,
    `"${product.name}" is now featured on SureFit`,
    `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
      <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">Your product is featured</h2>
      <p style="color:#666;margin-bottom:20px">
        Great news — <strong>${product.name}</strong> by ${product.brand} has been selected and is now
        featured on the SureFit homepage and pinned to the top of the catalog.
        This means increased visibility for your listing.
      </p>
      <div style="padding:16px;background:#f9f9f9;font-size:14px;line-height:1.6;margin-bottom:24px">
        <strong>${product.name}</strong><br/>
        <span style="color:#888">${product.brand}</span>
      </div>
      <p style="color:#666;font-size:13px">Log in to your business portal to view your listing.</p>
    </div>`,
    `Your product is featured\n\n"${product.name}" by ${product.brand} has been selected and is now featured on the SureFit homepage and pinned to the top of the catalog.\n\nLog in to your business portal to view your listing.`
  )

  return res.status(200).json({ ok: true })
}
