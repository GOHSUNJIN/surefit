import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'

const STEP_COLORS = {
  pending:   '#f59e0b',
  confirmed: '#2563eb',
  shipped:   '#7c3aed',
  delivered: '#16a34a',
}

const STATUS_LABEL = {
  pending:   { label: 'Pending',   color: STEP_COLORS.pending },
  confirmed: { label: 'Confirmed', color: STEP_COLORS.confirmed },
  shipped:   { label: 'Shipped',   color: STEP_COLORS.shipped },
  delivered: { label: 'Delivered', color: STEP_COLORS.delivered },
  cancelled: { label: 'Cancelled', color: '#dc2626' },
}

const STATUS_COLOR = {
  pending:   STEP_COLORS.pending,
  confirmed: STEP_COLORS.confirmed,
  shipped:   STEP_COLORS.shipped,
  delivered: STEP_COLORS.delivered,
  cancelled: '#dc2626',
}
const STATUS_TEXT = {
  pending: 'Pending', confirmed: 'Confirmed',
  shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
}

function ReceiptModal({ order, onClose }) {
  const ref     = order.id.slice(-8).toUpperCase()
  const fullRef = order.id.slice(-16).toUpperCase()
  const date    = new Date(order.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })
  const time    = new Date(order.created_at).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })
  const sColor  = STATUS_COLOR[order.status] || '#999'
  const sText   = STATUS_TEXT[order.status]  || order.status
  const showSubtotal = order.unit_price && Number(order.unit_price) !== Number(order.total_price)
  const hasDiscount  = order.line_discount > 0

  const handlePrint = () => {
    const w = window.open('', '_blank')
    w.document.write(`<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><title>Receipt · SureFit #${ref}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#f2efe8;min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:48px 16px 80px}
  .card{background:#fff;width:440px;max-width:100%;box-shadow:0 8px 40px rgba(0,0,0,0.12)}
  .hd{padding:32px 32px 24px;border-bottom:1px solid #e8e3d8}
  .hd-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .brand{display:flex;align-items:center;gap:9px;font-size:24px;font-weight:500;letter-spacing:-0.02em;color:#1a1815;font-family:'Helvetica Neue',Arial,sans-serif}
  .status-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border:1px solid currentColor;border-radius:2px;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;font-family:monospace}
  .status-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex-shrink:0}
  .hd-sub{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .hd-ref{font-family:monospace;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#9a9088}
  .hd-date{font-family:monospace;font-size:11px;color:#9a9088}
  .hd-meta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px 16px}
  .meta-item{display:flex;flex-direction:column;gap:3px}
  .meta-lbl{font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:#b0a89e;font-family:monospace}
  .meta-val{font-size:13px;color:#1a1815}
  .meta-val.mono{font-family:monospace;font-size:11px;letter-spacing:0.04em}
  .prod{display:flex;gap:18px;align-items:flex-start;padding:24px 32px;border-bottom:1px solid #e8e3d8}
  .prod-img{width:72px;height:88px;background:#f0ede8;flex-shrink:0;overflow:hidden}
  .prod-img img{width:100%;height:100%;object-fit:cover;display:block}
  .prod-info{flex:1;min-width:0;padding-top:2px}
  .prod-brand{font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:#9a9088;font-family:monospace;margin-bottom:4px}
  .prod-name{font-size:16px;font-weight:500;color:#1a1815;line-height:1.35;margin-bottom:10px}
  .prod-attrs{display:flex;flex-wrap:wrap;gap:6px}
  .attr{font-size:10px;font-family:monospace;letter-spacing:0.06em;padding:3px 8px;border:1px solid #e8e3d8;color:#6a6358}
  .pricing{padding:20px 32px 4px;border-bottom:1px solid #e8e3d8}
  .pr{display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid #f0ece4}
  .pr-lbl{font-size:13px;color:#5a5550}
  .pr-val{font-size:13px;color:#1a1815}
  .pr.disc .pr-lbl,.pr.disc .pr-val{color:#16a34a}
  .pr-total{display:flex;justify-content:space-between;align-items:baseline;padding:16px 0 4px;border-top:2px solid #1a1815;margin-top:8px}
  .pr-total-lbl{font-size:11px;letter-spacing:0.1em;text-transform:uppercase;font-family:monospace;color:#1a1815}
  .pr-total-val{font-size:32px;font-weight:200;letter-spacing:-0.03em;color:#1a1815}
  .pr-gst{font-family:monospace;font-size:9px;letter-spacing:0.08em;text-transform:uppercase;color:#b0a89e;padding:10px 0 20px}
  .ft{padding:20px 32px;display:flex;justify-content:space-between;align-items:center;background:#faf9f6;border-top:1px solid #e8e3d8}
  .ft-brand{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500;letter-spacing:-0.01em;color:#1a1815;font-family:'Helvetica Neue',Arial,sans-serif;margin-bottom:3px}
  .ft-url{font-family:monospace;font-size:9px;letter-spacing:0.06em;color:#b0a89e}
  .ft-right{font-family:monospace;font-size:9px;letter-spacing:0.08em;text-transform:uppercase;color:#b0a89e;text-align:right;line-height:1.6}
  @media print{
    body{background:#fff;padding:0;display:block}
    .card{box-shadow:none;width:100%;max-width:none}
  }
</style></head><body>
<div class="card">
  <div class="hd">
    <div class="hd-top">
      <div class="brand">
        <svg width="22" height="22" viewBox="0 0 22 22" style="flex-shrink:0">
          <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" stroke-width="1.2"/>
          <circle cx="11" cy="11" r="3" fill="currentColor"/>
        </svg>
        SureFit
      </div>
      <div class="status-chip" style="color:${sColor};border-color:${sColor}"><span class="status-dot"></span>${sText}</div>
    </div>
    <div class="hd-sub">
      <span class="hd-ref">Order #${ref}</span>
      <span class="hd-date">${date} · ${time}</span>
    </div>
    <div class="hd-meta">
      <div class="meta-item"><span class="meta-lbl">Ref</span><span class="meta-val mono">#${ref}</span></div>
      <div class="meta-item"><span class="meta-lbl">Date</span><span class="meta-val">${date}</span></div>
      <div class="meta-item"><span class="meta-lbl">Time</span><span class="meta-val">${time}</span></div>
      <div class="meta-item"><span class="meta-lbl">Qty</span><span class="meta-val">${order.quantity || 1}</span></div>
      <div class="meta-item"><span class="meta-lbl">Category</span><span class="meta-val">${order.category || '—'}</span></div>
      <div class="meta-item"><span class="meta-lbl">Order ID</span><span class="meta-val mono">${fullRef}</span></div>
    </div>
  </div>
  <div class="prod">
    <div class="prod-img">${order.product_image_url ? `<img src="${order.product_image_url}" alt="">` : ''}</div>
    <div class="prod-info">
      ${order.product_brand ? `<div class="prod-brand">${order.product_brand}</div>` : ''}
      <div class="prod-name">${order.product_name}</div>
      <div class="prod-attrs">
        ${order.size ? `<span class="attr">Size ${order.size}</span>` : ''}
        ${order.quantity > 1 ? `<span class="attr">Qty ${order.quantity}</span>` : ''}
        ${order.category ? `<span class="attr">${order.category}</span>` : ''}
      </div>
    </div>
  </div>
  <div class="pricing">
    ${showSubtotal ? `<div class="pr"><span class="pr-lbl">Unit price</span><span class="pr-val">S$${Number(order.unit_price).toFixed(2)}</span></div>` : ''}
    ${hasDiscount  ? `<div class="pr disc"><span class="pr-lbl">Discount applied</span><span class="pr-val">−S$${Number(order.line_discount).toFixed(2)}</span></div>` : ''}
    <div class="pr-total">
      <span class="pr-total-lbl">Total paid</span>
      <span class="pr-total-val">S$${Number(order.total_price).toFixed(2)}</span>
    </div>
    <div class="pr-gst">Inclusive of 9% GST where applicable</div>
  </div>
  <div class="ft">
    <div>
      <div class="ft-brand">
        <svg width="13" height="13" viewBox="0 0 22 22" style="flex-shrink:0">
          <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <circle cx="11" cy="11" r="3" fill="currentColor"/>
        </svg>
        SureFit
      </div>
      <div class="ft-url">surefit-nine.vercel.app</div>
    </div>
    <div class="ft-right">Thank you for<br>your order</div>
  </div>
</div>
<script>window.print();window.close()<\/script>
</body></html>`)
    w.document.close()
  }

  return (
    <div className="receipt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="receipt-card">

        {/* Header */}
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
            <span className="receipt-card__status-chip" style={{ color: sColor, borderColor: sColor }}>
              <span className="receipt-card__status-dot" style={{ background: sColor }} />{sText}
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
              <span className="receipt-card__meta-lbl">Qty</span>
              <span className="receipt-card__meta-val">{order.quantity || 1}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Category</span>
              <span className="receipt-card__meta-val">{order.category || '—'}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Order ID</span>
              <span className="receipt-card__meta-val receipt-card__meta-val--mono">{fullRef}</span>
            </div>
          </div>
        </div>

        {/* Product */}
        <div className="receipt-card__product">
          <div className="receipt-card__product-img">
            {order.product_image_url
              ? <img src={order.product_image_url} alt={order.product_name} />
              : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/></svg>
            }
          </div>
          <div className="receipt-card__product-info">
            {order.product_brand && <div className="receipt-card__product-brand">{order.product_brand}</div>}
            <div className="receipt-card__product-name">{order.product_name}</div>
            <div className="receipt-card__product-attrs">
              {order.size     && <span className="receipt-card__attr">Size {order.size}</span>}
              {order.quantity > 1 && <span className="receipt-card__attr">Qty {order.quantity}</span>}
              {order.category && <span className="receipt-card__attr">{order.category}</span>}
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="receipt-card__pricing">
          {showSubtotal && (
            <div className="receipt-card__price-row">
              <span>Unit price</span><span>S${Number(order.unit_price).toFixed(2)}</span>
            </div>
          )}
          {hasDiscount && (
            <div className="receipt-card__price-row receipt-card__price-row--discount">
              <span>Discount applied</span><span>−S${Number(order.line_discount).toFixed(2)}</span>
            </div>
          )}
          <div className="receipt-card__total">
            <span>Total paid</span>
            <span>S${Number(order.total_price).toFixed(2)}</span>
          </div>
          <div className="receipt-card__gst">Inclusive of 9% GST where applicable</div>
        </div>

        {/* Footer */}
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
            <button className="receipt-card__close" onClick={onClose}>Close</button>
          </div>
        </div>

      </div>
    </div>
  )
}

