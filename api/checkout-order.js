import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'crypto'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const _rl = new Map()
function rateLimit(ip, max = 5, windowMs = 60_000) {
  const now = Date.now(); const e = _rl.get(ip)
  if (!e || now - e.t > windowMs) { _rl.set(ip, { n: 1, t: now }); return false }
  if (e.n >= max) return true
  e.n++; return false
}

const DEFAULT_DELIVERY_FEE = 4.99

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function effectivePrice(prod) {
  if (prod.sale_price !== null && prod.sale_price !== undefined) {
    if (!prod.sale_ends_at || new Date(prod.sale_ends_at) > new Date()) return prod.sale_price
  }
  return prod.price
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
  }).catch(err => console.error('[sendEmail]', err))
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
  if (rateLimit(ip)) return res.status(429).json({ error: 'Too many requests. Please wait a moment.' })

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(403).json({ error: 'Unauthorized' })

  // Fetch user plan — free/member users have already soft-reserved stock at cart-add time
  const { data: subData } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  const userPlan = subData?.plan || 'free'
  const hasSoftReserve = userPlan !== 'business' && userPlan !== 'admin' && userPlan !== 'master'

  const { items, discountCode } = req.body
  if (!Array.isArray(items) || items.length === 0)
    return res.status(400).json({ error: 'No items provided' })
  if (items.length > 50)
    return res.status(400).json({ error: 'Too many items in cart' })

  // ── Fetch authoritative product data from DB ───────────────
  // Never trust client-provided price, name, brand, or owner — look them up.
  const productIds = [...new Set(items.map(i => i.product.id))]
  const { data: stockData } = await supabaseAdmin
    .from('products')
    .select('id, name, brand, price, sale_price, sale_ends_at, category, garment_image_url, owner_id, published, stock_qty, size_stock, variants')
    .in('id', productIds)
  const prodMap = Object.fromEntries((stockData || []).map(p => [p.id, p]))

  for (const item of items) {
    if (!prodMap[item.product.id]?.published)
      return res.status(400).json({ error: 'One or more products are unavailable' })
  }

  // ── Atomic stock reservation ───────────────────────────────
  // Free/member users soft-reserved at cart-add time — their reservation IS the decrement.
  // Business/admin/master users have no prior reservation, so hard-reserve here.
  const reserved = []

  const releaseAll = async () => {
    for (const r of reserved) {
      await supabaseAdmin.rpc('release_stock', { p_id: r.id, p_qty: r.qty, p_size: r.size, p_color: r.color }).catch(err => console.error('[release_stock]', err))
    }
  }

  if (!hasSoftReserve) for (const item of items) {
    const prod = prodMap[item.product.id]
    if (!prod) continue

    let rpcSize = null
    let rpcColor = null

    if (item.color && prod.variants?.length) {
      // Product has variants — only use variant-level stock, never fall through to product-level
      const variant = prod.variants.find(v => v.color === item.color)
      if (!variant) continue // unknown variant = unlimited
      const tracksSize = variant.size_stock && Object.keys(variant.size_stock).length > 0 && item.size && variant.size_stock[item.size] !== undefined
      if (!tracksSize) continue // variant exists but size not tracked = unlimited
      rpcSize = item.size
      rpcColor = item.color
    } else {
      // No variants — use product-level size_stock or stock_qty
      const hasSizeStock = prod.size_stock && Object.keys(prod.size_stock || {}).length > 0
      const sizeInStock = hasSizeStock && item.size && prod.size_stock[item.size] !== undefined
      const hasQtyStock = prod.stock_qty !== null && prod.stock_qty !== undefined
      if (!hasSizeStock && !hasQtyStock) continue
      if (hasSizeStock && !sizeInStock) continue
      rpcSize = sizeInStock ? (item.size || null) : null
    }

    const { data: result, error: rpcErr } = await supabaseAdmin.rpc('reserve_stock', {
      p_id: item.product.id, p_qty: item.qty, p_size: rpcSize, p_color: rpcColor,
    })
    if (rpcErr) {
      await releaseAll()
      return res.status(500).json({ error: rpcErr.message || 'Stock check failed. Please try again.' })
    }
    if (result?.ok) {
      reserved.push({ id: item.product.id, qty: item.qty, size: rpcSize, color: rpcColor })
    } else {
      await releaseAll()
      const avail = result?.available === 0 ? 'out of stock' : `only ${result?.available} left`
      const label = `${prod.name}${item.size ? ` (${item.size})` : ''}${rpcColor ? ` / ${rpcColor}` : ''}`
      return res.status(400).json({ error: `${label} is ${avail}` })
    }
  } // end if (!hasSoftReserve) for loop

  // ── Discount code validation ───────────────────────────────
  let appliedDiscount = 0
  let appliedCodeId = null
  let discountScope = 'global'
  let discountOwnerId = null
  if (discountCode) {
    const { data: dc } = await supabaseAdmin
      .from('discount_codes')
      .select('*')
      .ilike('code', discountCode.trim())
      .eq('active', true)
      .limit(1)
      .single()
    if (dc && !(dc.expires_at && new Date(dc.expires_at) < new Date()) && !(dc.max_uses !== null && dc.used_count >= dc.max_uses)) {
      discountScope = dc.scope || 'global'
      discountOwnerId = dc.owner_id
      const applicableItems = discountScope === 'global' ? items : items.filter(i => prodMap[i.product.id]?.owner_id === dc.owner_id)
      const applicableSubtotal = applicableItems.reduce((s, i) => s + effectivePrice(prodMap[i.product.id]) * i.qty, 0)
      appliedDiscount = dc.discount_type === 'percent'
        ? parseFloat((applicableSubtotal * dc.discount_value / 100).toFixed(2))
        : Math.min(parseFloat(dc.discount_value), applicableSubtotal)
      appliedCodeId = dc.id
    }
  }

  const subtotal = items.reduce((s, i) => s + effectivePrice(prodMap[i.product.id]) * i.qty, 0)
  const applicableItems = discountScope === 'global' ? items : items.filter(i => prodMap[i.product.id]?.owner_id === discountOwnerId)
  const applicableSubtotal = applicableItems.reduce((s, i) => s + effectivePrice(prodMap[i.product.id]) * i.qty, 0)

  // ── Group items by seller; one delivery fee per seller ─────
  const ownerGroupMap = {}
  for (const item of items) {
    const key = prodMap[item.product.id]?.owner_id || '__unknown__'
    if (!ownerGroupMap[key]) ownerGroupMap[key] = { groupId: randomUUID(), items: [] }
    ownerGroupMap[key].items.push(item)
  }

  // Fetch per-seller delivery fees from profiles
  const uniqueOwnerIds = Object.keys(ownerGroupMap).filter(k => k !== '__unknown__')
  const { data: profilesData } = uniqueOwnerIds.length
    ? await supabaseAdmin.from('profiles').select('user_id, delivery_fee').in('user_id', uniqueOwnerIds)
    : { data: [] }
  const profileFeeMap = {}
  for (const p of profilesData || []) profileFeeMap[p.user_id] = p.delivery_fee ?? DEFAULT_DELIVERY_FEE
  const getDeliveryFee = (ownerId) => ownerId && ownerId !== '__unknown__'
    ? (profileFeeMap[ownerId] ?? DEFAULT_DELIVERY_FEE)
    : DEFAULT_DELIVERY_FEE

  const numGroups = Object.keys(ownerGroupMap).length
  const totalDelivery = parseFloat(
    Object.keys(ownerGroupMap).reduce((s, k) => s + getDeliveryFee(k), 0).toFixed(2)
  )

  const records = items.map(item => {
    const prod = prodMap[item.product.id]
    const key = prod.owner_id || '__unknown__'
    const groupId = ownerGroupMap[key].groupId
    const isApplicable = appliedDiscount > 0 && (discountScope === 'global' || prod.owner_id === discountOwnerId)
    const lineTotal = effectivePrice(prod) * item.qty
    const lineDiscount = isApplicable && applicableSubtotal > 0
      ? parseFloat((appliedDiscount * lineTotal / applicableSubtotal).toFixed(2))
      : 0
    return {
      user_id: user.id,
      buyer_email: user.email,
      product_id: item.product.id,
      product_name: prod.name,
      product_brand: prod.brand,
      product_image_url: prod.garment_image_url || null,
      category: prod.category || null,
      owner_id: prod.owner_id || null,
      group_id: groupId,
      quantity: item.qty,
      size: item.size || null,
      color: item.color || null,
      unit_price: effectivePrice(prod),
      line_discount: lineDiscount,
      total_price: parseFloat(Math.max(0, lineTotal - lineDiscount).toFixed(2)),
      delivery_fee: getDeliveryFee(prod.owner_id || '__unknown__'),
      discount_code: discountCode || null,
      status: 'pending',
    }
  })

  const { data, error } = await supabaseAdmin.from('orders').insert(records).select()
  if (error) {
    for (const r of reserved) {
      await supabaseAdmin.rpc('release_stock', { p_id: r.id, p_qty: r.qty, p_size: r.size || null, p_color: r.color || null }).catch(() => {})
    }
    return res.status(500).json({ error: error.message })
  }

  // ── Mark discount code used (atomic) ──────────────────────
  if (appliedCodeId) {
    await supabaseAdmin.rpc('use_discount_code', { code_id: appliedCodeId }).catch(err => console.error('[use_discount_code]', err))
  }

  const grandTotal = subtotal - appliedDiscount + totalDelivery
  const itemRows = records
    .map(r => {
      const meta = [r.size, r.color].filter(Boolean).map(esc).join(' · ')
      return `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee">${esc(r.product_name)}${meta ? `<br><span style="font-size:11px;color:#888">${meta}</span>` : ''}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right">×${r.quantity}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right">S$${(r.unit_price * r.quantity).toFixed(2)}</td></tr>`
    })
    .join('')
  const discountRow = appliedDiscount > 0
    ? `<tr><td colspan="2" style="padding:8px 12px;color:#2a7a4b">Discount (${esc(discountCode)})</td><td style="padding:8px 12px;text-align:right;color:#2a7a4b">−S$${appliedDiscount.toFixed(2)}</td></tr>`
    : ''
  const deliveryRow = `<tr><td colspan="2" style="padding:8px 12px;color:#555">Delivery (${numGroups} seller${numGroups > 1 ? 's' : ''})</td><td style="padding:8px 12px;text-align:right">S$${totalDelivery.toFixed(2)}</td></tr>`

  await sendEmail(
    user.email,
    'Order received — SureFit',
    `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
      <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">Order received</h2>
      <p style="color:#666;margin-bottom:24px">Thanks for your order. We'll notify you once it's confirmed.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
        <tbody>${itemRows}${discountRow}${deliveryRow}</tbody>
        <tfoot><tr><td colspan="2" style="padding:12px;font-weight:500">Total</td><td style="padding:12px;text-align:right;font-weight:600">S$${grandTotal.toFixed(2)}</td></tr></tfoot>
      </table>
    </div>`,
    `Order received!\n\n${records.map(r => { const meta = [r.size, r.color].filter(Boolean).join(' · '); return `${r.product_name}${meta ? ` (${meta})` : ''} ×${r.quantity} — S$${(r.unit_price * r.quantity).toFixed(2)}` }).join('\n')}${appliedDiscount > 0 ? `\nDiscount (${discountCode}): −S$${appliedDiscount.toFixed(2)}` : ''}\nDelivery: S$${totalDelivery.toFixed(2)}\n\nTotal: S$${grandTotal.toFixed(2)}\n\nWe'll notify you when your order is confirmed.`
  )

  // Low stock alerts — fire-and-forget after order is confirmed
  ;(async () => {
    const ownerIds = [...new Set(reserved.map(r => prodMap[r.id]?.owner_id).filter(Boolean))]
    const thresholdMap = {}
    if (ownerIds.length) {
      const { data: profs } = await supabaseAdmin.from('profiles').select('user_id, low_stock_threshold').in('user_id', ownerIds)
      for (const p of profs || []) thresholdMap[p.user_id] = p.low_stock_threshold ?? 3
    }
    for (const r of reserved) {
      try {
        const { data: prod } = await supabaseAdmin
          .from('products').select('id, name, variants, size_stock, owner_id').eq('id', r.id).single()
        if (!prod?.owner_id) continue
        let remaining = null
        if (r.color && prod.variants?.length) {
          const v = prod.variants.find(x => x.color === r.color)
          if (v?.size_stock && r.size) remaining = v.size_stock[r.size] ?? null
        } else if (r.size && prod.size_stock?.[r.size] !== undefined) {
          remaining = prod.size_stock[r.size]
        }
        const LOW_THRESHOLD = thresholdMap[prod.owner_id] ?? 3
        if (remaining === null || remaining > LOW_THRESHOLD) continue
        const label = `${prod.name}${r.size ? ` / ${r.size}` : ''}${r.color ? ` / ${r.color}` : ''}`
        const notifTitle = remaining === 0 ? `Out of stock: ${prod.name}` : `Low stock: ${prod.name}`
        const notifBody = remaining === 0
          ? `${label} has sold out. Update your inventory.`
          : `${label} has only ${remaining} unit${remaining !== 1 ? 's' : ''} left.`
        await supabaseAdmin.from('notifications').insert({
          user_id: prod.owner_id,
          type: 'low_stock',
          title: notifTitle,
          body: notifBody,
        }).then(() => {})
      } catch {}
    }
  })()

  const groupIds = [...new Set(data.map(r => r.group_id))]
  return res.status(200).json({ ok: true, count: data.length, groupIds })
}
