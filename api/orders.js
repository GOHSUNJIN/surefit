import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function verifyPortalUser(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  const plan = sub?.plan
  if (!['admin', 'master', 'business'].includes(plan)) return null
  return { user, plan }
}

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

const STATUS_EMAIL = {
  confirmed: {
    subject: 'Your order has been confirmed — SureFit',
    headline: 'Order confirmed',
    line: 'Great news! Your order has been confirmed and is being prepared for shipment.',
  },
  shipped: {
    subject: 'Your order is on its way — SureFit',
    headline: 'Order shipped',
    line: 'Your order has been shipped and is on its way to you.',
  },
  delivered: {
    subject: 'Your order has been delivered — SureFit',
    headline: 'Order delivered',
    line: 'Your order has been delivered. We hope you love it!',
  },
  cancelled: {
    subject: 'Your order has been cancelled — SureFit',
    headline: 'Order cancelled',
    line: 'Your order has been cancelled. If you have any questions, please get in touch.',
  },
}

const VALID_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const caller = await verifyPortalUser(token)
  if (!caller) return res.status(403).json({ error: 'Forbidden' })

  const isAdmin = caller.plan === 'admin' || caller.plan === 'master'

  if (req.method === 'GET') {
    let query = supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false })
    if (!isAdmin) query = query.eq('owner_id', caller.user.id)
    const { data, error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ orders: data || [] })
  }

  if (req.method === 'PATCH') {
    const { orderId, status } = req.body
    if (!orderId || !status) return res.status(400).json({ error: 'Missing orderId or status' })
    if (!VALID_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' })

    const { data: order } = await supabaseAdmin.from('orders')
      .select('owner_id, buyer_email, product_name, size, quantity, total_price')
      .eq('id', orderId).single()

    if (!isAdmin) {
      if (!order || order.owner_id !== caller.user.id) return res.status(403).json({ error: 'Forbidden' })
    }

    const { error } = await supabaseAdmin.from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId)
    if (error) return res.status(500).json({ error: error.message })

    const tmpl = STATUS_EMAIL[status]
    if (tmpl && order?.buyer_email) {
      const sizeLabel = order.size ? ` (${order.size})` : ''
      const priceLabel = `S$${parseFloat(order.total_price).toFixed(2)}`
      await sendEmail(
        order.buyer_email,
        tmpl.subject,
        `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
          <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">${tmpl.headline}</h2>
          <p style="color:#666;margin-bottom:24px">${tmpl.line}</p>
          <div style="padding:16px;background:#f9f9f9;margin-bottom:24px;font-size:14px;line-height:1.6">
            <strong>${order.product_name}</strong>${sizeLabel}<br/>
            <span style="color:#666">Qty: ${order.quantity} &nbsp;·&nbsp; Total: ${priceLabel}</span>
          </div>
        </div>`,
        `${tmpl.headline}\n\n${tmpl.line}\n\n${order.product_name}${sizeLabel} ×${order.quantity} — ${priceLabel}`
      )
    }

    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
