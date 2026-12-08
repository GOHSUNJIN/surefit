import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import Logo from '../components/Logo.jsx'
import { Link, useNavigate, useLocation } from 'react-router-dom'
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

const PLAN_LABEL = { master: 'Master', admin: 'Admin', business: 'Business', member: 'Member', free: 'Free' }

// ── Icons (from the redesign's sidebar set) ─────────────────────
const ICONS = {
  Home: <path d="M2 7l6-5 6 5v7H10v-4H6v4H2z" />,
  Dashboard: <><rect x="2" y="2" width="5" height="5" /><rect x="9" y="2" width="5" height="5" /><rect x="2" y="9" width="5" height="5" /><rect x="9" y="9" width="5" height="5" /></>,
  Catalog: <path d="M8 2.5a1.3 1.3 0 011.1 2L14 8.8c.7.5.4 1.6-.5 1.6h-11c-.9 0-1.2-1.1-.5-1.6L7 6.4" strokeLinejoin="round" />,
  Studio: <path d="M5.5 2L3 4l1.5 2L5 5.5V14h6V5.5l.5.5L13 4l-2.5-2a2.5 2.5 0 01-5 0z" />,
  Saved: <path d="M8 14L2 8a3.2 3.2 0 014.5-4.5L8 5l1.5-1.5A3.2 3.2 0 0114 8z" />,
  History: <><circle cx="8" cy="8" r="6" /><path d="M8 5v3l2 1.5" /></>,
  'Fit history': <polyline points="1 13 5 7 8 10 11 5 15 2" />,
  Orders: <><rect x="1" y="4" width="14" height="11" rx="0.5" /><path d="M5 4V3a3 3 0 016 0v1" /></>,
  Plans: <path d="M8 2l1.8 3.8 4.2.6-3 3 .7 4.2L8 11.6 4.3 13.6l.7-4.2-3-3 4.2-.6z" />,
  Feedback: <path d="M2 2h12v10H9l-3 3v-3H2z" />,
  More: <><circle cx="3" cy="8" r="1" /><circle cx="8" cy="8" r="1" /><circle cx="13" cy="8" r="1" /></>,
  Menu: <><line x1="2" y1="4" x2="14" y2="4" /><line x1="2" y1="8" x2="14" y2="8" /><line x1="2" y1="12" x2="14" y2="12" /></>,
  'Live demo': <><rect x="1.5" y="3" width="13" height="10" rx="1" /><path d="M6.5 6v4l3.5-2z" /></>,
  'How it works': <><circle cx="8" cy="8" r="6" /><path d="M6.3 6.2a1.8 1.8 0 113 1.4c-.8.5-1.3.9-1.3 1.9M8 11.5v.2" /></>,
  'Fit history': <polyline points="1 12 5 8 8 10 14 4" />,
  Journal: <><rect x="1" y="2" width="14" height="12" rx="1" /><line x1="4" y1="6" x2="12" y2="6" /><line x1="4" y1="9" x2="10" y2="9" /></>,
  'Live demo': <path d="M5.5 2L3 4l1.5 2L5 5.5V14h6V5.5l.5.5L13 4l-2.5-2a2.5 2.5 0 01-5 0z" />,
  'How it works': <><circle cx="3" cy="4" r="1.4" /><line x1="7" y1="4" x2="14" y2="4" /><circle cx="3" cy="8" r="1.4" /><line x1="7" y1="8" x2="14" y2="8" /><circle cx="3" cy="12" r="1.4" /><line x1="7" y1="12" x2="14" y2="12" /></>,
  Listings: <><line x1="3" y1="4" x2="13" y2="4" /><line x1="3" y1="8" x2="13" y2="8" /><line x1="3" y1="12" x2="9" y2="12" /></>,
  Products: <><line x1="3" y1="4" x2="13" y2="4" /><line x1="3" y1="8" x2="13" y2="8" /><line x1="3" y1="12" x2="9" y2="12" /></>,
  Analytics: <polyline points="1 13 5 7 8 10 11 5 15 2" />,
  Storefront: <path d="M2 6l1-3h10l1 3M2 6v8h12V6M2 6h12" />,
  Settings: <><circle cx="8" cy="8" r="2.5" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2" /></>,
  Users: <><circle cx="6" cy="5" r="2.5" /><path d="M1 14c0-2.8 2.2-5 5-5s5 2.2 5 5" /></>,
  Reports: <path d="M2 2h12v10H9l-3 3v-3H2z" />,
  Flags: <path d="M3 2v12M3 2l9 4-9 4" />,
  Blog: <><rect x="1" y="2" width="14" height="12" rx="1" /><line x1="4" y1="6" x2="12" y2="6" /><line x1="4" y1="9" x2="10" y2="9" /></>,
  Broadcast: <><circle cx="8" cy="8" r="3" /><path d="M1 8h2M13 8h2" /></>,
  Logs: <><rect x="2" y="1" width="12" height="14" rx="1" /><line x1="5" y1="5" x2="11" y2="5" /><line x1="5" y1="8" x2="11" y2="8" /></>,
}
const Ico = ({ name }) => (
  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONS[name] || ICONS.Dashboard}
  </svg>
)
const BELL = <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6a4 4 0 018 0c0 3 1.5 4 1.5 4h-11S4 9 4 6z" /><path d="M6.5 13a1.5 1.5 0 003 0" /></svg>
const BAG = <svg width="15" height="15" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M4 6h10l-1 9a1 1 0 01-1 1H6a1 1 0 01-1-1z" /><path d="M6.5 6V4.5a2.5 2.5 0 015 0V6" strokeLinecap="round" /></svg>
const SEARCH = <svg width="15" height="15" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="7.5" cy="7.5" r="6" /><path d="M12 12l4 4" strokeLinecap="round" /></svg>
const SUN = <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1" /></svg>
const MOON = <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 9.5A5.5 5.5 0 016.5 2.5a5.5 5.5 0 107 7z" /></svg>

