import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'

const STATUS_LABEL = {
  pending:   { label: 'Pending',   color: 'var(--ink-3)' },
  confirmed: { label: 'Confirmed', color: '#2a7a4a' },
  shipped:   { label: 'Shipped',   color: '#1a3a5c' },
  delivered: { label: 'Delivered', color: '#2a7a4a' },
  cancelled: { label: 'Cancelled', color: 'var(--accent)' },
}

const STATUS_COLOR = {
  pending: 'var(--ink-3)', confirmed: '#2a7a4a',
  shipped: '#1a5c8a', delivered: '#2a7a4a', cancelled: 'var(--accent)',
}
const STATUS_TEXT = {
  pending: 'Pending', confirmed: 'Confirmed',
  shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
}

function ReceiptModal({ order, onClose }) {
  const handlePrint = () => {
    const w = window.open('', '_blank')
    const statusLabel = STATUS_TEXT[order.status] || order.status
    w.document.write(`<!DOCTYPE html><html><head><title>Receipt #${order.id.slice(-8).toUpperCase()}</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:system-ui,sans-serif;background:#f5f3ee;display:flex;justify-content:center;padding:40px 16px}
      .slip{background:#fff;max-width:360px;width:100%;padding:0;box-shadow:0 4px 24px rgba(0,0,0,0.1)}
      .brand{text-align:center;padding:32px 24px 20px;border-bottom:1.5px dashed #e0dbd0}
      .brand-mark{width:32px;height:32px;border:1px solid #d0ccc4;font-size:10px;letter-spacing:0.1em;display:inline-flex;align-items:center;justify-content:center;color:#888;margin-bottom:8px;font-family:monospace}
      .brand-name{font-size:22px;font-weight:300;letter-spacing:-0.02em;color:#1a1815}
      .brand-sub{font-family:monospace;font-size:9px;letter-spacing:0.14em;text-transform:uppercase;color:#9a9088;margin-top:4px}
      .section{padding:16px 24px;border-bottom:1.5px dashed #e0dbd0}
      .info-row{display:flex;justify-content:space-between;align-items:flex-start}
      .ref{font-family:monospace;font-size:13px;letter-spacing:0.05em;color:#1a1815;font-weight:500}
      .date{font-family:monospace;font-size:10px;color:#9a9088;margin-top:3px}
      .status{display:flex;align-items:center;gap:5px;font-family:monospace;font-size:9px;letter-spacing:0.08em;text-transform:uppercase}
      .dot{width:6px;height:6px;border-radius:50%}
      .product{display:flex;gap:12px;align-items:center}
      .img{width:52px;height:64px;background:#f0ede8;overflow:hidden;flex-shrink:0}
      .img img{width:100%;height:100%;object-fit:cover}
      .pname{font-size:13px;font-weight:500;color:#1a1815;margin-bottom:4px}
      .pmeta{font-family:monospace;font-size:10px;color:#9a9088}
      .price-row{display:flex;justify-content:space-between;font-size:13px;color:#5a5550;margin-bottom:8px}
      .discount{color:#2a7a4a}
      .total-row{display:flex;justify-content:space-between;align-items:baseline;padding-top:12px;border-top:1px solid #e0dbd0;margin-top:4px}
      .total-lbl{font-size:13px;color:#1a1815;font-weight:500}
      .total-val{font-size:22px;font-weight:300;letter-spacing:-0.02em;color:#1a1815}
      .foot{text-align:center;padding:20px 24px;font-family:monospace;font-size:9px;letter-spacing:0.1em;text-transform:uppercase;color:#b0a89e}
      @media print{body{background:none;padding:0}.slip{box-shadow:none;max-width:100%}}
    </style></head><body>
    <div class="slip">
      <div class="brand">
        <div class="brand-mark">SF</div>
        <div class="brand-name">SureFit</div>
        <div class="brand-sub">Order Receipt</div>
      </div>
      <div class="section">
        <div class="info-row">
          <div><div class="ref">#${order.id.slice(-8).toUpperCase()}</div><div class="date">${new Date(order.created_at).toLocaleDateString('en-SG',{day:'numeric',month:'long',year:'numeric'})}</div></div>
          <div class="status"><span class="dot" style="background:${order.status==='cancelled'?'#c0392b':order.status==='pending'?'#999':'#2a7a4a'}"></span>${statusLabel}</div>
        </div>
      </div>
      <div class="section">
        <div class="product">
          ${order.product_image_url?`<div class="img"><img src="${order.product_image_url}"/></div>`:'<div class="img"></div>'}
          <div><div class="pname">${order.product_name}</div><div class="pmeta">${[order.product_brand,order.size?`Size ${order.size}`:null,order.quantity>1?`×${order.quantity}`:null].filter(Boolean).join(' · ')}</div></div>
        </div>
      </div>
      <div class="section">
        ${order.unit_price&&Number(order.unit_price)!==Number(order.total_price)?`<div class="price-row"><span>Subtotal</span><span>S$${Number(order.unit_price).toFixed(2)}</span></div>`:''}
        ${order.line_discount>0?`<div class="price-row discount"><span>Discount</span><span>−S$${Number(order.line_discount).toFixed(2)}</span></div>`:''}
        <div class="total-row"><span class="total-lbl">Total</span><span class="total-val">S$${Number(order.total_price).toFixed(2)}</span></div>
      </div>
      <div class="foot">surefit-nine.vercel.app</div>
    </div>
    <script>window.print();window.close()<\/script></body></html>`)
    w.document.close()
  }

  const meta = [
    order.product_brand,
    order.size ? `Size ${order.size}` : null,
    order.quantity > 1 ? `×${order.quantity}` : null,
  ].filter(Boolean).join(' · ')

  const showSubtotal = order.unit_price && Number(order.unit_price) !== Number(order.total_price)

  return (
    <div className="receipt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="receipt-slip">

        {/* Brand header */}
        <div className="receipt-slip__brand">
          <div className="receipt-slip__brand-mark">SF</div>
          <div className="receipt-slip__brand-name">SureFit</div>
          <div className="receipt-slip__brand-sub">Order Receipt</div>
          <button className="receipt-slip__x" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="receipt-slip__dash" />

        {/* Order info */}
        <div className="receipt-slip__info">
          <div>
            <div className="receipt-slip__ref">#{order.id.slice(-8).toUpperCase()}</div>
            <div className="receipt-slip__date">
              {new Date(order.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <div className="receipt-slip__status" style={{ color: STATUS_COLOR[order.status] }}>
            <span className="receipt-slip__status-dot" style={{ background: STATUS_COLOR[order.status] }} />
            {STATUS_TEXT[order.status] || order.status}
          </div>
        </div>

        <div className="receipt-slip__dash" />

        {/* Product */}
        <div className="receipt-slip__product">
          <div className="receipt-slip__product-img">
            {order.product_image_url
              ? <img src={order.product_image_url} alt={order.product_name} />
              : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/></svg>
            }
          </div>
          <div className="receipt-slip__product-info">
            <div className="receipt-slip__product-name">{order.product_name}</div>
            {meta && <div className="receipt-slip__product-meta">{meta}</div>}
          </div>
        </div>

        <div className="receipt-slip__dash" />

        {/* Pricing */}
        <div className="receipt-slip__pricing">
          {showSubtotal && (
            <div className="receipt-slip__price-row">
              <span>Subtotal</span><span>S${Number(order.unit_price).toFixed(2)}</span>
            </div>
          )}
          {order.line_discount > 0 && (
            <div className="receipt-slip__price-row receipt-slip__price-row--discount">
              <span>Discount</span><span>−S${Number(order.line_discount).toFixed(2)}</span>
            </div>
          )}
          <div className="receipt-slip__total">
            <span>Total</span>
            <span>S${Number(order.total_price).toFixed(2)}</span>
          </div>
        </div>

        <div className="receipt-slip__dash" />

        {/* Footer */}
        <div className="receipt-slip__foot">
          <div className="receipt-slip__foot-url">surefit-nine.vercel.app</div>
          <div className="receipt-slip__foot-actions">
            <button className="receipt-slip__print" onClick={handlePrint}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 6V2h8v4M4 11H2V6h12v5h-2M4 9h8v5H4z"/>
              </svg>
              Print
            </button>
            <button className="receipt-slip__close" onClick={onClose}>Close</button>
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
      {TIMELINE_STEPS.map((s, i) => (
        <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
          <div className={'order-timeline__dot' + (i <= currentIdx ? ' is-done' : '')} title={s.charAt(0).toUpperCase() + s.slice(1)} />
          {i < TIMELINE_STEPS.length - 1 && (
            <div className={'order-timeline__line' + (i < currentIdx ? ' is-done' : '')} />
          )}
        </div>
      ))}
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
