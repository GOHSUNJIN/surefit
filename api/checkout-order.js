import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'crypto'
import { cleanQty, stockTarget, CART_TTL_MINUTES, MAX_QTY_PER_LINE, PRODUCT_STOCK_COLUMNS } from './_stock.js'

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const _rl = new Map()
function rateLimit(key, max = 5, windowMs = 60_000) {
  const now = Date.now(); const e = _rl.get(key)
  if (!e || now - e.t > windowMs) { _rl.set(key, { n: 1, t: now }); return false }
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

// ── Cart stock holds ─────────────────────────────────────────
// The browser calls these instead of touching stock directly. The server
// records every hold in cart_reservations, so a shopper can only ever give
// back what they are actually holding.
async function handleCartAction(req, res, user) {
  const { action } = req.body
  // Give back any timed-out holds first (cheap, bounded).
  await supabaseAdmin.rpc('cart_sweep_expired', { p_limit: 50 }).then(() => {}, () => {})

  if (action === 'release_all') {
    const { data: rows } = await supabaseAdmin.from('cart_reservations')
      .select('product_id, size, color').eq('user_id', user.id)
    for (const r of rows || []) {
      await supabaseAdmin.rpc('cart_release', {
        p_user: user.id, p_product: r.product_id, p_size: r.size, p_color: r.color, p_qty: null,
      })
    }
    return res.status(200).json({ ok: true })
  }

  const { productId, size, color } = req.body
  if (!productId) return res.status(400).json({ error: 'Missing product' })
  const qty = cleanQty(req.body.qty)
  if (!qty) return res.status(400).json({ error: `Quantity must be a whole number from 1 to ${MAX_QTY_PER_LINE}` })

  if (action === 'release') {
    const { error } = await supabaseAdmin.rpc('cart_release', {
      p_user: user.id, p_product: String(productId), p_size: size || '', p_color: color || '', p_qty: qty,
    })
    if (error) return res.status(500).json({ error: 'Could not update your bag' })
    return res.status(200).json({ ok: true })
  }

  if (action === 'reserve') {
    const { data: prod } = await supabaseAdmin.from('products').select(PRODUCT_STOCK_COLUMNS).eq('id', productId).single()
    if (!prod?.published) return res.status(400).json({ ok: false, error: 'This product is unavailable' })
    const target = stockTarget(prod, size || null, color || null)
    const { data, error } = await supabaseAdmin.rpc('cart_reserve', {
      p_user: user.id, p_product: String(productId), p_size: size || '', p_color: color || '',
      p_qty: qty, p_tracked: !!target, p_rpc_size: target?.size ?? null, p_rpc_color: target?.color ?? null,
      p_ttl_minutes: CART_TTL_MINUTES, p_max_qty: MAX_QTY_PER_LINE,
    })
    if (error) return res.status(500).json({ ok: false, error: 'Stock check failed. Please try again.' })
    if (data?.error === 'limit') return res.status(200).json({ ok: false, limit: true, max: MAX_QTY_PER_LINE, held: data.held })
    return res.status(200).json({ ok: !!data?.ok, available: data?.available ?? null })
  }

  return res.status(400).json({ error: 'Unknown action' })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
  const isCartAction = !!req.body?.action
  if (isCartAction ? rateLimit(`cart:${ip}`, 60) : rateLimit(`order:${ip}`)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' })
  }

  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return res.status(403).json({ error: 'Unauthorized' })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return res.status(403).json({ error: 'Unauthorized' })

  if (isCartAction) return handleCartAction(req, res, user)

  const { items: rawItems, discountCode } = req.body
  if (!Array.isArray(rawItems) || rawItems.length === 0)
    return res.status(400).json({ error: 'No items provided' })
  if (rawItems.length > 50)
    return res.status(400).json({ error: 'Too many items in cart' })

  // Only keep the fields we need, and check every quantity.
  const items = []
  for (const i of rawItems) {
    const qty = cleanQty(i?.qty)
    const productId = i?.product?.id
    if (!productId || !qty) return res.status(400).json({ error: `Each item needs a quantity from 1 to ${MAX_QTY_PER_LINE}` })
    items.push({ product: { id: productId }, size: i.size || null, color: i.color || null, qty })
  }
  // The same line twice would let one stock hold cover two orders.
  const seenLines = new Set()
  for (const i of items) {
    const k = `${i.product.id}|${i.size || ''}|${i.color || ''}`
    if (seenLines.has(k)) return res.status(400).json({ error: 'Your bag has a duplicate item. Please refresh and try again.' })
    seenLines.add(k)
  }

  // ── Fetch authoritative product data from DB ───────────────
  // Never trust client-provided price, name, brand, or owner — look them up.
  const productIds = [...new Set(items.map(i => i.product.id))]
  const { data: stockData } = await supabaseAdmin
    .from('products')
    .select('id, name, brand, price, sale_price, sale_ends_at, category, garment_image_url, owner_id, published, stock_qty, size_stock, sizes, variants')
    .in('id', productIds)
  const prodMap = Object.fromEntries((stockData || []).map(p => [p.id, p]))

  for (const item of items) {
    if (!prodMap[item.product.id]?.published)
      return res.status(400).json({ error: 'One or more products are unavailable' })
  }

  // ── Stock ──────────────────────────────────────────────────
  // Take over this shopper's cart holds (deleting them claims them, so a
  // parallel request can't give them back), then reserve whatever extra the
  // order needs. If anything fails, put everything back as it was.
  const { data: claimedRows } = await supabaseAdmin.from('cart_reservations')
    .delete().eq('user_id', user.id).select()
  const claimed = claimedRows || []
  const lineKey = (pid, size, color) => `${pid}|${size || ''}|${color || ''}`
  const heldMap = {}
  for (const r of claimed) heldMap[lineKey(r.product_id, r.size, r.color)] = r

  const reserved = [] // extra stock taken during this checkout

  const releaseAll = async () => {
    for (const r of reserved) {
      const { error } = await supabaseAdmin.rpc('release_stock', { p_id: r.id, p_qty: r.qty, p_size: r.size, p_color: r.color })
      if (error) console.error('[release_stock]', error)
    }
  }
  const restoreClaims = async () => {
    if (!claimed.length) return
    const { error } = await supabaseAdmin.from('cart_reservations').insert(claimed.map(({ id: _id, ...r }) => r))
    if (error) {
      // Couldn't restore the holds, so give that stock back instead of losing it.
      for (const r of claimed) {
        if (r.tracked) await supabaseAdmin.rpc('release_stock', { p_id: r.product_id, p_qty: r.qty, p_size: r.rpc_size, p_color: r.rpc_color })
      }
    }
  }
  const abort = async (status, message) => {
    await releaseAll()
    await restoreClaims()
    return res.status(status).json({ error: message })
  }

  const usedKeys = new Set()
  for (const item of items) {
    const prod = prodMap[item.product.id]
    const target = stockTarget(prod, item.size, item.color)
    const key = lineKey(item.product.id, item.size, item.color)
    usedKeys.add(key)
    if (!target) continue // unlimited stock for this line
    const held = heldMap[key]?.tracked ? heldMap[key].qty : 0
    const need = item.qty - held
    if (need <= 0) continue
    const { data: result, error: rpcErr } = await supabaseAdmin.rpc('reserve_stock', {
      p_id: String(item.product.id), p_qty: need, p_size: target.size, p_color: target.color,
    })
    if (rpcErr) return abort(500, 'Stock check failed. Please try again.')
    if (!result?.ok) {
      const left = (result?.available ?? 0) + held
      const label = `${prod.name}${item.size ? ` (${item.size})` : ''}${target.color ? ` / ${target.color}` : ''}`
      return abort(400, `${label} is ${left === 0 ? 'out of stock' : `only ${left} left`}`)
    }
    reserved.push({ id: String(item.product.id), qty: need, size: target.size, color: target.color })
  }

  // Holds the order doesn't use (cart shrank, or stale lines) go back to stock
  // once the order is saved.
  const leftovers = []
  for (const r of claimed) {
    if (!r.tracked) continue
    const key = lineKey(r.product_id, r.size, r.color)
    const item = items.find(i => lineKey(i.product.id, i.size, i.color) === key)
    const extra = item ? r.qty - item.qty : r.qty
    if (extra > 0 && (item || !usedKeys.has(key))) leftovers.push({ id: r.product_id, qty: extra, size: r.rpc_size, color: r.rpc_color })
  }

  // ── Discount code validation ───────────────────────────────
  let appliedDiscount = 0
  let appliedCodeId = null
  let discountScope = 'global'
  let discountOwnerId = null
  if (discountCode) {
    const { data: dc } = await supabaseAdmin
      .from('discount_codes')
      .select('*')
      .eq('code', String(discountCode).trim().toUpperCase())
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
  if (error) return abort(500, 'Could not place your order. Please try again.')

  for (const r of leftovers) {
    const { error: relErr } = await supabaseAdmin.rpc('release_stock', { p_id: r.id, p_qty: r.qty, p_size: r.size, p_color: r.color })
    if (relErr) console.error('[release leftover]', relErr)
  }

  // ── Mark discount code used (atomic) ──────────────────────
  if (appliedCodeId) {
    // Query builders have no .catch(), so check the returned error instead.
    const { error: codeErr } = await supabaseAdmin.rpc('use_discount_code', { code_id: appliedCodeId })
    if (codeErr) console.error('[use_discount_code]', codeErr)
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

  // Low stock alerts. Awaited so Vercel doesn't freeze the function before
  // they're written.
  const stockLines = items
    .map(i => ({ id: String(i.product.id), target: stockTarget(prodMap[i.product.id], i.size, i.color) }))
    .filter(l => l.target)
    .map(l => ({ id: l.id, size: l.target.size, color: l.target.color }))
  await (async () => {
    const ownerIds = [...new Set(stockLines.map(r => prodMap[r.id]?.owner_id).filter(Boolean))]
    const thresholdMap = {}
    if (ownerIds.length) {
      const { data: profs } = await supabaseAdmin.from('profiles').select('user_id, low_stock_threshold').in('user_id', ownerIds)
      for (const p of profs || []) thresholdMap[p.user_id] = p.low_stock_threshold ?? 3
    }
    for (const r of stockLines) {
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
        })
      } catch {}
    }
  })()

  const groupIds = [...new Set(data.map(r => r.group_id))]
  return res.status(200).json({ ok: true, count: data.length, groupIds })
}
