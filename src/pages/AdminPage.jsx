import { Stat, Switch, StatusBadge, BarList } from '../components/ui/index.jsx'
import TodoList from '../components/ui/TodoList.jsx'
import { useState, useEffect } from 'react'
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase, logActivity } from '../lib/supabase.js'

import UsersView      from '../components/admin/UsersView.jsx'
import { SettingsView } from '../components/admin/SettingsView.jsx'
import AdminOrdersView from '../components/admin/AdminOrdersView.jsx'
import BroadcastView  from '../components/admin/BroadcastView.jsx'
import BlogView        from '../components/admin/BlogView.jsx'
import AnalyticsView  from '../components/admin/AnalyticsView.jsx'
import ReportsView    from '../components/admin/ReportsView.jsx'
import ProductFlagsView from '../components/admin/ProductFlagsView.jsx'
import ActivityLogsView from '../components/admin/ActivityLogsView.jsx'

const VIEWS = ['home', 'users', 'analytics', 'settings', 'orders', 'reports', 'broadcast', 'blog', 'flags', 'logs']

/* ── Icons ─────────────────────────────────────────────── */
const IcoOverview = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
    <rect x="1" y="1" width="6" height="6" rx="0.5"/>
    <rect x="9" y="1" width="6" height="6" rx="0.5"/>
    <rect x="1" y="9" width="6" height="6" rx="0.5"/>
    <rect x="9" y="9" width="6" height="6" rx="0.5"/>
  </svg>
)
const IcoUsers = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <circle cx="6" cy="5" r="2.5"/>
    <path d="M1 14c0-2.8 2.2-5 5-5s5 2.2 5 5"/>
    <circle cx="12.5" cy="5" r="2" opacity="0.55"/>
    <path d="M11 14c0-1.6 0.8-3 2-3.8" opacity="0.55"/>
  </svg>
)
const IcoProducts = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <line x1="3" y1="4" x2="13" y2="4"/>
    <line x1="3" y1="8" x2="13" y2="8"/>
    <line x1="3" y1="12" x2="9" y2="12"/>
  </svg>
)
const IcoAnalytics = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <polyline points="1 13 5 7 8 10 11 5 15 2"/>
    <line x1="1" y1="15" x2="15" y2="15"/>
  </svg>
)
const IcoSettings = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6.8 1.5h2.4l.5 1.8c.4.1.8.3 1.1.5l1.7-.7 1.7 2.9-1.3 1.2c0 .3.1.5.1.8s0 .5-.1.8l1.3 1.2-1.7 2.9-1.7-.7c-.3.2-.7.4-1.1.5l-.5 1.8H6.8l-.5-1.8a4 4 0 0 1-1.1-.5l-1.7.7-1.7-2.9 1.3-1.2c0-.3-.1-.5-.1-.8s0-.5.1-.8L1.8 6.5l1.7-2.9 1.7.7c.3-.2.7-.4 1.1-.5l.5-1.8z"/>
    <circle cx="8" cy="8" r="2.5"/>
  </svg>
)
const IcoOrders = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <rect x="1" y="4" width="14" height="11" rx="0.5"/>
    <path d="M5 4V3a3 3 0 016 0v1"/>
    <line x1="4" y1="8.5" x2="12" y2="8.5"/>
    <line x1="4" y1="11" x2="9" y2="11"/>
  </svg>
)
const IcoBlog = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <rect x="1" y="2" width="14" height="12" rx="1"/>
    <line x1="4" y1="6" x2="12" y2="6"/>
    <line x1="4" y1="9" x2="10" y2="9"/>
  </svg>
)

