import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import OrdersView, { AdminReceiptModal } from '../components/OrdersView.jsx'

const VIEWS = ['home', 'users', 'analytics', 'settings', 'orders', 'reports', 'broadcast']
const PLANS = ['free', 'member', 'business', 'admin', 'master']

const PLAN_COLORS = {
  master:   { bg: '#4a0080', color: '#fff' },
  admin:    { bg: '#9a7a3a', color: '#fff' },
  business: { bg: '#1a3a5c', color: '#fff' },
  member:   { bg: 'var(--accent)', color: 'var(--surface)' },
  free:     { bg: '#5c4a3a', color: '#e8ddd0' },
}

/* ── Icons ─────────────────────────────────────────────── */
const IcoOverview = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
    <rect x="1" y="1" width="6" height="6" rx="0.5"/>
    <rect x="9" y="1" width="6" height="6" rx="0.5"/>
    <rect x="1" y="9" width="6" height="6" rx="0.5"/>
    <rect x="9" y="9" width="6" height="6" rx="0.5"/>
  </svg>
)
const IcoPlus = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <line x1="8" y1="2" x2="8" y2="14"/>
    <line x1="2" y1="8" x2="14" y2="8"/>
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

/* ── Helpers ────────────────────────────────────────────── */
function PlanBadge({ plan }) {
  const s = PLAN_COLORS[plan] || PLAN_COLORS.free
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em',
      textTransform: 'uppercase', padding: '3px 0',
      background: s.bg, color: s.color,
      display: 'inline-block', width: 72, textAlign: 'center',
    }}>{plan || 'free'}</span>
  )
}

