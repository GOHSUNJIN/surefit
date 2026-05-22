import { useState, useEffect } from 'react'
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

import UsersView      from '../components/admin/UsersView.jsx'
import { SettingsView, AdminDiscountCodesView } from '../components/admin/SettingsView.jsx'
import AdminOrdersView from '../components/admin/AdminOrdersView.jsx'
import BroadcastView  from '../components/admin/BroadcastView.jsx'
import BlogView        from '../components/admin/BlogView.jsx'
import AnalyticsView  from '../components/admin/AnalyticsView.jsx'
import ReportsView    from '../components/admin/ReportsView.jsx'

const VIEWS = ['home', 'users', 'analytics', 'settings', 'orders', 'reports', 'broadcast', 'blog']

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
    <rect x="1" y="3" width="14" height="11" rx="0.5"/>
    <path d="M5 3V2a3 3 0 016 0v1"/>
    <line x1="4" y1="8" x2="12" y2="8"/>
    <line x1="4" y1="11" x2="9" y2="11"/>
  </svg>
)
const IcoAnalytics = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <polyline points="1 13 5 7 8 10 11 5 15 2"/>
    <line x1="1" y1="15" x2="15" y2="15"/>
  </svg>
)
const IcoSettings = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
    <circle cx="8" cy="8" r="2.5"/>
    <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41"/>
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
const IcoBroadcast = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <path d="M1 8h2M13 8h2M4.05 4.05l1.41 1.41M10.54 10.54l1.41 1.41M4.05 11.95l1.41-1.41M10.54 5.46l1.41-1.41"/>
    <circle cx="8" cy="8" r="3"/>
  </svg>
)
const IcoReports = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <path d="M2 2h12v10H9l-3 3v-3H2z"/>
  </svg>
)

/* ── NavItem ────────────────────────────────────────────── */
function NavItem({ icon, label, active, onClick, soon }) {
  return (
    <button className={'portal__nav-item' + (active ? ' is-active' : '')} onClick={onClick} disabled={soon}>
      {icon}
      <span>{label}</span>
      {soon && <span className="portal__nav-soon">soon</span>}
    </button>
  )
}

