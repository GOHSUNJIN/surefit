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

export default function OrdersPage({ user }) {
  usePageTitle('Orders')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('active')
  const [search, setSearch] = useState('')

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
                </div>
                <div className="order-row__right">
                  <div className="order-row__price">S${Number(order.total_price).toFixed(2)}</div>
                  <div className="order-row__status" style={{ color: status.color }}>{status.label}</div>
                  <div className="order-row__date">
                    {new Date(order.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