// Home route for each plan.
export function homeFor(plan) {
  if (plan === 'admin' || plan === 'master') return '/admin'
  if (plan === 'business') return '/business'
  return '/'
}

// Sidebar items per plan. Only real routes.
export function navItemsFor(plan, user) {
  if (!user) return [
    { label: 'Home', to: '/' },
    { label: 'Catalog', to: '/catalog' },
    { label: 'Plans', to: '/plans' },
    { label: 'Journal', to: '/blog' },
    { label: 'Live demo', to: '/demo' },
    { label: 'How it works', hash: 'how' },
  ]
  if (plan === 'business') return [
    { label: 'Dashboard', to: '/business' },
    { label: 'Listings', to: '/products' },
    { label: 'Orders', to: '/orders' },
    { label: 'Analytics', to: '/analytics' },
    { label: 'Storefront', to: `/brand/${user.id}` },
    { label: 'Catalog', to: '/catalog' },
    { label: 'Settings', to: '/settings' },
  ]
  if (plan === 'admin' || plan === 'master') return [
    { label: 'Overview', icon: 'Dashboard', to: '/admin' },
    { label: 'Users', to: '/users' },
    { label: 'Orders', to: '/orders' },
    { label: 'Reports', to: '/reports' },
    { label: 'Flags', to: '/flags' },
    { label: 'Products', to: '/products' },
    { label: 'Analytics', to: '/analytics' },
    { label: 'Blog', to: '/blog' },
    { label: 'Broadcast', to: '/broadcast' },
    { label: 'Logs', to: '/logs' },
    { label: 'Settings', to: '/settings' },
    { label: 'Catalog', to: '/catalog' },
  ]
  return [
    { label: 'Dashboard', to: '/' },
    { label: 'Catalog', to: '/catalog' },
    { label: 'Studio', to: '/demo' },
    { label: 'Saved', to: '/saved' },
    { label: 'History', to: '/history' },
    { label: 'Fit history', to: '/fit-history' },
    { label: 'Orders', to: '/orders' },
    { label: 'Plans', to: '/plans' },
    { label: 'Feedback', to: '/report' },
  ]
}

const SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'by', 'for'])
const titleCase = (t) => t.split(' ').map((w, i) => i > 0 && SMALL_WORDS.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

// Desktop store header categories. Category links use the catalog's own filter.
const STORE_CATS = [
  { label: 'New In', to: '/catalog?sort=newest' },
  { label: 'Outerwear', to: '/catalog?category=Outerwear', cat: 'Outerwear' },
  { label: 'Knitwear', to: '/catalog?category=Knitwear', cat: 'Knitwear' },
  { label: 'Shirting', to: '/catalog?category=Shirting', cat: 'Shirting' },
  { label: 'Denim', to: '/catalog?category=Denim', cat: 'Denim' },
  { label: 'Suiting', to: '/catalog?category=Suiting', cat: 'Suiting' },
  { label: 'Plans', to: '/plans' },
  { label: 'How It Works', hash: 'how' },
]

// Phone bottom bar: four primary destinations, the rest go in the More sheet.
const BOTTOM_GUEST = ['Home', 'Catalog', 'Plans', 'Live demo']
const BOTTOM_SHOPPER = ['Dashboard', 'Catalog', 'Saved', 'Orders']

// The phone layout below 860 px swaps the sidebar for a top bar and a bottom bar.
function usePhone() {
  const q = '(max-width: 860px)'
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return phone
}

function isActive(item, pathname) {
  if (!item.to) return false
  if (item.to === '/') return pathname === '/'
  if (item.to === '/catalog') return pathname.startsWith('/catalog') || pathname.startsWith('/product/')
  return pathname === item.to || pathname.startsWith(item.to + '/')
}

// Positions a fixed popover next to the button that opened it.
function usePopoverPos(anchorRef, open) {
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return
    const place = () => {
      const r = anchorRef.current.getBoundingClientRect()
      const mobile = window.innerWidth <= 860
      if (anchorRef.current.closest('.shdr')) setPos({ top: r.bottom + 8, right: Math.max(12, window.innerWidth - r.right) })
      else if (mobile) setPos({ top: r.bottom + 8, right: 12 })
      else setPos({ left: r.right + 10, top: Math.min(r.top, window.innerHeight - 380) })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open, anchorRef])
  return pos
}

function Popover({ anchorRef, open, onClose, children, label, wide }) {
  const pos = usePopoverPos(anchorRef, open)
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!open) { setShown(false); return }
    const id = requestAnimationFrame(() => setShown(true))
    const onDown = (e) => {
      if (ref.current?.contains(e.target) || anchorRef.current?.contains(e.target)) return
      onClose()
    }
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { cancelAnimationFrame(id); document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, onClose, anchorRef])
  if (!open || !pos) return null
  return createPortal(
    <div ref={ref} role="dialog" aria-label={label} className={'popover' + (shown ? ' in' : '')} style={{ ...pos, ...(wide ? { width: 340 } : {}) }}>
      {children}
    </div>,
    document.body,
  )
}