/* ── AdminPage ──────────────────────────────────────────── */
export default function AdminPage({ user, plan, displayName }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const adminNavigate = useNavigate()
  const isUsersRoute = location.pathname === '/users'
  const isSettingsRoute = location.pathname === '/settings'
  const isProductsRoute = location.pathname === '/products'
  const isReportsRoute = location.pathname === '/reports'
  const isOrdersRoute = location.pathname === '/orders'

  const [view, setView] = useState(() => {
    if (location.pathname === '/users') return 'users'
    if (location.pathname === '/settings') return 'settings'
    if (location.pathname === '/orders') return 'orders'
    if (location.pathname === '/reports') return 'reports'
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

  useEffect(() => {
    if (location.pathname === '/users') { setView('users'); return }
    if (location.pathname === '/settings') { setView('settings'); return }
    const v = searchParams.get('view')
    setView(VIEWS.includes(v) ? v : 'home')
  }, [searchParams, location.pathname])

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const [prodsRes, subsRes, settingsRes, ordersRes] = await Promise.all([
        supabase.from('products').select('id, is_new, published'),
        supabase.from('subscriptions').select('plan'),
        supabase.from('settings').select('maintenance_mode, business_signups_open').eq('id', 1).single(),
        fetch('/api/orders', { headers: { Authorization: `Bearer ${session?.access_token}` } })
          .then(r => r.json()).catch(() => ({ orders: [] })),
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
        maintenanceMode: settingsRes.data?.maintenance_mode || false,
        businessSignupsOpen: settingsRes.data?.business_signups_open ?? true,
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
          <h1 className="biz-gate__title">Restricted<br/><em>access.</em></h1>
          <p className="biz-gate__sub">This area is reserved for Admin accounts.</p>
          <div className="biz-gate__actions">
            <Link to="/" className="btn btn--ghost" style={{ textDecoration: 'none' }}>← Back to home</Link>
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
    if (v === 'analytics') { adminNavigate('/admin?view=analytics'); return }
    if (v === 'blog')      { adminNavigate('/admin?view=blog'); return }
    if (v === 'reports')   { adminNavigate('/reports'); return }
    if (isUsersRoute || isSettingsRoute || isProductsRoute || isReportsRoute || isOrdersRoute) { adminNavigate('/admin'); return }
    setSearchParams(v === 'home' ? {} : { view: v })
  }

  const activeView = isUsersRoute ? 'users' : isSettingsRoute ? 'settings' : isProductsRoute ? 'products' : isReportsRoute ? 'reports' : isOrdersRoute ? 'orders' : view
  const shortName = displayName || user?.email?.split('@')[0]

  const h = new Date().getHours()
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const dateStr = new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="portal">

      {/* ── Sidebar ── */}
      <aside className="portal__sidebar">
        <div className="portal__sidebar-brand">
          <div className="portal__sidebar-logo">SureFit</div>
          <div className="portal__sidebar-type">Admin Portal</div>
        </div>

        <nav className="portal__nav">
          <NavItem icon={<IcoOverview />} label="Overview"   active={activeView === 'home'}      onClick={() => nav('home')} />
          <hr className="portal__nav-sep" />
          <NavItem icon={<IcoOrders />}   label="Orders"     active={activeView === 'orders'}    onClick={() => nav('orders')} />
          <NavItem icon={<IcoUsers />}    label="Users"      active={activeView === 'users'}     onClick={() => nav('users')} />
          <NavItem icon={<IcoAnalytics />}label="Analytics"  active={activeView === 'analytics'} onClick={() => nav('analytics')} />
          <hr className="portal__nav-sep" />
          <NavItem icon={<IcoBlog />}     label="Blog"       active={activeView === 'blog'}      onClick={() => nav('blog')} />
          <NavItem icon={<IcoBroadcast />}label="Broadcast"  active={activeView === 'broadcast'} onClick={() => nav('broadcast')} />
          <hr className="portal__nav-sep" />
          <NavItem icon={<IcoProducts />} label="Products"   active={activeView === 'products'}  onClick={() => nav('products')} />
          <NavItem icon={<IcoReports />}  label="Reports"    active={activeView === 'reports'}   onClick={() => nav('reports')} />
          <hr className="portal__nav-sep" />
          <NavItem icon={<IcoSettings />} label="Settings"   active={activeView === 'settings'}  onClick={() => nav('settings')} />
        </nav>

        <div className="portal__sidebar-user">
          <div className="portal__sidebar-user-name">{shortName}</div>
          <div className="portal__sidebar-user-email">{user?.email}</div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="portal__main">

        {/* ── Overview ── */}
        {activeView === 'home' && (
          <>
            <div className="portal__header">
              <div className="portal__header-eyebrow">{dateStr}</div>
              <h1 className="portal__header-title">{greeting},<br/><em>{shortName}.</em></h1>
            </div>

            {/* ── KPI row ── */}
            <div className="portal__kpi-row">
              <div className="portal__kpi portal__kpi--clickable" onClick={() => nav('users')}>
                <div className="portal__kpi__label">Total users</div>
                <div className="portal__kpi__num">{loading ? '—' : stats.users}</div>
                <div className="portal__kpi__sub">{!loading && `${stats.members} member${stats.members !== 1 ? 's' : ''} · View all →`}</div>
              </div>
              <div className="portal__kpi portal__kpi--clickable" onClick={() => nav('products')}>
                <div className="portal__kpi__label">Catalog</div>
                <div className="portal__kpi__num">{loading ? '—' : stats.products}</div>
                <div className="portal__kpi__sub">{!loading && `${stats.liveProducts} live · ${stats.newProducts} new · View →`}</div>
              </div>
              <div className="portal__kpi portal__kpi--clickable" onClick={() => nav('orders')}>
                <div className="portal__kpi__label">Orders</div>
                <div className="portal__kpi__num">{loading ? '—' : stats.orders}</div>
                <div className="portal__kpi__sub">{!loading && (stats.pendingOrders > 0 ? `${stats.pendingOrders} pending` : 'All clear')}</div>
              </div>
            </div>

            {/* ── Plan distribution + platform status strip ── */}
            <div className="portal__meta-strip">
              {['free', 'member', 'business', 'admin', 'master'].map(p => (
                <div key={p} className="portal__meta-item">
                  <span className="portal__meta-num">{loading ? '—' : (stats.planCounts?.[p] || 0)}</span>
                  <span className="portal__meta-label">{p}</span>
                </div>
              ))}
              <div className="portal__meta-item" style={{ marginLeft: 'auto' }}>
                <span className="portal__meta-label">Maintenance</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 500, marginLeft: 6,
                  color: stats.maintenanceMode ? '#d63031' : 'var(--ink-3)' }}>
                  {loading ? '—' : stats.maintenanceMode ? 'ON' : 'OFF'}
                </span>
              </div>
              <div className="portal__meta-item">
                <span className="portal__meta-label">Biz signups</span>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 500, marginLeft: 6,
                  color: stats.businessSignupsOpen ? 'var(--accent)' : 'var(--ink-3)' }}>
                  {loading ? '—' : stats.businessSignupsOpen ? 'OPEN' : 'CLOSED'}
                </span>
              </div>
            </div>

            {/* ── Quick actions ── */}
            <div className="portal__content" style={{ paddingTop: 40 }}>
              <div className="portal__section-title">Quick actions</div>
              <div className="portal__actions portal__actions--3col">
                <button className="portal__action" onClick={() => nav('orders')}>
                  <div className="portal__action__icon"><IcoOrders /></div>
                  <div>
                    <div className="portal__action__title">Orders</div>
                    <div className="portal__action__sub">Monitor all business order activity</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('users')}>
                  <div className="portal__action__icon"><IcoUsers /></div>
                  <div>
                    <div className="portal__action__title">Users</div>
                    <div className="portal__action__sub">Manage accounts and access levels</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('analytics')}>
                  <div className="portal__action__icon"><IcoAnalytics /></div>
                  <div>
                    <div className="portal__action__title">Analytics</div>
                    <div className="portal__action__sub">Platform-wide stats and reporting</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('blog')}>
                  <div className="portal__action__icon"><IcoBlog /></div>
                  <div>
                    <div className="portal__action__title">Blog</div>
                    <div className="portal__action__sub">Write, edit, and publish blog posts</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('broadcast')}>
                  <div className="portal__action__icon"><IcoBroadcast /></div>
                  <div>
                    <div className="portal__action__title">Broadcast</div>
                    <div className="portal__action__sub">Send mass email to user segments</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('products')}>
                  <div className="portal__action__icon"><IcoProducts /></div>
                  <div>
                    <div className="portal__action__title">Products</div>
                    <div className="portal__action__sub">Browse and manage the full catalog</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('reports')}>
                  <div className="portal__action__icon"><IcoReports /></div>
                  <div>
                    <div className="portal__action__title">Reports</div>
                    <div className="portal__action__sub">User-submitted bugs and feedback</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('settings')}>
                  <div className="portal__action__icon"><IcoSettings /></div>
                  <div>
                    <div className="portal__action__title">Settings</div>
                    <div className="portal__action__sub">Announcements, access controls</div>
                  </div>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ── Orders ── */}
        {(activeView === 'orders') && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Order monitor</div>
                <div className="portal__content-sub">Read-only overview of all business orders — grouped by seller, sorted by health</div>
              </div>
            </div>
            <AdminOrdersView />
          </div>
        )}

        {/* ── Users ── */}
        {(activeView === 'users') && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Users</div>
                <div className="portal__content-sub">Manage plans and account access</div>
              </div>
            </div>
            <UsersView adminUser={user} adminPlan={plan} />
          </div>
        )}

        {/* ── Analytics ── */}
        {activeView === 'analytics' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Analytics</div>
                <div className="portal__content-sub">Platform-wide product and user statistics</div>
              </div>
            </div>
            <AnalyticsView />
          </div>
        )}

        {/* ── Blog ── */}
        {activeView === 'blog' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Blog</div>
                <div className="portal__content-sub">Create and manage public blog posts</div>
              </div>
            </div>
            <BlogView />
          </div>
        )}

        {/* ── Broadcast ── */}
        {activeView === 'broadcast' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Broadcast</div>
                <div className="portal__content-sub">Send a mass email to a segment of your users</div>
              </div>
            </div>
            <BroadcastView />
          </div>
        )}

        {/* ── Products ── */}
        {activeView === 'products' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Products</div>
                <div className="portal__content-sub">Browse and manage the full catalog</div>
              </div>
            </div>
          </div>
        )}

        {/* ── Reports ── */}
        {(activeView === 'reports') && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Reports</div>
                <div className="portal__content-sub">User-submitted bugs and feedback</div>
              </div>
            </div>
            <ReportsView currentUser={user} />
          </div>
        )}

        {/* ── Settings ── */}
        {(activeView === 'settings') && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Platform settings</div>
                <div className="portal__content-sub">Catalog and access controls</div>
              </div>
            </div>
            <SettingsView />
            <AdminDiscountCodesView />
          </div>
        )}

      </main>
    </div>
  )
}
