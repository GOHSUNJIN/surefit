import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, Link, useNavigate, useLocation, useNavigationType } from 'react-router-dom'

function LandscapeBlock() {
  const [blocked, setBlocked] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 500px)')
    const update = () => setBlocked(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])
  if (!blocked) return null
  return (
    <div className="landscape-block" aria-live="polite">
      <svg className="landscape-block__icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect x="8" y="16" width="28" height="42" rx="4" stroke="currentColor" strokeWidth="2.5"/>
        <circle cx="22" cy="51" r="2.5" fill="currentColor"/>
        <path d="M42 22 C52 22 58 28 58 36 C58 44 52 50 42 50" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M54 44 L58 50 L62 44" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <p className="landscape-block__title">Rotate your device</p>
      <p className="landscape-block__sub">SureFit is designed for portrait mode</p>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  const navType = useNavigationType()
  useEffect(() => { if (navType !== 'POP') window.scrollTo(0, 0) }, [pathname, navType])
  return null
}


import { supabase } from './lib/supabase.js'
import { useScrollLock } from './lib/useScrollLock.js'
import { Topbar } from './sections/Nav.jsx'
import CommandPalette from './components/CommandPalette.jsx'
import { StoreHome } from './sections/StoreHome.jsx'
import { Nav, Footer, Dashboard } from './components/Sections.jsx'
const TryOn = lazy(() => import('./components/TryOn.jsx'))
import AuthModal from './components/AuthModal.jsx'
import BodyTwinModal from './components/BodyTwinModal.jsx'
import ShippingModal from './components/ShippingModal.jsx'
import AccountModal from './components/AccountModal.jsx'
const CatalogPage = lazy(() => import('./pages/CatalogPage.jsx'))
const BrandPage = lazy(() => import('./pages/BrandPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
import CartDrawer from './components/CartDrawer.jsx'
const SavedPage = lazy(() => import('./pages/SavedPage.jsx'))
const HistoryPage = lazy(() => import('./pages/HistoryPage.jsx'))
const PlansPage = lazy(() => import('./pages/PlansPage.jsx'))
const BusinessPage = lazy(() => import('./pages/BusinessPage.jsx'))
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const ProductPage = lazy(() => import('./pages/ProductPage.jsx'))
const OrdersPage = lazy(() => import('./pages/OrdersPage.jsx'))
const ReportPage = lazy(() => import('./pages/ReportPage.jsx'))
const AboutPage = lazy(() => import('./pages/AboutPage.jsx'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'))
const TermsPage = lazy(() => import('./pages/TermsPage.jsx'))
const RefundPolicyPage = lazy(() => import('./pages/RefundPolicyPage.jsx'))
const LicensePage = lazy(() => import('./pages/LicensePage.jsx'))
const HelpPage = lazy(() => import('./pages/HelpPage.jsx'))
const SizingGuidePage = lazy(() => import('./pages/SizingGuidePage.jsx'))
const CareersPage = lazy(() => import('./pages/CareersPage.jsx'))
const PressPage = lazy(() => import('./pages/PressPage.jsx'))
const BlogPage = lazy(() => import('./pages/BlogPage.jsx'))
const BlogPostPage = lazy(() => import('./pages/BlogPostPage.jsx'))
const FitHistoryPage = lazy(() => import('./pages/FitHistoryPage.jsx'))
import Toast from './components/Toast.jsx'
import { STORAGE_KEYS, storageGet, storageSet, storageRemove } from './lib/storage.js'

export default function App() {
  // Light / dark theme, remembered on this device.
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('sf_theme') === 'onyx' ? 'onyx' : 'light' } catch { return 'light' }
  })
  const [cmdkOpen, setCmdkOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('signin')
  const [user, setUser] = useState(null)
  // false until the stored session has been read, so protected routes don't
  // redirect signed-in users to the home page on refresh.
  const [authReady, setAuthReady] = useState(false)
  const [plan, setPlan] = useState(null)
  const isBusinessGate = location.pathname === '/business' && (!user || (plan !== null && plan !== 'business' && plan !== 'admin' && plan !== 'master'))
  const isPortalPlan = plan === 'business' || plan === 'admin' || plan === 'master'
  const [twinOpen, setTwinOpen] = useState(false)
  const [twinUser, setTwinUser] = useState(null)
  const [twinOpenId, setTwinOpenId] = useState(null)
  const [bodyTwin, setBodyTwin] = useState(null)
  const [bodyTwins, setBodyTwins] = useState([])
  const [displayName, setDisplayName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [accountOpen, setAccountOpen] = useState(false)
  const [passwordReset, setPasswordReset] = useState(false)
  const [savedItems, setSavedItems] = useState([])
  const [historyItems, setHistoryItems] = useState([])
  const [maintenance, setMaintenance] = useState(false)
  const [settingsLoaded, setSettingsLoaded] = useState(false)
  const [announcement, setAnnouncement] = useState({ enabled: false, text: '' })
  const [freeSignupsOpen, setFreeSignupsOpen] = useState(true)
  const [businessSignupsOpen, setBusinessSignupsOpen] = useState(true)
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const CART_EXPIRY_MS = 20 * 60 * 1000
  const CART_EXPIRY_KEY = 'sf_cart_expiry'
  const [cart, setCart] = useState(() => JSON.parse(storageGet(STORAGE_KEYS.cart(), '[]')))
  const [cartOpen, setCartOpen] = useState(false)
  const [cartExpiresAt, setCartExpiresAt] = useState(() => {
    const v = parseInt(localStorage.getItem('sf_cart_expiry'), 10)
    return v && v > Date.now() ? v : null
  })
  const [toast, setToast] = useState({ message: '', visible: false, type: 'default' })
  const toastTimer = useRef(null)
  const [pendingOrders, setPendingOrders] = useState(0)
  const [pendingOrdersList, setPendingOrdersList] = useState([])
  const [shippingOpen, setShippingOpen] = useState(false)
  const [shippingUser, setShippingUser] = useState(null)
  const [shippingFromCart, setShippingFromCart] = useState(false)
  const [userHasAddress, setUserHasAddress] = useState(null)
  const [addressVersion, setAddressVersion] = useState(0)
  const [twinsLoaded, setTwinsLoaded] = useState(false)
  const [twinBannerHidden, setTwinBannerHidden] = useState(() => {
    try { return sessionStorage.getItem('sf_twin_banner_hidden') === '1' } catch { return false }
  })
  const pollRef = useRef(null)
  const justSignedInRef = useRef(false)
  const lastSeenRef = useRef(null)
  const cartSyncEnabled = useRef(false)
  const cartRef = useRef(cart)
  const savedItemsRef = useRef(savedItems)
  useEffect(() => { cartRef.current = cart }, [cart])
  useEffect(() => { savedItemsRef.current = savedItems }, [savedItems])

  useEffect(() => {
    supabase.from('settings').select('maintenance_mode, announcement_enabled, announcement_text, free_signups_open, business_signups_open').eq('id', 1).single()
      .then(({ data }) => {
        setMaintenance(data?.maintenance_mode ?? false)
        const announcementText = data?.announcement_text || ''
        setAnnouncement({ enabled: data?.announcement_enabled ?? false, text: announcementText })
        setFreeSignupsOpen(data?.free_signups_open !== false)
        setBusinessSignupsOpen(data?.business_signups_open !== false)
        setSettingsLoaded(true)
      })
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const u = session?.user ?? null
      setUser(u)
      setAuthReady(true)
      if (u) {
        setDisplayName(
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          u.email?.split('@')[0] ||
          'there'
        )
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null); setCart([]); setHistoryItems([]); cartSyncEnabled.current = false
        storageRemove(STORAGE_KEYS.cart())
        localStorage.removeItem('sf_cart_expiry')
        return
      }
      if (event === 'PASSWORD_RECOVERY') {
        setUser(session?.user ?? null)
        setPasswordReset(true)
        setAccountOpen(true)
        return
      }
      if (event === 'SIGNED_IN' && session?.user) {
        const metaName = session.user.user_metadata?.full_name
        if (metaName) {
          supabase.from('profiles')
            .update({ display_name: metaName, updated_at: new Date().toISOString() })
            .eq('user_id', session.user.id)
            .is('display_name', null)
            .then(() => {})
        }
        setUser(session.user)
        setAuthOpen(false)
        const switchRedirect = sessionStorage.getItem('sf_switch_redirect')
        if (switchRedirect) {
          sessionStorage.removeItem('sf_switch_redirect')
          navigate(switchRedirect, { replace: true })
          return
        }
        const lastSignIn = new Date(session.user.last_sign_in_at).getTime()
        if (Date.now() - lastSignIn < 15000) {
          justSignedInRef.current = true
        }
      } else {
        setUser(session?.user ?? null)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  // Open body twin modal once the auth modal is fully closed
  useEffect(() => {
    if (!authOpen && twinUser && !twinOpen) setTwinOpen(true)
  }, [authOpen, twinUser])

  // Open shipping modal after twin modal closes — 1s delay so the saved state is readable
  useEffect(() => {
    if (!twinOpen && shippingUser && !shippingOpen) {
      const t = setTimeout(() => setShippingOpen(true), 1000)
      return () => clearTimeout(t)
    }
  }, [twinOpen, shippingUser])

  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'onyx' ? 'onyx' : 'studio-k'
    try { localStorage.setItem('sf_theme', theme) } catch { /* storage unavailable */ }
  }, [theme])

  useEffect(() => {
    if (!announcement.text) { setBannerDismissed(false); return }
    const key = `sf_banner_dismissed_${user?.id || 'guest'}`
    setBannerDismissed(localStorage.getItem(key) === announcement.text)
  }, [user?.id, announcement.text])

  const showBanner = !!user && announcement.enabled && announcement.text && !bannerDismissed
  useEffect(() => {
    document.documentElement.style.setProperty('--banner-h', showBanner ? '40px' : '0px')
  }, [showBanner])

  const handleDismissBanner = () => {
    const key = `sf_banner_dismissed_${user?.id || 'guest'}`
    localStorage.setItem(key, announcement.text)
    setBannerDismissed(true)
  }

  useScrollLock(authOpen)

  useEffect(() => {
    if (!user) { setTwinsLoaded(false); setPlan(null); setBodyTwin(null); setDisplayName(''); setAvatarUrl(null); setSavedItems([]); setUserHasAddress(null); return }
    let cancelled = false
    supabase.from('subscriptions').select('plan').eq('user_id', user.id).single()
      .then(({ data }) => {
        if (cancelled) return
        const userPlan = data?.plan || 'free'
        setPlan(userPlan)
        if (justSignedInRef.current) {
          justSignedInRef.current = false
          if (userPlan === 'admin' || userPlan === 'master') navigate('/admin', { replace: true })
          else if (userPlan === 'business') navigate('/business', { replace: true })
          else navigate('/', { replace: true })
        }
        const isRegularUser = userPlan === 'free' || userPlan === 'member'
        if (!isRegularUser) return
        supabase.from('body_twins').select('*').eq('user_id', user.id).order('created_at', { ascending: true })
          .then(({ data }) => {
            if (cancelled) return
            const twins = data || []
            setBodyTwins(twins)
            setTwinsLoaded(true)
            const active = twins.find(t => t.is_active) || twins[0] || null
            setBodyTwin(active)
            // Ask for a body twin at most once per session; after a skip, a banner takes over.
            const twinKey = `sf_twin_prompted_${user.id}`
            if (!active && !localStorage.getItem(`surefit_skip_twin_${user.id}`) && !sessionStorage.getItem(twinKey)) {
              try { sessionStorage.setItem(twinKey, '1') } catch {}
              setTwinUser(user)
            }
            return supabase.from('profiles').select('address_line1').eq('user_id', user.id).maybeSingle()
          })
          .then((result) => {
            if (cancelled || !result) return
            const { data: profile } = result
            setUserHasAddress(!!profile?.address_line1)
            // Ask for an address at most once per session; checkout asks again if it is still missing.
            const shipKey = `sf_ship_prompted_${user.id}`
            if (!profile?.address_line1 && !localStorage.getItem(`surefit_skip_shipping_${user.id}`) && !sessionStorage.getItem(shipKey)) {
              try { sessionStorage.setItem(shipKey, '1') } catch {}
              setShippingUser(user)
            }
          })
      })
    supabase.from('profiles').select('display_name, full_name, avatar_url').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (cancelled) return
        const name = data?.display_name
          || data?.full_name
          || user.user_metadata?.full_name
          || user.user_metadata?.name
          || user.email?.split('@')[0]
          || 'there'
        setDisplayName(name)
        setAvatarUrl(data?.avatar_url || null)
      })
    supabase.from('saved_items').select('product_id').eq('user_id', user.id)
      .then(({ data }) => {
        if (cancelled) return
        if (data) setSavedItems(data.map(r => r.product_id))
      })
    return () => { cancelled = true }
  }, [user?.id])

  useEffect(() => {
    if (!user) { clearInterval(lastSeenRef.current); return }
    const ping = () => {
      supabase.from('profiles')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .then(() => {})
    }
    ping()
    lastSeenRef.current = setInterval(ping, 60 * 1000)
    return () => clearInterval(lastSeenRef.current)
  }, [user?.id])

  // Poll for membership update after returning from Stripe checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.has('checkout') || !user) return
    window.history.replaceState({}, '', window.location.pathname)
    setPlan('member')
    let attempts = 0
    pollRef.current = setInterval(async () => {
      attempts++
      const { data } = await supabase.from('subscriptions').select('plan').eq('user_id', user.id).single()
      if (data?.plan === 'member') {
        setPlan('member')
        clearInterval(pollRef.current)
      } else if (attempts >= 15) {
        clearInterval(pollRef.current)
      }
    }, 2000)
    return () => clearInterval(pollRef.current)
  }, [user])

  const isFreeMemberPlan = plan !== 'business' && plan !== 'admin' && plan !== 'master'

  // Stock holds go through the API so the server can track exactly what each
  // shopper is holding. Browsers can no longer change stock directly.
  const MAX_LINE_QTY = 10
  const cartStockApi = async (body, token) => {
    const send = async (accessToken) => {
      const res = await fetch('/api/checkout-order', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(body),
      })
      return { status: res.status, data: await res.json().catch(() => null) }
    }
    try {
      const accessToken = token || (await supabase.auth.getSession()).data.session?.access_token
      if (!accessToken) return null
      let r = await send(accessToken)
      // A stale sign-in token gets one refresh and retry.
      if ((r.status === 401 || r.status === 403) && !token) {
        const { data } = await supabase.auth.refreshSession()
        if (data.session?.access_token) r = await send(data.session.access_token)
      }
      if (r.status === 401 || r.status === 403) return { ok: false, unauthorized: true }
      return r.data
    } catch { return null }
  }

  const releaseCartStock = (items) => {
    if (!user || !isFreeMemberPlan) return
    items.forEach(item => {
      cartStockApi({ action: 'release', productId: item.product.id, qty: item.qty, size: item.size || null, color: item.color || null })
    })
  }

  const releaseAllCartStock = (token) => {
    if (!user || !isFreeMemberPlan) return
    cartStockApi({ action: 'release_all' }, token)
  }

  // Only a confirmed hold ({ ok: true }) lets the item into the bag.
  const reserveFailed = (data, alreadyHeld = 0) => {
    if (!data) { showToast('Could not check stock. Please try again.', 'error'); return true }
    if (data.unauthorized) { showToast('Please sign in again to add to your bag.', 'error'); return true }
    if (data.limit) { showToast(`You can add up to ${MAX_LINE_QTY} of this item`, 'error'); return true }
    if (data.ok !== true && data.available == null) { showToast(data.error || 'Could not check stock. Please try again.', 'error'); return true }
    if (data.ok !== true) {
      const left = alreadyHeld + (data.available ?? 0)
      showToast(left === 0 ? 'Out of stock' : `Only ${left} available`, 'error')
      return true
    }
    return false
  }

  const handleAddToCart = async (product, size, color = null, qty = 1) => {
    if (isFreeMemberPlan && user) {
      const data = await cartStockApi({ action: 'reserve', productId: product.id, qty, size: size || null, color: color || null })
      if (reserveFailed(data)) return { ok: false, available: data?.available ?? 0 }
    }
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id && i.size === size && (i.color ?? null) === color)
      if (existing) {
        return prev.map(i => i.product.id === product.id && i.size === size && (i.color ?? null) === color ? { ...i, qty: i.qty + qty } : i)
      }
      const expiry = Date.now() + CART_EXPIRY_MS
      setCartExpiresAt(expiry)
      localStorage.setItem(CART_EXPIRY_KEY, String(expiry))
      return [...prev, { product, size, color, qty }]
    })
    showToast('Added to bag')
    setCartOpen(true)
    return { ok: true }
  }

  const handleRemoveFromCart = (productId, size, color = null) => {
    const item = cartRef.current.find(i => i.product.id === productId && i.size === size && (i.color ?? null) === color)
    if (item) releaseCartStock([item])
    setCart(prev => {
      const next = prev.filter(i => !(i.product.id === productId && i.size === size && (i.color ?? null) === color))
      if (next.length === 0) { setCartExpiresAt(null); localStorage.removeItem(CART_EXPIRY_KEY) }
      return next
    })
  }

  const handleUpdateCartQty = async (productId, size, color = null, qty) => {
    if (qty < 1) { handleRemoveFromCart(productId, size, color); return }
    if (qty > MAX_LINE_QTY) { showToast(`You can add up to ${MAX_LINE_QTY} of this item`, 'error'); return }
    const existing = cartRef.current.find(i => i.product.id === productId && i.size === size && (i.color ?? null) === color)
    if (existing && isFreeMemberPlan && user) {
      const delta = qty - existing.qty
      if (delta > 0) {
        const data = await cartStockApi({ action: 'reserve', productId, qty: delta, size: size || null, color: color || null })
        if (reserveFailed(data, existing.qty)) return
      } else if (delta < 0) {
        cartStockApi({ action: 'release', productId, qty: -delta, size: size || null, color: color || null })
      }
    }
    setCart(prev => prev.map(i => i.product.id === productId && i.size === size && (i.color ?? null) === color ? { ...i, qty } : i))
  }

  const handleCheckout = async (discountCode) => {
    if (!user) return { ok: false, error: null }
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return { ok: false, error: null }
    try {
      const res = await fetch('/api/checkout-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ items: cart, discountCode: discountCode || null }),
      })
      const json = await res.json()
      if (json.ok) {
        setCart([]); setCartExpiresAt(null); localStorage.removeItem(CART_EXPIRY_KEY)
        return { ok: true, groupId: json.groupIds?.[0] || null }
      }
      return { ok: false, error: json.error || 'Something went wrong. Please try again.' }
    } catch {
      return { ok: false, error: 'Something went wrong. Please try again.' }
    }
  }

  const handleNotificationsRead = () => {
    if (user) {
      localStorage.setItem(`sf_notif_cleared_${user.id}`, new Date().toISOString())
      const notifIds = pendingOrdersList.filter(n => typeof n.id === 'string').map(n => n.id)
      if (notifIds.length) {
        const key = `sf_dismissed_notifs_${user.id}`
        const existing = JSON.parse(localStorage.getItem(key) || '[]')
        localStorage.setItem(key, JSON.stringify([...new Set([...existing, ...notifIds])]))
      }
    }
    setPendingOrders(0)
    setPendingOrdersList([])
  }

  const handleDismissNotification = (orderIds) => {
    const ids = Array.isArray(orderIds) ? orderIds : [orderIds]
    if (user) {
      const key = `sf_dismissed_notifs_${user.id}`
      const dismissed = JSON.parse(localStorage.getItem(key) || '[]')
      localStorage.setItem(key, JSON.stringify([...dismissed, ...ids]))
    }
    setPendingOrdersList(prev => prev.filter(o => !ids.includes(o.id)))
    setPendingOrders(prev => Math.max(0, prev - ids.length))
  }

  useEffect(() => {
    if (!user || !plan) { setPendingOrders(0); setPendingOrdersList([]); return }

    const runPoll = async () => {
      if (plan === 'business') {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return
        const clearedAt = localStorage.getItem(`sf_notif_cleared_${user.id}`)
        const dismissed = JSON.parse(localStorage.getItem(`sf_dismissed_notifs_${user.id}`) || '[]')

        const [json, { data: pingData }] = await Promise.all([
          fetch('/api/orders', { headers: { Authorization: `Bearer ${session.access_token}` } })
            .then(r => r.json()).catch(() => ({ orders: [] })),
          supabase.from('notifications').select('id, title, body, created_at, type').eq('user_id', user.id).in('type', ['admin_ping', 'low_stock', 'featured', 'order_message', 'business_application']).order('created_at', { ascending: false }).limit(20),
        ])

        const orderNotifs = (json.orders || []).filter(o =>
          o.status === 'pending' &&
          (!clearedAt || new Date(o.created_at) > new Date(clearedAt)) &&
          !dismissed.includes(o.id)
        )
        const pingNotifs = (pingData || []).filter(n => n.type === 'admin_ping' && !dismissed.includes(n.id))
        const lowStockNotifs = (pingData || []).filter(n => n.type === 'low_stock' && !dismissed.includes(n.id))
        const featuredNotifs = (pingData || []).filter(n => n.type === 'featured' && !dismissed.includes(n.id))
        const orderMsgNotifs = (pingData || []).filter(n => n.type === 'order_message' && !dismissed.includes(n.id))

        const orderGroupCount = new Set(orderNotifs.map(o => o.group_id || o.id)).size
        const all = [...pingNotifs, ...lowStockNotifs, ...featuredNotifs, ...orderMsgNotifs, ...orderNotifs]
        setPendingOrdersList(all)
        setPendingOrders(pingNotifs.length + lowStockNotifs.length + featuredNotifs.length + orderMsgNotifs.length + orderGroupCount)
      } else if (plan === 'admin' || plan === 'master') {
        const { data } = await supabase.from('reports')
          .select('id, title, category, user_name, user_email, created_at')
          .eq('status', 'open')
          .order('created_at', { ascending: false })
        if (!data) return
        const clearedAt = localStorage.getItem(`sf_notif_cleared_${user.id}`)
        const dismissed = JSON.parse(localStorage.getItem(`sf_dismissed_notifs_${user.id}`) || '[]')
        const unread = data.filter(r =>
          (!clearedAt || new Date(r.created_at) > new Date(clearedAt)) &&
          !dismissed.includes(r.id)
        )
        setPendingOrdersList(unread)
        setPendingOrders(unread.length)
      } else if (plan === 'free' || plan === 'member') {
        const clearedAt = localStorage.getItem(`sf_notif_cleared_${user.id}`)
        const dismissed = JSON.parse(localStorage.getItem(`sf_dismissed_notifs_${user.id}`) || '[]')
        const { data } = await supabase.from('notifications')
          .select('id, title, body, created_at, type')
          .eq('user_id', user.id)
          .in('type', ['report_reply', 'cart_expired', 'restock', 'business_application_sent'])
          .order('created_at', { ascending: false })
          .limit(10)
        const notifs = (data || []).filter(n =>
          !dismissed.includes(n.id) &&
          (!clearedAt || new Date(n.created_at) > new Date(clearedAt))
        )
        setPendingOrdersList(notifs)
        setPendingOrders(notifs.length)
      }
    }

    runPoll()
    const interval = setInterval(runPoll, 60000)
    return () => clearInterval(interval)
  }, [user?.id, plan])

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape' && cartOpen) {
        setCartOpen(false)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdkOpen(v => !v)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [location.pathname, navigate, cartOpen])

  const openSignIn = () => { setAuthMode('signin'); setAuthOpen(true) }
  const openSignUp = () => { setAuthMode('signup'); setAuthOpen(true) }

  // Load Supabase cart when user signs in — always replaces local state to prevent cross-account contamination
  useEffect(() => {
    if (!user) { cartSyncEnabled.current = false; return }
    let cancelled = false
    cartSyncEnabled.current = false
    // Clear any stale guest/other-user cart data so it never merges into this account
    try { localStorage.removeItem('sf_cart') } catch {}
    setCart([])
    supabase.from('cart_items').select('product_id, size, color, qty').eq('user_id', user.id)
      .then(async ({ data: rows }) => {
        if (cancelled) return
        if (rows?.length) {
          const ids = [...new Set(rows.map(r => r.product_id))]
          const { data: products } = await supabase.from('products').select('*').in('id', ids)
          if (cancelled) return
          const productMap = Object.fromEntries((products || []).map(p => [p.id, p]))
          const supabaseCart = rows
            .filter(r => productMap[r.product_id])
            .map(r => ({ product: productMap[r.product_id], size: r.size, color: r.color || null, qty: r.qty }))
          setCart(supabaseCart)
          // If no valid expiry exists (different device or missing key), start a fresh window
          const existingExpiry = parseInt(localStorage.getItem(CART_EXPIRY_KEY), 10)
          if (!existingExpiry || existingExpiry <= Date.now()) {
            const newExpiry = Date.now() + CART_EXPIRY_MS
            localStorage.setItem(CART_EXPIRY_KEY, String(newExpiry))
            setCartExpiresAt(newExpiry)
          }
        }
        cartSyncEnabled.current = true
      })
    return () => { cancelled = true }
  }, [user?.id])

  // Load user-scoped history when user signs in or out
  useEffect(() => {
    const key = user?.id ? `sf_history_${user.id}` : null
    if (key) {
      try { setHistoryItems(JSON.parse(localStorage.getItem(key) || '[]')) } catch { setHistoryItems([]) }
    }
  }, [user?.id])

  // Persist cart — only to localStorage for guests; logged-in users use Supabase
  useEffect(() => {
    if (!user) {
      storageSet(STORAGE_KEYS.cart(), JSON.stringify(cart))
      return
    }
    if (!cartSyncEnabled.current) return
    const t = setTimeout(async () => {
      await supabase.from('cart_items').delete().eq('user_id', user.id)
      if (cart.length) {
        supabase.from('cart_items').insert(
          cart.map(i => ({ user_id: user.id, product_id: i.product.id, size: i.size, color: i.color || '', qty: i.qty }))
        ).then(() => {})
      }
    }, 800)
    return () => clearTimeout(t)
  }, [cart, user])

  // Persist history to user-scoped key
  useEffect(() => {
    const key = user?.id ? `sf_history_${user.id}` : 'sf_history'
    try { localStorage.setItem(key, JSON.stringify(historyItems)) } catch {}
  }, [historyItems, user?.id])

  // Cart auto-expiry: global timer — check every 5s
  useEffect(() => {
    const check = () => {
      const isFreeMember = plan !== 'business' && plan !== 'admin' && plan !== 'master'
      if (!isFreeMember) return
      const expiry = parseInt(localStorage.getItem(CART_EXPIRY_KEY), 10)
      if (!expiry || Date.now() < expiry) return
      const allItems = cartRef.current
      if (!allItems.length) { localStorage.removeItem(CART_EXPIRY_KEY); return }
      releaseAllCartStock()
      setCart([])
      setCartExpiresAt(null)
      localStorage.removeItem(CART_EXPIRY_KEY)
      setCartOpen(false)
      const newSaveIds = allItems.map(i => i.product.id).filter(id => !savedItemsRef.current.includes(id))
      if (newSaveIds.length) {
        setSavedItems(prev => [...new Set([...prev, ...newSaveIds])])
        if (user) {
          supabase.from('saved_items').upsert(
            newSaveIds.map(id => ({ user_id: user.id, product_id: id })),
            { onConflict: 'user_id,product_id' }
          ).then(() => {})
        }
      }
      const names = allItems.map(i => i.product.name || 'item').slice(0, 2).join(', ') + (allItems.length > 2 ? ` +${allItems.length - 2}` : '')
      showToast(`${allItems.length} cart item${allItems.length > 1 ? 's' : ''} moved to Saved`)
      if (user) {
        const title = `Your cart timed out`
        const body = `We moved ${allItems.length > 1 ? `${allItems.length} items` : names} to your Saved list so you don't lose them.`
        const tempId = `exp_${Date.now()}`
        const tempNotif = { id: tempId, type: 'cart_expired', title, body, created_at: new Date().toISOString() }
        setPendingOrdersList(prev => [tempNotif, ...prev])
        setPendingOrders(prev => prev + 1)
        supabase.from('notifications').insert({ user_id: user.id, type: 'cart_expired', title, body })
          .select().single()
          .then(({ data }) => {
            if (data?.id) setPendingOrdersList(prev => prev.map(n => n.id === tempId ? data : n))
          })
          .catch(() => {})
      }
    }
    const id = setInterval(check, 5000)
    return () => clearInterval(id)
  }, [user?.id, plan])

  function showToast(message, type = 'default') {
    clearTimeout(toastTimer.current)
    setToast({ message, visible: true, type })
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2500)
  }

  // Member payments are not open yet: send people to Plans, and say so plainly there.
  const handleUpgrade = () => {
    if (!user) { openSignUp(); return }
    if (location.pathname !== '/plans') { navigate('/plans'); return }
    showToast('Member payments open soon. Nothing is charged in the app yet.')
  }

  const handleSignOut = () => {
    const wasUser = user
    if (wasUser) {
      supabase.from('profiles').update({ last_seen_at: null }).eq('user_id', wasUser.id).then(() => {})
    }
    // Grab the token before signing out so the hold release is still authorised.
    supabase.auth.getSession().then(({ data }) => {
      if (wasUser && cartRef.current.length) releaseAllCartStock(data.session?.access_token)
      return supabase.auth.signOut({ scope: 'local' })
    }).catch(() => {})
    setUser(null)
    navigate('/')
  }

  const handleToggleSave = (id, product) => {
    setSavedItems(prev => {
      const isSaving = !prev.includes(id)
      if (isSaving) {
        if (user) supabase.from('saved_items').insert({ user_id: user.id, product_id: id }).then(() => {})
        showToast('Saved')
      } else {
        if (user) supabase.from('saved_items').delete().eq('user_id', user.id).eq('product_id', id).then(() => {})
        showToast('Removed from saved')
      }
      return isSaving ? [...prev, id] : prev.filter(x => x !== id)
    })
  }

  const handleAddToHistory = (product) => {
    if (!product) return
    setHistoryItems(h => [
      { ...product, addedAt: new Date().toISOString() },
      ...h.filter(p => p.id !== product.id)
    ].slice(0, 200))
  }

  const handleRemoveHistory = (id) => {
    setHistoryItems(h => h.filter(p => p.id !== id))
    const key = STORAGE_KEYS.recentlyViewed(user?.id)
    const ids = JSON.parse(storageGet(key, '[]'))
    storageSet(key, JSON.stringify(ids.filter(i => i !== id)))
  }

  const handleClearHistory = () => {
    setHistoryItems([])
    storageRemove(STORAGE_KEYS.recentlyViewed(user?.id))
  }

  if (settingsLoaded && maintenance && plan !== 'admin' && plan !== 'master') {
    return (
      <>
        <div style={{
          minHeight: '100vh', display: 'grid',
          gridTemplateRows: '1fr auto',
          background: 'var(--surface)',
        }}>
          <div style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            textAlign: 'center', padding: '60px 24px',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%',
              border: '1px solid var(--hairline)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 32,
            }}>
              <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">
                <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <circle cx="11" cy="11" r="3" fill="currentColor" />
              </svg>
            </div>
            <div className="section__kicker" style={{ justifyContent: 'center', marginBottom: 20 }}>
              <span>SureFit</span>
            </div>
            <h1 style={{
              fontFamily: 'var(--display)', fontWeight: 200, color: 'var(--ink)',
              fontSize: 'clamp(40px, 7vw, 72px)', lineHeight: 1.05, marginBottom: 24,
            }}>
              Back soon,<br/><em>we promise.</em>
            </h1>
            <p style={{ fontSize: 15, color: 'var(--ink-3)', maxWidth: 360, lineHeight: 1.7, marginBottom: 40 }}>
              We're making some improvements to the platform. Check back shortly.
            </p>
            {!user && (
              <button className="btn btn--ghost" onClick={openSignIn}>Sign in</button>
            )}
          </div>
          <div style={{
            padding: '24px', textAlign: 'center',
            fontFamily: 'var(--mono)', fontSize: 11,
            letterSpacing: '0.08em', color: 'var(--ink-3)',
            borderTop: '1px solid var(--hairline)',
          }}>
            © {new Date().getFullYear()} SureFit
          </div>
        </div>
        <AuthModal
          open={authOpen}
          mode={authMode}
          onClose={() => setAuthOpen(false)}
          onSwitch={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
          freeSignupsOpen={freeSignupsOpen}
        />
      </>
    )
  }

  // After the twin popup is skipped (or already shown this session) a small banner replaces it
  const showTwinBanner = !!user && (plan === 'free' || plan === 'member') && twinsLoaded && !bodyTwin
    && !twinOpen && !twinBannerHidden && location.pathname !== '/demo'
  return (
    <>
      <LandscapeBlock />
      <ScrollToTop />
      {showBanner && (
        <div className="announcement-banner">
          <div className="announcement-banner__scroll">
            <div className="announcement-banner__track">
              {[0, 1].map(half => (
                <div key={half} className="announcement-banner__half" aria-hidden={half > 0 ? 'true' : undefined}>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span key={i} className="announcement-banner__item">
                      {announcement.text}
                      <span className="announcement-banner__sep" aria-hidden="true">✦</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <button className="announcement-banner__close" onClick={handleDismissBanner} aria-label="Dismiss announcement">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      )}
      <Toast message={toast.message} visible={toast.visible} type={toast.type} />
      <div className={'app-shell' + (user ? ' is-authed' : ' is-guest') + (plan === 'business' || plan === 'admin' || plan === 'master' ? '' : ' is-store')}>
      {!isBusinessGate && <Nav freeSignupsOpen={freeSignupsOpen} theme={theme} onThemeChange={setTheme} onOpenSearch={() => setCmdkOpen(true)} onSignIn={openSignIn} onSignUp={openSignUp} user={user} onSignOut={handleSignOut} onEditTwin={() => { setTwinUser(user); setTwinOpenId(bodyTwin?.id || null); setTwinOpen(true) }} onOpenAccount={() => setAccountOpen(true)} plan={plan} displayName={displayName} avatarUrl={avatarUrl} cartCount={cart.reduce((s, i) => s + i.qty, 0)} onCartOpen={() => setCartOpen(true)} pendingOrders={pendingOrders} pendingOrdersList={pendingOrdersList} onNotificationsRead={handleNotificationsRead} onDismissNotification={handleDismissNotification} onNotificationClick={() => navigate(plan === 'business' ? '/orders' : '/reports')} cart={cart} cartExpiresAt={cartExpiresAt} />}
      <div className="portal-main">
      {user && ['business', 'admin', 'master'].includes(plan) && !isBusinessGate && <Topbar plan={plan} />}
      {showTwinBanner && (
        <div className="rd-twin-banner" role="region" aria-label="Body twin">
          <p className="rd-twin-banner__text">
            <strong>See your fit on every piece.</strong> Add four measurements to build your body twin.
          </p>
          <button className="rd-twin-banner__cta" onClick={() => { setTwinUser(user); setTwinOpenId(null); setTwinOpen(true) }}>Build Your Twin</button>
          <button className="rd-twin-banner__x" aria-label="Hide for now" onClick={() => { setTwinBannerHidden(true); try { sessionStorage.setItem('sf_twin_banner_hidden', '1') } catch {} }}>×</button>
        </div>
      )}
      <Suspense fallback={<div className="route-loading" role="status" aria-label="Loading page"><span /></div>}>
      <Routes>
        <Route path="/catalog" element={
          <main className="page-main">
            <CatalogPage user={user} plan={plan} onSignUp={openSignUp} savedItems={savedItems} onToggleSave={handleToggleSave} onAddToCart={handleAddToCart} onAddToHistory={handleAddToHistory} bodyTwin={isPortalPlan ? null : bodyTwin} onSetupTwin={() => { setTwinUser(user); setTwinOpenId(null); setTwinOpen(true) }} />
          </main>
        } />
        <Route path="/brand/:brandId" element={
          <main className="page-main">
            <BrandPage user={user} plan={plan} savedItems={savedItems} onToggleSave={handleToggleSave} onSignUp={openSignUp} onAddToCart={handleAddToCart} onDisplayNameChange={setDisplayName} onAvatarChange={setAvatarUrl} onAddToHistory={handleAddToHistory} />
          </main>
        } />
        <Route path="/product/:id" element={
          <main className="page-main">
            <ProductPage user={user} plan={plan} savedItems={savedItems} onToggleSave={handleToggleSave} onSignUp={openSignUp} onAddToCart={handleAddToCart} onAddToHistory={handleAddToHistory} onEditTwin={(twinId) => { setTwinUser(user); setTwinOpenId(twinId || null); setTwinOpen(true) }} onSwitchTwin={(twin) => { setBodyTwin(twin); setBodyTwins(prev => prev.map(t => ({ ...t, is_active: t.id === twin.id }))) }} initialBodyTwin={isPortalPlan ? null : bodyTwin} />
          </main>
        } />
        <Route path="/saved" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user ? <Navigate to="/" replace /> :
          plan === 'business' ? <Navigate to="/business" replace /> :
          <main className="page-main">
            <SavedPage savedItems={savedItems} onToggleSave={handleToggleSave} user={user} plan={plan} onAddToHistory={handleAddToHistory} bodyTwin={isPortalPlan ? null : bodyTwin} />
          </main>
        } />
        <Route path="/history" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user ? <Navigate to="/" replace /> :
          plan === 'business' ? <Navigate to="/business" replace /> :
          <main className="page-main">
            <HistoryPage historyItems={historyItems} onToggleSave={handleToggleSave} savedItems={savedItems} onClearHistory={handleClearHistory} onRemoveHistory={handleRemoveHistory} user={user} plan={plan} bodyTwin={isPortalPlan ? null : bodyTwin} />
          </main>
        } />
        <Route path="/orders" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user ? <Navigate to="/" replace /> :
          (plan === 'admin' || plan === 'master') ? (
            <main className="page-main">
              <AdminPage user={user} plan={plan} displayName={displayName} />
            </main>
          ) :
          plan === 'business' ? (
            <main className="page-main">
              <BusinessPage user={user} plan={plan} displayName={displayName} onShowToast={showToast} />
            </main>
          ) :
          <main className="page-main">
            <OrdersPage user={user} onAddToCart={handleAddToCart} bodyTwin={bodyTwin} />
          </main>
        } />
        <Route path="/report" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user ? <Navigate to="/" replace /> :
          plan === 'business' || plan === 'admin' || plan === 'master' ? <Navigate to="/" replace /> :
          <main className="page-main">
            <ReportPage user={user} displayName={displayName} />
          </main>
        } />
        <Route path="/plans" element={
          plan === 'business' ? <Navigate to="/business" replace /> :
          <main className="page-main">
            <PlansPage user={user} plan={plan} onSignUp={openSignUp} onUpgrade={handleUpgrade} businessSignupsOpen={businessSignupsOpen} />
          </main>
        } />
        <Route path="/business" element={
          plan !== null && plan !== 'business' && plan !== 'admin' && plan !== 'master' ? <Navigate to="/" replace /> :
          <main className="page-main">
            <BusinessPage user={user} plan={plan} displayName={displayName} onShowToast={showToast} />
          </main>
        } />
        <Route path="/products" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'business' && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <BusinessPage user={user} plan={plan} displayName={displayName} onShowToast={showToast} />
          </main>
        } />
        <Route path="/analytics" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'business' && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          (plan === 'admin' || plan === 'master') ? (
            <main className="page-main">
              <AdminPage user={user} plan={plan} displayName={displayName} />
            </main>
          ) : (
            <main className="page-main">
              <BusinessPage user={user} plan={plan} displayName={displayName} onShowToast={showToast} />
            </main>
          )
        } />
        <Route path="/broadcast" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <AdminPage user={user} plan={plan} displayName={displayName} />
          </main>
        } />
        <Route path="/users" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <AdminPage user={user} plan={plan} displayName={displayName} />
          </main>
        } />
        <Route path="/settings" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master' && plan !== 'business') ? <Navigate to="/" replace /> :
          plan === 'business'
            ? <main className="page-main"><BusinessPage user={user} plan={plan} displayName={displayName} onShowToast={showToast} /></main>
            : <main className="page-main"><AdminPage user={user} plan={plan} displayName={displayName} /></main>
        } />
        <Route path="/profile" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user ? <Navigate to="/" replace /> :
          (plan === 'business' || plan === 'admin' || plan === 'master') ? <Navigate to={`/brand/${user.id}`} replace /> :
          <main className="page-main">
              <ProfilePage user={user} plan={plan} displayName={displayName} avatarUrl={avatarUrl} bodyTwin={bodyTwin} bodyTwins={bodyTwins}
                onManageTwins={() => { setTwinUser(user); setTwinOpenId(null); setTwinOpen(true) }}
                onOpenAccount={() => setAccountOpen(true)}
                onEditTwin={() => { setTwinUser(user); setTwinOpenId(bodyTwin?.id || null); setTwinOpen(true) }}
                onSignOut={handleSignOut} />
          </main>
        } />
        <Route path="/admin" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <AdminPage user={user} plan={plan} displayName={displayName} />
          </main>
        } />
        <Route path="/reports" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <AdminPage user={user} plan={plan} displayName={displayName} />
          </main>
        } />
        <Route path="/flags" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <AdminPage user={user} plan={plan} displayName={displayName} />
          </main>
        } />
        <Route path="/logs" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user || (plan !== null && plan !== 'admin' && plan !== 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <AdminPage user={user} plan={plan} displayName={displayName} />
          </main>
        } />
        <Route path="/fit-history" element={
          !authReady ? <main className="page-main" aria-busy="true" /> :
          !user ? <Navigate to="/" replace /> :
          (plan === 'business' || plan === 'admin' || plan === 'master') ? <Navigate to="/" replace /> :
          <main className="page-main">
            <FitHistoryPage user={user} bodyTwin={bodyTwin} />
          </main>
        } />
        <Route path="/blog/:slug" element={
          <main className="page-main">
            <BlogPostPage />
          </main>
        } />
        <Route path="/blog" element={
          (plan === 'admin' || plan === 'master') ? (
            <main className="page-main">
              <AdminPage user={user} plan={plan} displayName={displayName} />
            </main>
          ) : (
            <main className="page-main">
              <BlogPage />
            </main>
          )
        } />
        {['/about', '/careers', '/press', '/help', '/sizing-guide', '/privacy', '/terms', '/license', '/refund-policy'].map(path => (
          <Route key={path} path={path} element={
            <main className="page-main">
              {path === '/about' && <AboutPage />}
              {path === '/careers' && <CareersPage />}
              {path === '/press' && <PressPage />}
              {path === '/help' && <HelpPage />}
              {path === '/sizing-guide' && <SizingGuidePage />}
              {path === '/privacy' && <PrivacyPage />}
              {path === '/terms' && <TermsPage />}
              {path === '/license' && <LicensePage />}
              {path === '/refund-policy' && <RefundPolicyPage />}
            </main>
          } />
        ))}
        <Route path="/demo" element={
          <main className="page-main">
            <div className="demo-page">
              <div className="demo-page__head">
                <div className="demo-page__head-left">
                  <span className="demo-page__tag" lang="ko">라이브 데모</span>
                  <h1 className="demo-page__title">Try the Fit Engine</h1>
                </div>
                <p className="demo-page__sub">Switch garments and sizes, then watch the score change for your body twin.</p>
              </div>
              <div className="demo-page__widget">
                <TryOn onSignUp={openSignUp} bodyTwin={bodyTwin} />
              </div>
            </div>
          </main>
        } />
        <Route path="*" element={
          user ? (
            plan === 'business' ? <Navigate to="/business" replace /> :
            (plan === 'admin' || plan === 'master') ? <Navigate to="/admin" replace /> :
            <main className="page-main">
              <Dashboard user={user} plan={plan} onUpgrade={handleUpgrade} onManageTwins={() => { setTwinUser(user); setTwinOpenId(null); setTwinOpen(true) }} onEditTwin={() => { setTwinUser(user); setTwinOpenId(bodyTwin?.id || null); setTwinOpen(true) }} bodyTwin={bodyTwin} bodyTwins={bodyTwins} onSwitchTwin={(twin) => { setBodyTwin(twin); setBodyTwins(prev => prev.map(t => ({ ...t, is_active: t.id === twin.id }))); supabase.from('body_twins').update({ is_active: false }).eq('user_id', user.id).then(() => {}); supabase.from('body_twins').update({ is_active: true }).eq('id', twin.id).then(() => {}) }} onOpenAccount={() => setAccountOpen(true)} displayName={displayName} onUpdateTwin={(updates) => {
                setBodyTwin(prev => ({ ...prev, ...updates }))
                setBodyTwins(prev => prev.map(t => t.id === bodyTwin?.id ? { ...t, ...updates } : t))
              }} />
            </main>
          ) : (
            <main>
              <StoreHome onSignUp={openSignUp} freeSignupsOpen={freeSignupsOpen} />
            </main>
          )
        } />
      </Routes>
      </Suspense>
      {!isBusinessGate && plan !== 'business' && plan !== 'admin' && plan !== 'master' && <Footer user={user} />}
      </div>
      </div>

      <CommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        user={user}
        plan={plan}
        theme={theme}
        onThemeChange={setTheme}
        onEditTwin={() => { setTwinUser(user); setTwinOpenId(bodyTwin?.id || null); setTwinOpen(true) }}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenCart={() => setCartOpen(true)}
      />

      <AuthModal
        open={authOpen}
        mode={authMode}
        onClose={() => setAuthOpen(false)}
        onSwitch={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}
      />

      <BodyTwinModal
        open={twinOpen}
        user={twinUser}
        plan={plan}
        initialTwinId={twinOpenId}
        onClose={() => { setTwinOpen(false); setTwinUser(null); setTwinOpenId(null) }}
        onTwinSwitch={(twin) => {
          if (twin) {
            setBodyTwin(twin)
            setBodyTwins(prev => prev.map(t => ({ ...t, is_active: t.id === twin.id })))
          }
        }}
        onSaved={(payload) => {
          setTwinOpen(false)
          setTwinUser(null)
          setTwinOpenId(null)
          if (payload) {
            setBodyTwin(payload)
            supabase.from('body_twins').select('*').eq('user_id', user.id).order('created_at', { ascending: true })
              .then(({ data }) => setBodyTwins(data || []))
          }
        }}
      />

      <ShippingModal
        open={shippingOpen}
        user={shippingUser}
        required={shippingFromCart}
        onClose={() => { setShippingOpen(false); setShippingUser(null); setShippingFromCart(false) }}
        onSaved={() => {
          setShippingOpen(false)
          setShippingUser(null)
          setShippingFromCart(false)
          setUserHasAddress(true)
          setAddressVersion(v => v + 1)
        }}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        displayName={displayName}
        avatarUrl={avatarUrl}
        plan={plan}
        passwordReset={passwordReset}
        onClose={() => { setAccountOpen(false); setPasswordReset(false) }}
        onUpdate={(name) => setDisplayName(name || user?.email?.split('@')[0] || '')}
        onAvatarUpdate={(url) => setAvatarUrl(url)}
        onDeleted={() => { setAccountOpen(false); setUser(null) }}
        onPlanChange={(p) => setPlan(p)}
        onUpgrade={handleUpgrade}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onRemove={handleRemoveFromCart}
        onUpdateQty={handleUpdateCartQty}
        onCheckout={handleCheckout}
        onShowToast={showToast}
        user={user}
        bodyTwin={bodyTwin}
        plan={plan}
        cartExpiresAt={cartExpiresAt}
        userHasAddress={userHasAddress}
        onNeedAddress={() => { setShippingUser(user); setShippingFromCart(true); setShippingOpen(true) }}
        addressVersion={addressVersion}
      />

    </>
  )
}
