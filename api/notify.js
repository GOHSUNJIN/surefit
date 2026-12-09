import { supabaseAdmin, sendEmail, esc } from './_lib.js'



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
    .select('id, name, brand, garment_image_url, variants, size_stock, sizes, owner_id')
    .eq('id', productId)
    .single()

  if (!product) return res.status(200).json({ ok: true })

  if (sub.plan === 'business' && product.owner_id !== caller.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  // For sizes now OOS: remove stale restock notifications and re-subscribe those users to the bell
  const allSizes = product.variants?.length
    ? [...new Set(product.variants.flatMap(v => v.sizes || []))]
    : (product.sizes || Object.keys(product.size_stock || {}))
  const oosSizes = allSizes.filter(s => getSizeStock(product, s) === 0)
  for (const size of oosSizes) {
    const { data: staleNotifs } = await supabaseAdmin.from('notifications')
      .select('user_id')
      .eq('type', 'restock')
      .eq('title', `${product.name} just dropped back`)
      .like('body', `Size ${size} is back —%`)
    await supabaseAdmin.from('notifications')
      .delete()
      .eq('type', 'restock')
      .eq('title', `${product.name} just dropped back`)
      .like('body', `Size ${size} is back —%`)
    if (staleNotifs?.length) {
      for (const n of staleNotifs) {
        await supabaseAdmin.from('stock_notifications')
          .upsert({ user_id: n.user_id, product_id: productId, size }, { ignoreDuplicates: true })
      }
    }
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
    ? `<img src="${esc(product.garment_image_url)}" alt="${esc(product.name)}" style="width:100%;max-width:280px;display:block;margin:0 auto 20px"/>`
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
          <strong>${esc(product.name)}</strong> by ${esc(product.brand)} is now available in size <strong>${notif.size}</strong>.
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
    await supabaseAdmin.from('notifications').insert({
      user_id: notif.user_id,
      type: 'restock',
      title: `${product.name} just dropped back`,
      body: `Size ${notif.size} is back — don't miss it again.`,
    })
  }

  if (product.owner_id) {
    await supabaseAdmin.from('notifications').delete()
      .eq('user_id', product.owner_id)
      .eq('type', 'low_stock')
      .or(`title.ilike.Low stock: ${product.name}%,title.ilike.Out of stock: ${product.name}%`)
  }

  return res.status(200).json({ ok: true, sent: fulfilled.length })
}

const PING_COOLDOWN_H = 24

async function handlePing(ownerId, res) {
  if (!ownerId) return res.status(400).json({ error: 'Missing ownerId' })

  const { data: lastPing } = await supabaseAdmin
    .from('notifications')
    .select('created_at')
    .eq('user_id', ownerId)
    .eq('type', 'admin_ping')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (lastPing) {
    const hoursLeft = PING_COOLDOWN_H - (Date.now() - new Date(lastPing.created_at).getTime()) / 3600000
    if (hoursLeft > 0) {
      return res.status(429).json({
        error: `Already pinged. Next ping available in ${Math.ceil(hoursLeft)}h.`,
        hoursLeft: Math.ceil(hoursLeft),
        cooldown: true,
      })
    }
  }

  const { error } = await supabaseAdmin.from('notifications').insert({
    user_id: ownerId,
    type: 'admin_ping',
    title: 'Your orders need attention',
    body: 'A SureFit admin has flagged your account. Please review and update your pending orders.',
  })
  if (error) return res.status(500).json({ error: error.message })
  return res.status(200).json({ ok: true })
}

async function handleReportReply(to, subject, message, reporterUserId, res) {
  if (!to) return res.status(400).json({ error: 'Missing recipient' })
  if (!message?.trim()) return res.status(400).json({ error: 'Missing message' })

  const safeMsg = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const html = `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
    <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit</p>
    <p style="white-space:pre-wrap;color:#333;font-size:14px;line-height:1.7">${safeMsg}</p>
    <p style="color:#aaa;font-size:11px;margin-top:32px">This message was sent by the SureFit team in response to your report.</p>
  </div>`

  const result = await sendEmail(to, subject || 'Message from SureFit', html, message)
  if (!result.ok) return res.status(500).json({ error: result.error })

  if (reporterUserId) {
    const preview = message.length > 120 ? message.slice(0, 120) + '…' : message
    supabaseAdmin.from('notifications').insert({
      user_id: reporterUserId,
      type: 'report_reply',
      title: subject || 'Message from SureFit',
      body: preview,
    }).then(() => {})
  }

  return res.status(200).json({ ok: true })
}

