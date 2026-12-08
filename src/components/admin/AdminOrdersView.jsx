import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { AdminReceiptModal } from '../OrdersView.jsx'

/* ── BizStatsModal ──────────────────────────────────────── */
const STATUS_COLORS = {
  pending:   { color: '#a16207',  bg: '#fffbe6', border: '#fde68a' },
  confirmed: { color: '#1d4ed8',  bg: '#eff6ff', border: '#bfdbfe' },
  shipped:   { color: '#6d28d9',  bg: '#f5f3ff', border: '#ddd6fe' },
  delivered: { color: 'var(--ink)',  bg: 'var(--surface-2)', border: 'var(--line)' },
  cancelled: { color: '#A23A2A',  bg: '#fef2f2', border: '#fecaca' },
  returned:  { color: '#6b7280',  bg: '#f9fafb', border: '#e5e7eb' },
}

function BizStatsModal({ ownerId, name, orders, onClose }) {
  const [products, setProducts] = useState([])
  const [loadingProds, setLoadingProds] = useState(true)
  const [joinedAt, setJoinedAt] = useState(null)

  useEffect(() => {
    setLoadingProds(true)
    Promise.all([
      supabase.from('products')
        .select('id, name, view_count, published, category')
        .eq('owner_id', ownerId)
        .order('view_count', { ascending: false })
        .limit(8),
      supabase.from('subscriptions')
        .select('created_at')
        .eq('user_id', ownerId)
        .single(),
    ]).then(([{ data: prods }, { data: sub }]) => {
      setProducts(prods || [])
      setJoinedAt(sub?.created_at || null)
      setLoadingProds(false)
    })
  }, [ownerId])

  const bizOrders = orders.filter(o => o.owner_id === ownerId)
  const revenue = bizOrders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + parseFloat(o.total_price) || 0, 0)
  const statusCounts = {}
  bizOrders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1 })
  const totalProducts = products.length
  const publishedCount = products.filter(p => p.published !== false).length
  const totalViews = products.reduce((s, p) => s + (p.view_count || 0), 0)

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={onClose}
    >
      <div
        style={{ background: 'var(--surface)', borderRadius: 8, width: '100%', maxWidth: 520, maxHeight: '85vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '20px 24px 16px', borderBottom: '1px solid var(--hairline)' }}>
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 4 }}>Business Profile</div>
            <div style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 22 }}>{name}</div>
            {joinedAt && (
              <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', marginTop: 4 }}>
                Member since {new Date(joinedAt).toLocaleDateString('en-SG', { month: 'long', year: 'numeric' })}
              </div>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 4, fontSize: 18, lineHeight: 1 }}>×</button>
        </div>

        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* Order KPIs */}
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 12 }}>Orders</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
              {[
                { label: 'Revenue', value: `S$${revenue.toFixed(0)}` },
                { label: 'Total Orders', value: bizOrders.length },
                { label: 'Pending', value: statusCounts.pending || 0 },
              ].map(({ label, value }) => (
                <div key={label} style={{ border: '1px solid var(--hairline)', borderRadius: 6, padding: '12px 14px' }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
                  <div style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 22 }}>{value}</div>
                </div>
              ))}
            </div>

            {/* Status breakdown */}
            {bizOrders.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {Object.entries(statusCounts).map(([status, count]) => {
                  const s = STATUS_COLORS[status] || STATUS_COLORS.pending
                  return (
                    <span key={status} style={{ fontSize: 11, fontFamily: 'var(--mono)', padding: '3px 10px', background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 4 }}>
                      {status} {count}
                    </span>
                  )
                })}
              </div>
            )}
          </div>

          {/* Catalog */}
          <div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 12 }}>Catalog</div>
            {loadingProds ? (
              <div style={{ color: 'var(--ink-3)', fontSize: 12, fontFamily: 'var(--mono)' }}>Loading…</div>
            ) : totalProducts === 0 ? (
              <div style={{ color: 'var(--ink-3)', fontSize: 13 }}>No products listed.</div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
                  {[
                    { label: 'Total Listed', value: totalProducts },
                    { label: 'Published', value: publishedCount },
                    { label: 'Total Views', value: totalViews.toLocaleString() },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ border: '1px solid var(--hairline)', borderRadius: 6, padding: '12px 14px' }}>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
                      <div style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 22 }}>{value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {products.map((p, i) => (
                    <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: i === 0 ? '1px solid var(--hairline)' : '1px solid var(--hairline)' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', width: 16, flexShrink: 0 }}>{i + 1}</span>
                      <span style={{ flex: 1, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', flexShrink: 0 }}>{(p.view_count || 0).toLocaleString()} views</span>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, padding: '2px 7px', borderRadius: 4, flexShrink: 0,
                        background: p.published !== false ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'var(--hairline)',
                        color: p.published !== false ? 'var(--accent)' : 'var(--ink-3)',
                      }}>
                        {p.published !== false ? 'live' : 'draft'}
                      </span>
                    </div>
                  ))}
                  <div style={{ borderTop: '1px solid var(--hairline)' }} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Helpers ────────────────────────────────────────────── */
const STUCK_HOURS = 48

function isStuck(order) {
  if (order.status !== 'pending') return false
  return (Date.now() - new Date(order.created_at).getTime()) / 3600000 > STUCK_HOURS
}

function orderHealth(orders) {
  if (orders.some(isStuck)) return 'critical'
  if (orders.some(o => o.status === 'pending')) return 'warning'
  return 'ok'
}

const HEALTH_ORDER = { critical: 0, warning: 1, ok: 2 }

const ORDER_STATUS_STYLE = {
  pending:   { bg: '#fffbe6', color: '#a16207', border: '#fde68a' },
  confirmed: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  shipped:   { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
  delivered: { bg: 'var(--surface-2)', color: 'var(--ink)', border: 'var(--line)' },
  cancelled: { bg: '#fef2f2', color: '#A23A2A', border: '#fecaca' },
}

function AdminStatusBadge({ status }) {
  const s = ORDER_STATUS_STYLE[status] || ORDER_STATUS_STYLE.pending
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em',
      textTransform: 'uppercase', padding: '3px 8px',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      display: 'inline-block', whiteSpace: 'nowrap', flexShrink: 0,
    }}>{status}</span>
  )
}

