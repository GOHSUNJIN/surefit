import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

const STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled']

const STATUS_NEXT = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped:   ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

const STATUS_STYLE = {
  pending:   { bg: '#fffbe6', color: '#a16207', border: '#fde68a' },
  confirmed: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  shipped:   { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
  delivered: { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  cancelled: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
}

function StatusBadge({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.pending
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em',
      textTransform: 'uppercase', padding: '3px 8px',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      display: 'inline-block', whiteSpace: 'nowrap',
    }}>{status}</span>
  )
}

export default function OrdersView({ plan }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [updating, setUpdating] = useState(null)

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

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdating(orderId)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ orderId, status: newStatus }),
    })
    if (res.ok) {
      setOrders(prev => prev.map(o => o.id === orderId
        ? { ...o, status: newStatus, updated_at: new Date().toISOString() }
        : o
      ))
    }
    setUpdating(null)
  }

  const filtered = statusFilter === 'all' ? orders : orders.filter(o => o.status === statusFilter)

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading orders…
    </div>
  )

  if (error) return (
    <div style={{ padding: '40px 0', color: 'red', fontSize: 13 }}>{error}</div>
  )

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 24 }}>
        {STATUSES.map(s => {
          const sc = STATUS_STYLE[s]
          const isActive = statusFilter === s
          const count = s === 'all' ? orders.length : orders.filter(o => o.status === s).length
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              style={{
                fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
                padding: '4px 10px', border: '1px solid', cursor: 'pointer', transition: 'all 120ms',
                borderColor: isActive && sc ? sc.border : (isActive ? 'var(--ink)' : 'var(--hairline)'),
                background: isActive ? (sc?.bg || 'var(--ink)') : 'transparent',
                color: isActive ? (sc?.color || 'var(--surface)') : 'var(--ink-3)',
              }}
            >
              {s}{count > 0 ? ` (${count})` : ''}
            </button>
          )
        })}
      </div>

      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{ marginBottom: 24 }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <rect x="4" y="12" width="32" height="24" rx="1" stroke="var(--hairline)" strokeWidth="1.5"/>
              <path d="M13 12v-3a7 7 0 0114 0v3" stroke="var(--hairline)" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="13" y1="21" x2="27" y2="21" stroke="var(--hairline)" strokeWidth="1.5" strokeLinecap="round"/>
              <line x1="13" y1="27" x2="21" y2="27" stroke="var(--hairline)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="catalog-page__empty-title">No orders yet</div>
          <div className="catalog-page__empty-sub">
            Orders will appear here when customers complete purchases.
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
          No {statusFilter} orders.
        </div>
      ) : (
        <div className="biz-table-wrap">
          <table className="biz-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Product</th>
                <th>Buyer</th>
                <th>Details</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Date</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(order => {
                const nextStatuses = STATUS_NEXT[order.status] || []
                const dateStr = new Date(order.created_at).toLocaleDateString('en-SG', {
                  day: 'numeric', month: 'short', year: 'numeric',
                })
                return (
                  <tr key={order.id}>
                    <td>
                      <code style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>
                        {order.id.slice(0, 8)}…
                      </code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: 13 }}>{order.product_name || order.product_id}</div>
                      {order.product_brand && (
                        <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>{order.product_brand}</div>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                      {order.buyer_email || <span style={{ color: 'var(--ink-3)' }}>—</span>}
                    </td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>
                      {[order.size, order.color].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 12, textAlign: 'center' }}>
                      {order.quantity ?? 1}
                    </td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>
                      {order.total_price != null ? `S$${Number(order.total_price).toFixed(2)}` : '—'}
                    </td>
                    <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>
                      {dateStr}
                    </td>
                    <td><StatusBadge status={order.status} /></td>
                    <td>
                      {nextStatuses.length > 0 ? (
                        <select
                          className="biz-form__input"
                          value=""
                          onChange={e => { if (e.target.value) handleStatusChange(order.id, e.target.value) }}
                          disabled={updating === order.id}
                          style={{ fontSize: 11, padding: '4px 8px', minWidth: 108 }}
                        >
                          <option value="">Update…</option>
                          {nextStatuses.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
