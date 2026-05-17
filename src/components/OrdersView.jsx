import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase.js'

const STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

const STATUS_PRIORITY = { pending: 0, confirmed: 1, shipped: 2, delivered: 3, cancelled: 4 }

const STATUS_NEXT = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['shipped',   'cancelled'],
  shipped:   ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

const STATUS_PREV = {
  confirmed: 'pending',
  shipped:   'confirmed',
  delivered: 'shipped',
  cancelled: 'pending',
}

const STATUS_STYLE = {
  pending:   { bg: '#fffbe6', color: '#a16207', border: '#fde68a' },
  confirmed: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  shipped:   { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
  delivered: { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  cancelled: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
}

const ACTION_LABEL = {
  confirmed: 'Confirm', shipped: 'Ship', delivered: 'Deliver', cancelled: 'Cancel',
}

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em',
      textTransform: 'uppercase', padding: '3px 8px',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      display: 'inline-block', whiteSpace: 'nowrap', flexShrink: 0,
    }}>{status}</span>
  )
}

/* ── Receipt modal (admin view — same visual as buyer receipt + buyer info) ── */
export function AdminReceiptModal({ group, profile, profileLoading, onClose }) {
  const { groupId, orders, delivery_fee, created_at, status, buyerEmail } = group
  const ref     = (groupId || '').slice(-8).toUpperCase()
  const fullRef = (groupId || '').replace(/-/g, '').toUpperCase()
  const date    = new Date(created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })
  const time    = new Date(created_at).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })
  const sStyle  = STATUS_STYLE[status] || STATUS_STYLE.pending

  const merchandiseTotal = orders.reduce((s, o) => s + Number(o.total_price), 0)
  const totalDiscount    = orders.reduce((s, o) => s + Number(o.line_discount || 0), 0)
  const grandTotal       = merchandiseTotal + delivery_fee
  const itemCount        = orders.reduce((s, o) => s + Number(o.quantity || 1), 0)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const handlePrint = () => {
    const itemRowsHtml = orders.map(o => `
      <div class="item">
        <div class="item-img">${o.product_image_url ? `<img src="${o.product_image_url}" alt="">` : ''}</div>
        <div class="item-info">
          ${o.product_brand ? `<div class="item-brand">${o.product_brand}</div>` : ''}
          <div class="item-name">${o.product_name}</div>
          <div class="item-attrs">
            ${o.size ? `<span class="attr">Size ${o.size}</span>` : ''}
            ${o.color ? `<span class="attr" style="display:inline-flex;align-items:center;gap:4px"><span style="width:8px;height:8px;border-radius:50%;background:${o.color};border:1px solid #e8e3d8;flex-shrink:0"></span>${o.color}</span>` : ''}
            ${o.quantity > 1 ? `<span class="attr">Qty ${o.quantity}</span>` : ''}
          </div>
        </div>
        <div class="item-price">S$${Number(o.total_price).toFixed(2)}</div>
      </div>`).join('')
    const w = window.open('', '_blank')
    w.document.write(`<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><title>Receipt · SureFit #${ref}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#f2efe8;min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:48px 16px 80px}
  .card{background:#fff;width:460px;max-width:100%;box-shadow:0 8px 40px rgba(0,0,0,0.12)}
  .hd{padding:32px 32px 24px;border-bottom:1px solid #e8e3d8}
  .hd-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .brand{font-size:22px;font-weight:500;letter-spacing:-0.02em;color:#1a1815}
  .status-chip{padding:4px 12px;border:1px solid currentColor;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;font-family:monospace}
  .hd-meta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
  .meta-lbl{font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:#b0a89e;font-family:monospace;margin-bottom:2px}
  .meta-val{font-size:12px;color:#1a1815}
  .items{border-bottom:1px solid #e8e3d8}
  .item{display:flex;gap:12px;padding:14px 32px;border-bottom:1px solid #f0ece4}
  .item:last-child{border-bottom:none}
  .item-img{width:44px;height:54px;background:#f0ede8;flex-shrink:0;overflow:hidden}
  .item-img img{width:100%;height:100%;object-fit:cover;display:block}
  .item-info{flex:1}
  .item-brand{font-size:9px;letter-spacing:0.1em;text-transform:uppercase;color:#9a9088;font-family:monospace;margin-bottom:2px}
  .item-name{font-size:13px;font-weight:500;color:#1a1815;margin-bottom:5px}
  .item-attrs{display:flex;gap:4px;flex-wrap:wrap}
  .attr{font-size:9px;font-family:monospace;padding:2px 6px;border:1px solid #e8e3d8;color:#6a6358}
  .item-price{font-size:12px;font-weight:500;color:#1a1815;flex-shrink:0;padding-top:2px}
  .pricing{padding:18px 32px 4px;border-bottom:1px solid #e8e3d8}
  .pr{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f0ece4;font-size:12px;color:#5a5550}
  .pr-val{color:#1a1815}
  .pr-total{display:flex;justify-content:space-between;align-items:baseline;padding:14px 0 4px;border-top:2px solid #1a1815;margin-top:6px}
  .pr-total-lbl{font-size:10px;letter-spacing:0.1em;text-transform:uppercase;font-family:monospace}
  .pr-total-val{font-size:28px;font-weight:200;letter-spacing:-0.03em}
  .pr-gst{font-family:monospace;font-size:9px;color:#b0a89e;padding:8px 0 16px}
  .ft{padding:18px 32px;display:flex;justify-content:space-between;background:#faf9f6;border-top:1px solid #e8e3d8;font-family:monospace;font-size:9px;color:#b0a89e;letter-spacing:0.06em}
  @media print{body{background:#fff;padding:0}.card{box-shadow:none;width:100%}}
</style></head><body>
<div class="card">
  <div class="hd">
    <div class="hd-top"><div class="brand">SureFit</div><div class="status-chip" style="color:${sStyle.color}">${status}</div></div>
    <div class="hd-meta">
      <div><div class="meta-lbl">Ref</div><div class="meta-val">#${ref}</div></div>
      <div><div class="meta-lbl">Date</div><div class="meta-val">${date}</div></div>
      <div><div class="meta-lbl">Items</div><div class="meta-val">${itemCount}</div></div>
    </div>
  </div>
  <div class="items">${itemRowsHtml}</div>
  <div class="pricing">
    ${totalDiscount > 0 ? `<div class="pr"><span>Discount</span><span class="pr-val">−S$${totalDiscount.toFixed(2)}</span></div>` : ''}
    <div class="pr"><span>Merchandise</span><span class="pr-val">S$${merchandiseTotal.toFixed(2)}</span></div>
    <div class="pr"><span>Delivery</span><span class="pr-val">S$${delivery_fee.toFixed(2)}</span></div>
    <div class="pr-total"><span class="pr-total-lbl">Total paid</span><span class="pr-total-val">S$${grandTotal.toFixed(2)}</span></div>
    <div class="pr-gst">Inclusive of 9% GST where applicable</div>
  </div>
  <div class="ft"><span>surefit-nine.vercel.app</span><span>Thank you for your order</span></div>
</div>
<script>window.print();window.close()<\/script>
</body></html>`)
    w.document.close()
  }

  return (
    <div className="receipt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="receipt-card">

        <div className="receipt-card__hd">
          <div className="receipt-card__hd-top">
            <div className="receipt-card__brand">
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="11" cy="11" r="3" fill="currentColor"/>
              </svg>
              SureFit
            </div>
            <button className="receipt-card__x" onClick={onClose} aria-label="Close">×</button>
          </div>
          <div className="receipt-card__status-row">
            <span className="receipt-card__status-chip" style={{ color: sStyle.color, borderColor: sStyle.border }}>
              <span className="receipt-card__status-dot" style={{ background: sStyle.color }} />{status}
            </span>
          </div>
          <div className="receipt-card__meta">
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Ref</span>
              <span className="receipt-card__meta-val receipt-card__meta-val--mono">#{ref}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Date</span>
              <span className="receipt-card__meta-val">{date}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Time</span>
              <span className="receipt-card__meta-val">{time}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Items</span>
              <span className="receipt-card__meta-val">{itemCount}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Order ID</span>
              <span className="receipt-card__meta-val receipt-card__meta-val--mono receipt-card__meta-val--break">{fullRef}</span>
            </div>
          </div>
        </div>

        <div className="receipt-card__items">
          {orders.map(order => (
            <div key={order.id} className="receipt-card__item">
              <div className="receipt-card__item-img">
                {order.product_image_url
                  ? <img src={order.product_image_url} alt={order.product_name} />
                  : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/></svg>
                }
              </div>
              <div className="receipt-card__item-info">
                {order.product_brand && <div className="receipt-card__item-brand">{order.product_brand}</div>}
                <div className="receipt-card__item-name">{order.product_name}</div>
                <div className="receipt-card__item-attrs">
                  {order.size  && <span className="receipt-card__attr">Size {order.size}</span>}
                  {order.color && <span className="receipt-card__attr" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: order.color, border: '1px solid #e8e3d8', flexShrink: 0 }} />{order.color}</span>}
                  {order.quantity > 1 && <span className="receipt-card__attr">Qty {order.quantity}</span>}
                </div>
              </div>
              <div className="receipt-card__item-price">S${Number(order.total_price).toFixed(2)}</div>
            </div>
          ))}
        </div>

        {/* Buyer section — admin only */}
        <div className="om-receipt-buyer">
          <div className="om-receipt-buyer__title">Buyer</div>
          {buyerEmail && (
            <div className="om-receipt-buyer__row">
              <span className="om-receipt-buyer__lbl">Email</span>
              <span className="om-receipt-buyer__val">{buyerEmail}</span>
            </div>
          )}
          {profileLoading ? (
            <div className="om-receipt-buyer__row">
              <span className="om-receipt-buyer__lbl">Profile</span>
              <span className="om-receipt-buyer__val" style={{ opacity: 0.4 }}>Loading…</span>
            </div>
          ) : (
            <>
              {(profile?.display_name || profile?.full_name) && (
                <div className="om-receipt-buyer__row">
                  <span className="om-receipt-buyer__lbl">Name</span>
                  <span className="om-receipt-buyer__val">{profile.display_name || profile.full_name}</span>
                </div>
              )}
              {profile?.phone && (
                <div className="om-receipt-buyer__row">
                  <span className="om-receipt-buyer__lbl">Phone</span>
                  <span className="om-receipt-buyer__val">{profile.phone}</span>
                </div>
              )}
              {profile?.address_line1 && (
                <div className="om-receipt-buyer__row">
                  <span className="om-receipt-buyer__lbl">Address</span>
                  <span className="om-receipt-buyer__val">
                    {profile.address_line1}
                    {profile.address_line2 && <><br />{profile.address_line2}</>}
                    {profile.postal_code && <><br />Singapore {profile.postal_code}</>}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="receipt-card__pricing">
          {totalDiscount > 0 && (
            <div className="receipt-card__price-row receipt-card__price-row--discount">
              <span>Discount applied</span><span>−S${totalDiscount.toFixed(2)}</span>
            </div>
          )}
          <div className="receipt-card__price-row">
            <span>Merchandise</span><span>S${merchandiseTotal.toFixed(2)}</span>
          </div>
          <div className="receipt-card__price-row">
            <span>Delivery</span><span>S${delivery_fee.toFixed(2)}</span>
          </div>
          <div className="receipt-card__total">
            <span>Total paid</span>
            <span>S${grandTotal.toFixed(2)}</span>
          </div>
          <div className="receipt-card__gst">Inclusive of 9% GST where applicable</div>
        </div>

        <div className="receipt-card__ft">
          <div className="receipt-card__ft-left">
            <div className="receipt-card__ft-brand">
              <svg width="13" height="13" viewBox="0 0 22 22" aria-hidden="true">
                <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="11" cy="11" r="3" fill="currentColor"/>
              </svg>
              SureFit
            </div>
            <div className="receipt-card__ft-url">surefit-nine.vercel.app</div>
          </div>
          <div className="receipt-card__ft-actions">
            <button className="receipt-card__print" onClick={handlePrint}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6V2h8v4M4 11H2V6h12v5h-2M4 9h8v5H4z"/></svg>
              Print
            </button>
            <button className="receipt-card__close-btn" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main component ─────────────────────────────────────── */
export default function OrdersView({ plan }) {
  const [orders,        setOrders]        = useState([])
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState(null)
  const [statusFilter,  setStatusFilter]  = useState('all')
  const [updating,      setUpdating]      = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [receiptGroup,  setReceiptGroup]  = useState(null)
  const [profileCache,  setProfileCache]  = useState({})
  const [profileLoading,setProfileLoading]= useState(false)
  const modalRef = useRef(null)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const res  = await fetch('/api/orders', { headers: { Authorization: `Bearer ${session?.access_token}` } })
      const json = await res.json()
      if (!res.ok) { setError(json.error); setLoading(false); return }
      setOrders(json.orders)
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (!selectedOrder) return
    const close = (e) => {
      if (e.key === 'Escape') setSelectedOrder(null)
      else if (!modalRef.current?.contains(e.target)) setSelectedOrder(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('mousedown', close) }
  }, [selectedOrder])

  const fetchProfile = async (userId) => {
    if (!userId || profileCache[userId]) return
    const { data } = await supabase.from('profiles')
      .select('display_name, full_name, phone, address_line1, address_line2, postal_code')
      .eq('user_id', userId).maybeSingle()
    setProfileCache(prev => ({ ...prev, [userId]: data || {} }))
  }

  const openDetail = async (order) => {
    setSelectedOrder(order)
    setProfileLoading(true)
    await fetchProfile(order.user_id)
    setProfileLoading(false)
  }

  const openReceipt = async (order) => {
    const groupOrders = order.order_group_id
      ? orders.filter(o => o.order_group_id === order.order_group_id)
      : [order]
    setReceiptGroup({
      groupId:      order.order_group_id || order.id,
      orders:       groupOrders,
      delivery_fee: Number(order.delivery_fee || 0),
      created_at:   (groupOrders[0] || order).created_at,
      status:       order.status,
      buyerEmail:   order.buyer_email,
      userId:       order.user_id,
    })
    setProfileLoading(true)
    await fetchProfile(order.user_id)
    setProfileLoading(false)
  }

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdating(orderId)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ orderId, status: newStatus }),
    })
    if (res.ok) {
      const upd = { status: newStatus, updated_at: new Date().toISOString() }
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...upd } : o))
      if (selectedOrder?.id === orderId) setSelectedOrder(prev => ({ ...prev, ...upd }))
      if (receiptGroup) setReceiptGroup(prev => prev ? { ...prev, status: newStatus } : prev)
    }
    setUpdating(null)
  }

  const filtered = (statusFilter === 'all' ? orders : orders.filter(o => o.status === statusFilter))
    .slice()
    .sort((a, b) => {
      const pd = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
      return pd !== 0 ? pd : new Date(b.created_at) - new Date(a.created_at)
    })

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading orders…
    </div>
  )

  if (error) return (
    <div style={{ padding: '40px 0', color: '#b91c1c', fontSize: 13 }}>{error}</div>
  )

  const profile = selectedOrder?.user_id ? (profileCache[selectedOrder.user_id] || {}) : {}
  const receiptProfile = receiptGroup?.userId ? (profileCache[receiptGroup.userId] || {}) : {}

  return (
    <>
      {/* ── Filter tabs ── */}
      <div className="om-filters">
        {STATUSES.map(s => {
          const count    = s === 'all' ? orders.length : orders.filter(o => o.status === s).length
          const isActive = statusFilter === s
          const style    = STATUS_STYLE[s]
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={'om-filter-tab' + (isActive ? ' is-active' : '')}
              style={isActive && style ? { color: style.color, borderColor: style.border, background: style.bg } : {}}
            >
              {s}{count > 0 && <span className="om-filter-tab__count">{count}</span>}
            </button>
          )
        })}
      </div>

      {/* ── Empty states ── */}
      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true" style={{ marginBottom: 16, opacity: 0.25 }}>
            <rect x="4" y="12" width="32" height="24" rx="1" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M13 12v-3a7 7 0 0114 0v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="13" y1="21" x2="27" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="13" y1="27" x2="21" y2="27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <div style={{ fontFamily: 'var(--display)', fontSize: 17, fontWeight: 300, color: 'var(--ink)', marginBottom: 6 }}>No orders yet</div>
          <div style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>Orders will appear here when customers complete purchases.</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
          No {statusFilter} orders
        </div>
      ) : (
        <div className="om-list">
          {filtered.map(order => {
            const next = STATUS_NEXT[order.status] || []
            const prev = STATUS_PREV[order.status]
            const dateStr = new Date(order.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
            const sub = [
              order.product_name,
              order.product_brand,
              order.size && `Size ${order.size}`,
              order.color,
              `×${order.quantity ?? 1}`,
            ].filter(Boolean).join(' · ')

            return (
              <div key={order.id} className="om-row">

                {/* Thumbnail */}
                <div className="om-row__thumb">
                  {order.product_image_url
                    ? <img src={order.product_image_url} alt={order.product_name} />
                    : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/></svg>
                  }
                </div>

                {/* Product info */}
                <div className="om-row__info">
                  <div className="om-row__name om-row__name--mono">#{order.id.slice(0, 8).toUpperCase()}</div>
                  {sub && <div className="om-row__sub">{sub}</div>}
                </div>

                {/* Buyer + date */}
                <div className="om-row__buyer-col">
                  <div className="om-row__buyer-email">{order.buyer_email || '—'}</div>
                  <div className="om-row__date">{dateStr}</div>
                </div>

                {/* Price + status */}
                <div className="om-row__right">
                  <span className="om-row__price">
                    {order.total_price != null ? `S$${Number(order.total_price).toFixed(2)}` : '—'}
                  </span>
                  <StatusBadge status={order.status} />
                </div>

                {/* Actions */}
                <div className="om-row__actions">
                  {next.map(s => (
                    <button key={s}
                      className={'om-btn' + (s === 'cancelled' ? ' om-btn--danger' : '')}
                      onClick={() => handleStatusChange(order.id, s)}
                      disabled={updating === order.id}
                    >{ACTION_LABEL[s]}</button>
                  ))}
                  {prev && (
                    <button className="om-btn om-btn--ghost"
                      onClick={() => handleStatusChange(order.id, prev)}
                      disabled={updating === order.id}
                      title={`Revert to ${prev}`}
                    >↩</button>
                  )}
                  <button className="om-btn om-btn--icon" onClick={() => openReceipt(order)} title="View receipt">
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 2h12v12l-2-1.5L10 14l-2-1.5L6 14l-2-1.5L2 14z"/>
                      <line x1="5" y1="6" x2="11" y2="6"/>
                      <line x1="5" y1="9" x2="9" y2="9"/>
                    </svg>
                  </button>
                  <button className="om-btn om-btn--ghost" onClick={() => openDetail(order)} title="Details">···</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Detail modal ── */}
      {selectedOrder && (
        <div className="orders-modal-overlay">
          <div className="orders-modal" ref={modalRef}>
            <div className="orders-modal__head">
              <div>
                <div className="orders-modal__kicker">Order #{selectedOrder.id.slice(0, 8)}</div>
                <div className="orders-modal__title">{selectedOrder.product_name}</div>
              </div>
              <button className="orders-modal__close" onClick={() => setSelectedOrder(null)} aria-label="Close">×</button>
            </div>
            <div className="orders-modal__body">
              <div className="orders-modal__section">
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Status</span>
                  <StatusBadge status={selectedOrder.status} />
                </div>
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Placed</span>
                  <span className="orders-modal__val">
                    {new Date(selectedOrder.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {selectedOrder.updated_at && selectedOrder.updated_at !== selectedOrder.created_at && (
                  <div className="orders-modal__row">
                    <span className="orders-modal__label">Updated</span>
                    <span className="orders-modal__val">
                      {new Date(selectedOrder.updated_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>
              <div className="orders-modal__section">
                <div className="orders-modal__section-title">Product</div>
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Name</span>
                  <span className="orders-modal__val">{selectedOrder.product_name}</span>
                </div>
                {selectedOrder.product_brand && (
                  <div className="orders-modal__row">
                    <span className="orders-modal__label">Brand</span>
                    <span className="orders-modal__val">{selectedOrder.product_brand}</span>
                  </div>
                )}
                {selectedOrder.size && (
                  <div className="orders-modal__row">
                    <span className="orders-modal__label">Size</span>
                    <span className="orders-modal__val">{selectedOrder.size}</span>
                  </div>
                )}
                {selectedOrder.color && (
                  <div className="orders-modal__row">
                    <span className="orders-modal__label">Colour</span>
                    <span className="orders-modal__val">{selectedOrder.color}</span>
                  </div>
                )}
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Qty</span>
                  <span className="orders-modal__val">{selectedOrder.quantity ?? 1}</span>
                </div>
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Total</span>
                  <span className="orders-modal__val orders-modal__val--strong">
                    {selectedOrder.total_price != null ? `S$${Number(selectedOrder.total_price).toFixed(2)}` : '—'}
                  </span>
                </div>
              </div>
              <div className="orders-modal__section">
                <div className="orders-modal__section-title">Buyer</div>
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Email</span>
                  <span className="orders-modal__val">{selectedOrder.buyer_email || '—'}</span>
                </div>
                {profileLoading ? (
                  <div className="orders-modal__row">
                    <span className="orders-modal__label">Profile</span>
                    <span className="orders-modal__val" style={{ opacity: 0.4 }}>Loading…</span>
                  </div>
                ) : (
                  <>
                    {(profile.display_name || profile.full_name) && (
                      <div className="orders-modal__row">
                        <span className="orders-modal__label">Name</span>
                        <span className="orders-modal__val">{profile.display_name || profile.full_name}</span>
                      </div>
                    )}
                    {profile.phone && (
                      <div className="orders-modal__row">
                        <span className="orders-modal__label">Phone</span>
                        <span className="orders-modal__val">{profile.phone}</span>
                      </div>
                    )}
                    {profile.address_line1 && (
                      <div className="orders-modal__row">
                        <span className="orders-modal__label">Address</span>
                        <span className="orders-modal__val">
                          {profile.address_line1}
                          {profile.address_line2 && <><br />{profile.address_line2}</>}
                          {profile.postal_code && <><br />Singapore {profile.postal_code}</>}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            {(STATUS_NEXT[selectedOrder.status]?.length > 0 || STATUS_PREV[selectedOrder.status]) && (
              <div className="orders-modal__foot">
                {STATUS_NEXT[selectedOrder.status]?.map(s => (
                  <button key={s}
                    className={'om-btn' + (s === 'cancelled' ? ' om-btn--danger' : '')}
                    onClick={() => handleStatusChange(selectedOrder.id, s)}
                    disabled={updating === selectedOrder.id}
                  >{ACTION_LABEL[s]}</button>
                ))}
                {STATUS_PREV[selectedOrder.status] && (
                  <button className="om-btn om-btn--ghost"
                    onClick={() => handleStatusChange(selectedOrder.id, STATUS_PREV[selectedOrder.status])}
                    disabled={updating === selectedOrder.id}
                  >↩ Revert</button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Receipt modal ── */}
      {receiptGroup && (
        <AdminReceiptModal
          group={receiptGroup}
          profile={receiptProfile}
          profileLoading={profileLoading}
          onClose={() => setReceiptGroup(null)}
        />
      )}
    </>
  )
}
