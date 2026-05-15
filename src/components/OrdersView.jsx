import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase.js'

const STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

const STATUS_PRIORITY = { pending: 0, confirmed: 1, shipped: 2, delivered: 3, cancelled: 4 }

const STATUS_NEXT = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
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

const STATUS_BAR = {
  pending:   '#fde68a',
  confirmed: '#93c5fd',
  shipped:   '#c4b5fd',
  delivered: '#86efac',
  cancelled: '#fca5a5',
}

const ACTION_LABEL = {
  confirmed: 'Confirm',
  shipped:   'Ship',
  delivered: 'Deliver',
  cancelled: 'Cancel',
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

export default function OrdersView({ plan }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [updating, setUpdating] = useState(null)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [profileCache, setProfileCache] = useState({})
  const [profileLoading, setProfileLoading] = useState(false)
  const modalRef = useRef(null)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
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

  const openDetail = async (order) => {
    setSelectedOrder(order)
    if (order.user_id && !profileCache[order.user_id]) {
      setProfileLoading(true)
      const { data } = await supabase.from('profiles')
        .select('display_name, full_name, phone, address_line1, address_line2, postal_code')
        .eq('user_id', order.user_id)
        .maybeSingle()
      setProfileCache(prev => ({ ...prev, [order.user_id]: data || {} }))
      setProfileLoading(false)
    }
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
      const updatedOrder = { status: newStatus, updated_at: new Date().toISOString() }
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...updatedOrder } : o))
      if (selectedOrder?.id === orderId) setSelectedOrder(prev => ({ ...prev, ...updatedOrder }))
    }
    setUpdating(null)
  }

  const filtered = (statusFilter === 'all' ? orders : orders.filter(o => o.status === statusFilter))
    .slice()
    .sort((a, b) => {
      const pd = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9)
      if (pd !== 0) return pd
      return new Date(b.created_at) - new Date(a.created_at)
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

  return (
    <>
      {/* Filter tabs */}
      <div className="orders-filters">
        {STATUSES.map(s => {
          const count = s === 'all' ? orders.length : orders.filter(o => o.status === s).length
          const isActive = statusFilter === s
          const style = STATUS_STYLE[s]
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={'orders-filter-tab' + (isActive ? ' is-active' : '')}
              style={isActive && style ? { background: style.bg, color: style.color, borderColor: style.border } : {}}
            >
              {s}
              {count > 0 && <span className="orders-filter-tab__count">{count}</span>}
            </button>
          )
        })}
      </div>

      {/* Empty states */}
      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" style={{ marginBottom: 20, opacity: 0.3 }}>
            <rect x="4" y="12" width="32" height="24" rx="1" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M13 12v-3a7 7 0 0114 0v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="13" y1="21" x2="27" y2="21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="13" y1="27" x2="21" y2="27" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <div style={{ fontFamily: 'var(--display)', fontSize: 18, fontWeight: 300, color: 'var(--ink)', marginBottom: 8 }}>No orders yet</div>
          <div style={{ fontSize: 13, color: 'var(--ink-3)' }}>Orders will appear here when customers complete purchases.</div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
          No {statusFilter} orders
        </div>
      ) : (
        <div className="orders-list">
          {filtered.map(order => {
            const nextStatuses = STATUS_NEXT[order.status] || []
            const prevStatus = STATUS_PREV[order.status]
            const dateStr = new Date(order.created_at).toLocaleDateString('en-SG', {
              day: 'numeric', month: 'short', year: 'numeric',
            })
            const details = [
              order.product_brand,
              order.size && `Size ${order.size}`,
              order.color,
              `×${order.quantity ?? 1}`,
            ].filter(Boolean).join(' · ')

            return (
              <div key={order.id} className="orders-card">
                <div className="orders-card__bar" style={{ background: STATUS_BAR[order.status] || '#e5e7eb' }} />
                <div className="orders-card__body">
                  <div className="orders-card__top">
                    <div className="orders-card__product">
                      <div className="orders-card__name">{order.product_name || order.product_id}</div>
                      <div className="orders-card__sub">{details}</div>
                    </div>
                    <div className="orders-card__right-col">
                      <span className="orders-card__price">
                        {order.total_price != null ? `S$${Number(order.total_price).toFixed(2)}` : '—'}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>

                  <div className="orders-card__meta-row">
                    <span className="orders-card__buyer">{order.buyer_email || '—'}</span>
                    <span className="orders-card__meta">
                      {dateStr} · <span style={{ opacity: 0.6 }}>#{order.id.slice(0, 8)}</span>
                    </span>
                  </div>

                  <div className="orders-card__actions">
                    {nextStatuses.map(s => (
                      <button
                        key={s}
                        className={'orders-card__btn' + (s === 'cancelled' ? ' orders-card__btn--danger' : '')}
                        onClick={() => handleStatusChange(order.id, s)}
                        disabled={updating === order.id}
                      >
                        {ACTION_LABEL[s] || s}
                      </button>
                    ))}
                    {prevStatus && (
                      <button
                        className="orders-card__btn orders-card__btn--revert"
                        onClick={() => handleStatusChange(order.id, prevStatus)}
                        disabled={updating === order.id}
                        title={`Revert to ${prevStatus}`}
                      >
                        ← Revert
                      </button>
                    )}
                    <button
                      className="orders-card__btn orders-card__btn--details"
                      onClick={() => openDetail(order)}
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Order detail modal */}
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
              {/* Status + dates */}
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

              {/* Product details */}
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

              {/* Buyer details */}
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
                          {profile.address_line2 && <><br/>{profile.address_line2}</>}
                          {profile.postal_code && <><br/>Singapore {profile.postal_code}</>}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Modal actions */}
            {(STATUS_NEXT[selectedOrder.status]?.length > 0 || STATUS_PREV[selectedOrder.status]) && (
              <div className="orders-modal__foot">
                {STATUS_NEXT[selectedOrder.status]?.map(s => (
                  <button
                    key={s}
                    className={'orders-card__btn' + (s === 'cancelled' ? ' orders-card__btn--danger' : '')}
                    onClick={() => handleStatusChange(selectedOrder.id, s)}
                    disabled={updating === selectedOrder.id}
                  >
                    {ACTION_LABEL[s] || s}
                  </button>
                ))}
                {STATUS_PREV[selectedOrder.status] && (
                  <button
                    className="orders-card__btn orders-card__btn--revert"
                    onClick={() => handleStatusChange(selectedOrder.id, STATUS_PREV[selectedOrder.status])}
                    disabled={updating === selectedOrder.id}
                  >
                    ← Revert
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