async function handleFeature(productId, res) {
  const { data: product } = await supabaseAdmin.from('products')
    .select('id, name, owner_id').eq('id', productId).single()
  if (!product?.owner_id) return res.status(200).json({ ok: true })

  const { error } = await supabaseAdmin.from('notifications').insert({
    user_id: product.owner_id,
    type: 'featured',
    title: `"${product.name}" is now featured`,
    body: `Your product is now featured on the SureFit homepage.`,
  })
  if (error) return res.status(500).json({ error: error.message })
  return res.status(200).json({ ok: true })
}

async function handleUnfeature(productId, res) {
  const { data: product } = await supabaseAdmin.from('products')
    .select('id, name, owner_id').eq('id', productId).single()
  if (!product?.owner_id) return res.status(200).json({ ok: true })

  const { error } = await supabaseAdmin.from('notifications')
    .delete()
    .eq('user_id', product.owner_id)
    .eq('type', 'featured')
    .eq('title', `"${product.name}" is now featured`)
  if (error) return res.status(500).json({ error: error.message })
  return res.status(200).json({ ok: true })
}

async function handlePriceDrop(caller, sub, productId, res) {
  const { data: product } = await supabaseAdmin.from('products')
    .select('id, name, brand, garment_image_url, price, sale_price, owner_id')
    .eq('id', productId).single()
  if (!product) return res.status(200).json({ ok: true })
  if (sub.plan === 'business' && product.owner_id !== caller.id) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const { data: savedBy } = await supabaseAdmin.from('saved_items')
    .select('user_id').eq('product_id', productId)
  if (!savedBy?.length) return res.status(200).json({ ok: true, sent: 0 })

  const displayPrice = product.sale_price ? `S$${product.sale_price}` : `S$${product.price}`
  const productUrl = `${process.env.VITE_APP_URL || 'https://surefit.co'}/product/${product.id}`
  const imgTag = product.garment_image_url
    ? `<img src="${esc(product.garment_image_url)}" alt="${esc(product.name)}" style="width:100%;max-width:280px;display:block;margin:0 auto 20px"/>`
    : ''

  let sent = 0
  for (const s of savedBy) {
    if (s.user_id === caller.id) continue
    await supabaseAdmin.from('notifications').upsert({
      user_id: s.user_id,
      type: 'price_drop',
      title: `Price drop: ${product.name}`,
      body: `Now ${displayPrice} — this item in your saves just went on sale.`,
    }, { ignoreDuplicates: true })
    const { data: profile } = await supabaseAdmin.from('profiles')
      .select('email_marketing').eq('user_id', s.user_id).maybeSingle()
    if (profile?.email_marketing === false) continue
    const { data: userData } = await supabaseAdmin.auth.admin.getUserById(s.user_id)
    const email = userData?.user?.email
    if (!email) continue
    await sendEmail(
      email,
      `Price drop: ${product.name} — SureFit`,
      `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
        <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit · Price drop</p>
        ${imgTag}
        <h2 style="font-weight:300;font-size:22px;margin-bottom:8px">It just got cheaper</h2>
        <p style="color:#555;margin-bottom:4px">
          <strong>${esc(product.name)}</strong> by ${esc(product.brand)} is now <strong>${displayPrice}</strong>.
        </p>
        <p style="color:#888;font-size:13px;margin-bottom:24px">You saved this item — now's a great time to buy.</p>
        <a href="${productUrl}" style="display:inline-block;padding:12px 28px;background:#1a1a1a;color:#fff;text-decoration:none;font-family:monospace;font-size:12px;letter-spacing:0.08em">SHOP NOW</a>
        <p style="color:#aaa;font-size:11px;margin-top:32px">You're receiving this because you saved this item on SureFit.</p>
      </div>`
    )
    sent++
  }
  return res.status(200).json({ ok: true, sent })
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Forbidden' })

  const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !caller) return res.status(403).json({ error: 'Forbidden' })

  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', caller.id).single()

  if (req.method === 'GET') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    const ownerIds = (req.query.ownerIds || '').split(',').filter(Boolean).slice(0, 200)
    if (!ownerIds.length) return res.status(200).json({ lastPings: {} })
    const { data } = await supabaseAdmin
      .from('notifications')
      .select('user_id, created_at')
      .eq('type', 'admin_ping')
      .in('user_id', ownerIds)
      .order('created_at', { ascending: false })
    const lastPings = {}
    ;(data || []).forEach(n => { if (!lastPings[n.user_id]) lastPings[n.user_id] = n.created_at })
    return res.status(200).json({ lastPings })
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { type, productId, ownerId } = req.body

  if (type === 'ping') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handlePing(ownerId, res)
  }

  if (type === 'ping-reset') {
    if (sub?.plan !== 'master') return res.status(403).json({ error: 'Master only' })
    if (!ownerId) return res.status(400).json({ error: 'Missing ownerId' })
    const { error } = await supabaseAdmin.from('notifications').delete()
      .eq('user_id', ownerId).eq('type', 'admin_ping')
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  if (type === 'order-message') {
    const { orderId, message } = req.body
    if (!orderId || !message?.trim()) return res.status(400).json({ error: 'Missing orderId or message' })
    const { data: order } = await supabaseAdmin
      .from('orders').select('id, product_name, product_brand, owner_id, user_id').eq('id', orderId).single()
    if (!order) return res.status(404).json({ error: 'Order not found' })
    if (order.user_id !== caller.id) return res.status(403).json({ error: 'Forbidden' })
    if (!order.owner_id) return res.status(400).json({ error: 'No seller for this order' })
    if (message.length > 2000) return res.status(400).json({ error: 'Keep messages under 2000 characters' })
    // At most 5 messages per order a day, so a buyer can't flood a seller.
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
    const { count: sentToday } = await supabaseAdmin.from('activity_logs').select('id', { count: 'exact', head: true })
      .eq('action', 'user.order.message_sent').eq('target_id', String(orderId)).gte('created_at', since)
    if ((sentToday || 0) >= 5) return res.status(429).json({ error: 'You have sent 5 messages about this order today. Please wait for the seller to reply.' })
    const { data: ownerData } = await supabaseAdmin.auth.admin.getUserById(order.owner_id)
    const sellerEmail = ownerData?.user?.email
    if (!sellerEmail) return res.status(400).json({ error: 'Seller contact not available' })
    const safeMsg = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    supabaseAdmin.from('notifications').insert({
      user_id: order.owner_id,
      type: 'order_message',
      title: `Message about: ${order.product_name}`,
      body: message.length > 120 ? message.slice(0, 120) + '…' : message,
    }).then(() => {})

    const result = await sendEmail(
      sellerEmail,
      `Message about order: ${order.product_name} — SureFit`,
      `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a;padding:32px 24px">
        <p style="font-family:monospace;font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:#888;margin-bottom:24px">SureFit · Order message</p>
        <p style="font-size:13px;color:#555;margin-bottom:4px">A buyer has sent you a message about their order:</p>
        <div style="padding:8px 0;border-bottom:1px solid #eee;margin-bottom:20px">
          <strong style="font-size:14px">${esc(order.product_name)}</strong>
          ${order.product_brand ? `<span style="color:#888;font-size:12px;margin-left:8px">${esc(order.product_brand)}</span>` : ''}
        </div>
        <p style="white-space:pre-wrap;font-size:14px;line-height:1.7;color:#333">${safeMsg}</p>
        <p style="color:#aaa;font-size:11px;margin-top:32px">Reply to this email to answer the buyer at ${esc(caller.email)}.</p>
      </div>`,
      undefined,
      { replyTo: caller.email }
    )
    if (!result.ok) return res.status(500).json({ error: result.error || 'Failed to send message' })
    await supabaseAdmin.from('activity_logs').insert({
      actor_id: caller.id, actor_email: caller.email, actor_plan: sub?.plan || 'free',
      action: 'user.order.message_sent', target_type: 'order', target_id: String(orderId), target_name: order.product_name,
    }).then(() => {}, () => {})
    return res.status(200).json({ ok: true })
  }

  if (type === 'report-reply') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    const { to, subject, message, reporterUserId } = req.body
    return handleReportReply(to, subject, message, reporterUserId, res)
  }

  if (!productId) return res.status(400).json({ error: 'Missing productId' })

  if (type === 'restock') {
    if (!['admin', 'master', 'business'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handleRestock(caller, sub, productId, res)
  }

  if (type === 'price_drop') {
    if (!['admin', 'master', 'business'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handlePriceDrop(caller, sub, productId, res)
  }

  if (type === 'feature') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handleFeature(productId, res)
  }

  if (type === 'unfeature') {
    if (!['admin', 'master'].includes(sub?.plan)) return res.status(403).json({ error: 'Forbidden' })
    return handleUnfeature(productId, res)
  }

  return res.status(400).json({ error: 'Missing or invalid type' })
}