/* ── AdminPage ──────────────────────────────────────────── */
export default function AdminPage({ user, plan, displayName }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const adminNavigate = useNavigate()
  const isUsersRoute = location.pathname === '/users'
  const isSettingsRoute = location.pathname === '/settings'
  const isProductsRoute = location.pathname === '/products'
  const isReportsRoute = location.pathname === '/reports'
  const isFlagsRoute = location.pathname === '/flags'
  const isOrdersRoute = location.pathname === '/orders'
  const isBroadcastRoute = location.pathname === '/broadcast'
  const isAnalyticsRoute = location.pathname === '/analytics'
  const isBlogRoute = location.pathname === '/blog'
  const isLogsRoute = location.pathname === '/logs'

  const [view, setView] = useState(() => {
    if (location.pathname === '/users') return 'users'
    if (location.pathname === '/settings') return 'settings'
    if (location.pathname === '/orders') return 'orders'
    if (location.pathname === '/reports') return 'reports'
    if (location.pathname === '/flags') return 'flags'
    if (location.pathname === '/broadcast') return 'broadcast'
    if (location.pathname === '/analytics') return 'analytics'
    if (location.pathname === '/blog') return 'blog'
    if (location.pathname === '/logs') return 'logs'
    const v = searchParams.get('view')
    return VIEWS.includes(v) ? v : 'home'
  })
  const [stats, setStats] = useState({
    products: 0, newProducts: 0, liveProducts: 0,
    members: 0, users: 0, planCounts: {},
    orders: 0, pendingOrders: 0,
    maintenanceMode: false, businessSignupsOpen: true,
  })
  const [loading, setLoading] = useState(true)
  const [activityLog, setActivityLog] = useState([])

  const [armed, setArmed] = useState(null)
  const [savingKey, setSavingKey] = useState(null)
  const [settingError, setSettingError] = useState(null)
  const toggleSetting = async (key, statKey, value) => {
    setArmed(null); setSavingKey(key); setSettingError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/admin-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ [key]: value }),
    }).catch(() => null)
    setSavingKey(null)
    if (!res || !res.ok) { setSettingError('Could not save that change. Try again from Settings.'); return }
    setStats(prev => ({ ...prev, [statKey]: value }))
    logActivity('admin.settings.saved', 'settings', 1, 'platform', { [key]: value })
  }

  const addLog = (action, detail = '') => {
    setActivityLog(prev => [{ action, detail, time: new Date() }, ...prev].slice(0, 50))
  }

  useEffect(() => {
    if (location.pathname === '/users') { setView('users'); return }
    if (location.pathname === '/settings') { setView('settings'); return }
    if (location.pathname === '/orders') { setView('orders'); return }
    if (location.pathname === '/reports') { setView('reports'); return }
    if (location.pathname === '/flags') { setView('flags'); return }
    if (location.pathname === '/broadcast') { setView('broadcast'); return }
    if (location.pathname === '/analytics') { setView('analytics'); return }
    if (location.pathname === '/blog') { setView('blog'); return }
    if (location.pathname === '/logs') { setView('logs'); return }
    const v = searchParams.get('view')
    setView(VIEWS.includes(v) ? v : 'home')
  }, [searchParams, location.pathname])

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const [prodsRes, subsRes, settingsRes, ordersRes, reportsRes, flagsRes, returnsRes] = await Promise.all([
        supabase.from('products').select('id, is_new, published'),
        supabase.from('subscriptions').select('plan'),
        supabase.from('settings').select('maintenance_mode, business_signups_open, free_signups_open').eq('id', 1).single(),
        fetch('/api/orders', { headers: { Authorization: `Bearer ${session?.access_token}` } })
          .then(r => r.json()).catch(() => ({ orders: [] })),
        supabase.from('reports').select('id').eq('status', 'open'),
        supabase.from('product_flags').select('id').eq('status', 'open'),
        fetch('/api/orders?type=returns', { headers: { Authorization: `Bearer ${session?.access_token}` } })
          .then(r => r.json()).catch(() => ({ returnRequests: [] })),
      ])
      const planCounts = {}
      subsRes.data?.forEach(s => { planCounts[s.plan] = (planCounts[s.plan] || 0) + 1 })
      const orders = ordersRes.orders || []
      setStats({
        products: prodsRes.data?.length || 0,
        newProducts: prodsRes.data?.filter(p => p.is_new).length || 0,
        liveProducts: prodsRes.data?.filter(p => p.published !== false).length || 0,
        members: planCounts.member || 0,
        users: subsRes.data?.length || 0,
        planCounts,
        orders: orders.length,
        pendingOrders: orders.filter(o => o.status === 'pending').length,
        stuckOrders: new Set(orders.filter(o => o.status === 'pending' && Date.now() - new Date(o.created_at).getTime() > 48 * 3600000).map(o => o.group_id || o.id)).size,
        openReports: reportsRes.data?.length || 0,
        openFlags: flagsRes.data?.length || 0,
        maintenanceMode: settingsRes.data?.maintenance_mode || false,
        businessSignupsOpen: settingsRes.data?.business_signups_open ?? true,
        freeSignupsOpen: settingsRes.data?.free_signups_open ?? true,
        gmv: orders.filter(o => o.status !== 'cancelled').reduce((t, o) => t + parseFloat(o.total_price || 0), 0),
        orderGroups: new Set(orders.filter(o => o.status !== 'cancelled').map(o => o.group_id || o.id)).size,
        returns: (returnsRes.returnRequests || []).length,
        deliveredGroups: new Set(orders.filter(o => o.status === 'delivered').map(o => o.group_id || o.id)).size,
        fitRatings: orders.filter(o => o.fit_feedback).length,
        trueToSize: (() => { const f = orders.filter(o => o.fit_feedback); return f.length ? Math.round(f.filter(o => o.fit_feedback === 'up').length / f.length * 100) : null })(),
        recentOrders: [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5),
      })
      setLoading(false)
    }
    load()
  }, [])

  if (plan !== null && plan !== 'admin' && plan !== 'master') {
    return (
      <div className="biz-gate">
        <div className="biz-gate__inner">
          <div className="section__kicker" style={{ justifyContent: 'center', marginBottom: 16 }}><span>Admin Portal</span></div>
          <h1 className="biz-gate__title">Restricted Access</h1>
          <p className="biz-gate__sub">This area is reserved for Admin accounts.</p>
          <div className="biz-gate__actions">
            <Link to="/" className="btn btn--ghost" style={{ textDecoration: 'none' }}>Back to Home</Link>
          </div>
        </div>
      </div>
    )
  }

  const nav = (v) => {
    if (v === 'products') { adminNavigate('/products'); return }
    if (v === 'users')    { adminNavigate('/users'); return }
    if (v === 'settings') { adminNavigate('/settings'); return }
    if (v === 'orders')    { adminNavigate('/orders'); return }
    if (v === 'analytics') { adminNavigate('/analytics'); return }
    if (v === 'broadcast') { adminNavigate('/broadcast'); return }
    if (v === 'blog')      { adminNavigate('/blog'); return }
    if (v === 'reports')   { adminNavigate('/reports'); return }
    if (v === 'flags')     { adminNavigate('/flags'); return }
    if (v === 'logs')      { adminNavigate('/logs'); return }
    if (isUsersRoute || isSettingsRoute || isProductsRoute || isReportsRoute || isOrdersRoute || isBroadcastRoute || isAnalyticsRoute) { adminNavigate('/admin'); return }
    setSearchParams(v === 'home' ? {} : { view: v })
  }

  const h = new Date().getHours()
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const dateStr = new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const shortName = displayName || user?.email?.split('@')[0]

  return (
    <div className="portal-page">
      <nav className="portal__mobile-nav" aria-label="Admin navigation">
        <button className={`portal__mobile-nav-item${view === 'home' ? ' is-active' : ''}`} onClick={() => nav('home')}>
          <IcoOverview /><span>Home</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'orders' ? ' is-active' : ''}`} onClick={() => nav('orders')}>
          <IcoOrders /><span>Orders</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'reports' ? ' is-active' : ''}`} onClick={() => nav('reports')}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true"><path d="M2 2h12v10H9l-3 3v-3H2z"/></svg>
          <span>Reports</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'users' ? ' is-active' : ''}`} onClick={() => nav('users')}>
          <IcoUsers /><span>Users</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'settings' ? ' is-active' : ''}`} onClick={() => nav('settings')}>
          <IcoSettings /><span>Settings</span>
        </button>
      </nav>

        {/* ── Overview ── */}
        {view === 'home' && !isUsersRoute && !isSettingsRoute && !isProductsRoute && !isReportsRoute && !isFlagsRoute && !isOrdersRoute && !isBlogRoute && (
          <>
            <div className="portal__header">
              <div className="portal__header-eyebrow"><span lang="ko">관리자 대시보드</span></div>
                <h1 className="portal__header-title">{greeting}, {shortName}</h1>
            <p className="ui-pagehead__sub ui-pagehead__sub--inline">What needs your attention across the shop today.</p>
            </div>

            {/* ── KPI row ── */}
              <TodoList
                loading={loading}
                items={[
                  { key: 'stuck', count: stats.stuckOrders || 0, label: stats.stuckOrders === 1 ? 'Order Waiting Over 48 Hours' : 'Orders Waiting Over 48 Hours', hint: 'A seller has not confirmed these yet.', action: 'Open Order Monitor', onClick: () => nav('orders'), urgent: true },
                  { key: 'reports', count: stats.openReports || 0, label: stats.openReports === 1 ? 'Open Report' : 'Open Reports', hint: 'Bugs and feedback from users.', action: 'View Reports', onClick: () => nav('reports') },
                  { key: 'flags', count: stats.openFlags || 0, label: stats.openFlags === 1 ? 'Flagged Product' : 'Flagged Products', hint: 'Shoppers reported a problem with these listings.', action: 'Review Flags', onClick: () => nav('flags') },
                  { key: 'pending', count: stats.pendingOrders || 0, label: stats.pendingOrders === 1 ? 'Order Waiting for a Seller' : 'Orders Waiting for Sellers', hint: 'Sellers confirm these before they ship.', action: 'View Orders', onClick: () => nav('orders'), urgent: true },
                ]}
              />
            <div className="admin-home-body">
              <div className="ui-stats">
                <Stat label="Sales" value={loading ? '–' : `S$${(stats.gmv || 0).toFixed(0)}`} sub={`${stats.orderGroups || 0} order${stats.orderGroups !== 1 ? 's' : ''}, ${stats.pendingOrders || 0} pending`} onClick={() => nav('orders')} />
                <Stat label="Return Rate" value={loading ? '–' : stats.deliveredGroups >= 5 ? `${Math.round((stats.returns || 0) / stats.deliveredGroups * 100)}%` : '–'} sub={stats.deliveredGroups >= 5 ? `${stats.returns || 0} of ${stats.deliveredGroups} delivered orders` : `Shows after 5 deliveries, ${stats.deliveredGroups || 0} so far`} tone={stats.deliveredGroups >= 5 && (stats.returns / stats.deliveredGroups) > 0.2 ? 'accent' : undefined} onClick={() => nav('orders')} />
                <Stat label="True to Size" value={loading ? '–' : stats.trueToSize == null ? '–' : `${stats.trueToSize}%`} sub={stats.fitRatings ? `From ${stats.fitRatings} fit rating${stats.fitRatings !== 1 ? 's' : ''}${stats.trueToSize < 70 ? ', below the 70% target' : ''}` : 'No fit ratings yet'} tone={stats.trueToSize != null && stats.trueToSize < 70 ? 'accent' : undefined} />
                <Stat label="Accounts" value={loading ? '–' : (stats.planCounts?.free || 0) + (stats.planCounts?.member || 0) + (stats.planCounts?.business || 0)} sub={`${stats.planCounts?.free || 0} free, ${stats.members} member${stats.members !== 1 ? 's' : ''}, ${stats.planCounts?.business || 0} seller${(stats.planCounts?.business || 0) !== 1 ? 's' : ''}`} onClick={() => nav('users')} />
              </div>
              <div className="ui-stats ui-stats--quiet">
                <Stat label="Live Products" value={loading ? '–' : stats.liveProducts} sub={`${stats.products} total, ${stats.newProducts} new`} onClick={() => nav('products')} />
                <Stat label="Open Reports" value={loading ? '–' : stats.openReports || 0} onClick={() => nav('reports')} />
                <Stat label="Flagged Listings" value={loading ? '–' : stats.openFlags || 0} onClick={() => nav('flags')} />
                <Stat label="Orders Waiting 48h+" value={loading ? '–' : stats.stuckOrders || 0} onClick={() => nav('orders')} />
              </div>
            </div>

            {/* ── Plans and platform switches ── */}
            <div className="admin-panels">
              <section className="admin-panel" aria-label="Users by Plan">
                <div className="admin-panel__head">
                  <p className="admin-panel__title">Customers by Plan<span lang="ko">플랜별 회원</span></p>
                  <button className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => nav('users')}>Manage Users</button>
                </div>
                <BarList scale="total" rows={['free', 'member', 'business'].map(p => ({ label: p === 'business' ? 'Seller' : p[0].toUpperCase() + p.slice(1), value: stats.planCounts?.[p] || 0 }))}
                  format={v => `${v}`} empty="No customers yet." />
                <p className="admin-panel__note">Staff accounts: {(stats.planCounts?.admin || 0) + (stats.planCounts?.master || 0)}, not counted above.</p>
              </section>
              <section className="admin-panel" aria-label="Platform">
                <div className="admin-panel__head">
                  <p className="admin-panel__title">Platform<span lang="ko">플랫폼</span></p>
                  <button className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => nav('settings')}>All Settings</button>
                </div>
                <dl className="admin-switches">
                  {[
                    { key: 'free_signups_open', stat: 'freeSignupsOpen', label: 'Shopper Sign-Ups', hint: 'Lets new shoppers create a free account.' },
                    { key: 'business_signups_open', stat: 'businessSignupsOpen', label: 'Seller Applications', hint: 'Lets new labels apply to sell.' },
                    { key: 'maintenance_mode', stat: 'maintenanceMode', label: 'Maintenance Mode', hint: 'Shows a holding page to everyone except staff.', danger: true },
                  ].map(sw => (
                    <div key={sw.key}>
                      <dt>{sw.label}<small>{armed === sw.key ? 'This takes the shop offline for shoppers. Turn it on?' : sw.hint}</small></dt>
                      <dd>
                        {armed === sw.key ? (
                          <span className="admin-switches__confirm">
                            <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => toggleSetting(sw.key, sw.stat, true)}>Turn On</button>
                            <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => setArmed(null)}>Cancel</button>
                          </span>
                        ) : (
                          <Switch on={!!stats[sw.stat]} label={sw.label} disabled={loading || savingKey === sw.key}
                            onChange={(v) => (sw.danger && v ? setArmed(sw.key) : toggleSetting(sw.key, sw.stat, v))} />
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
                {settingError && <p className="admin-switches__error" role="alert">{settingError}</p>}
              </section>
              <section className="admin-panel admin-panel--wide" aria-label="Latest Orders">
                <div className="admin-panel__head">
                  <p className="admin-panel__title">Latest Orders<span lang="ko">최근 주문</span></p>
                  <button className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => nav('orders')}>Open Order Monitor</button>
                </div>
                {(stats.recentOrders || []).length ? (
                  <ul className="admin-recent">
                    {stats.recentOrders.map(o => (
                      <li key={o.id}>
                        <span className="admin-recent__name">{o.product_name || 'Order'}{o.size ? `, size ${o.size}` : ''}</span>
                        <span className="admin-recent__brand">{o.product_brand || ''}</span>
                        <span className="admin-recent__date">{new Date(o.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}</span>
                        <StatusBadge status={o.status}>{o.status ? o.status[0].toUpperCase() + o.status.slice(1) : 'Pending'}</StatusBadge>
                        <span className="admin-recent__amt">S${parseFloat(o.total_price || 0).toFixed(0)}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="ui-barlist__empty">Orders show here as they come in.</p>}
              </section>
            </div>

            {/* ── To do ── */}
            <div className="portal__content" style={{ paddingTop: 32 }}>

            {activityLog.length > 0 && (() => {
              const SHOW_INIT = 10
              const showAll = activityLog.length <= SHOW_INIT
              return (
              <div style={{ paddingTop: 40 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <div className="portal__section-title" style={{ marginBottom: 0 }}>Session Activity</div>
                  <button className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => nav('logs')}>Full Logs</button>
                </div>
                <div>
                  {activityLog.slice(0, SHOW_INIT).map((entry, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 16, padding: '9px 0', borderBottom: '1px solid var(--hairline)' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', flexShrink: 0, minWidth: 38 }}>
                        {entry.time.toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>{entry.action}</span>
                      {entry.detail && (
                        <span style={{ fontSize: 12, color: 'var(--ink-3)', marginLeft: 'auto', textAlign: 'right', flexShrink: 0, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {entry.detail}
                        </span>
                      )}
                    </div>
                  ))}
                  {!showAll && (
                    <div style={{ paddingTop: 10, fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>
                      +{activityLog.length - SHOW_INIT} more. <button className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => nav('logs')}>View in Logs</button>
                    </div>
                  )}
                </div>
              </div>
            )})()}
            </div>
          </>
        )}

        {/* ── Users ── */}
        {(view === 'users' || isUsersRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">회원 관리</div>
                <div className="portal__content-title">Users</div>
                <div className="portal__content-sub">Change plans and manage who can sign in.</div>
              </div>
            </div>
            <UsersView adminUser={user} adminPlan={plan} onLog={addLog} />
          </div>
        )}

        {/* ── Settings ── */}
        {(view === 'settings' || isSettingsRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">플랫폼 설정</div>
                <div className="portal__content-title">Platform Settings</div>
                <div className="portal__content-sub">Access, catalog and discount settings for the whole shop.</div>
              </div>
            </div>
            <SettingsView />
          </div>
        )}

        {/* ── Analytics ── */}
        {(view === 'analytics' || isAnalyticsRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <AnalyticsView header={
              <div>
                <div className="portal__content-ko" lang="ko">분석</div>
                <div className="portal__content-title">Analytics</div>
                <div className="portal__content-sub">Sales, fit and shopper activity across the shop.</div>
              </div>
            } />
          </div>
        )}

        {/* ── Orders ── */}
        {(view === 'orders' || isOrdersRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">주문 모니터</div>
                <div className="portal__content-title">Order Monitor</div>
                <div className="portal__content-sub">Every seller's orders, with the slowest sellers first.</div>
              </div>
            </div>
            <AdminOrdersView plan={plan} />
          </div>
        )}

        {/* ── Reports ── */}
        {(view === 'reports' || isReportsRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">신고 내역</div>
                <div className="portal__content-title">Reports</div>
                <div className="portal__content-sub">Bugs and ideas sent in by shoppers and sellers.</div>
              </div>
            </div>
            <ReportsView currentUser={user} />
          </div>
        )}

        {/* ── Product Flags ── */}
        {(view === 'flags' || isFlagsRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">상품 신고</div>
                <div className="portal__content-title">Product Flags</div>
                <div className="portal__content-sub">Listings shoppers say are wrong.</div>
              </div>
            </div>
            <ProductFlagsView />
          </div>
        )}

        {/* ── Broadcast ── */}
        {(view === 'broadcast' || isBroadcastRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">공지</div>
                <div className="portal__content-title">Broadcast</div>
                <div className="portal__content-sub">Email a group of shoppers or sellers.</div>
              </div>
            </div>
            <BroadcastView onLog={addLog} />
          </div>
        )}

        {/* ── Blog ── */}
        {(view === 'blog' || isBlogRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">블로그</div>
                <div className="portal__content-title">Blog</div>
                <div className="portal__content-sub">Write and publish posts for the public Journal.</div>
              </div>
            </div>
            <BlogView />
          </div>
        )}

        {/* ── Activity Logs ── */}
        {(view === 'logs' || isLogsRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">활동 기록</div>
                <div className="portal__content-title">Activity Logs</div>
                <div className="portal__content-sub">Every change made by shoppers, sellers and staff.</div>
              </div>
            </div>
            <ActivityLogsView user={user} plan={plan} />
          </div>
        )}

    </div>
  )
}
