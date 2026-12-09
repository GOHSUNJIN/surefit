import { supabaseAdmin, esc, sendEmail } from './_lib.js'
import { canMoveStatus, withinReturnWindow, RETURN_WINDOW_DAYS } from './_orderRules.js'
import { releaseOrderStock, stockTarget, productSizes, PRODUCT_STOCK_COLUMNS } from './_stock.js'


async function verifyPortalUser(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  const { data: sub } = await supabaseAdmin.from('subscriptions').select('plan').eq('user_id', user.id).single()
  const plan = sub?.plan
  if (!['admin', 'master', 'business'].includes(plan)) return null
  return { user, plan }
}

async function verifyAnyUser(token) {
  if (!token) return null
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
  if (error || !user) return null
  return user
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
  returned: {
    subject: 'Your return has been received — SureFit',
    headline: 'Return received',
    line: 'We have received your return. A refund will be processed shortly.',
  },
}

const VALID_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned']
const VALID_REASON_TYPES = ['wrong_size', 'defective', 'changed_mind', 'not_as_described', 'other']

function logActivity(actorId, actorEmail, actorPlan, action, targetId, targetName, metadata) {
  supabaseAdmin.from('activity_logs').insert({
    actor_id: actorId, actor_email: actorEmail, actor_plan: actorPlan,
    action, target_type: 'order', target_id: targetId ? String(targetId) : null,
    target_name: targetName, metadata: metadata || null,
  }).then(() => {}).catch(err => console.error('[activity_log]', err))
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const caller = await verifyPortalUser(token)

  // Everyone can act on their own purchases, including sellers and staff.
  let regularUser = null
  if (req.method === 'PATCH' || req.method === 'POST') {
    regularUser = caller?.user || await verifyAnyUser(token)
  }

  if (!caller && !regularUser) return res.status(403).json({ error: 'Forbidden' })

  const isAdmin = caller?.plan === 'admin' || caller?.plan === 'master'

  // ── POST: create return request ──
  if (req.method === 'POST') {
    const authUser = caller?.user || regularUser
    if (!authUser) return res.status(403).json({ error: 'Forbidden' })

    const { groupId, reasonType, reasonText, imageUrls } = req.body
    const trimmedReason = reasonText?.trim() || ''
    if (!groupId || !reasonType || !trimmedReason) {
      return res.status(400).json({ error: 'Missing required fields' })
    }
    if (!VALID_REASON_TYPES.includes(reasonType)) {
      return res.status(400).json({ error: 'Invalid reason type' })
    }
    if (trimmedReason.length > 500) {
      return res.status(400).json({ error: 'Description must be 500 characters or fewer' })
    }
    // Only pictures uploaded to our own storage.
    const storage = `${process.env.VITE_SUPABASE_URL}/storage/v1/`
    const safeImageUrls = Array.isArray(imageUrls)
      ? imageUrls.slice(0, 3).filter(u => typeof u === 'string' && u.startsWith(storage))
      : []

    const { data: groupOrders } = await supabaseAdmin.from('orders')
      .select('id, user_id, status, owner_id, updated_at').eq('group_id', groupId)
    if (!groupOrders?.length) return res.status(404).json({ error: 'Order not found' })
    if (!groupOrders.every(o => o.user_id === authUser.id)) return res.status(403).json({ error: 'Forbidden' })
    if (!groupOrders.every(o => o.status === 'delivered')) {
      return res.status(400).json({ error: 'Only delivered orders can be returned' })
    }
    // updated_at is when the order was marked delivered; status can't change after that.
    const deliveredAt = groupOrders.map(o => o.updated_at).sort().pop()
    if (!withinReturnWindow(deliveredAt)) {
      return res.status(400).json({ error: `Returns close ${RETURN_WINDOW_DAYS} days after delivery` })
    }

    const { data: existing } = await supabaseAdmin.from('return_requests')
      .select('id').eq('group_id', groupId).eq('user_id', authUser.id)
    if (existing?.length) return res.status(409).json({ error: 'A return request already exists for this order' })

    const ownerId = groupOrders[0].owner_id
    const { data: rr, error } = await supabaseAdmin.from('return_requests').insert({
      group_id: groupId,
      user_id: authUser.id,
      owner_id: ownerId,
      reason_type: reasonType,
      reason_text: trimmedReason,
      image_urls: safeImageUrls,
    }).select().single()
    if (error) return res.status(500).json({ error: error.message })

    logActivity(authUser.id, authUser.email, caller?.plan || 'member', 'user.order.return_requested', groupId, null, { reason_type: reasonType })
    return res.status(201).json({ returnRequest: rr })
  }

  // ── GET ──
  if (req.method === 'GET') {
    if (!caller) return res.status(403).json({ error: 'Forbidden' })

    if (req.query.type === 'returns') {
      let query = supabaseAdmin.from('return_requests').select('*').order('created_at', { ascending: false })
      if (!isAdmin) query = query.eq('owner_id', caller.user.id)
      const { data: rrs, error } = await query
      if (error) return res.status(500).json({ error: error.message })

      if (rrs?.length) {
        const groupIds = [...new Set(rrs.map(r => r.group_id))]
        const { data: orders } = await supabaseAdmin.from('orders')
          .select('group_id, product_name, product_image_url, buyer_email, size, quantity, total_price')
          .in('group_id', groupIds)
        const byGroup = {}
        for (const o of orders || []) {
          if (!byGroup[o.group_id]) byGroup[o.group_id] = []
          byGroup[o.group_id].push(o)
        }
        return res.status(200).json({ returnRequests: rrs.map(r => ({ ...r, orders: byGroup[r.group_id] || [] })) })
      }

      return res.status(200).json({ returnRequests: [] })
    }

    let query = supabaseAdmin.from('orders').select('*').order('created_at', { ascending: false })
    if (!isAdmin) query = query.eq('owner_id', caller.user.id)
    const { data, error } = await query
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ orders: data || [] })
  }

  // ── PATCH ──
  if (req.method === 'PATCH') {
    const { action } = req.body

    // Resolve return request (business/admin only)
    if (action === 'resolve_return') {
      if (!caller) return res.status(403).json({ error: 'Forbidden' })
      const { returnRequestId, resolution, businessResponse } = req.body
      if (!returnRequestId || !['approved', 'rejected'].includes(resolution)) {
        return res.status(400).json({ error: 'Invalid request' })
      }

      const { data: rr } = await supabaseAdmin.from('return_requests')
        .select('*').eq('id', returnRequestId).single()
      if (!rr) return res.status(404).json({ error: 'Return request not found' })
      if (!isAdmin && rr.owner_id !== caller.user.id) return res.status(403).json({ error: 'Forbidden' })
      if (rr.status !== 'pending') return res.status(400).json({ error: 'Already resolved' })

      await supabaseAdmin.from('return_requests').update({
        status: resolution,
        business_response: businessResponse?.trim() || null,
        updated_at: new Date().toISOString(),
      }).eq('id', returnRequestId)

      if (resolution === 'approved') {
        await supabaseAdmin.from('orders')
          .update({ status: 'returned', updated_at: new Date().toISOString() })
          .eq('group_id', rr.group_id)
      }

      const { data: orderRows } = await supabaseAdmin.from('orders')
        .select('buyer_email').eq('group_id', rr.group_id).limit(1)
      const buyerEmail = orderRows?.[0]?.buyer_email

      if (buyerEmail) {
        const approved = resolution === 'approved'
        const subject = approved
          ? 'Your return request has been approved — SureFit'
          : 'Your return request has been declined — SureFit'
        const headline = approved ? 'Return approved' : 'Return declined'
        const line = approved
          ? 'Your return request has been approved. Please ship the item(s) back to the seller within 7 days.'
          : 'Unfortunately, your return request has been declined.'
        const note = businessResponse?.trim()
          ? `<p style="color:#555;margin-top:12px"><strong>${approved ? 'Message' : 'Reason'} from seller:</strong> ${esc(businessResponse.trim())}</p>`
          : ''
        await sendEmail(buyerEmail, subject,
          `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
            <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">${headline}</h2>
            <p style="color:#666">${line}</p>${note}
          </div>`,
          `${headline}\n\n${line}${businessResponse?.trim() ? `\n\nSeller message: ${businessResponse.trim()}` : ''}`
        )
      }

      logActivity(
        caller.user.id, caller.user.email, caller.plan,
        resolution === 'approved' ? 'business.return.approved' : 'business.return.rejected',
        returnRequestId, null, { group_id: rr.group_id }
      )
      return res.status(200).json({ ok: true })
    }

    // Regular buyers can change size on pending orders
    if (action === 'change_size') {
      if (!regularUser) return res.status(403).json({ error: 'Forbidden' })
      const { orderId: cid, newSize } = req.body
      if (!cid || !newSize?.trim()) return res.status(400).json({ error: 'Missing fields' })
      const trimmedSize = newSize.trim().slice(0, 20)
      const { data: cOrder } = await supabaseAdmin.from('orders').select('user_id, status, product_id, size, color, quantity').eq('id', cid).single()
      if (!cOrder || cOrder.user_id !== regularUser.id) return res.status(403).json({ error: 'Forbidden' })
      if (cOrder.status !== 'pending') return res.status(400).json({ error: 'Only pending orders can have their size changed' })
      if (trimmedSize === cOrder.size) return res.status(200).json({ ok: true })

      // Move the stock: take the new size first, then give back the old one.
      const { data: cProd } = await supabaseAdmin.from('products').select(PRODUCT_STOCK_COLUMNS).eq('id', cOrder.product_id).single()
      const sizes = productSizes(cProd)
      if (sizes && !sizes.includes(trimmedSize)) return res.status(400).json({ error: `Size ${trimmedSize} isn't available for this item` })
      const newTarget = stockTarget(cProd, trimmedSize, cOrder.color)
      if (newTarget) {
        const { data: r, error: rErr } = await supabaseAdmin.rpc('reserve_stock', {
          p_id: String(cOrder.product_id), p_qty: cOrder.quantity, p_size: newTarget.size, p_color: newTarget.color,
        })
        if (rErr) return res.status(500).json({ error: 'Stock check failed. Please try again.' })
        if (!r?.ok) return res.status(400).json({ error: r?.available ? `Only ${r.available} left in size ${trimmedSize}` : `Size ${trimmedSize} is out of stock` })
      }
      const { error: cErr } = await supabaseAdmin.from('orders').update({ size: trimmedSize, updated_at: new Date().toISOString() }).eq('id', cid)
      if (cErr) {
        if (newTarget) await supabaseAdmin.rpc('release_stock', { p_id: String(cOrder.product_id), p_qty: cOrder.quantity, p_size: newTarget.size, p_color: newTarget.color })
        return res.status(500).json({ error: cErr.message })
      }
      await releaseOrderStock(supabaseAdmin, [cOrder])
      logActivity(regularUser.id, regularUser.email, 'free', 'user.order.size_changed', cid, null, { newSize: trimmedSize })
      return res.status(200).json({ ok: true })
    }

    const { orderId, groupId, status } = req.body
    if (!status || (!orderId && !groupId)) return res.status(400).json({ error: 'Missing orderId or groupId and status' })
    if (!VALID_STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' })

    // Buyers (anyone acting on their own purchase) can only cancel pending orders.
    const ownPurchase = async () => {
      if (!regularUser) return false
      const q = groupId
        ? supabaseAdmin.from('orders').select('user_id').eq('group_id', groupId)
        : supabaseAdmin.from('orders').select('user_id').eq('id', orderId)
      const { data: rows } = await q
      return !!rows?.length && rows.every(r => r.user_id === regularUser.id)
    }
    const isSellerOfIt = async () => {
      if (!caller) return false
      if (isAdmin) return true
      const q = groupId
        ? supabaseAdmin.from('orders').select('owner_id').eq('group_id', groupId)
        : supabaseAdmin.from('orders').select('owner_id').eq('id', orderId)
      const { data: rows } = await q
      return !!rows?.length && rows.every(r => r.owner_id === caller.user.id)
    }
    if (!(await isSellerOfIt()) && await ownPurchase()) {
      if (status !== 'cancelled') return res.status(403).json({ error: 'Forbidden' })

      if (groupId) {
        const { data: groupOrders } = await supabaseAdmin.from('orders')
          .select('id, user_id, status, product_id, size, color, quantity').eq('group_id', groupId)
        if (!groupOrders?.length) return res.status(404).json({ error: 'Group not found' })
        if (!groupOrders.every(o => o.user_id === regularUser.id))
          return res.status(403).json({ error: 'Forbidden' })
        if (!groupOrders.every(o => o.status === 'pending'))
          return res.status(400).json({ error: 'Only pending orders can be cancelled' })
        // Only rows this request actually moved to cancelled give stock back.
        const { data: cancelled, error } = await supabaseAdmin.from('orders')
          .update({ status: 'cancelled', updated_at: new Date().toISOString() })
          .eq('group_id', groupId).eq('status', 'pending')
          .select('product_id, size, color, quantity')
        if (error) return res.status(500).json({ error: error.message })
        await releaseOrderStock(supabaseAdmin, cancelled || [])
        logActivity(regularUser.id, regularUser.email, 'free', 'user.order.cancelled', groupId, null, { group: true })
        return res.status(200).json({ ok: true })
      }
      const { data: order } = await supabaseAdmin.from('orders')
        .select('user_id, status').eq('id', orderId).single()
      if (!order || order.user_id !== regularUser.id) return res.status(403).json({ error: 'Forbidden' })
      if (order.status !== 'pending') return res.status(400).json({ error: 'Only pending orders can be cancelled' })
      const { data: cancelled, error } = await supabaseAdmin.from('orders')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', orderId).eq('status', 'pending')
        .select('product_id, size, color, quantity')
      if (error) return res.status(500).json({ error: error.message })
      await releaseOrderStock(supabaseAdmin, cancelled || [])
      logActivity(regularUser.id, regularUser.email, 'free', 'user.order.cancelled', orderId, null, {})
      return res.status(200).json({ ok: true })
    }

    // Portal users (admin/master/business) acting as the seller
    if (!caller) return res.status(403).json({ error: 'Forbidden' })
    if (groupId) {
      const { data: groupOrders } = await supabaseAdmin.from('orders')
        .select('id, owner_id, status, buyer_email, product_name, size, color, quantity, total_price, delivery_fee')
        .eq('group_id', groupId)
      if (!groupOrders?.length) return res.status(404).json({ error: 'Group not found' })
      if (!isAdmin && !groupOrders.every(o => o.owner_id === caller.user.id))
        return res.status(403).json({ error: 'Forbidden' })
      const fromStatus = groupOrders[0].status
      if (!groupOrders.every(o => o.status === fromStatus) || !canMoveStatus(fromStatus, status)) {
        return res.status(400).json({ error: `An order that is ${fromStatus} can't be marked ${status}` })
      }
      // Stock goes back only when an order that was still holding it
      // (pending or confirmed) is cancelled.
      const holding = ['pending', 'confirmed']
      const { data: moved, error } = await supabaseAdmin.from('orders')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('group_id', groupId).eq('status', fromStatus)
        .select('product_id, size, color, quantity')
      if (error) return res.status(500).json({ error: error.message })
      if (status === 'cancelled' && holding.includes(fromStatus)) await releaseOrderStock(supabaseAdmin, moved || [])
      logActivity(caller.user.id, caller.user.email, caller.plan,
        isAdmin ? 'admin.order.status_changed' : 'business.order.status_changed',
        groupId, null, { status, group: true })
      const tmpl = STATUS_EMAIL[status]
      const first = groupOrders[0]
      if (tmpl && first?.buyer_email) {
        const itemRows = groupOrders.map(o => {
          const meta = [o.size, o.color].filter(Boolean).join(' · ')
          return `<tr><td style="padding:6px 0">${esc(o.product_name)}${meta ? `<br><span style="font-size:11px;color:#888">${esc(meta)}</span>` : ''}</td><td style="padding:6px 0;text-align:right">×${o.quantity}</td><td style="padding:6px 0 6px 16px;text-align:right">S$${parseFloat(o.total_price).toFixed(2)}</td></tr>`
        }).join('')
        const delivery = parseFloat(first.delivery_fee || 0)
        const grandTotal = groupOrders.reduce((s, o) => s + parseFloat(o.total_price), 0) + delivery
        const appUrl = process.env.VITE_APP_URL || 'https://surefit.co'
        const fitNudge = status === 'delivered'
          ? `<div style="margin-top:16px;padding:14px;background:#f9f7f4;border:1px solid #e8e3d8;text-align:center"><p style="margin:0 0 10px;font-size:13px;color:#555">How did everything fit? Your feedback helps other shoppers.</p><a href="${appUrl}/orders" style="display:inline-block;padding:7px 18px;background:#1a1815;color:#fff;text-decoration:none;font-size:12px;font-family:sans-serif;letter-spacing:0.04em">Rate your fit →</a></div>`
          : ''
        await sendEmail(
          first.buyer_email, tmpl.subject,
          `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
            <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">${tmpl.headline}</h2>
            <p style="color:#666;margin-bottom:20px">${tmpl.line}</p>
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px"><tbody>${itemRows}</tbody>
              <tfoot><tr><td colspan="2" style="padding:8px 0;border-top:1px solid #eee">Total</td><td style="padding:8px 0 8px 16px;text-align:right;font-weight:600;border-top:1px solid #eee">S$${grandTotal.toFixed(2)}</td></tr></tfoot>
            </table>${fitNudge}
          </div>`,
          `${tmpl.headline}\n\n${tmpl.line}\n\n${groupOrders.map(o => `${o.product_name}${o.size ? ` (${o.size})` : ''} ×${o.quantity} — S$${parseFloat(o.total_price).toFixed(2)}`).join('\n')}\n\nTotal: S$${grandTotal.toFixed(2)}${status === 'delivered' ? `\n\nHow did everything fit? Rate your fit at ${appUrl}/orders` : ''}`
        )
      }
      return res.status(200).json({ ok: true })
    }

    const { data: order } = await supabaseAdmin.from('orders')
      .select('owner_id, status, buyer_email, product_name, size, quantity, total_price')
      .eq('id', orderId).single()
    if (!order) return res.status(404).json({ error: 'Order not found' })
    if (!isAdmin && order.owner_id !== caller.user.id) return res.status(403).json({ error: 'Forbidden' })
    if (!canMoveStatus(order.status, status)) {
      return res.status(400).json({ error: `An order that is ${order.status} can't be marked ${status}` })
    }
    const { data: moved, error } = await supabaseAdmin.from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId).eq('status', order.status)
      .select('product_id, size, color, quantity')
    if (error) return res.status(500).json({ error: error.message })
    if (status === 'cancelled') await releaseOrderStock(supabaseAdmin, moved || [])
    logActivity(caller.user.id, caller.user.email, caller.plan,
      isAdmin ? 'admin.order.status_changed' : 'business.order.status_changed',
      orderId, order?.product_name, { status })
    const tmpl = STATUS_EMAIL[status]
    if (tmpl && order?.buyer_email) {
      const sizeLabel = order.size ? ` (${order.size})` : ''
      const priceLabel = `S$${parseFloat(order.total_price).toFixed(2)}`
      const appUrl = process.env.VITE_APP_URL || 'https://surefit.co'
      const fitNudge = status === 'delivered'
        ? `<div style="margin-top:16px;padding:14px;background:#f9f7f4;border:1px solid #e8e3d8;text-align:center"><p style="margin:0 0 10px;font-size:13px;color:#555">How did everything fit? Your feedback helps other shoppers.</p><a href="${appUrl}/orders" style="display:inline-block;padding:7px 18px;background:#1a1815;color:#fff;text-decoration:none;font-size:12px;font-family:sans-serif;letter-spacing:0.04em">Rate your fit →</a></div>`
        : ''
      await sendEmail(order.buyer_email, tmpl.subject,
        `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;color:#1a1a1a">
          <h2 style="font-weight:300;font-size:24px;margin-bottom:8px">${tmpl.headline}</h2>
          <p style="color:#666;margin-bottom:24px">${tmpl.line}</p>
          <div style="padding:16px;background:#f9f9f9;margin-bottom:16px;font-size:14px;line-height:1.6">
            <strong>${esc(order.product_name)}</strong>${esc(sizeLabel)}<br/>
            <span style="color:#666">Qty: ${order.quantity} &nbsp;·&nbsp; Total: ${priceLabel}</span>
          </div>${fitNudge}
        </div>`,
        `${tmpl.headline}\n\n${tmpl.line}\n\n${order.product_name}${sizeLabel} ×${order.quantity} — ${priceLabel}${status === 'delivered' ? `\n\nHow did everything fit? Rate your fit at ${appUrl}/orders` : ''}`
      )
    }
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'Method not allowed' })
}
