import { useState, useEffect } from 'react'
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const VIEWS = ['home', 'users', 'analytics', 'settings']
const PLANS = ['free', 'member', 'business', 'admin']

const PLAN_COLORS = {
  admin:    { bg: 'var(--ink)',      color: 'var(--surface)' },
  business: { bg: '#1a3a5c',         color: '#fff' },
  member:   { bg: 'var(--accent)',   color: 'var(--surface)' },
  free:     { bg: 'var(--surface-2)', color: 'var(--ink-3)' },
}

function PlanBadge({ plan }) {
  const s = PLAN_COLORS[plan] || PLAN_COLORS.free
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em',
      textTransform: 'uppercase', padding: '3px 9px',
      background: s.bg, color: s.color,
    }}>{plan || 'free'}</span>
  )
}

function UsersView({ adminUser }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(null)
  const [switching, setSwitching] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      const res = await fetch('/api/admin-users', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error); setLoading(false); return }
      setUsers(json.users)
      setLoading(false)
    }
    load()
  }, [])

  const handlePlanChange = async (userId, plan) => {
    setSaving(userId)
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    await fetch('/api/admin-users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId, plan }),
    })
    setUsers(u => u.map(x => x.id === userId ? { ...x, plan } : x))
    setSaving(null)
  }

  const handleSwitch = async (userId) => {
    setSwitching(userId)
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId }),
    })
    const json = await res.json()
    setSwitching(null)
    if (json.link) {
      navigator.clipboard.writeText(json.link).catch(() => {})
      setCopiedId(userId)
      setTimeout(() => setCopiedId(null), 2500)
    }
  }

  const filtered = search.trim()
    ? users.filter(u =>
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.display_name?.toLowerCase().includes(search.toLowerCase())
      )
    : users

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading users…
    </div>
  )

  if (error) return (
    <div style={{ padding: '40px 0', color: 'red', fontSize: 13 }}>{error}</div>
  )

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <input
          className="biz-form__input"
          placeholder="Search by email or name…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 340 }}
        />
      </div>

      <div style={{ fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--ink-3)', marginBottom: 16 }}>
        {filtered.length} user{filtered.length !== 1 ? 's' : ''}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {/* Header */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 160px 160px 100px',
          padding: '8px 16px', fontFamily: 'var(--mono)', fontSize: 10,
          letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)',
          borderBottom: '1px solid var(--hairline)',
        }}>
          <span>User</span>
          <span>Plan</span>
          <span>Change plan</span>
          <span>Actions</span>
        </div>

        {filtered.map(u => (
          <div key={u.id} style={{
            display: 'grid', gridTemplateColumns: '1fr 160px 160px 100px',
            padding: '14px 16px', alignItems: 'center',
            borderBottom: '1px solid var(--hairline)',
            background: u.id === adminUser?.id ? 'var(--surface-2)' : 'transparent',
          }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--ink)', marginBottom: 2 }}>
                {u.display_name || <span style={{ color: 'var(--ink-3)' }}>—</span>}
                {u.id === adminUser?.id && (
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-3)', marginLeft: 8 }}>you</span>
                )}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>{u.email}</div>
            </div>

            <div><PlanBadge plan={u.plan} /></div>

            <div>
              <select
                className="biz-form__input"
                value={u.plan}
                onChange={e => handlePlanChange(u.id, e.target.value)}
                disabled={saving === u.id || u.id === adminUser?.id}
                style={{ fontSize: 12, padding: '5px 8px', width: 130 }}
              >
                {PLANS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div>
              {u.id !== adminUser?.id && (
                <button
                  className="biz-btn-edit"
                  onClick={() => handleSwitch(u.id)}
                  disabled={switching === u.id}
                  style={{ fontSize: 11, padding: '5px 10px', whiteSpace: 'nowrap' }}
                  title="Copy a one-time login link for this account"
                >
                  {switching === u.id ? '…' : copiedId === u.id ? 'Copied!' : 'Login link'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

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
        <StatCard label="Total users" value={loading ? '—' : stats.users} onClick={() => onNavigate('users')} sub="View →"/>

      </div>

      <div className="biz-home__actions">
        <ActionCard icon="👤" title="Users" sub="Manage accounts and access levels" onClick={() => onNavigate('users')} />
        <ActionCard icon="☰" title="Products" sub="Browse and manage the catalog" onClick={() => onNavigate('products')} />
        <ActionCard icon="↗" title="Analytics" sub="Platform-wide stats and reporting" soon />
        <ActionCard icon="⚙" title="Settings" sub="Platform configuration" onClick={() => onNavigate('settings')} />
      </div>
    </>
  )
}

function SettingsView() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/admin-settings', {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error); setLoading(false); return }
      setSettings(json.settings)
      setLoading(false)
    }
    load()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true); setError(null); setSaved(false)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/admin-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(settings),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) { setError(json.error); return }
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const set = (k, v) => setSettings(s => ({ ...s, [k]: v }))

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading settings…
    </div>
  )

  if (!settings) return (
    <div style={{ padding: '40px 0', color: 'red', fontSize: 13 }}>{error || 'Failed to load settings.'}</div>
  )

  return (
    <form onSubmit={handleSave} className="biz-form" style={{ maxWidth: 560 }}>

      <div style={{ marginBottom: 36 }}>
        <div className="biz-form__label" style={{ fontSize: 12, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase', borderBottom: '1px solid var(--hairline)', paddingBottom: 10 }}>Catalog</div>
        <div className="biz-form__field">
          <label className="biz-form__label">"New" badge threshold (days)</label>
          <input className="biz-form__input" type="number" min="1" max="365" value={settings.new_badge_days}
            onChange={e => set('new_badge_days', parseInt(e.target.value, 10))} style={{ maxWidth: 120 }} />
          <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 6 }}>
            Products added within this many days show a New badge.
          </div>
        </div>
      </div>

      <div style={{ marginBottom: 36 }}>
        <div className="biz-form__label" style={{ fontSize: 12, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase', borderBottom: '1px solid var(--hairline)', paddingBottom: 10 }}>Size guide (cm)</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13 }}>
            <thead>
              <tr>
                {['Size', 'Chest', 'Waist', 'Hip'].map(h => (
                  <th key={h} style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', textAlign: 'left', padding: '6px 12px 6px 0', borderBottom: '1px solid var(--hairline)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {['XS', 'S', 'M', 'L', 'XL'].map(size => {
                const row = settings.size_guide?.[size] || { chest: '', waist: '', hip: '' }
                const setRow = (field, val) => set('size_guide', { ...settings.size_guide, [size]: { ...row, [field]: val } })
                return (
                  <tr key={size}>
                    <td style={{ padding: '6px 12px 6px 0', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-2)' }}>{size}</td>
                    {['chest', 'waist', 'hip'].map(field => (
                      <td key={field} style={{ padding: '4px 12px 4px 0' }}>
                        <input className="biz-form__input" value={row[field]} onChange={e => setRow(field, e.target.value)}
                          style={{ width: 90, fontSize: 12, padding: '5px 8px' }} placeholder="e.g. 84–89" />
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 10 }}>Shown on all product pages when a customer opens the size guide.</div>
      </div>

      <div style={{ marginBottom: 36 }}>
        <div className="biz-form__label" style={{ fontSize: 12, letterSpacing: '0.1em', marginBottom: 20, textTransform: 'uppercase', borderBottom: '1px solid var(--hairline)', paddingBottom: 10 }}>Access</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={settings.maintenance_mode}
              onChange={e => set('maintenance_mode', e.target.checked)}
              style={{ width: 15, height: 15, marginTop: 2, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, color: 'var(--ink)', marginBottom: 3 }}>Maintenance mode</div>
              <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>Redirects all non-admin visitors to a maintenance page.</div>
            </div>
          </label>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={settings.business_signups_open}
              onChange={e => set('business_signups_open', e.target.checked)}
              style={{ width: 15, height: 15, marginTop: 2, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 13, color: 'var(--ink)', marginBottom: 3 }}>Business applications open</div>
              <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>Allow new business account requests from the plans page.</div>
            </div>
          </label>
        </div>
      </div>

      {error && <div style={{ color: 'red', fontSize: 13, marginBottom: 12 }}>{error}</div>}
      {saved && <div style={{ color: 'var(--accent)', fontSize: 13, marginBottom: 12 }}>Settings saved.</div>}

      <button type="submit" className="btn btn--solid" disabled={saving}>
        {saving ? 'Saving…' : 'Save settings'}
      </button>
    </form>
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
  const location = useLocation()
  const adminNavigate = useNavigate()
  const isUsersRoute = location.pathname === '/users'
  const isSettingsRoute = location.pathname === '/settings'
  const [view, setView] = useState(() => {
    if (location.pathname === '/users') return 'users'
    if (location.pathname === '/settings') return 'settings'
    const v = searchParams.get('view')
    return VIEWS.includes(v) ? v : 'home'
  })
  const [stats, setStats] = useState({ products: 0, newProducts: 0, members: 0, users: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (location.pathname === '/users') { setView('users'); return }
    if (location.pathname === '/settings') { setView('settings'); return }
    const v = searchParams.get('view')
    setView(VIEWS.includes(v) ? v : 'home')
  }, [searchParams, location.pathname])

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
    if (v === 'products') { adminNavigate('/products'); return }
    if (v === 'users')    { adminNavigate('/users'); return }
    if (v === 'settings') { adminNavigate('/settings'); return }
    setSearchParams(v === 'home' ? {} : { view: v })
  }

  return (
    <div className="biz-page">
      {view !== 'home' && (
        <div className="biz-page__toolbar" style={{ marginBottom: 40 }}>
          <button
            onClick={() => (isUsersRoute || isSettingsRoute) ? adminNavigate('/admin') : navigate('home')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', display: 'flex', alignItems: 'center', gap: 6 }}
          >← Dashboard</button>
          {view === 'users' && (
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)' }}>User Management</div>
          )}
          {view === 'settings' && (
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)' }}>Settings</div>
          )}
        </div>
      )}

      <div className="biz-home">
        {view === 'home' && <HomeView user={user} stats={stats} loading={loading} onNavigate={navigate} />}
        {view === 'users' && <UsersView adminUser={user} />}
        {view === 'analytics' && <ComingSoonView label="Analytics" />}
        {view === 'settings' && <SettingsView />}
      </div>
    </div>
  )
}
