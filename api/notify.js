import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function sendEmail(to, subject, html, text) {
  if (!process.env.RESEND_API_KEY) return { ok: false, error: 'RESEND_API_KEY not configured' }
  if (!to) return { ok: false, error: 'No recipient' }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.FROM_EMAIL || 'noreply@surefit.co',
        to, subject, html, ...(text ? { text } : {}),
      }),
    })
    if (!r.ok) {
      const body = await r.json().catch(() => ({}))
      return { ok: false, error: body?.message || `Resend ${r.status}` }
    }
    return { ok: true }
  } catch (err) {
    return { ok: false, error: err.message || 'Network error' }
  }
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

async function handleRestock(caller, sub, productId, res) {
  const { data: product } = await supabaseAdmin
    .from('products')
    .select('id, name, brand, garment_image_url, variants, size_stock, owner_id')
    .eq('id', productId)
    .single()

  if (!product) return res.status(200).json({ ok: true })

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
        <a href="${productUrl}" style="display:inline-block;padding:12px 28px;background:#1a1a1a;color:#fff;text-decoration:none;font-family:monospace;font-size:12px;letter-spacing:0.08em">SHOP NOW</a>
        <p style="color:#aaa;font-size:11px;margin-top:32px">You requested a restock alert for this item on SureFit.</p>
      </div>`
    )
  }

  for (const notif of fulfilled) {
    await supabaseAdmin.from('stock_notifications').delete()
      .eq('user_id', notif.user_id).eq('product_id', productId).eq('size', notif.size)
  }

  return res.status(200).json({ ok: true, sent: fulfilled.length })
}

async function handlePing(ownerId, res) {
  if (!ownerId) return res.status(400).json({ error: 'Missing ownerId' })
  const { data: ownerData, error: userErr } = await supabaseAdmin.auth.admin.getUserById(ownerId)
  if (userErr) return res.status(500).json({ error: `Could not fetch user: ${userErr.message}` })
  const owner = ownerData?.user
  if (!owner?.email) return res.status(404).json({ error: 'Business user has no email address' })

  const portalUrl = `${process.env.VITE_APP_URL || 'https://surefit.co'}/business`
  const result = await sendEmail(
    owner.email,
    'Action required: You have pending orders on SureFit',
    `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
      <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit</p>
      <h2 style="font-weight:300;font-size:22px;margin-bottom:8px">Orders need your attention</h2>
      <p style="color:#555;margin-bottom:24px">
        You have pending orders waiting in your SureFit business portal.<br/>
        Please log in and confirm or update them as soon as possible.
      </p>
      <a href="${portalUrl}" style="display:inline-block;padding:12px 28px;background:#1a1a1a;color:#fff;text-decoration:none;font-family:monospace;font-size:12px;letter-spacing:0.08em">VIEW ORDERS</a>
      <p style="color:#aaa;font-size:11px;margin-top:32px">This reminder was sent by the SureFit admin team.</p>
    </div>`,
    `Orders need your attention\n\nYou have pending orders in your SureFit business portal. Please log in and review them:\n${portalUrl}`
  )
  if (!result.ok) return res.status(500).json({ error: result.error || 'Failed to send email' })
  return res.status(200).json({ ok: true, sentTo: owner.email })
}

async function handleFeature(productId, res) {
  const { data: product } = await supabaseAdmin.from('products')
    .select('id, name, brand, owner_id').eq('id', productId).single()
  if (!product?.owner_id) return res.status(200).json({ ok: true })

  const { data: ownerData } = await supabaseAdmin.auth.admin.getUserById(product.owner_id)
  const owner = ownerData?.user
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
    `Your product is featured\n\n"${product.name}" by ${product.brand} has been selected and is now featured on the SureFit homepage.\n\nLog in to your business portal to view your listing.`
  )

  return res.status(200).json({ ok: true })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Forbidden' })

  const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !caller) return res.status(403).json({ error: 'Forbidden' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', caller.id).single()

  const { type, productId, ownerId } = req.body

  if (type === 'ping') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handlePing(ownerId, res)
  }

  if (!productId) return res.status(400).json({ error: 'Missing productId' })

  if (type === 'restock') {
    if (!['admin', 'master', 'business'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handleRestock(caller, sub, productId, res)
  }

  if (type === 'feature') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handleFeature(productId, res)
  }

  return res.status(400).json({ error: 'Missing or invalid type' })
}