const TIMELINE_STEPS = ['pending', 'confirmed', 'shipped', 'delivered']

function OrderTimeline({ status }) {
  if (status === 'cancelled') return null
  const currentIdx = TIMELINE_STEPS.indexOf(status)
  return (
    <div className="order-timeline">
      {TIMELINE_STEPS.map((s, i) => {
        const isDone = i <= currentIdx
        return (
          <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
            <div
              className={'order-timeline__dot' + (isDone ? ' is-done' : '')}
              style={isDone ? { background: STEP_COLORS[status], borderColor: STEP_COLORS[status] } : undefined}
              title={s.charAt(0).toUpperCase() + s.slice(1)}
            />
            {i < TIMELINE_STEPS.length - 1 && (
              <div
                className={'order-timeline__line' + (i < currentIdx ? ' is-done' : '')}
                style={i < currentIdx ? { background: STEP_COLORS[status] } : undefined}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function OrdersPage({ user }) {
  usePageTitle('Orders')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('active')
  const [search, setSearch] = useState('')
  const [receipt, setReceipt] = useState(null)

  useEffect(() => {
    if (!user) return
    supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(data || [])
        setLoading(false)
      })
  }, [user])

  const active   = useMemo(() => orders.filter(o => o.status !== 'cancelled'), [orders])
  const archived = useMemo(() => orders.filter(o => o.status === 'cancelled'), [orders])

  const filtered = useMemo(() => {
    const base = tab === 'archived' ? archived : active
    if (!search.trim()) return base
    const q = search.toLowerCase()
    return base.filter(o =>
      o.product_name?.toLowerCase().includes(q) ||
      o.product_brand?.toLowerCase().includes(q)
    )
  }, [tab, active, archived, search])

  return (
    <div className="orders-page">
      <div className="orders-page__head">
        <div className="orders-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Orders</span>
        </div>

        <div className="orders-page__hero">
          <div>
            <div className="section__kicker" style={{ marginBottom: 18 }}><span>MY ORDERS</span></div>
            <h1 className="orders-page__title">Your<br/><em>orders.</em></h1>
          </div>
          {!loading && orders.length > 0 && (
            <div className="orders-page__hero-right">
              <div className="orders-page__big-num">{active.length}</div>
              <div className="orders-page__num-label">{active.length === 1 ? 'order' : 'orders'} active</div>
            </div>
          )}
        </div>
      </div>

      {/* Toolbar: tabs + search */}
      {!loading && orders.length > 0 && (
        <div className="orders-page__toolbar">
          <div className="orders-page__tabs">
            <button
              className={'orders-page__tab' + (tab === 'active' ? ' is-active' : '')}
              onClick={() => { setTab('active'); setSearch('') }}
            >
              Active
              {active.length > 0 && <span className="orders-page__tab-count">{active.length}</span>}
            </button>
            <button
              className={'orders-page__tab' + (tab === 'archived' ? ' is-active' : '')}
              onClick={() => { setTab('archived'); setSearch('') }}
            >
              Archived
              {archived.length > 0 && <span className="orders-page__tab-count">{archived.length}</span>}
            </button>
          </div>

          <div className="orders-page__search-wrap">
            <svg width="13" height="13" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="orders-page__search-icon">
              <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input
              className="orders-page__search"
              type="search"
              placeholder="Search orders…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="catalog-page__search-clear" onClick={() => setSearch('')} aria-label="Clear">×</button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="orders-page__loading">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="order-row order-row--skeleton">
              <div className="skeleton-block" style={{ width: 56, height: 56, flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="skeleton-line" style={{ width: '40%' }} />
                <div className="skeleton-line" style={{ width: '25%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="saved-page__empty">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M14 20c0-5.523 4.477-10 10-10s10 4.477 10 10" stroke="var(--hairline)" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M8 20h32l-3.5 22H11.5L8 20z" stroke="var(--hairline)" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
          <div className="saved-page__empty-title">No orders yet</div>
          <div className="saved-page__empty-sub">Items you purchase will appear here.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse catalog <span className="btn__arrow">→</span>
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="saved-page__empty" style={{ paddingTop: 48 }}>
          <div className="saved-page__empty-title">
            {search ? `No results for "${search}"` : tab === 'archived' ? 'No archived orders' : 'No active orders'}
          </div>
          <div className="saved-page__empty-sub">
            {search ? 'Try a different search term.' : tab === 'archived' ? 'Cancelled orders will appear here.' : 'All orders are archived.'}
          </div>
          {search && (
            <button className="btn btn--ghost" onClick={() => setSearch('')}>Clear search</button>
          )}
        </div>
      ) : (
        <div className="orders-page__list">
          {filtered.map(order => {
            const status = STATUS_LABEL[order.status] || STATUS_LABEL.pending
            return (
              <div key={order.id} className={'order-row' + (order.status === 'cancelled' ? ' order-row--archived' : '')}>
                <div className="order-row__img-wrap">
                  {order.product_image_url
                    ? <img src={order.product_image_url} alt={order.product_name} className="order-row__img" />
                    : <div className="order-row__img-placeholder">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="1"/>
                          <path d="M3 9h18M9 21V9"/>
                        </svg>
                      </div>
                  }
                </div>
                <div className="order-row__body">
                  <div className="order-row__name">
                    {order.product_id
                      ? <Link to={`/product/${order.product_id}`} className="order-row__name-link">{order.product_name}</Link>
                      : order.product_name
                    }
                  </div>
                  <div className="order-row__meta">
                    {order.product_brand && <span className="order-row__brand">{order.product_brand}</span>}
                    {order.size && <span className="order-row__detail">Size {order.size}</span>}
                    {order.quantity > 1 && <span className="order-row__detail">×{order.quantity}</span>}
                  </div>
                  <OrderTimeline status={order.status} />
                </div>
                <div className="order-row__right">
                  <div className="order-row__price">S${Number(order.total_price).toFixed(2)}</div>
                  <div className="order-row__status" style={{ color: status.color }}>{status.label}</div>
                  <div className="order-row__date">
                    {new Date(order.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  <button className="order-row__receipt-btn" onClick={() => setReceipt(order)}>Receipt</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {receipt && <ReceiptModal order={receipt} onClose={() => setReceipt(null)} />}
    </div>
  )
}
