import { useState, useEffect, useRef, useMemo } from 'react'
import { supabase } from '../lib/supabase.js'
import { useScrollLock } from '../lib/useScrollLock.js'

const STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled']

const STATUS_PRIORITY = { pending: 0, confirmed: 1, shipped: 2, delivered: 3, returned: 4, cancelled: 5 }

const STATUS_NEXT = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['shipped',   'cancelled'],
  shipped:   ['delivered', 'cancelled'],
  delivered: ['returned'],
  returned:  [],
  cancelled: [],
}

const STATUS_PREV = {
  confirmed: 'pending',
  shipped:   'confirmed',
  delivered: 'shipped',
  cancelled: 'pending',
  returned:  'delivered',
}

const STATUS_STYLE = {
  // Seoul minimal: orange family for open orders, quiet tones for end states
  pending:   { bg: '#F6E3D6', color: '#A3501F', border: '#F6E3D6' },
  confirmed: { bg: '#F6E3D6', color: '#A3501F', border: '#F6E3D6' },
  shipped:   { bg: '#F6E3D6', color: '#A3501F', border: '#F6E3D6' },
  delivered: { bg: 'var(--surface-2)', color: 'var(--ink)', border: 'var(--surface-2)' },
  returned:  { bg: '#EAE4D8', color: '#5E574D', border: '#EAE4D8' },
  cancelled: { bg: '#F7E6E2', color: '#A23A2A', border: '#F7E6E2' },
}

const ACTION_LABEL = {
  confirmed: 'Confirm', shipped: 'Ship', delivered: 'Deliver', cancelled: 'Cancel', returned: 'Mark Returned',
}

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending
  return (
    <span style={{
      fontSize: 12, fontWeight: 600, padding: '3px 9px',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      display: 'inline-block', whiteSpace: 'nowrap', flexShrink: 0,
    }}>{status ? status[0].toUpperCase() + status.slice(1) : ''}</span>
  )
}

/* ── Receipt modal (admin view. Same visual as buyer receipt + buyer info) ── */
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
<meta charset="UTF-8"><title>Receipt, SureFit #${ref}</title>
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
    <div class="pr-total"><span class="pr-total-lbl">Order Total</span><span class="pr-total-val">S$${grandTotal.toFixed(2)}</span></div>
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

        {/* Buyer section. Admin only */}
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
              <span>Discount Applied</span><span>−S${totalDiscount.toFixed(2)}</span>
            </div>
          )}
          <div className="receipt-card__price-row">
            <span>Merchandise</span><span>S${merchandiseTotal.toFixed(2)}</span>
          </div>
          <div className="receipt-card__price-row">
            <span>Delivery</span><span>S${delivery_fee.toFixed(2)}</span>
          </div>
          <div className="receipt-card__total">
            <span>Order Total</span>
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

const PAGE_SIZE = 15
const ARCHIVEABLE = new Set(['delivered', 'returned', 'cancelled'])

