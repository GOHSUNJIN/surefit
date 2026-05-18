import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function sendEmail(to, subject, html) {
  if (!process.env.RESEND_API_KEY || !to) return
  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'noreply@surefit.co',
      to,
      subject,
      html,
    }),
  }).catch(() => {})
}

function getSizeStock(product, size) {
  if (product.variants?.length) {
    for (const v of product.variants) {
      if ((v.sizes || []).includes(size)) {
        if (!v.size_stock || !Object.keys(v.size_stock).length) return Infinity
        const qty = v.size_stock[size]
        if (qty === undefined || qty === null) return Infinity
        return qty
      }
    }
    return 0
  }
  if (product.size_stock && Object.keys(product.size_stock).length) {
    const qty = product.size_stock[size]
    if (qty === undefined || qty === null) return Infinity
    return qty
  }
  return Infinity
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Forbidden' })

  const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !caller) return res.status(403).json({ error: 'Forbidden' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', caller.id).single()
  if (!['admin', 'master', 'business'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })

  const { productId } = req.body
  if (!productId) return res.status(400).json({ error: 'Missing productId' })

  const { data: product } = await supabaseAdmin
    .from('products')
    .select('id, name, brand, garment_image_url, variants, size_stock, owner_id')
    .eq('id', productId)
    .single()

  if (!product) return res.status(200).json({ ok: true })

  // only the owner, admin, or master can trigger
  if (sub.plan === 'business' && product.owner_id !== caller.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const { data: notifications } = await supabaseAdmin
    .from('stock_notifications')
    .select('user_id, size')
    .eq('product_id', productId)

  if (!notifications?.length) return res.status(200).json({ ok: true, sent: 0 })

  const fulfilled = notifications.filter(n => getSizeStock(product, n.size) > 0)
  if (!fulfilled.length) return res.status(200).json({ ok: true, sent: 0 })

  const productUrl = `${process.env.VITE_APP_URL || 'https://surefit.co'}/product/${product.id}`
  const imgTag = product.garment_image_url
    ? `<img src="${product.garment_image_url}" alt="${product.name}" style="width:100%;max-width:280px;display:block;margin:0 auto 20px"/>`
    : ''

  for (const notif of fulfilled) {
    const { data: userData } = await supabaseAdmin.auth.admin.getUserById(notif.user_id)
    const email = userData?.user?.email
    if (!email) continue

    await sendEmail(
      email,
      `${product.name} in size ${notif.size} is back in stock — SureFit`,
      `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
        <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit</p>
        ${imgTag}
        <h2 style="font-weight:300;font-size:22px;margin-bottom:8px">Back in stock</h2>
        <p style="color:#555;margin-bottom:4px">
          <strong>${product.name}</strong> by ${product.brand} is now available in size <strong>${notif.size}</strong>.
        </p>
        <p style="color:#888;font-size:13px;margin-bottom:24px">Sizes sell fast — grab yours before it's gone.</p>
        <a href="${productUrl}" style="display:inline-block;padding:12px 28px;background:#1a1a1a;color:#fff;text-decoration:none;font-family:monospace;font-size:12px;letter-spacing:0.08em">
          SHOP NOW
        </a>
        <p style="color:#aaa;font-size:11px;margin-top:32px">
          You requested a restock alert for this item on SureFit.
        </p>
      </div>`
    )
  }

  // delete fulfilled notifications
  for (const notif of fulfilled) {
    await supabaseAdmin
      .from('stock_notifications')
      .delete()
      .eq('user_id', notif.user_id)
      .eq('product_id', productId)
      .eq('size', notif.size)
  }

  return res.status(200).json({ ok: true, sent: fulfilled.length })
}
