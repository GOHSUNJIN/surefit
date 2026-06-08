import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { PLAN_COLORS } from '../constants/plans.js'

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export function Nav({ onSignIn, onSignUp, user, onSignOut, onEditTwin, onOpenAccount, plan, displayName, avatarUrl, cartCount = 0, onCartOpen, pendingOrders = 0, pendingOrdersList = [], onNotificationsRead, onDismissNotification, onNotificationClick, cart = [], cartExpiresAt }) {
  const [scrolled, setScrolled] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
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
  const isFreeMember = plan !== 'business' && !isAdminOrMaster
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!notifOpen && !(isFreeMember && cartExpiresAt)) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [notifOpen, isFreeMember, cartExpiresAt])
  const timerRemaining = isFreeMember && cartExpiresAt ? Math.max(0, cartExpiresAt - now) : 0
  const cartWithTimer = isFreeMember && timerRemaining > 0 ? cart : []
  const formatTimer = (ms) => {
    const s = Math.ceil(ms / 1000)
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  }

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

  const featuredNotifs  = plan === 'business' ? pendingOrdersList.filter(n => n.type === 'featured') : []
  const pingNotifs      = plan === 'business' ? pendingOrdersList.filter(n => n.type === 'admin_ping') : []
  const lowStockNotifs  = plan === 'business' ? pendingOrdersList.filter(n => n.type === 'low_stock') : []
  const orderMsgNotifs  = plan === 'business' ? pendingOrdersList.filter(n => n.type === 'order_message') : []
  const orderList = plan === 'business' ? pendingOrdersList.filter(n => n.type !== 'featured' && n.type !== 'admin_ping' && n.type !== 'low_stock' && n.type !== 'order_message') : pendingOrdersList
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
          { label: 'Product Flags', to: '/flags' },
          { label: 'Users', to: '/users' },
          { label: 'Broadcast', to: '/broadcast' },
          { label: 'Blog', to: '/blog' },
          { section: 'Platform' },
          { label: 'Products', to: '/products' },
          { label: 'Analytics', to: '/analytics' },
          { label: 'Settings', to: '/settings' },
          { label: 'Catalog', to: '/catalog' },
          { label: 'Activity Logs', to: '/logs' },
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
              <Link to="/business" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Dashboard</Link>
              <Link to="/orders" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Orders</Link>
              <Link to="/products" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Products</Link>
            </div>
          )}
          {user && (plan === 'admin' || plan === 'master') && (
            <div className="nav__inline-links">
              <Link to="/admin" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Dashboard</Link>
              <Link to="/orders" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Orders</Link>
              <Link to="/reports" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Reports</Link>
              <Link to="/flags" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Flags</Link>
              <Link to="/users" className="nav__inline-link" onClick={() => setDrawerOpen(false)}>Users</Link>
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
          {user && (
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
                {(() => {
                  const count = pendingOrdersList.length + (isFreeMember ? cartWithTimer.length : 0)
                  return count > 0 ? <span key={count} className="nav__bell-badge">{count}</span> : null
                })()}
              </button>

              {notifOpen && (
                <div className="nav__notif-panel">
                  <div className="nav__notif-head">
                    <span className="nav__notif-title">
                      {plan === 'business' ? 'Pending orders' : (plan === 'admin' || plan === 'master') ? 'Reports' : 'Notifications'}
                      {pendingOrders > 0 && <span style={{ fontFamily: 'var(--mono)', fontSize: 9, marginLeft: 8, opacity: 0.5 }}>{pendingOrders}</span>}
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
                      {pingNotifs.map(n => (
                        <div key={n.id} className="nav__notif-item" style={{ borderLeft: '2px solid var(--accent)' }}>
                          <button
                            className="nav__notif-item-body"
                            onClick={() => { setNotifOpen(false); navNavigate('/orders') }}
                          >
                            <div className="nav__notif-row1">
                              <span className="nav__notif-name" style={{ color: 'var(--accent)' }}>SureFit Admin</span>
                              <span className="nav__notif-time">{timeAgo(n.created_at)}</span>
                            </div>
                            <div className="nav__notif-buyer">{n.title}</div>
                          </button>
                          <button
                            className="nav__notif-dismiss"
                            onClick={e => { e.stopPropagation(); onDismissNotification?.(n.id) }}
                            aria-label="Dismiss"
                          >×</button>
                        </div>
                      ))}
                      {lowStockNotifs.map(n => (
                        <div key={n.id} className="nav__notif-item" style={{ borderLeft: '2px solid #d97706' }}>
                          <button className="nav__notif-item-body" onClick={() => { setNotifOpen(false); navNavigate('/products') }}>
                            <div className="nav__notif-row1">
                              <span className="nav__notif-name" style={{ color: '#d97706' }}>Stock alert</span>
                              <span className="nav__notif-time">{timeAgo(n.created_at)}</span>
                            </div>
                            <div className="nav__notif-buyer">{n.body}</div>
                          </button>
                          <button className="nav__notif-dismiss" onClick={e => { e.stopPropagation(); onDismissNotification?.(n.id) }} aria-label="Dismiss">×</button>
                        </div>
                      ))}
                      {orderMsgNotifs.map(n => (
                        <div key={n.id} className="nav__notif-item">
                          <button className="nav__notif-item-body" onClick={() => { setNotifOpen(false); navNavigate('/orders') }}>
                            <div className="nav__notif-row1">
                              <span className="nav__notif-name">Buyer message</span>
                              <span className="nav__notif-time">{timeAgo(n.created_at)}</span>
                            </div>
                            <div className="nav__notif-buyer">{n.body}</div>
                          </button>
                          <button className="nav__notif-dismiss" onClick={e => { e.stopPropagation(); onDismissNotification?.(n.id) }} aria-label="Dismiss">×</button>
                        </div>
                      ))}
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
                            <div className="nav__notif-buyer">{n.title}</div>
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
                  ) : (plan === 'admin' || plan === 'master') ? (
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
                  ) : (
                    <div className="nav__notif-list">
                      {cartWithTimer.length === 0 && pendingOrdersList.length === 0 && (
                        <div className="nav__notif-empty">
                          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true" style={{ opacity: 0.3, marginBottom: 8 }}>
                            <circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.2"/>
                            <path d="M10 14l3 3 5-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          All caught up
                        </div>
                      )}
                      {cartWithTimer.length > 0 && (
                        <>
                          <div className="nav__notif-section-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>In your cart</span>
                            <span className={`nav__cart-timer${timerRemaining < 2 * 60 * 1000 ? ' is-urgent' : timerRemaining < 5 * 60 * 1000 ? ' is-warn' : ''}`} style={{ fontFamily: 'var(--mono)', fontSize: 10 }}>
                              {formatTimer(timerRemaining)} left
                            </span>
                          </div>
                          {cartWithTimer.slice(0, 5).map((item, idx) => {
                            const colorStr = item.color ? item.color.replace('#', '') : null
                            return (
                              <div key={idx} className="nav__notif-item nav__notif-item--cart-active">
                                <button className="nav__notif-item-body" onClick={() => { setNotifOpen(false); onCartOpen?.() }}>
                                  <div className="nav__notif-row1">
                                    <span className="nav__notif-name">{item.product?.name || 'Cart item'}</span>
                                  </div>
                                  <div className="nav__notif-buyer">
                                    {[item.size && `Size ${item.size}`, colorStr && `#${colorStr}`].filter(Boolean).join(' · ')}
                                    {' — moves to Saved when expired'}
                                  </div>
                                </button>
                              </div>
                            )
                          })}
                        </>
                      )}
                      {pendingOrdersList.length > 0 && (
                        <>
                          {cartWithTimer.length > 0 && <div className="nav__notif-section-head">Notifications</div>}
                          {pendingOrdersList.slice(0, 6).map(n => (
                            <div key={n.id} className={'nav__notif-item' + (n.type === 'cart_expired' ? ' nav__notif-item--cart' : '')}>
                              <button
                                className="nav__notif-item-body"
                                onClick={() => { setNotifOpen(false); navNavigate(n.type === 'cart_expired' ? '/saved' : '/report') }}
                              >
                                <div className="nav__notif-row1">
                                  <span className="nav__notif-name">{n.type === 'cart_expired' ? 'Cart expired' : 'SureFit'}</span>
                                  <span className="nav__notif-time">{timeAgo(n.created_at)}</span>
                                </div>
                                <div className="nav__notif-buyer">{n.title}</div>
                              </button>
                              <button className="nav__notif-dismiss" onClick={e => { e.stopPropagation(); onDismissNotification?.(n.id) }} aria-label="Dismiss">×</button>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                  {(plan === 'business' || plan === 'admin' || plan === 'master') && (
                    <Link
                      to={plan === 'business' ? '/orders' : '/reports'}
                      className="nav__notif-footer"
                      onClick={() => setNotifOpen(false)}
                    >
                      {plan === 'business' ? 'View all orders →' : 'View all reports →'}
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
          {user && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
            <button className="nav__cart-btn" onClick={onCartOpen} aria-label="Open cart">
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M4 5h13l-1.5 8H5.5L4 5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                <circle cx="7.5" cy="16" r="1.5" fill="currentColor"/>
                <circle cx="13.5" cy="16" r="1.5" fill="currentColor"/>
                <path d="M2 3h2l1.5 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              {cartCount > 0 && <span key={cartCount} className="nav__cart-badge">{cartCount}</span>}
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
