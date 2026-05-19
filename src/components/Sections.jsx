import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import TryOn from './TryOn.jsx'
import { GarmentSilhouette } from './GarmentSilhouette.jsx'
import { supabase } from '../lib/supabase.js'


const PLAN_COLORS = {
  master:   { bg: '#4a0080', color: '#fff' },
  admin:    { bg: '#9a7a3a', color: '#fff' },
  business: { bg: '#1a3a5c', color: '#fff' },
  member:   { bg: 'var(--accent)', color: 'var(--surface)' },
  free:     { bg: '#5c4a3a', color: '#e8ddd0' },
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export function Nav({ onSignIn, onSignUp, user, onSignOut, onEditTwin, onOpenAccount, plan, displayName, avatarUrl, cartCount = 0, onCartOpen, pendingOrders = 0, pendingOrdersList = [], onNotificationsRead, onDismissNotification, onNotificationClick }) {
  const [scrolled, setScrolled] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const searchInputRef = useRef(null)
  const navNavigate = useNavigate()
  const notifRef = useRef(null)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [switcherUsers, setSwitcherUsers] = useState([])
  const [switcherSearch, setSwitcherSearch] = useState('')
  const [switcherLoading, setSwitcherLoading] = useState(false)
  const [switchingId, setSwitchingId] = useState(null)
  const [switchEmail, setSwitchEmail] = useState('')
  const [switchPassword, setSwitchPassword] = useState('')
  const [switchError, setSwitchError] = useState('')
  const [switchingCreds, setSwitchingCreds] = useState(false)
  const switcherRef = useRef(null)

  const isAdminOrMaster = plan === 'admin' || plan === 'master'

  async function openSwitcher() {
    setUserOpen(false)
    setSwitcherOpen(true)
    setSwitchError('')
    if (isAdminOrMaster) {
      setSwitcherLoading(true)
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/admin-users', { headers: { Authorization: `Bearer ${session?.access_token}` } })
      const json = await res.json()
      setSwitcherUsers((json.users || []).filter(u => u.id !== user?.id && (plan === 'master' || (u.plan !== 'master' && u.plan !== 'admin'))))
      setSwitcherLoading(false)
    }
  }

  function closeSwitcher() {
    setSwitcherOpen(false)
    setSwitcherSearch('')
    setSwitchEmail('')
    setSwitchPassword('')
    setSwitchError('')
  }

  function homeForPlan(p, uid) {
    if (p === 'admin' || p === 'master') return '/admin'
    if (p === 'business') return '/business'
    return '/'
  }

  async function handleSwitch(userId) {
    setSwitchingId(userId)
    const targetUser = switcherUsers.find(u => u.id === userId)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ userId, redirectTo: window.location.origin }),
    })
    const json = await res.json()
    setSwitchingId(null)
    if (json.link) {
      sessionStorage.setItem('sf_switch_redirect', homeForPlan(targetUser?.plan, userId))
      window.location.href = json.link
    }
  }

  async function handleSwitchWithCreds(e) {
    e.preventDefault()
    setSwitchingCreds(true)
    setSwitchError('')
    const { data, error } = await supabase.auth.signInWithPassword({ email: switchEmail.trim(), password: switchPassword })
    setSwitchingCreds(false)
    if (error) { setSwitchError('Incorrect email or password.'); return }
    closeSwitcher()
    const userId = data.user?.id
    const { data: sub } = await supabase.from('subscriptions').select('plan').eq('user_id', userId).single()
    window.location.href = window.location.origin + homeForPlan(sub?.plan, userId)
  }

  const filteredSwitcher = switcherUsers.filter(u =>
    !switcherSearch.trim() ||
    u.email?.toLowerCase().includes(switcherSearch.toLowerCase()) ||
    u.display_name?.toLowerCase().includes(switcherSearch.toLowerCase())
  )

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12)
      setShowScrollTop(window.scrollY > 600)
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 50)
  }, [searchOpen])

  useEffect(() => {
    if (!searchOpen) return
    const onKey = (e) => { if (e.key === 'Escape') { setSearchOpen(false); setSearchQ('') } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [searchOpen])

  function handleSearchSubmit(e) {
    e.preventDefault()
    const q = searchQ.trim()
    setSearchOpen(false)
    setSearchQ('')
    if (q) navNavigate(`/catalog?q=${encodeURIComponent(q)}`)
    else navNavigate('/catalog')
  }

  useEffect(() => {
    if (!userOpen) return
    const close = (e) => { if (!e.target.closest('.nav__avatar-wrap')) setUserOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [userOpen])

  useEffect(() => {
    if (!drawerOpen) return
    const close = (e) => { if (e.key === 'Escape') setDrawerOpen(false) }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [drawerOpen])

  useEffect(() => {
    if (!notifOpen) return
    const close = (e) => { if (!notifRef.current?.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [notifOpen])

  const featuredNotifs = plan === 'business' ? pendingOrdersList.filter(n => n.type === 'featured') : []
  const orderList = plan === 'business' ? pendingOrdersList.filter(n => n.type !== 'featured') : pendingOrdersList
  const notifGroups = plan === 'business' ? (() => {
    const groups = []
    orderList.forEach(order => {
      const key = order.group_id || order.id
      const g = groups.find(g => g.key === key)
      if (g) { g.ids.push(order.id); g.items.push(order) }
      else groups.push({ key, ids: [order.id], items: [order], buyer_email: order.buyer_email, created_at: order.created_at })
    })
    return groups
  })() : []

  const navLinks = user
    ? plan === 'business'
      ? [
          { section: 'Portal' },
          { label: 'Dashboard', to: '/business' },
          { label: 'Orders', to: '/orders' },
          { label: 'Products', to: '/products' },
          { label: 'Analytics', to: '/analytics' },
          { label: 'Settings', to: '/settings' },
          { section: 'Explore' },
          { label: 'Storefront', to: user?.id ? `/brand/${user.id}` : '/business' },
          { label: 'Catalog', to: '/catalog' },
        ]
      : (plan === 'admin' || plan === 'master')
      ? [
          { section: 'Admin' },
          { label: 'Dashboard', to: '/admin' },
          { label: 'Orders', to: '/orders' },
          { label: 'Reports', to: '/reports' },
          { label: 'Users', to: '/users' },
          { label: 'Broadcast', to: '/admin?view=broadcast' },
          { section: 'Platform' },
          { label: 'Products', to: '/products' },
          { label: 'Analytics', to: '/admin?view=analytics' },
          { label: 'Settings', to: '/settings' },
          { label: 'Catalog', to: '/catalog' },
        ]
      : [
          { section: 'Explore' },
          { label: 'Home', to: '/' },
          { label: 'Catalog', to: '/catalog' },
          { label: 'Saved', to: '/saved' },
          { label: 'Virtual Fit', soon: true },
          { section: 'Shopping' },
          { label: 'Orders', to: '/orders' },
          { label: 'History', to: '/history' },
          { section: 'Account' },
          { label: 'Plans', to: '/plans' },
          { label: 'Feedback', to: '/report' },
          { label: 'Settings', action: () => { setDrawerOpen(false); onOpenAccount?.() } },
        ]
    : [
          { label: 'Home', to: '/' },
          { label: 'Catalog', to: '/catalog' },
          { label: 'How it works', hash: 'how' },
          { label: 'Plans & Pricing', hash: 'pricing' },
          { label: 'FAQ', hash: 'faq' },
          { label: 'Virtual Fit', soon: true },
        ]

  return (
    <>
      <nav className={'nav' + (scrolled ? ' is-scrolled' : '')}>
        {/* Left — hamburger + inline links */}
        <div className="nav__left">
          <button
            className={'nav__hamburger' + (drawerOpen ? ' is-open' : '')}
            onClick={() => setDrawerOpen(v => !v)}
            aria-label={drawerOpen ? 'Close menu' : 'Open menu'}
          >
            <span /><span /><span />
          </button>
          {user && plan === 'business' && (
            <div className="nav__inline-links">
              <Link to="/business" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Portal</Link>
              <Link to="/orders" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Orders</Link>
              <Link to="/products" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Products</Link>
            </div>
          )}
          {user && (plan === 'admin' || plan === 'master') && (
            <div className="nav__inline-links">
              <Link to="/admin" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Dashboard</Link>
              <Link to="/orders" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Orders</Link>
              <Link to="/reports" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Reports</Link>
              <Link to="/products" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Products</Link>
            </div>
          )}
          {user && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
            <div className="nav__inline-links">
              <Link to="/catalog" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Catalog</Link>
              <Link to="/saved" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Saved</Link>
              <Link to="/orders" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Orders</Link>
            </div>
          )}
        </div>

        {/* Centre — logo */}
        <Link to="/" className="nav__brand" style={{ textDecoration: 'none' }} onClick={() => { setDrawerOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
          <svg width="24" height="24" viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="11" cy="11" r="3" fill="currentColor" />
          </svg>
          <span>SureFit</span>
        </Link>

        {/* Right — cart + user */}
        <div className="nav__right">
          {user && (plan === 'business' || plan === 'admin' || plan === 'master') && (
            <Link to="/settings" className="nav__settings-btn" aria-label="Settings">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"/>
                <path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>
              </svg>
            </Link>
          )}
          {user && (plan === 'business' || plan === 'admin' || plan === 'master') && (
            <div className="nav__bell-wrap" ref={notifRef}>
              <button
                className={'nav__bell-btn' + (notifOpen ? ' is-open' : '')}
                onClick={() => setNotifOpen(v => !v)}
                aria-label="Notifications"
              >
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="M10 2a6 6 0 0 0-6 6v3l-1.5 2.5h15L16 11V8a6 6 0 0 0-6-6z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                  <path d="M8.5 16.5a1.5 1.5 0 0 0 3 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                </svg>
                {pendingOrders > 0 && <span className="nav__bell-badge">{pendingOrders}</span>}
              </button>

              {notifOpen && (
                <div className="nav__notif-panel">
                  <div className="nav__notif-head">
                    <span className="nav__notif-title">
                      {plan === 'business' ? 'Pending orders' : 'Reports'}
                      {pendingOrdersList.length > 0 && <span style={{ fontFamily: 'var(--mono)', fontSize: 9, marginLeft: 8, opacity: 0.5 }}>{pendingOrdersList.length}</span>}
                    </span>
                    <button className="nav__notif-clear" onClick={() => onNotificationsRead?.()}>
                      Clear all
                    </button>
                  </div>
                  {pendingOrdersList.length === 0 ? (
                    <div className="nav__notif-empty">
                      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true" style={{ opacity: 0.3, marginBottom: 8 }}>
                        <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.2"/>
                        <path d="M10 14l3 3 5-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      All caught up
                    </div>
                  ) : plan === 'business' ? (
                    <div className="nav__notif-list">
                      {featuredNotifs.map(n => (
                        <div key={n.id} className="nav__notif-item nav__notif-item--featured">
                          <button
                            className="nav__notif-item-body"
                            onClick={() => { setNotifOpen(false); navNavigate('/products') }}
                          >
                            <div className="nav__notif-row1">
                              <span className="nav__notif-name">Product featured ★</span>
                              <span className="nav__notif-time">{timeAgo(n.created_at)}</span>
                            </div>
                            <div className="nav__notif-buyer">"{n.product_name}" is now on the homepage</div>
                          </button>
                          <button
                            className="nav__notif-dismiss"
                            onClick={e => { e.stopPropagation(); onDismissNotification?.(n.id) }}
                            aria-label="Dismiss"
                          >×</button>
                        </div>
                      ))}
                      {notifGroups.slice(0, Math.max(0, 6 - featuredNotifs.length)).map(group => {
                        const buyer = group.buyer_email?.split('@')[0] || group.buyer_email
                        const shortId = group.key.slice(0, 8).toUpperCase()
                        const summary = group.items.map(o =>
                          `${o.product_name}${o.size ? ` · ${o.size}` : ''}${o.quantity > 1 ? ` ×${o.quantity}` : ''}`
                        ).join(', ')
                        return (
                          <div key={group.key} className="nav__notif-item">
                            <button
                              className="nav__notif-item-body"
                              onClick={() => { setNotifOpen(false); onNotificationClick?.() }}
                            >
                              <div className="nav__notif-row1">
                                <span className="nav__notif-name">Order from {buyer}</span>
                                <span className="nav__notif-time">{timeAgo(group.created_at)}</span>
                              </div>
                              <div className="nav__notif-orderid">#{shortId}</div>
                              <div className="nav__notif-buyer">{summary}</div>
                            </button>
                            <button
                              className="nav__notif-dismiss"
                              onClick={(e) => { e.stopPropagation(); onDismissNotification?.(group.ids) }}
                              aria-label="Dismiss"
                            >×</button>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="nav__notif-list">
                      {pendingOrdersList.slice(0, 6).map(report => (
                        <div key={report.id} className="nav__notif-item">
                          <button
                            className="nav__notif-item-body"
                            onClick={() => { setNotifOpen(false); onNotificationClick?.() }}
                          >
                            <div className="nav__notif-row1">
                              <span className="nav__notif-name">{report.title}</span>
                              <span className="nav__notif-time">{timeAgo(report.created_at)}</span>
                            </div>
                            <div className="nav__notif-buyer">
                              {report.category} · {report.user_name}
                            </div>
                          </button>
                          <button
                            className="nav__notif-dismiss"
                            onClick={(e) => { e.stopPropagation(); onDismissNotification?.(report.id) }}
                            aria-label="Dismiss"
                          >×</button>
                        </div>
                      ))}
                    </div>
                  )}
                  <Link
                    to={plan === 'business' ? '/orders' : '/reports'}
                    className="nav__notif-footer"
                    onClick={() => setNotifOpen(false)}
                  >
                    {plan === 'business' ? 'View all orders →' : 'View all reports →'}
                  </Link>
                </div>
              )}
            </div>
          )}
          {plan !== 'admin' && plan !== 'master' && plan !== 'business' && (
            <button className="nav__search-btn" onClick={() => setSearchOpen(v => !v)} aria-label="Search">
              <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <circle cx="7.5" cy="7.5" r="5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M11.5 11.5L16 16" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
            </button>
          )}
          {user && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
            <button className="nav__cart-btn" onClick={onCartOpen} aria-label="Open cart">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M4 5h13l-1.5 8H5.5L4 5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                <circle cx="7.5" cy="16" r="1.5" fill="currentColor"/>
                <circle cx="13.5" cy="16" r="1.5" fill="currentColor"/>
                <path d="M2 3h2l1.5 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              {cartCount > 0 && <span className="nav__cart-badge">{cartCount}</span>}
            </button>
          )}

          {user ? (
            <>
            <div className="nav__avatar-wrap">
              <button className="nav__user-btn" onClick={() => setUserOpen(v => !v)} aria-label="Account">
                {avatarUrl
                  ? <img src={avatarUrl} alt="" className="nav__avatar" style={{ objectFit: 'cover' }} />
                  : <span className="nav__avatar">{displayName?.[0]?.toUpperCase()}</span>
                }
                <span className={`nav__plan-badge nav__plan-badge--${plan ?? 'free'}`}>
                  {plan === 'master' ? 'Master' : plan === 'member' ? 'Member' : plan === 'business' ? 'Business' : plan === 'admin' ? 'Admin' : 'Free'}
                </span>
              </button>
              {userOpen && (
                <div className="nav__user-dropdown">
                  <div className="nav__user-email">{user.email}</div>
                  {plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
                    <button className="nav__user-item" onClick={() => { setUserOpen(false); onEditTwin?.() }}>
                      <span>⟳</span>
                      <div>
                        <div>Edit body twin</div>
                        <div className="nav__user-sub">Update your measurements</div>
                      </div>
                    </button>
                  )}
                  <button className="nav__user-item" onClick={() => { setUserOpen(false); onOpenAccount?.() }}>
                    <span>⚙</span>
                    <div>
                      <div>Account settings</div>
                      <div className="nav__user-sub">
                        {plan === 'master' ? 'Master profile & permissions' : plan === 'admin' ? 'Admin profile & permissions' : plan === 'business' ? 'Business profile & plan' : 'Profile, password & billing'}
                      </div>
                    </div>
                  </button>
                  <button className="nav__user-item" onClick={openSwitcher}>
                    <span>⇄</span>
                    <div>
                      <div>Switch account</div>
                      <div className="nav__user-sub">Sign in as another user</div>
                    </div>
                  </button>
                  <button className="nav__user-item nav__user-item--out" onClick={() => { setUserOpen(false); onSignOut() }}>
                    <span>→</span>
                    <div>Sign out</div>
                  </button>
                </div>
              )}
            </div>
            {/* Account switcher modal */}
            {switcherOpen && createPortal(
              <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} onClick={closeSwitcher} />
                <div ref={switcherRef} style={{ position: 'relative', background: 'var(--surface)', width: '100%', maxWidth: 420, maxHeight: '70vh', display: 'flex', flexDirection: 'column', border: '1px solid var(--hairline)' }}>
                  <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 4 }}>Switch account</div>
                      <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--ink)' }}>Sign in as another user</div>
                    </div>
                    <button onClick={closeSwitcher} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: 'var(--ink-3)', lineHeight: 1 }}>×</button>
                  </div>

                  {isAdminOrMaster ? (
                    <>
                      <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--hairline)' }}>
                        <input
                          autoFocus
                          type="search"
                          placeholder="Search name or email…"
                          value={switcherSearch}
                          onChange={e => setSwitcherSearch(e.target.value)}
                          style={{ width: '100%', fontFamily: 'var(--mono)', fontSize: 12, padding: '8px 10px', border: '1px solid var(--hairline)', background: 'var(--surface-2)', color: 'var(--ink)', outline: 'none', boxSizing: 'border-box' }}
                        />
                      </div>
                      <div style={{ overflowY: 'auto', flex: 1 }}>
                        {switcherLoading ? (
                          <div style={{ padding: '32px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>Loading…</div>
                        ) : filteredSwitcher.length === 0 ? (
                          <div style={{ padding: '32px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>No users found</div>
                        ) : filteredSwitcher.map(u => (
                          <button
                            key={u.id}
                            onClick={() => handleSwitch(u.id)}
                            disabled={!!switchingId}
                            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--hairline)', background: 'none', border: 'none', borderBottom: '1px solid var(--hairline)', cursor: switchingId ? 'default' : 'pointer', textAlign: 'left', opacity: switchingId && switchingId !== u.id ? 0.4 : 1, transition: 'background 120ms' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'none'}
                          >
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 13, fontWeight: 600, flexShrink: 0, color: 'var(--ink)', overflow: 'hidden' }}>
                              {u.avatar_url
                                ? <img src={u.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : (u.display_name || u.email || '?')[0].toUpperCase()
                              }
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.display_name || <span style={{ color: 'var(--ink-3)', fontWeight: 400 }}>No name</span>}</div>
                              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                            </div>
                            {switchingId === u.id ? (
                              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', flexShrink: 0 }}>…</span>
                            ) : (() => {
                              const p = u.plan || 'free'
                              const s = PLAN_COLORS[p] || PLAN_COLORS.free
                              return (
                                <span style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.12em', textTransform: 'uppercase', padding: '3px 0', background: s.bg, color: s.color, display: 'inline-block', width: 64, textAlign: 'center', flexShrink: 0 }}>
                                  {p}
                                </span>
                              )
                            })()}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <form onSubmit={handleSwitchWithCreds} style={{ padding: '24px 24px 28px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <label className="field">
                        <span className="field__lbl">Email</span>
                        <input autoFocus type="email" value={switchEmail} onChange={e => setSwitchEmail(e.target.value)} placeholder="account@email.com" required />
                      </label>
                      <label className="field">
                        <span className="field__lbl">Password</span>
                        <input type="password" value={switchPassword} onChange={e => setSwitchPassword(e.target.value)} placeholder="••••••••" required />
                      </label>
                      {switchError && <div style={{ fontSize: 12, color: '#b83232' }}>{switchError}</div>}
                      <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={switchingCreds}>
                        {switchingCreds ? 'Switching…' : 'Switch account'}{!switchingCreds && <span className="btn__arrow">→</span>}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            , document.body)}
            </>
          ) : (
            <div className="nav__auth-btns">
              <button className="btn btn--ghost nav__auth-ghost" onClick={onSignIn}>Sign in</button>
              <button className="btn btn--solid nav__auth-solid" onClick={onSignUp}>Join</button>
            </div>
          )}
        </div>
      </nav>

      {/* Nav drawer */}
      {drawerOpen && <div className="nav__drawer-scrim" onClick={() => setDrawerOpen(false)} />}
      <div className={'nav__drawer' + (drawerOpen ? ' is-open' : '') + ((plan === 'business' || plan === 'admin' || plan === 'master') ? ' nav__drawer--dark' : '')} aria-hidden={!drawerOpen}>
        <div className="nav__drawer-inner">
          <div className="nav__drawer-links">
            {navLinks.map((l, i) =>
              l.section
                ? <div key={i} className="nav__drawer-section">{l.section}</div>
                : l.header
                ? <div key={i} className="nav__drawer-section">{l.header}</div>
                : l.divider
                ? <hr key={i} className="nav__drawer-divider" />
                : l.to
                ? <Link key={l.label} to={l.to} className="nav__drawer-link" onClick={() => setDrawerOpen(false)}>{l.label}</Link>
                : l.hash
                ? <button key={l.label} className="nav__drawer-link nav__drawer-link--btn" onClick={() => {
                    setDrawerOpen(false)
                    if (window.location.pathname === '/') {
                      document.getElementById(l.hash)?.scrollIntoView({ behavior: 'smooth' })
                    } else {
                      navNavigate('/')
                      setTimeout(() => document.getElementById(l.hash)?.scrollIntoView({ behavior: 'smooth' }), 300)
                    }
                  }}>{l.label}</button>
                : l.action
                ? <button key={l.label} className="nav__drawer-link nav__drawer-link--btn" onClick={l.action}>{l.label}</button>
                : <span key={l.label} className="nav__drawer-link nav__drawer-link--soon">{l.label} <span className="pmodal__soon">· soon</span></span>
            )}
          </div>
          {user && (
            <div className="nav__drawer-foot">
              <div className="nav__drawer-foot-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {avatarUrl
                    ? <img src={avatarUrl} alt="" className="nav__drawer-avatar" />
                    : <div className="nav__drawer-avatar nav__drawer-avatar--init">{displayName?.[0]?.toUpperCase()}</div>
                  }
                  <div>
                    <div className="nav__drawer-name">{displayName}</div>
                    <div className="nav__drawer-email">{user?.email}</div>
                    <span className={`nav__plan-badge nav__plan-badge--${plan ?? 'free'}`} style={{ marginTop: 6, display: 'inline-block' }}>
                      {plan === 'master' ? 'Master' : plan === 'member' ? 'Member' : plan === 'business' ? 'Business' : plan === 'admin' ? 'Admin' : 'Free'}
                    </span>
                  </div>
                </div>
                <button
                  className="nav__drawer-settings"
                  onClick={() => { setDrawerOpen(false); onOpenAccount?.() }}
                  aria-label="Account settings"
                  title="Account settings"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" stroke="currentColor" strokeWidth="1.5"/>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                </button>
              </div>
            </div>
          )}
          {!user && (
            <div className="nav__drawer-foot">
              <button className="btn btn--solid" style={{ width: '100%' }} onClick={() => { setDrawerOpen(false); onSignUp() }}>
                Get started <span className="btn__arrow">→</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="nav__search-overlay" onClick={e => { if (e.target === e.currentTarget) { setSearchOpen(false); setSearchQ('') } }}>
          <form className="nav__search-form" onSubmit={handleSearchSubmit}>
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="nav__search-form-icon">
              <circle cx="7.5" cy="7.5" r="5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M11.5 11.5L16 16" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            <input
              ref={searchInputRef}
              className="nav__search-input"
              type="search"
              placeholder="Search products, brands…"
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
            />
            {searchQ && (
              <button type="button" className="nav__search-clear" onClick={() => { setSearchQ(''); searchInputRef.current?.focus() }}>×</button>
            )}
          </form>
        </div>
      )}

      <button
        className={'nav__scroll-top' + (showScrollTop ? ' is-visible' : '')}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 12V4M4 8l4-4 4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </>
  )
}

export function Hero({ onSignUp }) {
  return (
    <section className="hero" id="top">
      <div className="hero__topbar">
        <span>SS / 26</span>
        <span className="hero__topbar-dot" />
        <span>VIRTUAL TRY-ON</span>
        <span className="hero__topbar-dot" />
        <span>SINGAPORE</span>
        <span className="hero__topbar-dot" />
        <span>120+ LABELS</span>
      </div>

      <div className="hero__stage">
        <div className="hero__stage-body">
          <div className="hero__eyebrow">NEW · REAL-TIME FIT AI</div>
          <h1 className="hero__title">
            Wear it<br />
            <em>before</em><br />
            you buy it.
          </h1>
          <p className="hero__lede">
            Build a body twin from four measurements.
            See any garment draped on you — in seconds.
          </p>
          <div className="hero__cta">
            <button className="btn btn--solid btn--lg" onClick={onSignUp}>
              Try it free
              <span className="btn__arrow">→</span>
            </button>
            <a href="#how" className="btn btn--link btn--lg">How it works</a>
          </div>
        </div>

        <div className="hero__stage-index">
          <div className="hero__index-stat">
            <div className="hero__index-num">2.4M</div>
            <div className="hero__index-lbl">Try-ons rendered</div>
          </div>
          <div className="hero__index-stat">
            <div className="hero__index-num">−38%</div>
            <div className="hero__index-lbl">Avg. return rate</div>
          </div>
          <div className="hero__index-stat">
            <div className="hero__index-num">92%</div>
            <div className="hero__index-lbl">Size prediction accuracy</div>
          </div>
          <div className="hero__index-stat">
            <div className="hero__index-num">4.9</div>
            <div className="hero__index-lbl">App Store rating</div>
          </div>
        </div>
      </div>

      <div className="hero__demo">
        <div className="hero__demo-head">
          <span className="hero__demo-tag">DEMO</span>
          <span>Your body twin · any garment · real-time fit</span>
        </div>
        <div className="hero__widget">
          <TryOn onSignUp={onSignUp} />
        </div>
      </div>

      <div className="hero__marquee" aria-hidden="true">
        <div className="hero__marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <div className="hero__marquee-group" key={k}>
              <span>Maison Aera</span><span>·</span>
              <span>Holt &amp; Vale</span><span>·</span>
              <span>Studio Noir</span><span>·</span>
              <span>Petra Wool</span><span>·</span>
              <span>North Atelier</span><span>·</span>
              <span>Linen Society</span><span>·</span>
              <span>Hara Knitwear</span><span>·</span>
              <span>Field &amp; Form</span><span>·</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HowItWorks() {
  const steps = [
    { n: '01', t: 'Build your twin', d: 'Enter four measurements. We generate a private body model — yours alone, never shared with brands or third parties.' },
    { n: '02', t: 'Drop in any garment', d: 'Browse partner catalogs or paste a product link. SureFit reads the spec sheet and renders the drape in real time.' },
    { n: '03', t: 'Read the fit', d: 'Length, ease, stretch, shoulder slope. Get an objective fit score and the size most likely to land — before checkout.' },
  ]
  return (
    <section className="how" id="how">
      <div className="section__head">
        <div className="section__kicker"><span>HOW IT WORKS</span></div>
        <h2 className="section__title">
          <span>Three steps.</span>
          <span className="section__title-italic">No guesswork.</span>
        </h2>
      </div>
      <div className="how__steps">
        {steps.map(s => (
          <div className="how__step" key={s.n}>
            <div className="how__step-num">{s.n}</div>
            <div>
              <h3 className="how__step-title">{s.t}</h3>
              <p className="how__step-desc">{s.d}</p>
            </div>
            <div className="how__step-visual" aria-hidden="true">
              <StepVisual which={s.n} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function StepVisual({ which }) {
  if (which === '01') {
    return (
      <svg viewBox="0 0 200 150" width="100%" height="100%">
        <rect x="0" y="0" width="200" height="150" fill="var(--surface-2)" />
        <g transform="translate(60 18)">
          <ellipse cx="40" cy="22" rx="14" ry="16" fill="var(--ink)" opacity="0.85" />
          <path d="M 22 42 Q 22 38 28 38 L 52 38 Q 58 38 58 42 L 62 116 L 18 116 Z" fill="var(--ink)" opacity="0.85" />
        </g>
        <g stroke="var(--ink-3)" strokeWidth="0.6" strokeDasharray="2 3" fill="none">
          <line x1="20" y1="20" x2="80" y2="20" />
          <line x1="20" y1="20" x2="20" y2="130" />
          <line x1="20" y1="130" x2="180" y2="130" />
          <line x1="180" y1="20" x2="180" y2="130" />
        </g>
        <text x="14" y="14" fontSize="7" fontFamily="ui-monospace, monospace" fill="var(--ink-3)" letterSpacing="0.1em">170CM</text>
        <text x="146" y="142" fontSize="7" fontFamily="ui-monospace, monospace" fill="var(--ink-3)" letterSpacing="0.1em">71CM</text>
      </svg>
    )
  }
  if (which === '02') {
    return (
      <svg viewBox="0 0 200 150" width="100%" height="100%">
        <rect x="0" y="0" width="200" height="150" fill="var(--surface-2)" />
        <g transform="translate(40 22)">
          <path d="M 60 8 Q 60 0 70 0 Q 80 0 80 8" fill="none" stroke="var(--ink)" strokeWidth="1.2" />
          <path d="M 30 16 L 110 16 L 100 100 L 40 100 Z" fill="var(--ink)" opacity="0.85" />
          <path d="M 50 16 Q 70 32 90 16" fill="var(--surface-2)" />
        </g>
        <g transform="translate(110 84)">
          <rect width="78" height="46" fill="var(--surface-3)" stroke="var(--ink)" strokeWidth="0.4" />
          <line x1="6" y1="10" x2="60" y2="10" stroke="var(--ink-3)" strokeWidth="0.5" />
          <line x1="6" y1="18" x2="50" y2="18" stroke="var(--ink-3)" strokeWidth="0.5" />
          <line x1="6" y1="26" x2="58" y2="26" stroke="var(--ink-3)" strokeWidth="0.5" />
          <rect x="6" y="34" width="20" height="8" fill="var(--accent)" />
        </g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 200 150" width="100%" height="100%">
      <rect x="0" y="0" width="200" height="150" fill="var(--surface-2)" />
      <g transform="translate(70 16)">
        <path d="M 30 0 L 30 116 M 30 0 L 0 30 L 0 86 L 30 116 L 60 116 L 60 86 L 60 30 Z"
              fill="var(--ink)" opacity="0.85" />
        <path d="M -4 -4 L -4 120 L 64 120 L 64 -4 Z" fill="none" stroke="var(--ink-3)" strokeWidth="0.6" strokeDasharray="2 3" />
      </g>
      <g transform="translate(20 96)" fontFamily="ui-monospace, monospace" fontSize="7" fill="var(--ink-3)" letterSpacing="0.1em">
        <text>FIT</text>
        <text y="14" fill="var(--ink)" fontSize="18" fontWeight="500" fontFamily="var(--display)" letterSpacing="-0.04em">94</text>
      </g>
      <g transform="translate(160 96)" fontFamily="ui-monospace, monospace" fontSize="7" fill="var(--ink-3)" textAnchor="end" letterSpacing="0.1em">
        <text>SIZE</text>
        <text y="14" fill="var(--ink)" fontSize="18" fontWeight="500" fontFamily="var(--display)" letterSpacing="-0.04em" textAnchor="end">M</text>
      </g>
    </svg>
  )
}


export function Catalog() {
  const cats = [
    { n: '01', name: 'Outerwear', count: 312, tone: '#2a2622', han: '아우터' },
    { n: '02', name: 'Knitwear',  count: 248, tone: '#a98c5e', han: '니트'  },
    { n: '03', name: 'Dresses',   count: 196, tone: '#7a1f24', han: '드레스' },
    { n: '04', name: 'Shirting',  count: 274, tone: '#9c8f6f', han: '셔츠'  },
    { n: '05', name: 'Denim',     count: 182, tone: '#5a7493', han: '데님'  },
    { n: '06', name: 'Suiting',   count: 141, tone: '#3d3128', han: '수트'  },
  ]
  return (
    <section className="cat" id="catalog">
      <div className="section__head section__head--split">
        <div>
          <div className="section__kicker">
            <span>CATALOG</span>
          </div>
          <h2 className="section__title">
            <span>Twelve hundred pieces.</span>
            <span className="section__title-italic">All on you.</span>
          </h2>
        </div>
        <p className="section__sub">
          Curated from independent labels and major houses. New drops every Thursday.
        </p>
      </div>
      <div className="cat__grid">
        {cats.map(c => (
          <Link className="cat__card" key={c.n} to={`/catalog?category=${encodeURIComponent(c.name)}`} style={{ '--cat-tone': c.tone }}>
            <div className="cat__num">{c.n}</div>
            <div className="cat__visual">
              <div className="cat__visual-inner" />
              <GarmentSilhouette type={c.name} />
              <span className="cat__han">{c.han}</span>
              <span className="cat__placeholder">model · {c.name.toLowerCase()}</span>
            </div>
            <div className="cat__meta">
              <span className="cat__name">{c.name}</span>
              <span className="cat__count">{c.count} styles →</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function FeaturedProducts({ onAddToCart, savedItems = [], onSave, user }) {
  const [products, setProducts] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    supabase.from('products').select('*').eq('featured', true).eq('published', true).limit(6)
      .then(({ data, error }) => { if (!error && data) setProducts(data) })
  }, [])

  if (products.length === 0) return null

  return (
    <section className="section featured-section" id="featured">
      <div className="featured-section__head">
        <div className="featured-section__eyebrow"><span>Featured</span></div>
        <div className="featured-section__titlerow">
          <h2 className="featured-section__title">The <em>Edit.</em></h2>
          <Link to="/catalog?sort=featured" className="featured-section__all-link">All featured →</Link>
        </div>
      </div>
      <div className="featured-grid">
        {products.map((p, i) => {
          const onSale = p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date())
          return (
            <div
              key={p.id}
              className={'featured-card' + (i === 0 ? ' featured-card--hero' : '')}
              onClick={() => navigate(`/product/${p.id}`, { state: { from: 'Home', backTo: '/' } })}
            >
              <div className="featured-card__img">
                {p.garment_image_url
                  ? <img src={p.garment_image_url} alt={p.name} />
                  : <div className="featured-card__img-empty" />
                }
                <div className="featured-card__overlay">
                  <div className="featured-card__overlay-brand">{p.brand}</div>
                  <div className="featured-card__overlay-name">{p.name}</div>
                  <div className="featured-card__overlay-price">
                    {onSale ? (
                      <>
                        <span className="featured-card__overlay-sale">S${p.sale_price}</span>
                        <span className="featured-card__overlay-orig">S${p.price}</span>
                      </>
                    ) : `S$${p.price}`}
                  </div>
                </div>
                {onSale && <span className="featured-card__pill featured-card__pill--sale">SALE</span>}
                {p.is_new && !onSale && <span className="featured-card__pill featured-card__pill--new">NEW</span>}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function Quote() {
  return (
    <section className="quote">
      <div className="quote__inner">
        <div className="quote__mark">"</div>
        <blockquote className="quote__text">
          The first try-on tool that didn't lie to me. I sized down once, and the
          coat arrived cut exactly the way the preview said it would.
        </blockquote>
        <div className="quote__by">
          <div className="quote__avatar" />
          <div>
            <div className="quote__name">Iris Mehta</div>
            <div className="quote__role">EDITOR · FOLIO QUARTERLY · MEMBER '24</div>
          </div>
        </div>
      </div>
      <div className="quote__stats">
        <div className="quote__stat">
          <div className="quote__stat-num">94<span>%</span></div>
          <div className="quote__stat-lbl">Would not buy without it</div>
        </div>
        <div className="quote__stat">
          <div className="quote__stat-num">4.9<span>/5</span></div>
          <div className="quote__stat-lbl">App Store · 18,400 reviews</div>
        </div>
        <div className="quote__stat">
          <div className="quote__stat-num">12s</div>
          <div className="quote__stat-lbl">Average render time</div>
        </div>
      </div>
    </section>
  )
}

export function Pricing({ onSignUp, onUpgrade, plan, user }) {
  const tiers = [
    {
      name: 'Free',
      price: 'S$0', cadence: 'forever',
      blurb: 'Start exploring the catalog. No commitment.',
      feats: ['10 try-ons / month', '1 body twin', 'Full catalog access', 'Standard fit score'],
      cta: 'Create free account',
      highlight: false,
    },
    {
      name: 'Member',
      price: 'S$9', cadence: '/ month',
      blurb: 'For shoppers who take fit seriously.',
      feats: ['Unlimited try-ons', '3 body twins', 'Paste-any-link import', 'Detailed fit map + alterations', 'Early access to drops'],
      cta: 'Start 14-day trial',
      highlight: true,
    },
    {
      name: 'Business',
      price: 'Let\'s', cadence: 'talk →',
      blurb: 'For brands and multi-label retailers.',
      feats: ['Bulk catalog ingestion', 'White-label widget', 'Returns analytics dashboard', 'Dedicated success lead'],
      cta: 'Book a call',
      highlight: false,
      href: 'https://calendly.com/gohsunjin/30min',
    },
  ]
  return (
    <section className="pricing" id="pricing">
      <div className="section__head">
        <div className="section__kicker">
          <span>PRICING</span>
        </div>
        <h2 className="section__title">
          <span>Three plans.</span>
          <span className="section__title-italic">One fits.</span>
        </h2>
      </div>
      <div className="pricing__grid">
        {tiers.map(t => (
          <div key={t.name} className={'pricing__card' + (t.highlight ? ' pricing__card--hi' : '')}>
            {t.highlight && <div className="pricing__flag">Most popular</div>}
            <div className="pricing__top">
              <div className="pricing__name">{t.name}</div>
              <div className="pricing__blurb">{t.blurb}</div>
            </div>
            <div className="pricing__price">
              <span className="pricing__price-num">{t.price}</span>
              <span className="pricing__price-cad">{t.cadence}</span>
            </div>
            <ul className="pricing__feats">
              {t.feats.map(f => (
                <li key={f}>
                  <svg className="pricing__check-ico" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {(() => {
              const isCurrent = user && (
                (t.name === 'Free' && plan === 'free') ||
                (t.name === 'Member' && plan === 'member')
              )
              if (t.href) return (
                <a
                  href={t.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline btn--full pricing__cta"
                >
                  {t.cta}
                  <span className="btn__arrow">→</span>
                </a>
              )
              return (
                <button
                  className={'btn ' + (t.highlight ? 'btn--solid' : 'btn--outline') + ' btn--full pricing__cta'}
                  onClick={isCurrent ? undefined : (t.highlight ? onUpgrade : onSignUp)}
                  disabled={isCurrent}
                  style={isCurrent ? { opacity: 0.6, cursor: 'default' } : {}}
                >
                  {isCurrent ? 'Current plan ✓' : t.cta}
                  {!isCurrent && <span className="btn__arrow">→</span>}
                </button>
              )
            })()}
          </div>
        ))}
      </div>
    </section>
  )
}

export function FAQ() {
  const items = [
    { q: 'Do my photos leave my device?', a: "No. Your body twin is built locally and stored encrypted under your account. We never share photos with brands, and you can wipe your twin at any time from settings." },
    { q: 'How accurate is the fit score?', a: "Across our 50,000-garment dataset, SureFit predicts the size you'll keep with 92% accuracy. We benchmark against actual return data from partner labels and recalibrate weekly." },
    { q: 'Which retailers are supported?', a: "120+ partner labels render natively, and any product page with structured size data can be imported via paste-link. Members get a Chrome extension that detects supported pages automatically." },
    { q: 'What about non-binary and plus sizes?', a: "Body twins are built from your measurements, not assumptions. We support sizes XS–6X across every category, and the fit map adapts garment ease accordingly." },
    { q: 'Can I cancel anytime?', a: "Yes — Member is monthly, no contract. Business plans are quarterly with a 30-day exit clause." },
  ]
  const [open, setOpen] = useState(0)
  return (
    <section className="faq" id="faq">
      <div className="section__head">
        <div className="section__kicker">
          <span>FAQ</span>
        </div>
        <h2 className="section__title">
          <span>Asked &amp;</span>
          <span className="section__title-italic">answered.</span>
        </h2>
      </div>
      <div className="faq__list">
        {items.map((it, i) => (
          <div className={'faq__item' + (open === i ? ' is-open' : '')} key={i}>
            <button className="faq__q" onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="faq__q-num">Q.{String(i + 1).padStart(2, '0')}</span>
              <span className="faq__q-text">{it.q}</span>
              <span className="faq__q-icon" aria-hidden="true">{open === i ? '−' : '+'}</span>
            </button>
            <div className="faq__a">
              <p>{it.a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CTA({ onSignUp }) {
  return (
    <section className="cta">
      <div className="cta__inner">
        <div className="cta__kicker">FINAL FITTING</div>
        <h2 className="cta__title">
          <span>Stop guessing.</span>
          <span className="cta__title-italic">Start wearing.</span>
        </h2>
        <p className="cta__lede">
          Build your body twin in 90 seconds. First ten try-ons on the house.
        </p>
        <button
          className="btn btn--solid btn--lg"
          style={{ background: 'var(--accent)', color: 'var(--surface)' }}
          onClick={onSignUp}
        >
          Create your twin
          <span className="btn__arrow">→</span>
        </button>
        <div className="cta__fine">NO CARD · WIPE YOUR DATA ANYTIME</div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <div className="footer-bg">
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <div className="footer__brand-mark">
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="11" cy="11" r="3" fill="currentColor" />
            </svg>
            <span>SureFit</span>
          </div>
          <p>Fit-aware shopping for independent fashion. Try before you buy — virtually.</p>
          <div className="footer__socials">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="footer__social-link" aria-label="Instagram">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>
              </svg>
            </a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="footer__social-link" aria-label="X / Twitter">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className="footer__social-link" aria-label="TikTok">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 12a4 4 0 104 4V4a5 5 0 005 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
          </div>
          <div className="footer__locale">EN · SGD · SINGAPORE</div>
        </div>

        <div className="footer__cols">
          <div>
            <div className="footer__col-h">SHOP</div>
            <Link to="/catalog">Catalog</Link>
            <Link to="/catalog?sort=featured">Featured</Link>
            <Link to="/saved">Saved Items</Link>
            <Link to="/history">Try-on History</Link>
          </div>
          <div>
            <div className="footer__col-h">PLATFORM</div>
            <Link to="/plans">Pricing &amp; Plans</Link>
            <Link to="/business">Brand Dashboard</Link>
            <Link to="/products">Manage Listings</Link>
            <Link to="/sizing-guide">Sizing Guide</Link>
          </div>
          <div>
            <div className="footer__col-h">COMPANY</div>
            <Link to="/about">About SureFit</Link>
            <Link to="/careers">Careers</Link>
            <Link to="/press">Press</Link>
            <Link to="/blog">Blog</Link>
          </div>
          <div>
            <div className="footer__col-h">SUPPORT</div>
            <Link to="/help">Help Center</Link>
            <Link to="/sizing-guide">Sizing Guide</Link>
            <Link to="/privacy">Privacy &amp; Data</Link>
            <Link to="/terms">Terms of Service</Link>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© 2026 SUREFIT PTE. LTD. · SINGAPORE · UEN 202600000A</span>
        <div className="footer__bottom-links">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
        <span className="footer__bottom-mark">MADE WITH CARE IN SG</span>
      </div>
    </footer>
    </div>
  )
}

const CM_TO_IN = 0.393701

function formatHeight(cm) {
  const totalInches = cm * CM_TO_IN
  const ft = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches % 12)
  return `${ft}'${inches}"`
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function formatDate() {
  return new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()
}

export function Dashboard({ user, plan, onUpgrade, onEditTwin, bodyTwin, onOpenAccount, displayName }) {
  const [useCm, setUseCm] = useState(false)

  return (
    <div className="dash">

      {/* Hero header */}
      <header className="dash__hero">
        <div className="dash__hero-meta">
          <span className="dash__date">{formatDate()}</span>
          <span className={`nav__plan-badge nav__plan-badge--${plan ?? 'free'}`}>
            {plan === 'master' ? 'Master' : plan === 'member' ? 'Member' : plan === 'admin' ? 'Admin' : 'Free'}
          </span>
        </div>
        <h1 className="dash__greeting">
          {greeting()},<br />
          <span className="dash__name">{displayName}</span><span className="dash__dot">.</span>
        </h1>
        {plan === 'free' && (
          <div className="dash__upgrade-nudge">
            <span>Unlock unlimited try-ons, 3 body twins, and paste-any-link import.</span>
            <button className="btn btn--solid" onClick={onUpgrade}>Upgrade to Member →</button>
          </div>
        )}
      </header>

      {/* Quick nav strip */}
      <nav className="dash__strip">
        {[
          { label: 'Catalog', sub: 'Browse pieces', to: '/catalog', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><rect x="3" y="3" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/><rect x="12" y="3" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/><rect x="3" y="12" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/><rect x="12" y="12" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/></svg>
          )},
          { label: 'Saved', sub: 'Your wishlist', to: '/saved', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><path d="M11 18L3.5 10.5a5 5 0 017-7.1 5 5 0 017 7.1L11 18z" stroke="currentColor" strokeWidth="1.3"/></svg>
          )},
          { label: 'History', sub: 'Past try-ons', to: '/history', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="1.3"/><path d="M11 7v4l3 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
          )},
          { label: 'Plans', sub: plan === 'free' ? 'Upgrade' : 'Your plan', to: '/plans', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><path d="M11 3l2.4 5.2 5.6.8-4 4 .9 5.7L11 16l-4.9 2.7.9-5.7-4-4 5.6-.8z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>
          ), highlight: plan === 'free' },
        ].map(item => (
          <Link key={item.label} to={item.to} className={'dash__strip-item' + (item.highlight ? ' is-highlight' : '')}>
            <span className="dash__strip-icon">{item.icon}</span>
            <span className="dash__strip-label">{item.label}</span>
            <span className="dash__strip-sub">{item.sub}</span>
          </Link>
        ))}
      </nav>

      {/* Main cards */}
      <div className="dash__cards">
        {/* Try-on card */}
        <div className="dash__card dash__card--dark">
          <div className="dash__card-kicker">Try-on</div>
          <div className="dash__card-title">Drop a garment.<br />See the fit.</div>
          <div className="dash__card-body">
            <div className="dash__card-stat">
              <span className="dash__card-stat-num">{plan === 'free' ? '10' : '∞'}</span>
              <span className="dash__card-stat-lbl">{plan === 'free' ? 'try-ons / month' : 'unlimited'}</span>
            </div>
          </div>
          <div className="dash__card-foot dash__card-foot--muted">Coming soon · sit tight</div>
        </div>

        {/* Body twin card */}
        <div className="dash__card dash__card--light" onClick={onEditTwin} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onEditTwin()}>
          <div className="dash__card-kicker">Body twin</div>
          {bodyTwin ? (
            <>
              <div className="dash__card-title-row">
                <div className="dash__card-title" style={{ margin: 0 }}>Your<br />measurements.</div>
                <button
                  className="dash__twin-unit-toggle"
                  onClick={e => { e.stopPropagation(); setUseCm(v => !v) }}
                >
                  <span className={!useCm ? 'is-on' : ''}>in</span>
                  <span className="dash__twin-unit-sep">/</span>
                  <span className={useCm ? 'is-on' : ''}>cm</span>
                </button>
              </div>
              <div className="dash__twin-grid">
                {[
                  { label: 'Height', value: useCm ? `${Math.round(bodyTwin.height_cm)} cm` : formatHeight(bodyTwin.height_cm) },
                  { label: 'Chest',  value: useCm ? `${Math.round(bodyTwin.chest_cm)} cm`  : `${Math.round(bodyTwin.chest_cm  * CM_TO_IN)}"` },
                  { label: 'Waist',  value: useCm ? `${Math.round(bodyTwin.waist_cm)} cm`  : `${Math.round(bodyTwin.waist_cm  * CM_TO_IN)}"` },
                  { label: 'Hip',    value: useCm ? `${Math.round(bodyTwin.hip_cm)} cm`    : `${Math.round(bodyTwin.hip_cm    * CM_TO_IN)}"` },
                ].map(m => (
                  <div key={m.label} className="dash__twin-stat">
                    <div className="dash__twin-lbl">{m.label}</div>
                    <div className="dash__twin-val">{m.value}</div>
                  </div>
                ))}
              </div>
              <div className="dash__card-foot dash__card-foot--accent">Edit twin →</div>
            </>
          ) : (
            <>
              <div className="dash__card-title">Your measurements.<br />Always ready.</div>
              <p className="dash__card-desc">Set up your body twin once — get accurate fit scores on every garment.</p>
              <div className="dash__card-foot dash__card-foot--accent">Set up twin →</div>
            </>
          )}
        </div>

        {/* Fit score card */}
        <div className="dash__card dash__card--accent">
          <div className="dash__card-kicker">Fit score</div>
          <div className="dash__card-title">Know before<br />you buy.</div>
          <div className="dash__card-body">
            <div className="dash__card-stat">
              <span className="dash__card-stat-num">92<span style={{ fontSize: '0.5em', fontWeight: 400 }}>%</span></span>
              <span className="dash__card-stat-lbl">prediction accuracy</span>
            </div>
          </div>
          <div className="dash__card-foot dash__card-foot--muted">Powered by your body twin</div>
        </div>
      </div>

      {/* Quick links row */}
      <div className="dash__shelf">
        <div className="dash__shelf-head">
          <span className="dash__shelf-title">Recent activity</span>
          <Link to="/history" className="dash__shelf-more">View all →</Link>
        </div>
        <div className="dash__shelf-empty">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="1.2"/><path d="M16 10v6l4 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
          <span>No try-ons yet — browse the catalog to get started.</span>
          <Link to="/catalog" className="btn btn--ghost" style={{ fontSize: 13 }}>Browse catalog →</Link>
        </div>
      </div>

      <FeaturedProducts />

    </div>
  )
}
