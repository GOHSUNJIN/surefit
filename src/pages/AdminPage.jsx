import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const VIEWS = ['home', 'users', 'analytics', 'settings']

function StatCard({ label, value, sub, onClick }) {
  return (
    <div className="biz-stat" onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <div className="biz-stat__value">{value}</div>
      <div className="biz-stat__label">{label}</div>
      {sub && <div className="biz-stat__hint">{sub}</div>}
    </div>
  )
}

function ActionCard({ icon, title, sub, onClick, soon }) {
  return (
    <button
      className="biz-home__card"
      onClick={onClick}
      style={soon ? { opacity: 0.45, cursor: 'not-allowed' } : {}}
    >
      <div className="biz-home__card-icon">{icon}</div>
      <div className="biz-home__card-title">
        {title}{soon && <span style={{ fontFamily: 'var(--mono)', fontSize: 9, opacity: 0.7, marginLeft: 6 }}>· soon</span>}
      </div>
      <div className="biz-home__card-sub">{sub}</div>
    </button>
  )
}

function HomeView({ user, stats, loading, onNavigate }) {
  return (
    <>
      <div className="biz-home__greeting">
        <div className="section__kicker"><span>ADMIN PORTAL</span></div>
        <h1 className="biz-home__title">Platform<br/><em>overview.</em></h1>
      </div>

      <div className="biz-home__stats">
        <StatCard label="Total products" value={loading ? '—' : stats.products} onClick={() => onNavigate('products')} sub="View →" />
        <StatCard label="New arrivals" value={loading ? '—' : stats.newProducts} />
        <StatCard label="Active members" value={loading ? '—' : stats.members} />
        <StatCard label="Total users" value={loading ? '—' : stats.users} />
      </div>

      <div className="biz-home__actions">
        <ActionCard icon="👤" title="Users" sub="Manage accounts and access levels" soon />
        <ActionCard icon="☰" title="Products" sub="Browse and manage the catalog" onClick={() => onNavigate('products')} />
        <ActionCard icon="↗" title="Analytics" sub="Platform-wide stats and reporting" soon />
        <ActionCard icon="⚙" title="Settings" sub="Platform configuration" soon />
      </div>
    </>
  )
}

function ComingSoonView({ label }) {
  return (
    <div style={{ textAlign: 'center', padding: '80px 0' }}>
      <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 16 }}>{label}</div>
      <div style={{ fontFamily: 'var(--display)', fontSize: 36, fontWeight: 200, color: 'var(--ink)', marginBottom: 12 }}>Coming <em>soon.</em></div>
      <div style={{ fontSize: 14, color: 'var(--ink-3)' }}>This section is under construction.</div>
    </div>
  )
}

export default function AdminPage({ user, plan }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState(() => {
    const v = searchParams.get('view')
    return VIEWS.includes(v) ? v : 'home'
  })
  const [stats, setStats] = useState({ products: 0, newProducts: 0, members: 0, users: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const v = searchParams.get('view')
    setView(VIEWS.includes(v) ? v : 'home')
  }, [searchParams])

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('id, is_new'),
      supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('plan', 'member'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
    ]).then(([products, members, users]) => {
      setStats({
        products: products.data?.length || 0,
        newProducts: products.data?.filter(p => p.is_new).length || 0,
        members: members.count ?? 0,
        users: users.count ?? 0,
      })
      setLoading(false)
    })
  }, [])

  if (plan !== null && plan !== 'admin') {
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

  const navigate = (v) => {
    if (v === 'products') {
      window.location.href = '/business?view=products'
      return
    }
    setSearchParams(v === 'home' ? {} : { view: v })
  }

  return (
    <div className="biz-page">
      {view !== 'home' && (
        <div className="biz-page__toolbar" style={{ marginBottom: 40 }}>
          <button
            onClick={() => navigate('home')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', display: 'flex', alignItems: 'center', gap: 6 }}
          >← Dashboard</button>
        </div>
      )}

      <div className="biz-home">
        {view === 'home' && <HomeView user={user} stats={stats} loading={loading} onNavigate={navigate} />}
        {view === 'users' && <ComingSoonView label="User Management" />}
        {view === 'analytics' && <ComingSoonView label="Analytics" />}
        {view === 'settings' && <ComingSoonView label="Settings" />}
      </div>
    </div>
  )
}