/* ── Main component ─────────────────────────────────────── */
export default function OrdersView({ plan, userId }) {
  const [orders,        setOrders]        = useState([])
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState(null)
  const [statusFilter,  setStatusFilter]  = useState('all')
  const [search,        setSearch]        = useState('')
  const [dateFilter,    setDateFilter]    = useState('all')
  const [showArchived,  setShowArchived]  = useState(false)
  const [archived,      setArchived]      = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`sf_orders_arch_${userId || 'x'}`) || '[]')) } catch { return new Set() }
  })
  const [page,          setPage]          = useState(1)
  const [updating,      setUpdating]      = useState(null)
  const [shipInputId,   setShipInputId]   = useState(null)
  const [shipUrl,       setShipUrl]       = useState('')
  const [selectedGroup, setSelectedGroup] = useState(null)
  const [receiptGroup,  setReceiptGroup]  = useState(null)
  const [contactOrder,  setContactOrder]  = useState(null)
  const [contactMsg,    setContactMsg]    = useState('')
  const [contactSending,setContactSending]= useState(false)
  const [contactSent,   setContactSent]   = useState(new Set())
  const [profileCache,  setProfileCache]  = useState({})
  const [profileLoading,setProfileLoading]= useState(false)
  const [bulkConfirming, setBulkConfirming] = useState(false)
  const modalRef = useRef(null)

  const archiveKey = `sf_orders_arch_${userId || 'x'}`

  const handleArchive = (groupId) => {
    setArchived(prev => {
      const next = new Set([...prev, groupId])
      localStorage.setItem(archiveKey, JSON.stringify([...next]))
      return next
    })
  }

  const handleUnarchive = (groupId) => {
    setArchived(prev => {
      const next = new Set(prev)
      next.delete(groupId)
      localStorage.setItem(archiveKey, JSON.stringify([...next]))
      return next
    })
  }

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const res  = await fetch('/api/orders', { headers: { Authorization: `Bearer ${session?.access_token}` } })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { setError(json.error || 'Could not load orders. Refresh to try again.'); setLoading(false); return }
      setOrders(Array.isArray(json.orders) ? json.orders : [])
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (!selectedGroup) return
    const close = (e) => {
      if (e.key === 'Escape') setSelectedGroup(null)
      else if (!modalRef.current?.contains(e.target)) setSelectedGroup(null)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('mousedown', close) }
  }, [selectedGroup])

  useScrollLock(!!(selectedGroup || receiptGroup))

  const fetchProfile = async (userId) => {
    if (!userId || profileCache[userId]) return
    const { data } = await supabase.from('profiles')
      .select('display_name, full_name, phone, address_line1, address_line2, postal_code')
      .eq('user_id', userId).maybeSingle()
    setProfileCache(prev => ({ ...prev, [userId]: data || {} }))
  }

  // Group individual order rows by group_id
  const groups = useMemo(() => {
    const map = {}
    for (const o of orders) {
      const key = o.group_id || o.id
      if (!map[key]) map[key] = []
      map[key].push(o)
    }
    return Object.values(map).map(grp => ({
      groupId:      grp[0].group_id || grp[0].id,
      orders:       grp,
      status:       grp[0].status,
      buyerEmail:   grp[0].buyer_email,
      userId:       grp[0].user_id,
      created_at:   grp[0].created_at,
      delivery_fee: Number(grp[0].delivery_fee || 0),
      total:        grp.reduce((s, o) => s + Number(o.total_price || 0), 0) + Number(grp[0].delivery_fee || 0),
    }))
  }, [orders])

  const openDetail = async (group) => {
    setSelectedGroup(group)
    setProfileLoading(true)
    await fetchProfile(group.userId)
    setProfileLoading(false)
  }

  const openReceipt = async (group) => {
    setReceiptGroup({
      groupId:      group.groupId,
      orders:       group.orders,
      delivery_fee: group.delivery_fee,
      created_at:   group.created_at,
      status:       group.status,
      buyerEmail:   group.buyerEmail,
      userId:       group.userId,
    })
    setProfileLoading(true)
    await fetchProfile(group.userId)
    setProfileLoading(false)
  }

  const handleStatusChange = async (groupId, newStatus, trackingUrl) => {
    setUpdating(groupId)
    const { data: { session } } = await supabase.auth.getSession()
    const body = { groupId, status: newStatus }
    if (trackingUrl) body.tracking_url = trackingUrl
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(body),
    })
    if (res.ok) {
      const upd = { status: newStatus, updated_at: new Date().toISOString(), ...(trackingUrl ? { tracking_url: trackingUrl } : {}) }
      setOrders(prev => prev.map(o => (o.group_id || o.id) === groupId ? { ...o, ...upd } : o))
      if (selectedGroup?.groupId === groupId) setSelectedGroup(prev => prev ? { ...prev, status: newStatus, orders: prev.orders.map(o => ({ ...o, ...upd })) } : prev)
      if (receiptGroup?.groupId === groupId) setReceiptGroup(prev => prev ? { ...prev, status: newStatus } : prev)
    }
    setUpdating(null)
    setShipInputId(null)
    setShipUrl('')
  }

  const handleBulkConfirm = async () => {
    const pending = groups.filter(g => !archived.has(g.groupId) && g.status === 'pending')
    if (!pending.length) return
    setBulkConfirming(true)
    const { data: { session } } = await supabase.auth.getSession()
    for (const g of pending) {
      await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ groupId: g.groupId, status: 'confirmed' }),
      })
    }
    const upd = { status: 'confirmed', updated_at: new Date().toISOString() }
    setOrders(prev => {
      const pendingIds = new Set(pending.map(g => g.groupId))
      return prev.map(o => pendingIds.has(o.group_id || o.id) ? { ...o, ...upd } : o)
    })
    setBulkConfirming(false)
  }

  const handleContactSeller = async () => {
    if (!contactOrder || !contactMsg.trim()) return
    setContactSending(true)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ type: 'order-message', orderId: contactOrder.id, message: contactMsg.trim() }),
    })
    if (res.ok) {
      setContactSent(prev => new Set([...prev, contactOrder.groupId]))
      setContactOrder(null)
      setContactMsg('')
    }
    setContactSending(false)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return groups
      .filter(g => showArchived ? archived.has(g.groupId) : !archived.has(g.groupId))
      .filter(g => statusFilter === 'all' || g.status === statusFilter)
      .filter(g => {
        if (!q) return true
        return (
          g.groupId.toLowerCase().includes(q) ||
          g.buyerEmail?.toLowerCase().includes(q) ||
          g.orders.some(o => o.product_name?.toLowerCase().includes(q))
        )
      })
      .filter(g => {
        if (dateFilter === 'all') return true
        const days = { '7d': 7, '30d': 30, '90d': 90 }[dateFilter]
        const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - days)
        return new Date(g.created_at) >= cutoff
      })
      .sort((a, b) => {
        const pd = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
        return pd !== 0 ? pd : new Date(b.created_at) - new Date(a.created_at)
      })
  }, [groups, statusFilter, search, dateFilter, showArchived, archived])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const resetPage = () => setPage(1)
  const activeGroups   = groups.filter(g => !archived.has(g.groupId))
  const archivedCount  = archived.size

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading orders…
    </div>
  )

  if (error) return (
    <div style={{ padding: '40px 0', color: '#A23A2A', fontSize: 13 }}>{error}</div>
  )

  const profile = selectedGroup?.userId ? (profileCache[selectedGroup.userId] || {}) : {}
  const receiptProfile = receiptGroup?.userId ? (profileCache[receiptGroup.userId] || {}) : {}

  return (
    <>
      {/* ── Search + filters bar ── */}
      {!showArchived && groups.filter(g => !archived.has(g.groupId) && g.status === 'pending').length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <button
            className="btn btn--solid"
            style={{ fontSize: 11, padding: '7px 16px' }}
            onClick={handleBulkConfirm}
            disabled={bulkConfirming}
            title="Confirm all pending orders at once"
          >
            {bulkConfirming ? 'Confirming…' : `Confirm All Pending (${groups.filter(g => !archived.has(g.groupId) && g.status === 'pending').length})`}
          </button>
        </div>
      )}
      <div className="om-search-bar">
        <div className="om-search-bar__left">
          <div className="om-search-wrap">
            <svg className="om-search-ico" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M10 10l3.5 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            <input
              className="om-search-input"
              type="search"
              placeholder="Search order ID, buyer, or product…"
              value={search}
              onChange={e => { setSearch(e.target.value); resetPage() }}
            />
            {search && <button className="om-search-clear" onClick={() => { setSearch(''); resetPage() }}>×</button>}
          </div>
          <select className="om-date-select" aria-label="Date range" value={dateFilter} onChange={e => { setDateFilter(e.target.value); resetPage() }}>
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
        <button
          className={'om-archive-toggle' + (showArchived ? ' is-active' : '')}
          onClick={() => { setShowArchived(v => !v); setStatusFilter('all'); resetPage() }}
        >
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="1" y="3" width="14" height="3" rx="0.5"/><path d="M2 6v7a1 1 0 001 1h10a1 1 0 001-1V6M6 10h4"/>
          </svg>
          {showArchived ? 'Active Orders' : `Archived${archivedCount > 0 ? ` ${archivedCount}` : ''}`}
        </button>
      </div>

      {/* ── Status filter tabs ── */}
      <div className="om-filters">
        {STATUSES.map(s => {
          const src    = showArchived ? groups.filter(g => archived.has(g.groupId)) : activeGroups
          const count  = s === 'all' ? src.length : src.filter(g => g.status === s).length
          const isActive = statusFilter === s
          const style    = STATUS_STYLE[s]
          return (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); resetPage() }}
              className={'om-filter-tab' + (isActive ? ' is-active' : '')}
              style={isActive && style ? { color: style.color, borderColor: style.border, background: style.bg } : {}}
            >
              {s[0].toUpperCase() + s.slice(1)}{count > 0 && <span className="om-filter-tab__count">{count}</span>}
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
          <div style={{ fontFamily: 'var(--display)', fontSize: 17, fontWeight: 300, color: 'var(--ink)', marginBottom: 6 }}>No Orders Yet</div>
          <div style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>Orders will appear here when customers complete purchases.</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
          {search || dateFilter !== 'all' ? 'No orders match your search' : showArchived ? 'No archived orders' : `No ${statusFilter === 'all' ? '' : statusFilter + ' '}orders`}
        </div>
      ) : (
        <div className="om-list">
          <div className="om-header">
            <div className="om-header__cell" />
            <div className="om-header__cell">Order</div>
            <div className="om-header__cell">Customer</div>
            <div className="om-header__cell">Amount</div>
            <div className="om-header__cell">Actions</div>
          </div>
          {paginated.map(group => {
            const next    = STATUS_NEXT[group.status] || []
            const prev    = STATUS_PREV[group.status]
            const dateStr = new Date(group.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
            const thumbs  = group.orders.slice(0, 3)
            const extra   = group.orders.length - thumbs.length
            const itemSummary = group.orders.map(o => `${o.product_name}${o.size ? ` in ${o.size}` : ''}${o.quantity > 1 ? ` x${o.quantity}` : ''}`).join(', ')

            return (
              <div key={group.groupId} className="om-row">

                {/* Thumbnails */}
                <div className="om-row__thumbs">
                  {thumbs.map((o, i) => (
                    <div key={o.id} className="om-row__thumb" style={{ marginLeft: i > 0 ? -8 : 0, zIndex: thumbs.length - i }}>
                      {o.product_image_url
                        ? <img src={o.product_image_url} alt={o.product_name} />
                        : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/></svg>
                      }
                    </div>
                  ))}
                  {extra > 0 && <div className="om-row__thumb-extra">+{extra}</div>}
                </div>

                {/* Order info */}
                <div className="om-row__info">
                  <div className="om-row__name om-row__name--mono">#{group.groupId.slice(-8).toUpperCase()}</div>
                  <div className="om-row__sub">{group.orders.length} item{group.orders.length !== 1 ? 's' : ''}, {itemSummary}</div>
                </div>

                {/* Buyer + date */}
                <div className="om-row__buyer-col">
                  <div className="om-row__buyer-email">{group.buyerEmail || '–'}</div>
                  <div className="om-row__date">{dateStr}</div>
                </div>

                {/* Price + status */}
                <div className="om-row__right">
                  <span className="om-row__price">S${group.total.toFixed(2)}</span>
                  <StatusBadge status={group.status} />
                </div>

                {/* Actions */}
                <div className="om-row__actions">
                  {shipInputId === group.groupId ? (
                    <div className="om-ship-input">
                      <input
                        className="om-ship-input__field"
                        type="url"
                        placeholder="Tracking URL (optional)"
                        value={shipUrl}
                        onChange={e => setShipUrl(e.target.value)}
                        autoFocus
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleStatusChange(group.groupId, 'shipped', shipUrl || undefined)
                          if (e.key === 'Escape') { setShipInputId(null); setShipUrl('') }
                        }}
                      />
                      <button className="om-btn" onClick={() => handleStatusChange(group.groupId, 'shipped', shipUrl || undefined)} disabled={updating === group.groupId}>Ship</button>
                      <button className="om-btn om-btn--ghost" onClick={() => { setShipInputId(null); setShipUrl('') }}>×</button>
                    </div>
                  ) : (
                    next.map(s => (
                      <button key={s}
                        className={'om-btn' + (s === 'cancelled' ? ' om-btn--danger' : '')}
                        onClick={() => s === 'shipped' ? (setShipInputId(group.groupId), setShipUrl('')) : handleStatusChange(group.groupId, s)}
                        disabled={updating === group.groupId}
                      >{ACTION_LABEL[s]}</button>
                    ))
                  )}
                  {prev && (
                    <button className="om-btn om-btn--ghost"
                      onClick={() => handleStatusChange(group.groupId, prev)}
                      disabled={updating === group.groupId}
                      title={`Move back to ${prev}`}
                    >Undo</button>
                  )}
                  {plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
                    contactSent.has(group.groupId) ? (
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', padding: '4px 8px' }}>Sent</span>
                    ) : (
                      <button className="om-btn om-btn--ghost" onClick={() => setContactOrder({ id: group.orders[0]?.id, groupId: group.groupId, name: group.orders[0]?.product_brand || group.orders[0]?.product_name })} title="Contact seller">
                        Contact Seller
                      </button>
                    )
                  )}
                  <button className="om-btn om-btn--icon" onClick={() => openReceipt(group)} title="View receipt" aria-label="View receipt">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 2h12v12l-2-1.5L10 14l-2-1.5L6 14l-2-1.5L2 14z"/>
                      <line x1="5" y1="6" x2="11" y2="6"/>
                      <line x1="5" y1="9" x2="9" y2="9"/>
                    </svg>
                  </button>
                  {showArchived ? (
                    <button className="om-btn om-btn--ghost" onClick={() => handleUnarchive(group.groupId)} title="Restore">Restore</button>
                  ) : ARCHIVEABLE.has(group.status) ? (
                    <button className="om-btn om-btn--icon om-btn--archive" onClick={() => handleArchive(group.groupId)} title="Archive" aria-label="Archive order">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="1" y="3" width="14" height="3" rx="0.5"/><path d="M2 6v7a1 1 0 001 1h10a1 1 0 001-1V6M6 10h4"/>
                      </svg>
                    </button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="om-pagination">
          <button className="om-page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="om-page-info">{page} / {totalPages}, {filtered.length} orders</span>
          <button className="om-page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}

      {/* ── Detail modal ── */}
      {selectedGroup && (
        <div className="orders-modal-overlay">
          <div className="orders-modal" ref={modalRef}>
            <div className="orders-modal__head">
              <div>
                <div className="orders-modal__kicker">Order #{selectedGroup.groupId.slice(-8).toUpperCase()}</div>
                <div className="orders-modal__title">{selectedGroup.orders.length} item{selectedGroup.orders.length !== 1 ? 's' : ''}</div>
              </div>
              <button className="orders-modal__close" onClick={() => setSelectedGroup(null)} aria-label="Close">×</button>
            </div>
            <div className="orders-modal__body">
              <div className="orders-modal__section">
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Status</span>
                  <StatusBadge status={selectedGroup.status} />
                </div>
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Placed</span>
                  <span className="orders-modal__val">
                    {new Date(selectedGroup.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
              <div className="orders-modal__section">
                <div className="orders-modal__section-title">Items</div>
                {selectedGroup.orders.map(o => (
                  <div key={o.id} className="orders-modal__item">
                    <div className="orders-modal__item-name">{o.product_name}</div>
                    <div className="orders-modal__item-meta">
                      {[o.product_brand, o.size && `Size ${o.size}`, o.color, `×${o.quantity ?? 1}`].filter(Boolean).join(', ')}
                    </div>
                    <div className="orders-modal__item-price">S${Number(o.total_price).toFixed(2)}</div>
                  </div>
                ))}
                <div className="orders-modal__row" style={{ marginTop: 8, borderTop: '1px solid var(--hairline)', paddingTop: 8 }}>
                  <span className="orders-modal__label">Total</span>
                  <span className="orders-modal__val orders-modal__val--strong">S${selectedGroup.total.toFixed(2)}</span>
                </div>
              </div>
              <div className="orders-modal__section">
                <div className="orders-modal__section-title">Buyer</div>
                <div className="orders-modal__row">
                  <span className="orders-modal__label">Email</span>
                  <span className="orders-modal__val">{selectedGroup.buyerEmail || '–'}</span>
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
            {(STATUS_NEXT[selectedGroup.status]?.length > 0 || STATUS_PREV[selectedGroup.status]) && (
              <div className="orders-modal__foot">
                {STATUS_NEXT[selectedGroup.status]?.map(s => (
                  <button key={s}
                    className={'om-btn' + (s === 'cancelled' ? ' om-btn--danger' : '')}
                    onClick={() => handleStatusChange(selectedGroup.groupId, s)}
                    disabled={updating === selectedGroup.groupId}
                  >{ACTION_LABEL[s]}</button>
                ))}
                {STATUS_PREV[selectedGroup.status] && (
                  <button className="om-btn om-btn--ghost"
                    onClick={() => handleStatusChange(selectedGroup.groupId, STATUS_PREV[selectedGroup.status])}
                    disabled={updating === selectedGroup.groupId}
                  >Undo Status</button>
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

      {/* ── Contact seller modal ── */}
      {contactOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => { setContactOrder(null); setContactMsg('') }}>
          <div style={{ background: 'var(--surface)', width: '100%', maxWidth: 420, padding: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 12 }}>Contact Seller</div>
            <p style={{ fontSize: 13, color: 'var(--ink-2)', marginBottom: 16 }}>
              Send a Message to <strong>{contactOrder.name}</strong>. Your email address will be shared with the seller so they can reply.
            </p>
            <textarea
              style={{ width: '100%', boxSizing: 'border-box', border: '1px solid var(--hairline)', padding: '10px', fontSize: 13, fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--ink)', resize: 'none', outline: 'none', lineHeight: 1.6 }}
              rows={5}
              placeholder="Describe your question or issue…"
              value={contactMsg}
              onChange={e => setContactMsg(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
              <button className="btn btn--ghost" style={{ fontSize: 12, padding: '7px 16px' }}
                onClick={() => { setContactOrder(null); setContactMsg('') }}>Cancel</button>
              <button className="btn btn--solid" style={{ fontSize: 12, padding: '7px 16px' }}
                disabled={contactSending || !contactMsg.trim()}
                onClick={handleContactSeller}>
                {contactSending ? 'Sending…' : 'Send message'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
