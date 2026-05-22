import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function sendEmail(to, subject, html) {
  if (!process.env.RESEND_API_KEY || !to) return { ok: false }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.FROM_EMAIL || 'noreply@surefit.co', to, subject, html }),
  }).catch(() => null)
  return { ok: r?.ok ?? false }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(403).json({ error: 'Unauthorized' })

  const { orderId, message } = req.body
  if (!orderId || !message?.trim()) return res.status(400).json({ error: 'Missing orderId or message' })

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('id, product_name, product_brand, owner_id, user_id, buyer_email')
    .eq('id', orderId)
    .single()

  if (!order) return res.status(404).json({ error: 'Order not found' })
  if (order.user_id !== user.id) return res.status(403).json({ error: 'Forbidden' })
  if (!order.owner_id) return res.status(400).json({ error: 'No seller for this order' })

  const { data: ownerData } = await supabaseAdmin.auth.admin.getUserById(order.owner_id)
  const sellerEmail = ownerData?.user?.email
  if (!sellerEmail) return res.status(400).json({ error: 'Seller contact not available' })

  const safeMsg = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const { ok } = await sendEmail(
    sellerEmail,
    `Message about order: ${order.product_name} — SureFit`,
    `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
      <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit · Order message</p>
      <p style="font-size:13px;color:#555;margin-bottom:4px">A buyer has sent you a message about their order:</p>
      <div style="padding:8px 0;border-bottom:1px solid #eee;margin-bottom:20px">
        <strong style="font-size:14px">${order.product_name}</strong>
        ${order.product_brand ? `<span style="color:#888;font-size:12px;margin-left:8px">${order.product_brand}</span>` : ''}
      </div>
      <p style="white-space:pre-wrap;font-size:14px;line-height:1.7;color:#333">${safeMsg}</p>
      <p style="color:#aaa;font-size:11px;margin-top:32px">Reply directly to this email to respond to the buyer at ${user.email}.</p>
    </div>`,
  )

  if (!ok) return res.status(500).json({ error: 'Failed to send message' })
  return res.status(200).json({ ok: true })
}