function timeAgoReport(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

const AOM_STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled']
const AOM_HEALTH   = ['all', 'critical', 'warning', 'ok']
const AOM_SORTS    = [
  { v: 'health',  l: 'Health Priority' },
  { v: 'recent',  l: 'Most recent' },
  { v: 'orders',  l: 'Most orders' },
  { v: 'revenue', l: 'Revenue' },
]

export default function AdminOrdersView({ plan }) {
  const navigate = useNavigate()
  const [orders,               setOrders]               = useState([])
  const [loading,              setLoading]               = useState(true)
  const [error,                setError]                 = useState(null)
  const [profiles,             setProfiles]              = useState({})
  const [expanded,             setExpanded]              = useState({})
  const [search,               setSearch]                = useState('')
  const [statusFilter,         setStatusFilter]          = useState('all')
  const [healthFilter,         setHealthFilter]          = useState('all')
  const [sortBy,               setSortBy]                = useState('health')
  const [receiptGroup,         setReceiptGroup]          = useState(null)
  const [buyerProfiles,        setBuyerProfiles]         = useState({})
  const [receiptProfileLoading,setReceiptProfileLoading] = useState(false)
  const [pinged,               setPinged]                = useState(new Set())
  const [pinging,              setPinging]               = useState(new Set())
  const [pingError,            setPingError]             = useState({})
  const [lastPings,            setLastPings]             = useState({})
  const [pingConfirm,          setPingConfirm]           = useState(null)
  const [bizModal,             setBizModal]              = useState(null)
  const [page,                 setPage]                  = useState(1)

  const PING_COOLDOWN_H = 24
  const PAGE_SIZE = 15

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error); setLoading(false); return }
      const allOrders = json.orders || []
      setOrders(allOrders)
      setLoading(false)

      const ownerIds = [...new Set(allOrders.map(o => o.owner_id).filter(Boolean))]
      if (ownerIds.length > 0) {
        const [profileRes, pingRes] = await Promise.all([
          supabase.from('profiles').select('user_id, display_name').in('user_id', ownerIds),
          fetch(`/api/notify?ownerIds=${ownerIds.join(',')}`, { headers: { Authorization: `Bearer ${session?.access_token}` } })
            .then(r => r.json()).catch(() => ({ lastPings: {} })),
        ])
        if (profileRes.data) {
          const map = {}
          profileRes.data.forEach(p => { map[p.user_id] = p })
          setProfiles(map)
        }
        setLastPings(pingRes.lastPings || {})
      }
    }
    load()
  }, [])

  async function handlePingReset(ownerId) {
    const { data: { session } } = await supabase.auth.getSession()
    await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ type: 'ping-reset', ownerId }),
    })
    setLastPings(prev => { const n = { ...prev }; delete n[ownerId]; return n })
    setPinged(prev => { const n = new Set(prev); n.delete(ownerId); return n })
    setPingError(prev => { const n = { ...prev }; delete n[ownerId]; return n })
  }

  async function handlePing(ownerId) {
    if (pinged.has(ownerId) || pinging.has(ownerId)) return
    setPinging(prev => new Set([...prev, ownerId]))
    setPingError(prev => { const n = { ...prev }; delete n[ownerId]; return n })
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ type: 'ping', ownerId }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        if (json.cooldown) {
          setLastPings(prev => ({ ...prev, [ownerId]: new Date(Date.now() - (PING_COOLDOWN_H - (json.hoursLeft || PING_COOLDOWN_H)) * 3600000).toISOString() }))
        }
        setPingError(prev => ({ ...prev, [ownerId]: json.error || 'Failed to send' }))
      } else {
        setPinged(prev => new Set([...prev, ownerId]))
        setLastPings(prev => ({ ...prev, [ownerId]: new Date().toISOString() }))
      }
    } catch {
      setPingError(prev => ({ ...prev, [ownerId]: 'Network error' }))
    }
    setPinging(prev => { const n = new Set(prev); n.delete(ownerId); return n })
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
    if (order.user_id && !buyerProfiles[order.user_id]) {
      setReceiptProfileLoading(true)
      const { data } = await supabase.from('profiles')
        .select('display_name, full_name, phone, address_line1, address_line2, postal_code')
        .eq('user_id', order.user_id).maybeSingle()
      setBuyerProfiles(prev => ({ ...prev, [order.user_id]: data || {} }))
      setReceiptProfileLoading(false)
    }
  }

  useEffect(() => { setPage(1) }, [statusFilter, healthFilter, search, sortBy])

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading…
    </div>
  )
  if (error) return (
    <div style={{ padding: '40px 0', color: 'red', fontSize: 13 }}>{error}</div>
  )

  const byOwner = {}
  orders.forEach(o => {
    const key = o.owner_id || '__unknown__'
    if (!byOwner[key]) byOwner[key] = { owner_id: o.owner_id, brand: o.product_brand, orders: [] }
    byOwner[key].orders.push(o)
  })

  const allGroups = Object.values(byOwner).map(g => ({ ...g, health: orderHealth(g.orders) }))

  const q = search.trim().toLowerCase()

  const groups = allGroups
    .filter(g => healthFilter === 'all' || g.health === healthFilter)
    .filter(g => {
      const visibleOrders = statusFilter === 'all' ? g.orders : g.orders.filter(o => o.status === statusFilter)
      return visibleOrders.length > 0
    })
    .filter(g => {
      if (!q) return true
      const name = (profiles[g.owner_id]?.display_name || g.brand || '').toLowerCase()
      const visibleOrders = statusFilter === 'all' ? g.orders : g.orders.filter(o => o.status === statusFilter)
      return name.includes(q) || visibleOrders.some(o =>
        (o.product_name || '').toLowerCase().includes(q) ||
        (o.buyer_email || '').toLowerCase().includes(q) ||
        (o.id || '').toLowerCase().includes(q.replace('#', ''))
      )
    })
    .sort((a, b) => {
      if (sortBy === 'health') return HEALTH_ORDER[a.health] - HEALTH_ORDER[b.health]
      if (sortBy === 'orders') return b.orders.length - a.orders.length
      if (sortBy === 'revenue') {
        const rev = g => g.orders.reduce((s, o) => s + parseFloat(o.total_price) || 0, 0)
        return rev(b) - rev(a)
      }
      if (sortBy === 'recent') {
        const latest = g => Math.max(...g.orders.map(o => new Date(o.created_at).getTime()))
        return latest(b) - latest(a)
      }
      return 0
    })

  const pendingCount = orders.filter(o => o.status === 'pending').length
  const stuckCount  = orders.filter(isStuck).length
  const totalRev    = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + parseFloat(o.total_price) || 0, 0)

  const chip = (active) => ({
    fontSize: 14, fontWeight: 500,
    padding: '6px 12px', border: '1.5px solid', cursor: 'pointer', transition: 'all 100ms',
    borderColor: active ? 'var(--accent-btn)' : 'var(--line)',
    background: active ? 'var(--accent-btn)' : 'var(--card)',
    color: active ? '#fff' : 'var(--ink-2)',
  })

  const hasActiveFilter = statusFilter !== 'all' || healthFilter !== 'all' || q
  const activeFilterCount = (statusFilter !== 'all' ? 1 : 0) + (healthFilter !== 'all' ? 1 : 0) + (q ? 1 : 0)
  const pageCount = Math.ceil(groups.length / PAGE_SIZE)
  const pagedGroups = groups.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div>
      {/* KPI strip */}
      <div className="aom-kpi">
        <div className="aom-kpi__cell">
          <div className="aom-kpi__num">{orders.length}</div>
          <div className="aom-kpi__lbl">Total Orders</div>
        </div>
        <div className="aom-kpi__cell" style={{ cursor: 'pointer' }} onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}>
          <div className="aom-kpi__num">{pendingCount}</div>
          <div className="aom-kpi__lbl">Pending</div>
        </div>
        <div className={'aom-kpi__cell' + (stuckCount > 0 ? ' is-warn' : '')} style={{ cursor: 'pointer' }} onClick={() => setHealthFilter(healthFilter === 'critical' ? 'all' : 'critical')}>
          <div className="aom-kpi__num">{stuckCount}</div>
          <div className="aom-kpi__lbl">Stuck &gt;48h</div>
        </div>
        <div className="aom-kpi__cell">
          <div className="aom-kpi__num">S${totalRev.toFixed(0)}</div>
          <div className="aom-kpi__lbl">Revenue</div>
        </div>
        <div className="aom-kpi__cell">
          <div className="aom-kpi__num">{allGroups.length}</div>
          <div className="aom-kpi__lbl">Businesses</div>
        </div>
      </div>

      {/* Filters */}
      <div className="aom-filters">
        <input
          className="biz-form__input aom-filters__search"
          type="search"
          placeholder="Search by seller, product, or buyer…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <div className="aom-filters__row">
          <div className="aom-filters__group">
            <span className="aom-filters__label">Status</span>
            {AOM_STATUSES.map(s => (
              <button key={s} onClick={() => setStatusFilter(s)} style={chip(statusFilter === s)}>
                {s === 'all' ? 'All' : s ? s[0].toUpperCase() + s.slice(1) : ''}
              </button>
            ))}
          </div>
        </div>

        <div className="aom-filters__row">
          <div className="aom-filters__group">
            <span className="aom-filters__label">Health</span>
            {AOM_HEALTH.map(h => (
              <button key={h} onClick={() => setHealthFilter(h)} style={chip(healthFilter === h)}>
                {h === 'all' ? 'All' : h === 'ok' ? 'OK' : h ? h[0].toUpperCase() + h.slice(1) : ''}
              </button>
            ))}
          </div>
          <div className="aom-filters__group" style={{ marginLeft: 'auto' }}>
            <span className="aom-filters__label">Sort</span>
            <select
              className="aom-sort-select"
              aria-label="Sort sellers"
              style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '4px 8px', border: '1px solid var(--hairline)', background: 'transparent', cursor: 'pointer', color: 'var(--ink)' }}
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
            >
              {AOM_SORTS.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}
            </select>
          </div>
        </div>

        {hasActiveFilter && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>
              {groups.length} group{groups.length !== 1 ? 's' : ''}, {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} active
            </span>
            <button
              onClick={() => { setStatusFilter('all'); setHealthFilter('all'); setSearch('') }}
              style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', background: 'none', border: '1px solid var(--hairline)', padding: '2px 8px', cursor: 'pointer' }}
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {groups.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
            {hasActiveFilter ? 'No orders match these filters' : 'No orders on the platform yet'}
          </div>
          {hasActiveFilter && (
            <button onClick={() => { setStatusFilter('all'); setHealthFilter('all'); setSearch('') }}
              style={{ marginTop: 12, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', background: 'none', border: '1px solid var(--hairline)', padding: '6px 16px', cursor: 'pointer' }}>
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="aom-list">
          {pagedGroups.map(g => {
            const key = g.owner_id || '__unknown__'
            const profile = g.owner_id ? profiles[g.owner_id] : null
            const isOpen = expanded[key]
            const visibleOrders = statusFilter === 'all' ? g.orders : g.orders.filter(o => o.status === statusFilter)
            const pending = g.orders.filter(o => o.status === 'pending').length
            const stuck = g.orders.filter(isStuck).length
            const isPinged  = pinged.has(key)
            const isPinging = pinging.has(key)
            const pingErr   = pingError[key]
            const lastPingAt = lastPings[key]
            const hoursLeft = lastPingAt
              ? Math.max(0, PING_COOLDOWN_H - (Date.now() - new Date(lastPingAt).getTime()) / 3600000)
              : 0
            const isOnCooldown = hoursLeft > 0
            const showResetBadge = plan === 'master' && (isPinged || isOnCooldown)

            return (
              <div key={key} className={'aom-biz' + (isOpen ? ' is-open' : '')}>
                <div className="aom-biz__head">
                  <button type="button" className="aom-biz__toggle" aria-expanded={isOpen} onClick={() => setExpanded(prev => ({ ...prev, [key]: !isOpen }))}>
                  <span className={'aom-biz__dot aom-biz__dot--' + g.health} />
                  <div className="aom-biz__info">
                    <div className="aom-biz__name">
                      {profile?.display_name || g.brand || 'Unknown seller'}
                    </div>
                    <div className="aom-biz__meta">
                      {visibleOrders.length}{statusFilter !== 'all' ? ` ${statusFilter}` : ''} order{visibleOrders.length !== 1 ? 's' : ''}
                      {statusFilter === 'all' && pending > 0 && `, ${pending} pending`}
                      {stuck > 0 && <span className="aom-biz__stuck-flag">, {stuck} stuck</span>}
                    </div>
                  </div>
                  </button>
                  {g.owner_id && (
                    <button type="button"
                      className="aom-biz__profile-link"
                      onClick={e => { e.stopPropagation(); setBizModal({ ownerId: g.owner_id, name: profile?.display_name || g.brand || 'Unknown seller' }) }}
                    >
                      Stats
                    </button>
                  )}
                  {g.owner_id && (
                    <button type="button"
                      className="aom-biz__profile-link"
                      onClick={e => { e.stopPropagation(); navigate(`/brand/${g.owner_id}`) }}
                    >
                      Profile
                    </button>
                  )}
                  {g.owner_id && (
                    <button type="button"
                      aria-label="Remind this business to check their orders"
                      onClick={e => {
                        e.stopPropagation()
                        if (isPinged || isPinging || isOnCooldown) return
                        setPingConfirm({ ownerId: g.owner_id, name: profile?.display_name || g.brand || 'this business' })
                      }}
                      title={
                        isPinged ? 'Ping Sent' :
                        isOnCooldown ? `On cooldown. ${Math.ceil(hoursLeft)}h remaining` :
                        pingErr ? `Error: ${pingErr}. Click to retry` :
                        isPinging ? 'Sending…' :
                        'Ping business to check their orders'
                      }
                      style={{
                        position: 'relative',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 26, height: 26, borderRadius: 4,
                        border: '1px solid',
                        borderColor: isPinged ? 'transparent' : isOnCooldown ? 'var(--hairline)' : pingErr ? '#fca5a5' : 'var(--hairline)',
                        color: isPinged ? 'var(--hairline)' : isOnCooldown ? 'var(--hairline)' : pingErr ? '#A23A2A' : 'var(--ink-3)',
                        cursor: (isPinged || isPinging || isOnCooldown) ? 'default' : 'pointer',
                        flexShrink: 0,
                        opacity: isPinging ? 0.5 : 1,
                        transition: 'color 200ms, border-color 200ms',
                      }}
                    >
                      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M8 2a4 4 0 00-4 4v3l-1.5 2.5h11L12 9V6a4 4 0 00-4-4z"/>
                        <path d="M6.5 13.5a1.5 1.5 0 003 0"/>
                      </svg>
                      {(showResetBadge || isOnCooldown) && (
                        <span
                          onClick={showResetBadge ? e => { e.stopPropagation(); handlePingReset(g.owner_id) } : undefined}
                          title={showResetBadge ? 'Reset Cooldown' : `On cooldown. ${Math.ceil(hoursLeft)}h remaining`}
                          style={{ position: 'absolute', top: -6, right: -6, background: showResetBadge ? 'var(--accent)' : 'var(--ink-3)', color: 'var(--surface)', borderRadius: 3, fontSize: 8, fontFamily: 'var(--mono)', padding: '1px 3px', lineHeight: 1.4, cursor: showResetBadge ? 'pointer' : 'default' }}>
                          {showResetBadge ? '↺' : `${Math.ceil(hoursLeft)}h`}
                        </span>
                      )}
                    </button>
                  )}
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"
                    className={'aom-biz__chevron' + (isOpen ? ' is-open' : '')}>
                    <path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>

                {isOpen && (
                  <div className="aom-biz__orders">
                    {visibleOrders.map(o => (
                      <div key={o.id} className="aom-order">
                        <div className="aom-order__left">
                          <span className="aom-order__product aom-order__product--mono">#{o.id.slice(0, 8).toUpperCase()}</span>
                          <span className="aom-order__detail">
                            {[o.product_name, o.size, o.color, o.quantity > 1 ? `×${o.quantity}` : null].filter(Boolean).join(', ')}
                            {o.total_price ? `, S$${parseFloat(o.total_price).toFixed(2)}` : ''}
                          </span>
                          <span className="aom-order__buyer">{o.buyer_email}</span>
                        </div>
                        <div className="aom-order__right">
                          {isStuck(o) && <span className="aom-order__stuck">Stuck</span>}
                          <AdminStatusBadge status={o.status} />
                          <span className="aom-order__date">{timeAgoReport(o.created_at)}</span>
                          <button
                            className="om-btn om-btn--icon"
                            onClick={() => openReceipt(o)}
                            title="View order summary"
                            aria-label="View order summary"
                          >
                            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M2 2h12v12l-2-1.5L10 14l-2-1.5L6 14l-2-1.5L2 14z"/>
                              <line x1="5" y1="6" x2="11" y2="6"/>
                              <line x1="5" y1="9" x2="9" y2="9"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {pageCount > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 28 }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '6px 14px', border: '1px solid var(--hairline)', background: 'none', cursor: page === 1 ? 'default' : 'pointer', opacity: page === 1 ? 0.4 : 1 }}>Previous</button>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>{page} / {pageCount}, {groups.length} sellers</span>
          <button onClick={() => setPage(p => Math.min(pageCount, p + 1))} disabled={page === pageCount}
            style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '6px 14px', border: '1px solid var(--hairline)', background: 'none', cursor: page === pageCount ? 'default' : 'pointer', opacity: page === pageCount ? 0.4 : 1 }}>Next</button>
        </div>
      )}

      {receiptGroup && (
        <AdminReceiptModal
          group={receiptGroup}
          profile={buyerProfiles[receiptGroup.userId] || {}}
          profileLoading={receiptProfileLoading}
          onClose={() => setReceiptGroup(null)}
        />
      )}
      {bizModal && (
        <BizStatsModal
          ownerId={bizModal.ownerId}
          name={bizModal.name}
          orders={orders}
          onClose={() => setBizModal(null)}
        />
      )}

      {pingConfirm && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setPingConfirm(null)}
        >
          <div
            style={{ background: 'var(--surface)', borderRadius: 8, width: '100%', maxWidth: 360, padding: 28, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 10 }}>Confirm Ping</div>
            <p style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.6, marginBottom: 8 }}>
              Send a Notification to <strong>{pingConfirm.name}</strong> asking them to review their pending orders?
            </p>
            <p style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 24 }}>
              They will see this in their notification bell. You can only ping once every {PING_COOLDOWN_H} hours.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setPingConfirm(null)}
                style={{ fontSize: 13, padding: '8px 18px', background: 'none', border: '1px solid var(--hairline)', borderRadius: 4, cursor: 'pointer', color: 'var(--ink-3)' }}
              >
                Cancel
              </button>
              <button
                onClick={() => { handlePing(pingConfirm.ownerId); setPingConfirm(null) }}
                style={{ fontSize: 13, padding: '10px 18px', background: 'var(--accent-btn)', color: '#fff', border: 'none', borderRadius: 0, fontWeight: 600, cursor: 'pointer' }}
              >
                Send Ping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