export function Nav({ onSignIn, onSignUp, user, onSignOut, onEditTwin, onOpenAccount, plan, displayName, avatarUrl, cartCount = 0, onCartOpen, pendingOrders = 0, pendingOrdersList = [], onNotificationsRead, onDismissNotification, onNotificationClick, cart = [], cartExpiresAt, theme = 'light', onThemeChange, onOpenSearch }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('sf_sb') === '1' } catch { return false } })
  const [userOpen, setUserOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [showScrollTop, setShowScrollTop] = useState(false)
  const bellRef = useRef(null)
  const userRef = useRef(null)
  const mBellRef = useRef(null)
  const mUserRef = useRef(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const phone = usePhone()

  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [switcherUsers, setSwitcherUsers] = useState([])
  const [switcherSearch, setSwitcherSearch] = useState('')
  const [switcherLoading, setSwitcherLoading] = useState(false)
  const [switchingId, setSwitchingId] = useState(null)
  const [switchEmail, setSwitchEmail] = useState('')
  const [switchPassword, setSwitchPassword] = useState('')
  const [switchError, setSwitchError] = useState('')
  const [switchingCreds, setSwitchingCreds] = useState(false)

  const isAdminOrMaster = plan === 'admin' || plan === 'master'
  const isPortal = plan === 'business' || isAdminOrMaster
  const isShopper = !!user && !isPortal

  useEffect(() => {
    try { localStorage.setItem('sf_sb', collapsed ? '1' : '0') } catch { /* storage unavailable */ }
    document.documentElement.style.setProperty('--sb-w', collapsed ? '66px' : '236px')
  }, [collapsed])

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 600)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Cart countdown shown in the shopper's notifications.
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!notifOpen || !(isShopper && cartExpiresAt)) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [notifOpen, isShopper, cartExpiresAt])
  const timerRemaining = isShopper && cartExpiresAt ? Math.max(0, cartExpiresAt - now) : 0
  const cartWithTimer = isShopper && timerRemaining > 0 ? cart : []
  const formatTimer = (ms) => {
    const s = Math.ceil(ms / 1000)
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  }

  // ── Account switcher (unchanged behaviour) ──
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
    setSwitcherOpen(false); setSwitcherSearch(''); setSwitchEmail(''); setSwitchPassword(''); setSwitchError('')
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
      sessionStorage.setItem('sf_switch_redirect', homeFor(targetUser?.plan))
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
    const { data: sub } = await supabase.from('subscriptions').select('plan').eq('user_id', data.user?.id).single()
    window.location.href = window.location.origin + homeFor(sub?.plan)
  }
  const filteredSwitcher = switcherUsers.filter(u =>
    !switcherSearch.trim() ||
    u.email?.toLowerCase().includes(switcherSearch.toLowerCase()) ||
    u.display_name?.toLowerCase().includes(switcherSearch.toLowerCase())
  )

  // ── Notifications, normalised into one list ──
  const notifEntries = (() => {
    const go = (to) => () => { setNotifOpen(false); navigate(to) }
    const dismiss = (ids) => () => onDismissNotification?.(ids)
    if (plan === 'business') {
      const out = []
      for (const n of pendingOrdersList) {
        if (n.type === 'admin_ping') out.push({ key: n.id, title: 'SureFit Admin', body: n.title, when: n.created_at, onClick: go('/orders'), onDismiss: dismiss(n.id), tone: 'accent' })
        else if (n.type === 'low_stock') out.push({ key: n.id, title: 'Stock alert', body: n.body, when: n.created_at, onClick: go('/products'), onDismiss: dismiss(n.id), tone: 'warn' })
        else if (n.type === 'order_message') out.push({ key: n.id, title: 'Buyer message', body: n.body, when: n.created_at, onClick: go('/orders'), onDismiss: dismiss(n.id) })
        else if (n.type === 'featured') out.push({ key: n.id, title: 'Product featured', body: n.title, when: n.created_at, onClick: go('/products'), onDismiss: dismiss(n.id), tone: 'accent' })
      }
      const groups = []
      pendingOrdersList.filter(n => !['featured', 'admin_ping', 'low_stock', 'order_message'].includes(n.type)).forEach(order => {
        const key = order.group_id || order.id
        const g = groups.find(x => x.key === key)
        if (g) { g.ids.push(order.id); g.items.push(order) }
        else groups.push({ key, ids: [order.id], items: [order], buyer_email: order.buyer_email, created_at: order.created_at })
      })
      for (const g of groups) {
        const buyer = g.buyer_email?.split('@')[0] || g.buyer_email
        const summary = g.items.map(o => `${o.product_name}${o.size ? ` · ${o.size}` : ''}${o.quantity > 1 ? ` ×${o.quantity}` : ''}`).join(', ')
        out.push({ key: g.key, title: `Order from ${buyer}`, sub: `#${String(g.key).slice(0, 8).toUpperCase()}`, body: summary, when: g.created_at, onClick: () => { setNotifOpen(false); onNotificationClick?.() }, onDismiss: dismiss(g.ids) })
      }
      return out
    }
    if (isAdminOrMaster) {
      return pendingOrdersList.map(r => ({ key: r.id, title: r.title, body: [r.category, r.user_name].filter(Boolean).join(' · '), when: r.created_at, onClick: () => { setNotifOpen(false); onNotificationClick?.() }, onDismiss: dismiss(r.id) }))
    }
    return pendingOrdersList.map(n => ({
      key: n.id, title: n.type === 'cart_expired' ? 'Cart expired' : 'SureFit', body: n.title, when: n.created_at,
      onClick: go(n.type === 'cart_expired' ? '/saved' : '/report'), onDismiss: dismiss(n.id),
    }))
  })()
  const notifCount = pendingOrdersList.length

  const items = navItemsFor(plan, user)
  const name = displayName || user?.email?.split('@')[0] || 'You'
  const bottomLabels = !user ? BOTTOM_GUEST : isShopper ? BOTTOM_SHOPPER : null
  const bottomItems = bottomLabels ? bottomLabels.map(l => items.find(i => i.label === l)).filter(Boolean) : []
  const moreItems = items.filter(i => !bottomItems.includes(i))

  // Business and admin portals have their own bottom tabs, so only shoppers and guests get this one
  useEffect(() => {
    document.documentElement.classList.toggle('has-bnav', !!bottomLabels)
    return () => document.documentElement.classList.remove('has-bnav')
  }, [!!bottomLabels])
  useEffect(() => { setMoreOpen(false) }, [pathname])

  const goHash = (hash) => {
    if (pathname === '/') document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' })
    else { navigate('/'); setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 300) }
  }

  return (
    <>
      {isPortal && <aside className={'psidebar' + (collapsed ? ' is-collapsed' : '')} aria-label="Main">
        <div className="psidebar__top">
          <Link to={homeFor(user ? plan : null)} className="psidebar__brand" aria-label="SureFit home"><Logo size={26} /></Link>
          <button className="psidebar__collapse" onClick={() => setCollapsed(v => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed ? '»' : '«'}</button>
        </div>

        {user && (
          <button ref={bellRef} className="psidebar__bell" onClick={() => setNotifOpen(v => !v)} title="Notifications" aria-haspopup="dialog" aria-expanded={notifOpen}>
            <span className="psidebar__ico">{BELL}</span><span className="psidebar__lbl">Notifications</span>
            {notifCount > 0 && <span className="psidebar__badge" aria-label={`${notifCount} new`}>{notifCount}</span>}
          </button>
        )}
        {isShopper && (
          <button className="psidebar__bell" onClick={onCartOpen} title="Bag">
            <span className="psidebar__ico">{BAG}</span><span className="psidebar__lbl">Bag</span>
            {cartCount > 0 && <span className="psidebar__badge" aria-label={`${cartCount} items`}>{cartCount}</span>}
          </button>
        )}

        <nav className="psidebar__nav">
          <button className="psidebar__item psidebar__search" onClick={onOpenSearch} title="Search">
            <span className="psidebar__ico">{SEARCH}</span><span className="psidebar__lbl">Search</span><kbd className="psidebar__kbd">⌘K</kbd>
          </button>
          {items.map(item => item.hash ? (
            <button key={item.label} className="psidebar__item" onClick={() => goHash(item.hash)} title={item.label}>
              <span className="psidebar__ico"><Ico name={item.icon || item.label} /></span><span className="psidebar__lbl">{item.label}</span>
            </button>
          ) : (
            <Link key={item.label} to={item.to} className={'psidebar__item' + (isActive(item, pathname) ? ' is-on' : '')} title={item.label} aria-current={isActive(item, pathname) ? 'page' : undefined}>
              <span className="psidebar__ico"><Ico name={item.icon || item.label} /></span><span className="psidebar__lbl">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="psidebar__theme" role="group" aria-label="Theme">
          <button className={'psidebar__theme-opt' + (theme !== 'onyx' ? ' is-on' : '')} onClick={() => onThemeChange?.('light')} title="Light mode" aria-label="Light mode" aria-pressed={theme !== 'onyx'}>{SUN}</button>
          <button className={'psidebar__theme-opt' + (theme === 'onyx' ? ' is-on' : '')} onClick={() => onThemeChange?.('onyx')} title="Dark mode" aria-label="Dark mode" aria-pressed={theme === 'onyx'}>{MOON}</button>
        </div>

        {user ? (
          <button ref={userRef} className="psidebar__user" onClick={() => setUserOpen(v => !v)} title={name} aria-haspopup="dialog" aria-expanded={userOpen}>
            {avatarUrl
              ? <img src={avatarUrl} alt="" className="appnav__avatar" style={{ objectFit: 'cover' }} />
              : <span className="appnav__avatar">{name[0]?.toUpperCase()}</span>}
            <span className="psidebar__uinfo">
              <span className="psidebar__uname">{name}</span>
              <span className={`pbadge pbadge--${plan ?? 'free'}`}>{PLAN_LABEL[plan] || 'Free'}</span>
            </span>
          </button>
        ) : (
          <div className="psidebar__auth">
            <button className="sbtn sbtn--primary" onClick={onSignUp} title="Try it free">
              <span className="psidebar__ico"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M2 8h11M9 3.5L13.5 8 9 12.5" /></svg></span>
              <span className="psidebar__lbl">Try it free</span>
            </button>
            <button className="sbtn sbtn--ghost" onClick={onSignIn} title="Sign in">
              <span className="psidebar__ico"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="5" r="2.6" /><path d="M2.5 14c0-3 2.5-5 5.5-5s5.5 2 5.5 5" /></svg></span>
              <span className="psidebar__lbl">Sign in</span>
            </button>
          </div>
        )}
      </aside>}

      {/* ── Desktop store header (guests and shoppers) ── */}
      {!isPortal && (
        <header className="shdr" aria-label="Store">
          <div className="shdr__top">
            <Link to="/" className="shdr__brand" aria-label="SureFit home"><Logo size={30} /></Link>
            <button className="shdr__search" onClick={onOpenSearch}>
              {SEARCH}<span>Search coats, labels or your size</span><kbd>⌘K</kbd>
            </button>
            <div className="shdr__actions">
              {user ? (
                <>
                  <Link to="/saved" className="shdr__link">Saved</Link>
                  <button ref={bellRef} className="shdr__link" onClick={() => setNotifOpen(v => !v)} aria-haspopup="dialog" aria-expanded={notifOpen}>
                    Alerts{notifCount > 0 && <span className="shdr__count" aria-label={`${notifCount} new`}>{notifCount}</span>}
                  </button>
                  <button ref={userRef} className="shdr__link" onClick={() => setUserOpen(v => !v)} aria-haspopup="dialog" aria-expanded={userOpen}>Account</button>
                </>
              ) : (
                <>
                  <button className="shdr__link" onClick={onSignIn}>Sign In</button>
                  <button className="shdr__link shdr__link--strong" onClick={onSignUp}>Try It Free</button>
                </>
              )}
              <button className="shdr__link" onClick={onCartOpen} aria-label={`Bag${cartCount ? `, ${cartCount} items` : ''}`}>
                Bag{cartCount > 0 && <span className="shdr__count">{cartCount}</span>}
              </button>
            </div>
          </div>
          <nav className="shdr__cats" aria-label="Categories">
            {STORE_CATS.map(c => {
              const on = c.cat ? pathname === '/catalog' && new URLSearchParams(search).get('category') === c.cat
                : c.to ? pathname === c.to.split('?')[0] && (!c.to.includes('?') || search === '?' + c.to.split('?')[1]) : false
              return c.hash
                ? <button key={c.label} className="shdr__cat" onClick={() => goHash(c.hash)}>{c.label}</button>
                : <Link key={c.label} to={c.to} className={'shdr__cat' + (on ? ' is-on' : '')} aria-current={on ? 'page' : undefined}>{c.label}</Link>
            })}
          </nav>
        </header>
      )}

      {/* ── Phone: top bar ── */}
      <header className="mnav" aria-label="Main">
        <Link to={homeFor(user ? plan : null)} className="mnav__brand" aria-label="SureFit home"><Logo size={26} /></Link>
        <div className="mnav__actions">
          <button className="mnav__icon" onClick={onOpenSearch} aria-label="Search">{SEARCH}</button>
          {user && (
            <button ref={mBellRef} className="mnav__icon" onClick={() => setNotifOpen(v => !v)} aria-label="Notifications" aria-haspopup="dialog" aria-expanded={notifOpen}>
              {BELL}{notifCount > 0 && <span className="mnav__badge" aria-label={`${notifCount} new`}>{notifCount}</span>}
            </button>
          )}
          {(!user || isShopper) && (
            <button className="mnav__icon" onClick={onCartOpen} aria-label={`Bag${cartCount ? `, ${cartCount} items` : ''}`}>
              {BAG}{cartCount > 0 && <span className="mnav__badge">{cartCount}</span>}
            </button>
          )}
          {user ? (
            <button ref={mUserRef} className="mnav__user" onClick={() => setUserOpen(v => !v)} aria-label={`Account menu for ${name}`} aria-haspopup="dialog" aria-expanded={userOpen}>
              {avatarUrl
                ? <img src={avatarUrl} alt="" className="appnav__avatar" style={{ objectFit: 'cover' }} />
                : <span className="appnav__avatar">{name[0]?.toUpperCase()}</span>}
            </button>
          ) : (
            <button className="mnav__signin" onClick={onSignIn}>Sign In</button>
          )}
          {isPortal && (
            <button className="mnav__icon" onClick={() => setMoreOpen(true)} aria-label="Menu" aria-haspopup="dialog" aria-expanded={moreOpen}><Ico name="Menu" /></button>
          )}
        </div>
      </header>

      {/* ── Phone: bottom bar (shoppers and guests) ── */}
      {bottomLabels && (
        <nav className="bnav" aria-label="Sections">
          {bottomItems.map(item => (
            <Link key={item.label} to={item.to} className={'bnav__tab' + (isActive(item, pathname) ? ' is-on' : '')} aria-current={isActive(item, pathname) ? 'page' : undefined}>
              <Ico name={item.icon || item.label} />
              <span>{item.label === 'Dashboard' ? 'Home' : item.label === 'Live demo' ? 'Demo' : item.label}</span>
            </Link>
          ))}
          <button className={'bnav__tab' + (moreOpen ? ' is-on' : '')} onClick={() => setMoreOpen(true)} aria-haspopup="dialog" aria-expanded={moreOpen}>
            <Ico name="More" /><span>More</span>
          </button>
        </nav>
      )}

      {/* ── Phone: More sheet ── */}
      {moreOpen && createPortal(
        <div className="msheet" role="dialog" aria-modal="true" aria-label="More">
          <div className="msheet__scrim" onClick={() => setMoreOpen(false)} />
          <div className="msheet__panel">
            <div className="msheet__head">
              <span className="msheet__title">{isPortal ? 'Menu' : 'More'}</span>
              <button className="msheet__x" onClick={() => setMoreOpen(false)} aria-label="Close">×</button>
            </div>
            <div className="msheet__list">
              {(isPortal ? items : moreItems).map(item => item.hash ? (
                <button key={item.label} className="msheet__item" onClick={() => { setMoreOpen(false); goHash(item.hash) }}>
                  <Ico name={item.icon || item.label} /><span>{titleCase(item.label)}</span>
                </button>
              ) : (
                <Link key={item.label} to={item.to} className={'msheet__item' + (isActive(item, pathname) ? ' is-on' : '')}>
                  <Ico name={item.icon || item.label} /><span>{titleCase(item.label)}</span>
                </Link>
              ))}
            </div>
            <div className="msheet__theme" role="group" aria-label="Theme">
              <button className={theme !== 'onyx' ? 'is-on' : ''} onClick={() => onThemeChange?.('light')} aria-pressed={theme !== 'onyx'}>{SUN}<span>Light</span></button>
              <button className={theme === 'onyx' ? 'is-on' : ''} onClick={() => onThemeChange?.('onyx')} aria-pressed={theme === 'onyx'}>{MOON}<span>Dark</span></button>
            </div>
            {!user && (
              <div className="msheet__auth">
                <button className="btn btn--solid btn--full" onClick={() => { setMoreOpen(false); onSignUp() }}>Try It Free</button>
                <button className="btn btn--ghost btn--full" onClick={() => { setMoreOpen(false); onSignIn() }}>Sign In</button>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}

      {/* Notifications */}
      <Popover anchorRef={phone ? mBellRef : bellRef} open={notifOpen} onClose={() => setNotifOpen(false)} label="Notifications" wide>
        <div className="npop__head">
          <span className="npop__title">
            {plan === 'business' ? 'Pending orders' : isAdminOrMaster ? 'Reports' : 'Notifications'}
            {pendingOrders > 0 && <span className="npop__count">{pendingOrders}</span>}
          </span>
          {notifCount > 0 && <button className="npop__clear" onClick={() => onNotificationsRead?.()}>Clear all</button>}
        </div>
        <div className="npop__list">
          {cartWithTimer.length > 0 && (
            <>
              <div className="npop__section">
                <span>In your bag</span>
                <span className={'npop__timer' + (timerRemaining < 120000 ? ' is-urgent' : '')}>{formatTimer(timerRemaining)} left</span>
              </div>
              {cartWithTimer.slice(0, 5).map((item, i) => (
                <button key={i} className="npop__item npop__item--link" onClick={() => { setNotifOpen(false); onCartOpen?.() }}>
                  <span className="npop__dot" style={{ background: 'var(--ink-3)' }} />
                  <span className="npop__txt">
                    <span className="npop__t">{item.product?.name || 'Bag item'}</span>
                    <span className="npop__b">{[item.size && `Size ${item.size}`, 'moves to Saved when the timer ends'].filter(Boolean).join(' · ')}</span>
                  </span>
                </button>
              ))}
            </>
          )}
          {notifEntries.length === 0 && cartWithTimer.length === 0 ? (
            <div className="npop__empty">
              <div className="npop__empty-ico"><svg viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="1.2" /><path d="M10 14l3 3 5-5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
              All caught up
            </div>
          ) : notifEntries.slice(0, 8).map(n => (
            <div key={n.key} className="npop__row">
              <button className="npop__item npop__item--link" onClick={n.onClick}>
                <span className="npop__dot" style={n.tone === 'warn' ? { background: '#d97706' } : undefined} />
                <span className="npop__txt">
                  <span className="npop__t">{n.title}</span>
                  {n.sub && <span className="npop__sub">{n.sub}</span>}
                  {n.body && <span className="npop__b">{n.body}</span>}
                </span>
                <span className="npop__w">{timeAgo(n.when)}</span>
              </button>
              <button className="npop__dismiss" onClick={n.onDismiss} aria-label="Dismiss">×</button>
            </div>
          ))}
        </div>
        {isPortal && (
          <Link to={plan === 'business' ? '/orders' : '/reports'} className="npop__foot" onClick={() => setNotifOpen(false)}>
            {plan === 'business' ? 'View all orders →' : 'View all reports →'}
          </Link>
        )}
      </Popover>

      {/* Account */}
      {user && (
        <Popover anchorRef={phone ? mUserRef : userRef} open={userOpen} onClose={() => setUserOpen(false)} label="Account">
          <div className="apop__head">
            <span className="apop__name">{name}</span>
            <span className="apop__email">{user.email}</span>
          </div>
          <div className="apop__list">
            {isShopper && <button className="apop__item" onClick={() => { setUserOpen(false); onEditTwin?.() }}>Edit Body Twin</button>}
            <button className="apop__item" onClick={() => { setUserOpen(false); onOpenAccount?.() }}>Account Settings</button>
            <button className="apop__item" onClick={openSwitcher}>Switch Account</button>
            <button className="apop__item apop__item--out" onClick={() => { setUserOpen(false); onSignOut() }}>Sign Out</button>
          </div>
        </Popover>
      )}

      {/* Account switcher */}
      {switcherOpen && createPortal(
        <div className="swmodal" role="dialog" aria-label="Switch account">
          <div className="swmodal__scrim" onClick={closeSwitcher} />
          <div className="swmodal__panel">
            <div className="swmodal__head">
              <div>
                <div className="rd-kicker">Switch account</div>
                <div className="swmodal__title">Sign in as another user</div>
              </div>
              <button className="swmodal__close" onClick={closeSwitcher} aria-label="Close">×</button>
            </div>
            {isAdminOrMaster ? (
              <>
                <div className="swmodal__search">
                  <input autoFocus type="search" placeholder="Search name or email…" value={switcherSearch} onChange={e => setSwitcherSearch(e.target.value)} />
                </div>
                <div className="swmodal__list">
                  {switcherLoading ? <div className="swmodal__empty">Loading…</div>
                    : filteredSwitcher.length === 0 ? <div className="swmodal__empty">No users found</div>
                    : filteredSwitcher.map(u => {
                      const p = u.plan || 'free'
                      const s = PLAN_COLORS[p] || PLAN_COLORS.free
                      return (
                        <button key={u.id} className="swmodal__user" onClick={() => handleSwitch(u.id)} disabled={!!switchingId} style={{ opacity: switchingId && switchingId !== u.id ? 0.4 : 1 }}>
                          <span className="appnav__avatar">{u.avatar_url ? <img src={u.avatar_url} alt="" /> : (u.display_name || u.email || '?')[0].toUpperCase()}</span>
                          <span className="swmodal__uinfo">
                            <span className="swmodal__uname">{u.display_name || 'No name'}</span>
                            <span className="swmodal__uemail">{u.email}</span>
                          </span>
                          {switchingId === u.id ? <span className="swmodal__uemail">…</span> : <span className="pbadge" style={{ background: s.bg, color: s.color }}>{p}</span>}
                        </button>
                      )
                    })}
                </div>
              </>
            ) : (
              <form onSubmit={handleSwitchWithCreds} className="swmodal__form">
                <label className="field">
                  <span className="field__lbl">Email</span>
                  <input autoFocus type="email" value={switchEmail} onChange={e => setSwitchEmail(e.target.value)} placeholder="account@email.com" required />
                </label>
                <label className="field">
                  <span className="field__lbl">Password</span>
                  <input type="password" value={switchPassword} onChange={e => setSwitchPassword(e.target.value)} placeholder="••••••••" required />
                </label>
                {switchError && <div className="swmodal__err">{switchError}</div>}
                <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={switchingCreds}>
                  {switchingCreds ? 'Switching…' : 'Switch account'}{!switchingCreds && <span className="btn__arrow">→</span>}
                </button>
              </form>
            )}
          </div>
        </div>,
        document.body,
      )}

      <button className={'nav__scroll-top' + (showScrollTop ? ' is-visible' : '')} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 12V4M4 8l4-4 4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </>
  )
}

// Sticky bar at the top of the main column for signed-in users.
export function Topbar({ plan }) {
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="portal-topbar">
      <Link to={homeFor(plan)} className="portal-logo" aria-label="SureFit home"><Logo size={24} /></Link>
      <span className="portal-topbar__ctx">
        {plan === 'business' ? 'Business Portal' : 'Admin Portal'}
        <span className="portal-topbar__han" lang="ko">{plan === 'business' ? '브랜드 포털' : '관리자 포털'}</span>
      </span>
      <div className="portal-topbar__right">
        <span className="portal-topbar__date">{date}</span>
        <span className={`pbadge pbadge--${plan ?? 'free'}`}>{PLAN_LABEL[plan] || 'Free'}</span>
      </div>
    </div>
  )
}
