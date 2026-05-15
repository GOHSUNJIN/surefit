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
      from: process.env.FROM_EMAIL || 'orders@surefit.co',
      to, subject, html, text,
    }),
  }).catch(() => {})
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(403).json({ error: 'Unauthorized' })

  const { items } = req.body
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ error: 'No items provided' })

  const records = items.map(item => ({
    user_id: user.id,
    buyer_email: user.email,
    product_id: item.product.id,
    product_name: item.product.name,
    product_brand: item.product.brand,
    owner_id: item.product.owner_id || null,
    quantity: item.qty,
    size: item.size || null,
    color: item.product.swatch || null,
    total_price: parseFloat((item.product.price * item.qty).toFixed(2)),
    status: 'pending',
  }))

  const { data, error } = await supabaseAdmin.from('orders').insert(records).select()
  if (error) return res.status(500).json({ error: error.message })

  const total = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const itemRows = items
    .map(i => `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee">${i.product.name}${i.size ? ` (${i.size})` : ''}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right">×${i.qty}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right">S$${(i.product.price * i.qty).toFixed(2)}</td></tr>`)
    .join('')

  await sendEmail(
    user.email,
    'Order received — SureFit',
    `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
      <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">Order received</h2>
      <p style="color:#666;margin-bottom:24px">Thanks for your order. We'll notify you once it's confirmed.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        <tbody>${itemRows}</tbody>
        <tfoot><tr><td colspan="2" style="padding:12px;font-weight:500">Total</td><td style="padding:12px;text-align:right;font-weight:600">S$${total.toFixed(2)}</td></tr></tfoot>
      </table>
    </div>`,
    `Order received!\n\n${items.map(i => `${i.product.name} (${i.size}) ×${i.qty} — S$${(i.product.price * i.qty).toFixed(2)}`).join('\n')}\n\nTotal: S$${total.toFixed(2)}\n\nWe'll notify you when your order is confirmed.`
  )

  return res.status(200).json({ ok: true, count: data.length })
}