/* ── CreateUserModal ────────────────────────────────────── */
function CreateUserModal({ onClose, onCreated, adminPlan }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [plan, setPlan] = useState('free')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [showPw, setShowPw] = useState(false)

  const [displayName, setDisplayName] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true); setError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/admin-users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ email: email.trim(), password, plan, displayName: displayName.trim() }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) { setError(json.error); return }
    onCreated(json.user)
    onClose()
  }

  return (
    <div className="brand-product-modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="brand-product-modal" style={{ maxWidth: 440 }}>
        <div className="brand-product-modal__header">
          <div className="brand-product-modal__title">Create new user</div>
          <button className="brand-product-modal__close" onClick={onClose}>×</button>
        </div>
        <div className="brand-product-modal__body">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="biz-form__field">
              <label className="biz-form__label">Email *</label>
              <input className="biz-form__input" type="email" value={email}
                onChange={e => setEmail(e.target.value)} placeholder="user@example.com" required autoFocus />
            </div>
            <div className="biz-form__field">
              <label className="biz-form__label">Display name</label>
              <input className="biz-form__input" value={displayName}
                onChange={e => setDisplayName(e.target.value)} placeholder="Jane Doe" maxLength={40} />
            </div>
            <div className="biz-form__field">
              <label className="biz-form__label">Password *</label>
              <div style={{ position: 'relative' }}>
                <input className="biz-form__input" type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters"
                  required minLength={6} style={{ width: '100%', paddingRight: 56 }} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--mono)',
                    fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>
                  {showPw ? 'hide' : 'show'}
                </button>
              </div>
            </div>
            <div className="biz-form__field">
              <label className="biz-form__label">Plan</label>
              <select className="biz-form__input" value={plan} onChange={e => setPlan(e.target.value)}>
                {PLANS.filter(p => p !== 'master').map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            {error && <div style={{ fontSize: 12, color: 'red', fontFamily: 'var(--mono)' }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
              <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn--solid" disabled={saving}>
                {saving ? 'Creating…' : 'Create user'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ── UsersView ──────────────────────────────────────────── */
function UsersView({ adminUser, adminPlan }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(null)
  const [switching, setSwitching] = useState(null)
  const [copiedId, setCopiedId] = useState(null)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const isMaster = adminPlan === 'master'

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

  const handleDelete = async (userId) => {
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    const res = await fetch('/api/admin-users', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId }),
    })
    if (res.ok) { setUsers(u => u.filter(x => x.id !== userId)); setConfirmDelete(null) }
  }

  function homeForPlan(p, uid) {
    if (p === 'admin' || p === 'master') return '/admin'
    if (p === 'business') return '/business'
    return '/'
  }

  const handleSwitch = async (userId) => {
    setSwitching(userId)
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId, redirectTo: window.location.origin }),
    })
    const json = await res.json()
    setSwitching(null)
    if (json.link) {
      navigator.clipboard.writeText(json.link).catch(() => {})
      setCopiedId(userId)
      setTimeout(() => setCopiedId(null), 2500)
    }
  }

  const sortedUsers = [...users].sort((a, b) => {
    if (a.id === adminUser?.id) return -1
    if (b.id === adminUser?.id) return 1
    return 0
  })
  const filtered = sortedUsers.filter(u => {
    const matchSearch = !search.trim() ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.display_name?.toLowerCase().includes(search.toLowerCase())
    const matchPlan = planFilter === 'all' || u.plan === planFilter
    return matchSearch && matchPlan
  })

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
      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={u => setUsers(prev => [u, ...prev])}
          adminPlan={adminPlan}
        />
      )}
      <div className="users-toolbar">
        <input
          className="biz-form__input"
          type="search"
          placeholder="Search name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 260 }}
        />
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {['all', ...PLANS].map(p => {
            const s = PLAN_COLORS[p] || { bg: 'var(--surface-2)', color: 'var(--ink-3)' }
            const active = planFilter === p
            return (
              <button
                key={p}
                onClick={() => setPlanFilter(p)}
                style={{
                  fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
                  padding: '4px 10px', border: '1px solid',
                  borderColor: active ? 'transparent' : 'var(--hairline)',
                  background: active ? s.bg : 'transparent',
                  color: active ? s.color : 'var(--ink-3)',
                  cursor: 'pointer', transition: 'all 120ms',
                }}
              >{p}</button>
            )
          })}
        </div>
        <span className="users-count" style={{ whiteSpace: 'nowrap' }}>
          {filtered.length} user{filtered.length !== 1 ? 's' : ''}
        </span>
        <button className="btn btn--solid" onClick={() => setShowCreate(true)}
          style={{ marginLeft: 'auto', fontSize: 12, padding: '7px 16px', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
          <IcoPlus /> Create user
        </button>
      </div>

      <div className="users-list">
        <div className="users-list__head">
          <span />
          <span>User</span>
          <span>Plan</span>
          <span>Change plan</span>
          <span>Actions</span>
        </div>

        {filtered.map(u => {
          const isSelf = u.id === adminUser?.id
          const isTargetMaster = u.plan === 'master'
          const isTargetAdmin = u.plan === 'admin'
          const locked = isTargetMaster && !isMaster
          const canDelete = !isSelf && !locked && (!isTargetAdmin || isMaster)
          const pc = PLAN_COLORS[u.plan] || PLAN_COLORS.free
          const initial = (u.display_name || u.email || '?')[0].toUpperCase()
          const creator = u.created_by ? sortedUsers.find(x => x.id === u.created_by) : null
          const creatorLabel = creator
            ? (creator.display_name || creator.email?.split('@')[0] || 'admin')
            : null
          return (
            <div key={u.id} className={'users-row' + (isSelf ? ' users-row--self' : '') + (locked ? ' users-row--locked' : '')}>
              <div>
                <div className="users-avatar" style={u.avatar_url ? { overflow: 'hidden' } : { background: pc.bg, color: pc.color }}>
                  {u.avatar_url
                    ? <img src={u.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : initial
                  }
                </div>
              </div>

              <div>
                <div className="users-name">
                  {u.plan === 'business' && u.display_name
                    ? <Link to={`/brand/${u.id}`} state={{ from: 'users' }} style={{ color: 'inherit', textDecoration: 'none', borderBottom: '1px solid var(--hairline)' }}>{u.display_name}</Link>
                    : (u.display_name || <span style={{ color: 'var(--ink-3)', fontWeight: 400 }}>No name</span>)
                  }
                  {isSelf && <span className="users-self-tag">you</span>}
                </div>
                <div className="users-email">{u.email}</div>
                {creatorLabel && (
                  <div style={{ fontSize: 10, color: 'var(--ink-3)', fontFamily: 'var(--mono)', marginTop: 2, letterSpacing: '0.04em' }}>
                    created by {creatorLabel}
                  </div>
                )}
              </div>

              <div><PlanBadge plan={u.plan} /></div>

              <div>
                {isTargetMaster ? (
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>—</span>
                ) : (
                  <select
                    className="biz-form__input"
                    value={u.plan}
                    onChange={e => handlePlanChange(u.id, e.target.value)}
                    disabled={saving === u.id || isSelf}
                    style={{ fontSize: 12, padding: '5px 8px', width: '100%', opacity: isSelf ? 0.4 : 1 }}
                  >
                    {PLANS.filter(p => p !== 'master').map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                {!isSelf && !locked && (
                  <button
                    className="biz-btn-edit"
                    onClick={() => handleSwitch(u.id)}
                    disabled={switching === u.id}
                    style={{ fontSize: 11, padding: '5px 10px', whiteSpace: 'nowrap' }}
                    title="Copy a one-time login link"
                  >
                    {switching === u.id ? '…' : copiedId === u.id ? '✓ Copied' : 'Login link'}
                  </button>
                )}
                {canDelete && (
                  confirmDelete === u.id ? (
                    <>
                      <button className="biz-btn-delete is-confirm" onClick={() => handleDelete(u.id)} style={{ fontSize: 11, padding: '5px 10px', whiteSpace: 'nowrap' }}>Confirm?</button>
                      <button className="biz-btn-cancel" onClick={() => setConfirmDelete(null)}>×</button>
                    </>
                  ) : (
                    <button className="biz-btn-delete" onClick={() => setConfirmDelete(u.id)} style={{ fontSize: 11, padding: '5px 10px', whiteSpace: 'nowrap' }}>Delete</button>
                  )
                )}
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div style={{ padding: '48px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
            No users found
          </div>
        )}
      </div>
    </div>
  )
}

/* ── SettingsView ───────────────────────────────────────── */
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
    <form onSubmit={handleSave} style={{ maxWidth: 600 }}>

      {/* Status strip */}
      <div className="sset-status">
        <div className={'sset-status__pill' + (settings.maintenance_mode ? ' is-warn' : ' is-ok')}>
          <span className="sset-status__dot" />
          {settings.maintenance_mode ? 'Maintenance mode active' : 'Platform live'}
        </div>
        <div className={'sset-status__pill' + (settings.business_signups_open ? ' is-ok' : ' is-dim')}>
          <span className="sset-status__dot" />
          Business applications {settings.business_signups_open ? 'open' : 'closed'}
        </div>
        <div className={'sset-status__pill' + ((settings.free_signups_open !== false) ? ' is-ok' : ' is-dim')}>
          <span className="sset-status__dot" />
          Free sign-ups {settings.free_signups_open !== false ? 'open' : 'closed'}
        </div>
        {settings.announcement_enabled && (
          <div className="sset-status__pill is-info">
            <span className="sset-status__dot" />
            Announcement live
          </div>
        )}
      </div>

      {/* Access */}
      <div className="settings-card">
        <div className="settings-card__head">
          <div className="settings-card__kicker">Access</div>
          <div className="settings-card__hint">Control who can reach the platform and what they can do.</div>
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">Maintenance mode</div>
            <div className="settings-row__desc">All non-admin visitors are redirected to a maintenance screen.</div>
          </div>
          <button
            type="button"
            className={'settings-toggle' + (settings.maintenance_mode ? ' is-on' : '')}
            onClick={() => set('maintenance_mode', !settings.maintenance_mode)}
            aria-label="Toggle maintenance mode"
          />
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">Free sign-ups</div>
            <div className="settings-row__desc">Allow visitors to create free accounts. Disabling blocks new registrations without affecting existing users.</div>
          </div>
          <button
            type="button"
            className={'settings-toggle' + (settings.free_signups_open !== false ? ' is-on' : '')}
            onClick={() => set('free_signups_open', settings.free_signups_open === false ? true : false)}
            aria-label="Toggle free sign-ups"
          />
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">Business applications</div>
            <div className="settings-row__desc">Allow sellers to apply for a Business account from the Plans page.</div>
          </div>
          <button
            type="button"
            className={'settings-toggle' + (settings.business_signups_open ? ' is-on' : '')}
            onClick={() => set('business_signups_open', !settings.business_signups_open)}
            aria-label="Toggle business applications"
          />
        </div>
      </div>

      {/* Announcement */}
      <div className="settings-card">
        <div className="settings-card__head">
          <div className="settings-card__kicker">Announcement</div>
          <div className="settings-card__hint">Show a platform-wide banner to all logged-in users.</div>
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">Enable banner</div>
            <div className="settings-row__desc">Displays the announcement text at the top of every page.</div>
          </div>
          <button
            type="button"
            className={'settings-toggle' + (settings.announcement_enabled ? ' is-on' : '')}
            onClick={() => set('announcement_enabled', !settings.announcement_enabled)}
            aria-label="Toggle announcement banner"
          />
        </div>
        <div className="settings-card__body--padded" style={{ borderTop: '1px solid var(--hairline)' }}>
          <textarea
            className="sset-textarea"
            rows={3}
            placeholder="e.g. We're upgrading servers on Saturday 22 June from 2–4am SGT. Expect brief downtime."
            value={settings.announcement_text || ''}
            onChange={e => set('announcement_text', e.target.value)}
            maxLength={240}
          />
          <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6, textAlign: 'right' }}>
            {(settings.announcement_text || '').length} / 240
          </div>
        </div>
      </div>

      {/* Catalog */}
      <div className="settings-card">
        <div className="settings-card__head">
          <div className="settings-card__kicker">Catalog</div>
          <div className="settings-card__hint">Controls how products appear across the store.</div>
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">"New" badge threshold</div>
            <div className="settings-row__desc">Products added within this many days show a New badge on the catalog.</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <input
              className="biz-form__input"
              type="number" min="1" max="365"
              value={settings.new_badge_days}
              onChange={e => set('new_badge_days', parseInt(e.target.value, 10))}
              style={{ width: 68, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>days</span>
          </div>
        </div>
      </div>

      {/* Virtual try-on limits */}
      <div className="settings-card">
        <div className="settings-card__head">
          <div className="settings-card__kicker">Virtual Try-on</div>
          <div className="settings-card__hint">Monthly try-on limits per tier — applied when Fashn.ai integration goes live.</div>
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">Free tier limit</div>
            <div className="settings-row__desc">Maximum try-ons per month for Free plan users.</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <input
              className="biz-form__input"
              type="number" min="0" max="999"
              value={settings.tryon_limit_free ?? 3}
              onChange={e => set('tryon_limit_free', parseInt(e.target.value, 10))}
              style={{ width: 68, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>/mo</span>
          </div>
        </div>
        <div className="settings-row">
          <div className="settings-row__info">
            <div className="settings-row__title">Member tier limit</div>
            <div className="settings-row__desc">Maximum try-ons per month for Member plan users.</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <input
              className="biz-form__input"
              type="number" min="0" max="999"
              value={settings.tryon_limit_member ?? 20}
              onChange={e => set('tryon_limit_member', parseInt(e.target.value, 10))}
              style={{ width: 68, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}
            />
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>/mo</span>
          </div>
        </div>
      </div>

      {/* Size guide */}
      <div className="settings-card">
        <div className="settings-card__head">
          <div className="settings-card__kicker">Size guide</div>
          <div className="settings-card__hint">Default measurements shown on all product pages · cm</div>
        </div>
        <div className="settings-card__body--padded">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  {['Size', 'Chest', 'Waist', 'Hip'].map(h => (
                    <th key={h} style={{
                      fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.14em',
                      textTransform: 'uppercase', color: 'var(--ink-3)', textAlign: 'left',
                      padding: '0 16px 10px 0', borderBottom: '1px solid var(--hairline)',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {['XS', 'S', 'M', 'L', 'XL'].map(size => {
                  const row = settings.size_guide?.[size] || { chest: '', waist: '', hip: '' }
                  const setRow = (field, val) => set('size_guide', { ...settings.size_guide, [size]: { ...row, [field]: val } })
                  return (
                    <tr key={size}>
                      <td style={{ padding: '8px 16px 8px 0', fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 600, color: 'var(--ink-2)', letterSpacing: '0.06em' }}>{size}</td>
                      {['chest', 'waist', 'hip'].map(field => (
                        <td key={field} style={{ padding: '6px 16px 6px 0' }}>
                          <input className="biz-form__input" value={row[field]}
                            onChange={e => setRow(field, e.target.value)}
                            style={{ width: 108, fontSize: 12, padding: '6px 10px' }}
                            placeholder="e.g. 84–89" />
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="settings-footer">
        <button type="submit" className="btn btn--solid" disabled={saving} style={{ minWidth: 128 }}>
          {saving ? 'Saving…' : 'Save settings'}
        </button>
        {saved && (
          <span className="settings-footer__feedback">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ marginRight: 5 }}>
              <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Saved
          </span>
        )}
        {error && <span className="settings-footer__feedback" style={{ color: 'red' }}>{error}</span>}
      </div>

    </form>
  )
}

/* ── AdminOrdersView ────────────────────────────────────── */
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
  delivered: { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  cancelled: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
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

const AOM_STATUSES = ['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled']
const AOM_HEALTH   = ['all', 'critical', 'warning', 'ok']
const AOM_SORTS    = [
  { v: 'health',  l: 'Health priority' },
  { v: 'recent',  l: 'Most recent' },
  { v: 'orders',  l: 'Most orders' },
  { v: 'revenue', l: 'Revenue' },
]

function AdminOrdersView() {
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
        const { data: profileData } = await supabase
          .from('profiles').select('user_id, display_name').in('user_id', ownerIds)
        if (profileData) {
          const map = {}
          profileData.forEach(p => { map[p.user_id] = p })
          setProfiles(map)
        }
      }
    }
    load()
  }, [])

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
        (o.buyer_email || '').toLowerCase().includes(q)
      )
    })
    .sort((a, b) => {
      if (sortBy === 'health') return HEALTH_ORDER[a.health] - HEALTH_ORDER[b.health]
      if (sortBy === 'orders') return b.orders.length - a.orders.length
      if (sortBy === 'revenue') {
        const rev = g => g.orders.reduce((s, o) => s + parseFloat(o.total_price || 0), 0)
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
  const totalRev    = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + parseFloat(o.total_price || 0), 0)

  const chip = (active) => ({
    fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase',
    padding: '4px 10px', border: '1px solid', cursor: 'pointer', transition: 'all 100ms',
    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
    background: active ? 'var(--ink)' : 'transparent',
    color: active ? 'var(--surface)' : 'var(--ink-3)',
  })

  const hasActiveFilter = statusFilter !== 'all' || healthFilter !== 'all' || q
  const activeFilterCount = (statusFilter !== 'all' ? 1 : 0) + (healthFilter !== 'all' ? 1 : 0) + (q ? 1 : 0)

  return (
    <div>
      {/* KPI strip */}
      <div className="aom-kpi">
        <div className="aom-kpi__cell">
          <div className="aom-kpi__num">{orders.length}</div>
          <div className="aom-kpi__lbl">Total orders</div>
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
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>
        </div>

        <div className="aom-filters__row">
          <div className="aom-filters__group">
            <span className="aom-filters__label">Health</span>
            {AOM_HEALTH.map(h => (
              <button key={h} onClick={() => setHealthFilter(h)} style={chip(healthFilter === h)}>
                {h === 'all' ? 'All' : h}
              </button>
            ))}
          </div>
          <div className="aom-filters__group" style={{ marginLeft: 'auto' }}>
            <span className="aom-filters__label">Sort</span>
            <select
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
              {groups.length} group{groups.length !== 1 ? 's' : ''} · {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} active
            </span>
            <button
              onClick={() => { setStatusFilter('all'); setHealthFilter('all'); setSearch('') }}
              style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', background: 'none', border: '1px solid var(--hairline)', padding: '2px 8px', cursor: 'pointer' }}
            >
              Clear all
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
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="aom-list">
          {groups.map(g => {
            const key = g.owner_id || '__unknown__'
            const profile = g.owner_id ? profiles[g.owner_id] : null
            const isOpen = expanded[key]
            const visibleOrders = statusFilter === 'all' ? g.orders : g.orders.filter(o => o.status === statusFilter)
            const pending = g.orders.filter(o => o.status === 'pending').length
            const stuck = g.orders.filter(isStuck).length

            return (
              <div key={key} className={'aom-biz' + (isOpen ? ' is-open' : '')}>
                <button className="aom-biz__head" onClick={() => setExpanded(prev => ({ ...prev, [key]: !isOpen }))}>
                  <span className={'aom-biz__dot aom-biz__dot--' + g.health} />
                  <div className="aom-biz__info">
                    <div className="aom-biz__name">
                      {profile?.display_name || g.brand || 'Unknown seller'}
                    </div>
                    <div className="aom-biz__meta">
                      {visibleOrders.length}{statusFilter !== 'all' ? ` ${statusFilter}` : ''} order{visibleOrders.length !== 1 ? 's' : ''}
                      {statusFilter === 'all' && pending > 0 && ` · ${pending} pending`}
                      {stuck > 0 && <span className="aom-biz__stuck-flag"> · {stuck} stuck</span>}
                    </div>
                  </div>
                  {g.owner_id && (
                    <span
                      className="aom-biz__profile-link"
                      role="link"
                      tabIndex={-1}
                      onClick={e => { e.stopPropagation(); navigate(`/brand/${g.owner_id}`) }}
                    >
                      Profile
                    </span>
                  )}
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"
                    className={'aom-biz__chevron' + (isOpen ? ' is-open' : '')}>
                    <path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>

                {isOpen && (
                  <div className="aom-biz__orders">
                    {visibleOrders.map(o => (
                      <div key={o.id} className="aom-order">
                        <div className="aom-order__left">
                          <span className="aom-order__product">{o.product_name}</span>
                          <span className="aom-order__detail">
                            {[o.size, o.color, o.quantity > 1 ? `×${o.quantity}` : null].filter(Boolean).join(' · ')}
                            {o.total_price ? ` · S$${parseFloat(o.total_price).toFixed(2)}` : ''}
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
                            title="View receipt"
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

      {receiptGroup && (
        <AdminReceiptModal
          group={receiptGroup}
          profile={buyerProfiles[receiptGroup.userId] || {}}
          profileLoading={receiptProfileLoading}
          onClose={() => setReceiptGroup(null)}
        />
      )}
    </div>
  )
}

/* ── BroadcastView ─────────────────────────────────────── */
function BroadcastView() {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [segment, setSegment] = useState('all')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [confirmed, setConfirmed] = useState(false)

  const handleSend = async () => {
    if (!confirmed) { setConfirmed(true); return }
    setSending(true)
    setError(null)
    setResult(null)
    setConfirmed(false)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/admin-broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ subject, body, segment }),
      })
      const json = await res.json()
      if (!res.ok || json.error) { setError(json.error || 'Failed to send'); return }
      setResult(json)
      setSubject('')
      setBody('')
    } catch (e) {
      setError(e.message)
    } finally {
      setSending(false)
    }
  }

  const SEGMENTS = [
    { value: 'all',      label: 'Everyone' },
    { value: 'members',  label: 'Members only' },
    { value: 'business', label: 'Business accounts' },
    { value: 'free',     label: 'Free users' },
  ]

  return (
    <div style={{ maxWidth: 620 }}>
      {result && (
        <div style={{ marginBottom: 24, padding: '14px 18px', background: '#f0faf4', border: '1px solid #a8d8b9', fontFamily: 'var(--mono)', fontSize: 12, color: '#2a7a4b' }}>
          Sent to {result.sent} of {result.total} recipient{result.total !== 1 ? 's' : ''}.
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 16, padding: '10px 14px', background: '#fdf0f0', border: '1px solid #e8b4b4', fontFamily: 'var(--mono)', fontSize: 12, color: '#b83232' }}>
          {error}
        </div>
      )}

      <div className="biz-form__field" style={{ marginBottom: 16 }}>
        <label className="biz-form__label">Audience</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SEGMENTS.map(s => (
            <button key={s.value} type="button"
              onClick={() => setSegment(s.value)}
              style={{
                padding: '6px 14px', border: '1px solid', fontFamily: 'var(--mono)', fontSize: 11,
                letterSpacing: '0.06em', cursor: 'pointer', transition: 'all 120ms',
                borderColor: segment === s.value ? 'var(--ink)' : 'var(--hairline)',
                background: segment === s.value ? 'var(--ink)' : 'transparent',
                color: segment === s.value ? 'var(--surface)' : 'var(--ink-3)',
              }}
            >{s.label}</button>
          ))}
        </div>
      </div>

      <div className="biz-form__field" style={{ marginBottom: 16 }}>
        <label className="biz-form__label">Subject *</label>
        <input className="biz-form__input" value={subject} onChange={e => { setSubject(e.target.value); setConfirmed(false) }} maxLength={120} placeholder="Summer sale — 20% off everything" />
      </div>

      <div className="biz-form__field" style={{ marginBottom: 20 }}>
        <label className="biz-form__label">Message *</label>
        <textarea className="biz-form__input biz-form__textarea sset-textarea"
          value={body} onChange={e => { setBody(e.target.value); setConfirmed(false) }}
          rows={8} maxLength={4000}
          placeholder="Write your email body here. Plain text — line breaks are preserved."
        />
        <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 4 }}>{body.length}/4000</div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {!confirmed ? (
          <button className="btn btn--solid"
            disabled={sending || !subject.trim() || !body.trim()}
            onClick={handleSend}
            style={{ fontSize: 12, padding: '9px 22px' }}>
            {sending ? 'Sending…' : 'Send broadcast'}
          </button>
        ) : (
          <>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>Send to all {SEGMENTS.find(s => s.value === segment)?.label.toLowerCase()}?</span>
            <button className="btn btn--ghost" onClick={() => setConfirmed(false)} style={{ fontSize: 11, padding: '7px 14px' }}>Cancel</button>
            <button className="btn btn--solid" onClick={handleSend} disabled={sending}
              style={{ fontSize: 11, padding: '7px 14px', background: '#c0392b', borderColor: '#c0392b' }}>
              {sending ? 'Sending…' : 'Confirm send'}
            </button>
          </>
        )}
      </div>
      <div style={{ marginTop: 16, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', lineHeight: 1.8 }}>
        Only sends to users who have not opted out of marketing emails.
      </div>
    </div>
  )
}

/* ── AdminDiscountCodesView ────────────────────────────── */
function AdminDiscountCodesView() {
  const [codes, setCodes] = useState([])
  const [businesses, setBusinesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '', scope: 'global', target_owner_id: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [bizSearch, setBizSearch] = useState('')
  const [bizPickerOpen, setBizPickerOpen] = useState(false)
  const bizPickerRef = useRef(null)

  const fetchAll = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    setLoading(true)
    const [codesRes, bizRes] = await Promise.all([
      fetch('/api/discount-codes?action=list', { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch('/api/discount-codes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'list-businesses' }) }).then(r => r.json()),
    ])
    if (codesRes.codes) setCodes(codesRes.codes)
    if (bizRes.businesses) setBusinesses(bizRes.businesses)
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [])

  useEffect(() => {
    if (!bizPickerOpen) return
    const close = (e) => { if (bizPickerRef.current && !bizPickerRef.current.contains(e.target)) setBizPickerOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [bizPickerOpen])

  const handleCreate = async () => {
    if (!form.code.trim() || !form.discount_value) return
    setSaving(true); setError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/discount-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'create', ...form }),
    })
    const json = await res.json()
    setSaving(false)
    if (json.error) { setError(json.error); return }
    setForm({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '', scope: 'global', target_owner_id: '' })
    setBizSearch('')
    fetchAll()
  }

  const handleDelete = async (id) => {
    const { data: { session } } = await supabase.auth.getSession()
    await fetch('/api/discount-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'delete', id }),
    })
    setCodes(prev => prev.filter(c => c.id !== id))
  }

  const selectedBiz = businesses.find(b => b.user_id === form.target_owner_id)
  const filteredBiz = businesses.filter(b =>
    !bizSearch.trim() || b.label.toLowerCase().includes(bizSearch.toLowerCase())
  )

  return (
    <div style={{ marginTop: 40 }}>
      <div className="portal__section-title">Discount codes</div>
      <div className="settings-card" style={{ marginBottom: 32 }}>
        <div className="settings-card__head">
          <div className="settings-card__kicker">Create a discount code</div>
          <div className="settings-card__hint">Global codes apply to any cart. Business-specific codes only discount items from that seller.</div>
        </div>
        <div className="settings-card__body--padded">
          {error && <div style={{ marginBottom: 12, padding: '8px 12px', background: '#fdf0f0', border: '1px solid #e8b4b4', fontFamily: 'var(--mono)', fontSize: 11, color: '#b83232' }}>{error}</div>}

          {/* Scope toggle */}
          <div className="biz-form__field" style={{ marginBottom: 16 }}>
            <label className="biz-form__label">Scope</label>
            <div style={{ display: 'flex', gap: 0 }}>
              {[{ v: 'global', l: 'Global' }, { v: 'business', l: 'Business-specific' }].map(({ v, l }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, scope: v, target_owner_id: '' }))}
                  style={{
                    flex: 1, padding: '8px 16px', border: '1px solid', fontFamily: 'var(--mono)', fontSize: 11,
                    letterSpacing: '0.06em', cursor: 'pointer', transition: 'all 120ms',
                    borderColor: form.scope === v ? 'var(--ink)' : 'var(--hairline)',
                    background: form.scope === v ? 'var(--ink)' : 'transparent',
                    color: form.scope === v ? 'var(--surface)' : 'var(--ink-3)',
                    marginRight: v === 'global' ? -1 : 0,
                  }}
                >{l}</button>
              ))}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6 }}>
              {form.scope === 'global' ? 'Applies to all items in the buyer\'s cart.' : 'Applies only to items from the selected seller.'}
            </div>
          </div>

          {/* Business picker — only shown for business scope */}
          {form.scope === 'business' && (
            <div className="biz-form__field" style={{ marginBottom: 16 }}>
              <label className="biz-form__label">Target seller</label>
              {selectedBiz ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#f4f8ff', border: '1px solid #c0d4f0' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 12, fontWeight: 600, flexShrink: 0, overflow: 'hidden' }}>
                    {selectedBiz.avatar_url
                      ? <img src={selectedBiz.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : selectedBiz.label[0]?.toUpperCase()
                    }
                  </div>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{selectedBiz.label}</span>
                  <button type="button" onClick={() => { setForm(f => ({ ...f, target_owner_id: '' })); setBizSearch(''); setBizPickerOpen(true) }}
                    style={{ background: 'none', border: 'none', fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', cursor: 'pointer', textDecoration: 'underline' }}>
                    Change
                  </button>
                </div>
              ) : (
                <div style={{ position: 'relative' }} ref={bizPickerRef}>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="biz-form__input"
                      placeholder="Search sellers…"
                      value={bizSearch}
                      onChange={e => { setBizSearch(e.target.value); setBizPickerOpen(true) }}
                      onFocus={() => setBizPickerOpen(true)}
                      autoComplete="off"
                      style={{ paddingRight: 32 }}
                    />
                    {bizPickerOpen && (
                      <button
                        type="button"
                        onClick={() => { setBizPickerOpen(false); setBizSearch('') }}
                        style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 18, lineHeight: 1, padding: '0 2px' }}
                        aria-label="Close"
                      >×</button>
                    )}
                  </div>
                  {bizPickerOpen && filteredBiz.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--hairline)', borderTop: 'none', zIndex: 10, maxHeight: 220, overflowY: 'auto', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
                      {filteredBiz.map(b => (
                        <button
                          key={b.user_id}
                          type="button"
                          onClick={() => { setForm(f => ({ ...f, target_owner_id: b.user_id })); setBizSearch(''); setBizPickerOpen(false) }}
                          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'none', border: 'none', borderBottom: '1px solid var(--hairline)', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'none'}
                        >
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 13, fontWeight: 600, flexShrink: 0, color: 'var(--ink)', overflow: 'hidden' }}>
                            {b.avatar_url
                              ? <img src={b.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : b.label[0]?.toUpperCase()
                            }
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.label}</div>
                            {b.email && <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.email}</div>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {bizPickerOpen && filteredBiz.length === 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--hairline)', borderTop: 'none', zIndex: 10, padding: '14px 12px', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>
                      {bizSearch ? `No sellers match "${bizSearch}"` : 'No business accounts found'}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10, marginBottom: 16 }}>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Code</label>
              <input className="biz-form__input" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="GLOBAL10" style={{ textTransform: 'uppercase', fontFamily: 'var(--mono)' }} />
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Type</label>
              <select className="biz-form__input" value={form.discount_type} onChange={e => setForm(f => ({ ...f, discount_type: e.target.value }))}>
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (S$)</option>
              </select>
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Value</label>
              <input className="biz-form__input" type="number" min="0" value={form.discount_value} onChange={e => setForm(f => ({ ...f, discount_value: e.target.value }))} placeholder={form.discount_type === 'percent' ? '10' : '15'} />
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Max uses</label>
              <input className="biz-form__input" type="number" min="1" value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))} placeholder="Unlimited" />
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Expires</label>
              <input className="biz-form__input" type="date" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
            </div>
          </div>

          <button type="button" className="btn btn--solid" onClick={handleCreate}
            disabled={saving || !form.code.trim() || !form.discount_value || (form.scope === 'business' && !form.target_owner_id)}
            style={{ fontSize: 12, padding: '8px 20px' }}>
            {saving ? 'Creating…' : '+ Create code'}
          </button>

          {loading ? (
            <div style={{ marginTop: 20, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>Loading…</div>
          ) : codes.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div className="biz-form__label" style={{ marginBottom: 8 }}>All codes ({codes.length})</div>
              <div className="biz-table-wrap">
                <table className="biz-table" style={{ fontSize: 12 }}>
                  <thead><tr><th>Code</th><th>Applied to</th><th>Discount</th><th>Used</th><th>Limit</th><th>Expires</th><th></th></tr></thead>
                  <tbody>
                    {codes.map(dc => {
                      const biz = dc.scope === 'business' ? businesses.find(b => b.user_id === dc.owner_id) : null
                      return (
                        <tr key={dc.id} style={{ opacity: dc.active ? 1 : 0.45 }}>
                          <td style={{ fontFamily: 'var(--mono)', fontWeight: 600 }}>{dc.code}</td>
                          <td>
                            {dc.scope === 'global' ? (
                              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: '#1a5c9e', background: '#eaf1fb', padding: '2px 7px', display: 'inline-block' }}>global</span>
                            ) : (
                              <span style={{ fontSize: 12, fontWeight: 500 }}>
                                {biz?.label || <span style={{ fontFamily: 'var(--mono)', color: 'var(--ink-3)', fontSize: 10 }}>{dc.owner_id?.slice(0, 8)}…</span>}
                              </span>
                            )}
                          </td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.discount_type === 'percent' ? `${dc.discount_value}%` : `S$${dc.discount_value}`}</td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.used_count || 0}</td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.max_uses ?? '∞'}</td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.expires_at ? new Date(dc.expires_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: '2-digit' }) : '—'}</td>
                          <td><button onClick={() => handleDelete(dc.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 16, padding: '0 4px' }} aria-label="Delete">×</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const ANALYTICS_CATEGORIES = ['All', 'Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
const TOP_N_OPTIONS = [5, 10, 20, 50]

/* ── AnalyticsView ──────────────────────────────────────── */
function AnalyticsView() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('views')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('all')
  const [topN, setTopN] = useState(10)

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('id, name, brand, category, view_count, published'),
      supabase.from('saved_items').select('product_id'),
      supabase.from('subscriptions').select('plan'),
    ]).then(([{ data: products }, { data: saved }, { data: subs }]) => {
      const saveCounts = {}
      saved?.forEach(r => { saveCounts[r.product_id] = (saveCounts[r.product_id] || 0) + 1 })

      const planCounts = {}
      subs?.forEach(s => { planCounts[s.plan] = (planCounts[s.plan] || 0) + 1 })

      const catCounts = {}
      products?.forEach(p => { catCounts[p.category] = (catCounts[p.category] || 0) + 1 })

      const enriched = (products || []).map(p => ({ ...p, saves: saveCounts[p.id] || 0 }))

      setData({
        products: enriched,
        planCounts,
        catCounts,
        totalViews: enriched.reduce((s, p) => s + (p.view_count || 0), 0),
        totalSaves: enriched.reduce((s, p) => s + p.saves, 0),
      })
      setLoading(false)
    })
  }, [])

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading analytics…
    </div>
  )

  const { products, planCounts, catCounts, totalViews, totalSaves } = data
  const totalUsers = Object.values(planCounts).reduce((s, n) => s + n, 0)

  const filteredProducts = products
    .filter(p => categoryFilter === 'All' || p.category === categoryFilter)
    .filter(p => statusFilter === 'all' || (statusFilter === 'live' ? p.published !== false : p.published === false))
    .sort((a, b) => sortBy === 'views'
      ? (b.view_count || 0) - (a.view_count || 0)
      : b.saves - a.saves
    )
    .slice(0, topN)

  const filterChipStyle = (active) => ({
    fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
    padding: '4px 10px', border: '1px solid', cursor: 'pointer', transition: 'all 120ms',
    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
    background: active ? 'var(--ink)' : 'transparent',
    color: active ? 'var(--surface)' : 'var(--ink-3)',
  })

  return (
    <div>
      {/* Summary stats */}
      <div className="portal__stats" style={{ margin: '0 0 40px' }}>
        {[
          { label: 'Total products', value: products.length },
          { label: 'Total views',    value: totalViews.toLocaleString() },
          { label: 'Total saves',    value: totalSaves },
          { label: 'Total users',    value: totalUsers },
        ].map(({ label, value }) => (
          <div key={label} className="portal__stat">
            <div className="portal__stat__num">{value}</div>
            <div className="portal__stat__label">{label}</div>
          </div>
        ))}
      </div>

      {/* Product table filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        {/* Sort by */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Sort</span>
          {[{ v: 'views', l: 'Views' }, { v: 'saves', l: 'Saves' }].map(({ v, l }) => (
            <button key={v} onClick={() => setSortBy(v)} style={filterChipStyle(sortBy === v)}>{l}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--hairline)' }} />

        {/* Category */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Category</span>
          {ANALYTICS_CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategoryFilter(c)} style={filterChipStyle(categoryFilter === c)}>{c}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--hairline)' }} />

        {/* Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Status</span>
          {[{ v: 'all', l: 'All' }, { v: 'live', l: 'Live' }, { v: 'draft', l: 'Draft' }].map(({ v, l }) => (
            <button key={v} onClick={() => setStatusFilter(v)} style={filterChipStyle(statusFilter === v)}>{l}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--hairline)' }} />

        {/* Top N */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Show</span>
          {TOP_N_OPTIONS.map(n => (
            <button key={n} onClick={() => setTopN(n)} style={filterChipStyle(topN === n)}>Top {n}</button>
          ))}
        </div>
      </div>

      {/* Product count summary */}
      <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', marginBottom: 12, letterSpacing: '0.04em' }}>
        Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
        {categoryFilter !== 'All' && ` in ${categoryFilter}`}
        {statusFilter !== 'all' && ` · ${statusFilter}`}
        {' · '}ranked by {sortBy}
      </div>

      {/* Top products table */}
      <div className="biz-table-wrap" style={{ marginBottom: 40 }}>
        <table className="biz-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Product</th>
              <th>Brand</th>
              <th>Category</th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => setSortBy('views')}>
                Views {sortBy === 'views' && '↓'}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => setSortBy('saves')}>
                Saves {sortBy === 'saves' && '↓'}
              </th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px 0', color: 'var(--ink-3)' }}>No products match the current filters.</td></tr>
            ) : filteredProducts.map((p, i) => (
              <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${p.id}`, { state: { from: 'analytics', backTo: '/admin?view=analytics' } })}>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', width: 32 }}>{i + 1}</td>
                <td style={{ fontWeight: 500, fontSize: 13 }}>{p.name}</td>
                <td style={{ fontSize: 12, color: 'var(--ink-2)' }}>{p.brand}</td>
                <td><span className="biz-badge">{p.category}</span></td>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: sortBy === 'views' ? 600 : 400 }}>
                  {(p.view_count || 0).toLocaleString()}
                </td>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: sortBy === 'saves' ? 600 : 400 }}>
                  {p.saves}
                </td>
                <td>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: p.published !== false ? 'var(--accent)' : 'var(--ink-3)' }}>
                    {p.published !== false ? 'Live' : 'Draft'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Plan distribution + Category breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'start' }}>
        <div>
          <div className="portal__section-title">User plan distribution</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PLANS.map(p => {
              const count = planCounts[p] || 0
              const pct = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0
              const s = PLAN_COLORS[p] || PLAN_COLORS.free
              return (
                <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.12em',
                    textTransform: 'uppercase', width: 60, flexShrink: 0,
                    background: s.bg, color: s.color, textAlign: 'center', padding: '3px 0',
                  }}>{p}</span>
                  <div style={{ flex: 1, height: 6, background: 'var(--hairline)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--ink)', borderRadius: 3, minWidth: count > 0 ? 4 : 0 }} />
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-2)', width: 28, textAlign: 'right' }}>{count}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', width: 32, textAlign: 'right' }}>{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>

        <div>
          <div className="portal__section-title">Products by category</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(catCounts).sort((a, b) => b[1] - a[1]).map(([cat, count]) => {
              const pct = products.length > 0 ? Math.round((count / products.length) * 100) : 0
              return (
                <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em',
                    textTransform: 'uppercase', color: 'var(--ink-3)', width: 76, flexShrink: 0,
                  }}>{cat}</span>
                  <div style={{ flex: 1, height: 6, background: 'var(--hairline)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--ink-2)', borderRadius: 3, minWidth: count > 0 ? 4 : 0 }} />
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-2)', width: 28, textAlign: 'right' }}>{count}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', width: 32, textAlign: 'right' }}>{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── ReportsView ────────────────────────────────────────── */
const CAT_COLOR = { bug: 'var(--accent)', feature: '#2a7a4a', other: 'var(--ink-3)' }
const CAT_LABEL = { bug: 'Bug', feature: 'Feature request', other: 'Other' }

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

function ReportDetailModal({ report, onClose, onResolve, onReopen, resolving }) {
  const ref = useRef(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const dateStr = new Date(report.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })
  const timeStr = new Date(report.created_at).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })

  return createPortal(
    <div className="rmodal__scrim" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="rmodal" ref={ref}>
        <button className="rmodal__close" onClick={onClose} aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
        </button>

        <div className="rmodal__cat" style={{ color: CAT_COLOR[report.category] }}>
          {CAT_LABEL[report.category] || report.category}
        </div>
        <h2 className="rmodal__title">{report.title}</h2>

        <hr className="rmodal__divider" />

        <p className="rmodal__desc">{report.description}</p>

        <hr className="rmodal__divider" />

        <div className="rmodal__meta">
          <div className="rmodal__meta-row">
            <span className="rmodal__meta-label">From</span>
            <span className="rmodal__meta-val">{report.user_name}</span>
          </div>
          <div className="rmodal__meta-row">
            <span className="rmodal__meta-label">Email</span>
            <a href={`mailto:${report.user_email}`} className="rmodal__meta-link">{report.user_email}</a>
          </div>
          <div className="rmodal__meta-row">
            <span className="rmodal__meta-label">Submitted</span>
            <span className="rmodal__meta-val">{dateStr} · {timeStr}</span>
          </div>
          {report.status === 'resolved' && report.resolved_at && (
            <div className="rmodal__meta-row">
              <span className="rmodal__meta-label">Resolved</span>
              <span className="rmodal__meta-val">
                {new Date(report.resolved_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
          )}
        </div>

        <div className="rmodal__actions">
          {report.status === 'open' ? (
            <button
              className="btn btn--solid"
              onClick={() => onResolve(report.id)}
              disabled={resolving === report.id}
            >
              {resolving === report.id ? 'Saving…' : 'Mark resolved'}
              {resolving !== report.id && <span className="btn__arrow">→</span>}
            </button>
          ) : (
            <div className="rmodal__resolved-row">
              <div className="rmodal__resolved-badge">
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Resolved
              </div>
              <button
                className="btn btn--ghost"
                style={{ fontSize: 12, padding: '7px 18px' }}
                onClick={() => onReopen(report.id)}
                disabled={resolving === report.id}
              >
                Reopen
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

function ReportsView({ currentUser }) {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('open')
  const [catFilter, setCatFilter] = useState('all')
  const [resolving, setResolving] = useState(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    supabase.from('reports').select('*').order('created_at', { ascending: false })
      .then(({ data }) => { setReports(data || []); setLoading(false) })
  }, [])

  const handleResolve = async (id) => {
    setResolving(id)
    await supabase.from('reports')
      .update({ status: 'resolved', resolved_by: currentUser.id, resolved_at: new Date().toISOString() })
      .eq('id', id).then(() => {})
    setReports(prev => prev.map(r => r.id === id ? { ...r, status: 'resolved', resolved_at: new Date().toISOString() } : r))
    setSelected(prev => prev?.id === id ? { ...prev, status: 'resolved', resolved_at: new Date().toISOString() } : prev)
    setResolving(null)
  }

  const handleReopen = async (id) => {
    setResolving(id)
    await supabase.from('reports')
      .update({ status: 'open', resolved_by: null, resolved_at: null })
      .eq('id', id).then(() => {})
    setReports(prev => prev.map(r => r.id === id ? { ...r, status: 'open', resolved_by: null, resolved_at: null } : r))
    setSelected(prev => prev?.id === id ? { ...prev, status: 'open', resolved_by: null, resolved_at: null } : prev)
    setResolving(null)
  }

  const openCount = reports.filter(r => r.status === 'open').length
  const resolvedCount = reports.filter(r => r.status === 'resolved').length
  const bugCount = reports.filter(r => r.status === 'open' && r.category === 'bug').length
  const featCount = reports.filter(r => r.status === 'open' && r.category === 'feature').length

  const filtered = reports
    .filter(r => tab === 'open' ? r.status === 'open' : r.status === 'resolved')
    .filter(r => catFilter === 'all' || r.category === catFilter)

  return (
    <div>
      {/* Header strip */}
      <div className="rpt-header">
        <div className="rpt-header__tabs">
          <button className={'rpt-tab' + (tab === 'open' ? ' is-active' : '')} onClick={() => { setTab('open'); setCatFilter('all') }}>
            Open
            {openCount > 0 && <span className="rpt-tab__count">{openCount}</span>}
          </button>
          <button className={'rpt-tab' + (tab === 'resolved' ? ' is-active' : '')} onClick={() => { setTab('resolved'); setCatFilter('all') }}>
            Resolved
            {resolvedCount > 0 && <span className="rpt-tab__count rpt-tab__count--dim">{resolvedCount}</span>}
          </button>
        </div>
        {tab === 'open' && (
          <div className="rpt-header__cats">
            {[['all', 'All'], ['bug', 'Bugs'], ['feature', 'Features'], ['other', 'Other']].map(([val, lbl]) => (
              <button
                key={val}
                className={'rpt-cat-chip' + (catFilter === val ? ' is-active' : '')}
                onClick={() => setCatFilter(val)}
                style={catFilter === val && val !== 'all' ? { color: CAT_COLOR[val], borderColor: CAT_COLOR[val] } : {}}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
          Loading…
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
            {tab === 'open' ? 'No open reports' : 'No resolved reports'}
          </div>
        </div>
      ) : (
        <div className="rpt-list">
          {filtered.map(r => (
            <button key={r.id} className={'rpt-row' + (r.status === 'resolved' ? ' rpt-row--resolved' : '')} onClick={() => setSelected(r)}>
              <div className="rpt-row__left">
                <span className="rpt-row__cat" style={{ color: CAT_COLOR[r.category] }}>
                  {CAT_LABEL[r.category] || r.category}
                </span>
                <span className="rpt-row__title">{r.title}</span>
                <span className="rpt-row__preview">{r.description}</span>
              </div>
              <div className="rpt-row__right">
                <span className="rpt-row__user">{r.user_name}</span>
                <span className="rpt-row__date">{timeAgoReport(r.created_at)}</span>
                <span className="rpt-row__dot" data-status={r.status} />
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="rpt-row__arr">
                  <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <ReportDetailModal
          report={selected}
          onClose={() => setSelected(null)}
          onResolve={handleResolve}
          onReopen={handleReopen}
          resolving={resolving}
        />
      )}
    </div>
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
    if (v === 'reports')   { adminNavigate('/reports'); return }
    if (isUsersRoute || isSettingsRoute || isProductsRoute || isReportsRoute || isOrdersRoute) { adminNavigate('/admin'); return }
    setSearchParams(v === 'home' ? {} : { view: v })
  }

  const h = new Date().getHours()
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const dateStr = new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const shortName = displayName || user?.email?.split('@')[0]

  return (
    <div className="portal-page">

        {/* ── Overview ── */}
        {view === 'home' && !isUsersRoute && !isSettingsRoute && !isProductsRoute && !isReportsRoute && !isOrdersRoute && (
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

            {/* ── Content ── */}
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
                <button className="portal__action" onClick={() => nav('reports')}>
                  <div className="portal__action__icon">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
                      <path d="M2 2h12v10H9l-3 3v-3H2z"/>
                    </svg>
                  </div>
                  <div>
                    <div className="portal__action__title">Reports</div>
                    <div className="portal__action__sub">User-submitted bugs and feedback</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('users')}>
                  <div className="portal__action__icon"><IcoUsers /></div>
                  <div>
                    <div className="portal__action__title">Users</div>
                    <div className="portal__action__sub">Manage accounts and access levels</div>
                  </div>
                </button>
                <button className="portal__action" onClick={() => nav('broadcast')}>
                  <div className="portal__action__icon">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
                      <path d="M1 8h2M13 8h2M4.05 4.05l1.41 1.41M10.54 10.54l1.41 1.41M4.05 11.95l1.41-1.41M10.54 5.46l1.41-1.41"/>
                      <circle cx="8" cy="8" r="3"/>
                    </svg>
                  </div>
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
                <button className="portal__action" onClick={() => nav('analytics')}>
                  <div className="portal__action__icon"><IcoAnalytics /></div>
                  <div>
                    <div className="portal__action__title">Analytics</div>
                    <div className="portal__action__sub">Platform-wide stats and reporting</div>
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

        {/* ── Users ── */}
        {(view === 'users' || isUsersRoute) && (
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

        {/* ── Settings ── */}
        {(view === 'settings' || isSettingsRoute) && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Platform settings</div>
                <div className="portal__content-sub">Catalog, size guide, and access controls</div>
              </div>
            </div>
            <SettingsView />
            <AdminDiscountCodesView />
          </div>
        )}

        {/* ── Analytics ── */}
        {view === 'analytics' && (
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

        {/* ── Orders ── */}
        {(view === 'orders' || isOrdersRoute) && (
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

        {/* ── Reports ── */}
        {(view === 'reports' || isReportsRoute) && (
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

        {/* ── Broadcast ── */}
        {view === 'broadcast' && (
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

    </div>
  )
}
