import TodoList from '../components/ui/TodoList.jsx'
import { Stat, Panel, BarList, Tabs, StatusBadge, SearchInput, Toolbar, EmptyState } from '../components/ui/index.jsx'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import { useState, useEffect, useRef, useMemo } from 'react'
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase, logActivity } from '../lib/supabase.js'
import ProductForm, { SizeGuideEditor, ALL_SIZES, BUCKET } from '../components/ProductForm.jsx'
import { SHOE_SIZES } from '../lib/guideSchema.js'
import OrdersView from '../components/OrdersView.jsx'
import StockGrid from '../components/business/StockGrid.jsx'
import { IcoOverview, IcoProducts, IcoAnalytics, IcoSettings, IcoPlus, IcoProfile, IcoOrders } from '../components/Icons.jsx'
import { isAdmin } from '../lib/planUtils.js'
import { parseGuide, hasFilledGuide, extractDefaultGuide } from '../lib/parseGuide.js'
import { convertGuide } from '../lib/units.js'
import { STORAGE_KEYS, storageGet, storageSet, storageRemove } from '../lib/storage.js'

function getStockAlert(product) {
  const checkStock = (ss) => {
    const vals = Object.values(ss || {})
    if (!vals.length) return null
    if (vals.some(v => v === 0)) return 'oos'
    if (vals.some(v => v > 0 && v <= 3)) return 'low'
    return null
  }
  if (product.variants?.length) {
    let worst = null
    for (const v of product.variants) {
      const a = checkStock(v.size_stock)
      if (a === 'oos') return 'oos'
      if (a === 'low') worst = 'low'
    }
    return worst
  }
  return checkStock(product.size_stock)
}

const hasColours = (p) => p.variants?.length > 0 || p.swatches?.length > 0
const hasSizeChart = (p, brandGuide) => hasFilledGuide(p.size_guide) || hasFilledGuide(extractDefaultGuide(brandGuide, p.category))
const isLive = (p, brandGuide) => p.published !== false && hasColours(p) && hasSizeChart(p, brandGuide)

/* ── BusinessPage ───────────────────────────────────────── */
export default function BusinessPage({ user, plan, displayName, onShowToast }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [saveResult, setSaveResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [confirmDraftProduct, setConfirmDraftProduct] = useState(null)
  const [saveCounts, setSaveCounts] = useState({})
  const [orderCounts, setOrderCounts] = useState({})
  const [ratingData, setRatingData] = useState({})
  const [search, setSearch] = useState('')
  const [prodFilter, setProdFilter] = useState('all')
  const [prodView, setProdView] = useState(() => { try { return localStorage.getItem('sf_prod_view') || 'table' } catch { return 'table' } })
  const changeProdView = (v) => { setProdView(v); try { localStorage.setItem('sf_prod_view', v) } catch { /* storage unavailable */ } }
  const [prodCategory, setProdCategory] = useState('all')
  const [prodSort, setProdSort] = useState('featured')
  const [page, setPage] = useState(1)
  const formRef = useRef(null)
  const PAGE_SIZE = 12
  const [success, setSuccess] = useState(null)
  const [brandSizeGuide, setBrandSizeGuide] = useState({})
  const [brandPantsGuide, setBrandPantsGuide] = useState({})
  const [brandShoeGuide, setBrandShoeGuide] = useState({})
  const [brandRawGuide, setBrandRawGuide] = useState(null)
  const [sizeGuideEditing, setSizeGuideEditing] = useState(false)
  const [brandGuideModalOpen, setBrandGuideModalOpen] = useState(false)
  const brandGuideSnapshotRef = useRef(null)
  const [brandProfileDone, setBrandProfileDone] = useState(false)
  const [profileLoaded, setProfileLoaded] = useState(false)
  const [editBrandGuide, setEditBrandGuide] = useState({})
  const [ownerBrandGuides, setOwnerBrandGuides] = useState({})
  const [brandSaving, setBrandSaving] = useState(false)
  const [brandSaveMsg, setBrandSaveMsg] = useState(null)
  const [brandSizeError, setBrandSizeError] = useState(null)
  const [socialLinks, setSocialLinks] = useState({ instagram: '', tiktok: '', twitter: '', facebook: '', website: '' })
  const [socialSaving, setSocialSaving] = useState(false)
  const [socialSaveMsg, setSocialSaveMsg] = useState(null)
  const [deliveryFee, setDeliveryFee] = useState('4.99')
  const [deliverySaving, setDeliverySaving] = useState(false)
  const [deliverySaveMsg, setDeliverySaveMsg] = useState(null)
  const [rawOrders, setRawOrders] = useState([])
  const [discountCodes, setDiscountCodes] = useState([])
  const [dcLoading, setDcLoading] = useState(false)
  const [dcForm, setDcForm] = useState({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '' })
  const [dcSaving, setDcSaving] = useState(false)
  const [dcError, setDcError] = useState(null)
  const [bizAnalyticsSortBy, setBizAnalyticsSortBy] = useState('views')
  const [bizAnalyticsCat, setBizAnalyticsCat] = useState('All')
  const [bizAnalyticsStatus, setBizAnalyticsStatus] = useState('all')
  const [bizAnalyticsTopN, setBizAnalyticsTopN] = useState(10)
  const [bizAnalyticsPeriod, setBizAnalyticsPeriod] = useState('30d')
  const [analyticsReturns, setAnalyticsReturns] = useState([])
  const [newBadgeDays, setNewBadgeDays] = useState(30)
  const [quickStockId, setQuickStockId] = useState(null)
  const [quickStockVal, setQuickStockVal] = useState('')
  const [businesses, setBusinesses] = useState([])
  const [bulkSelected, setBulkSelected] = useState(new Set())
  const [confirmBulkUnpublish, setConfirmBulkUnpublish] = useState(false)
  const [undoPending, setUndoPending] = useState(null)
  const undoTimerRef = useRef(null)
  const [revenueGoal, setRevenueGoal] = useState(() => storageGet(STORAGE_KEYS.revenueGoal(), ''))
  const [goalEditing, setGoalEditing] = useState(false)
  const [goalDraft, setGoalDraft] = useState('')
  const [ordersSubview, setOrdersSubview] = useState('orders')
  const [returnRequests, setReturnRequests] = useState([])
  const [returnsLoading, setReturnsLoading] = useState(false)
  const [resolving, setResolving] = useState(null)
  const [resolveResponse, setResolveResponse] = useState({})
  const [returnsSearch, setReturnsSearch] = useState('')
  const [returnsPage, setReturnsPage] = useState(1)
  const RETURNS_PAGE_SIZE = 10
  const [dcPage, setDcPage] = useState(1)
  const DC_PAGE_SIZE = 15
  const [lowStockThreshold, setLowStockThreshold] = useState('3')
  const [lowStockSaving, setLowStockSaving] = useState(false)
  const [lowStockSaveMsg, setLowStockSaveMsg] = useState(null)
  const [settingsTab, setSettingsTab] = useState(plan === 'business' ? 'sizing' : 'store')
  const [settingsGuideUnit, setSettingsGuideUnit] = useState(() =>
    storageGet(STORAGE_KEYS.unit(user?.id)) === 'imperial' ? 'in' : 'cm'
  )
  const [showOnboarding, setShowOnboarding] = useState(() => !storageGet(STORAGE_KEYS.bizOnboarded(user?.id)))
  const dismissOnboarding = () => {
    setShowOnboarding(false)
    storageSet(STORAGE_KEYS.bizOnboarded(user?.id), '1')
  }
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const bizNavigate = useNavigate()
  const isProductsRoute = location.pathname === '/products'
  const isSettingsRoute = location.pathname === '/settings'
  const isAnalyticsRoute = location.pathname === '/analytics'
  const isOrdersRoute = location.pathname === '/orders'
  const [view, setView] = useState(() => {
    if (isProductsRoute || searchParams.get('view') === 'products') return 'products'
    if (isSettingsRoute || searchParams.get('view') === 'settings') return 'settings'
    if (isAnalyticsRoute || searchParams.get('view') === 'analytics') return 'analytics'
    if (isOrdersRoute || searchParams.get('view') === 'orders') return 'orders'
    return 'home'
  })
  const [pendingEdit, setPendingEdit] = useState(() => searchParams.get('edit') || null)

  useEffect(() => {
    const v = searchParams.get('view')
    setView(
      location.pathname === '/products' || v === 'products' ? 'products' :
      location.pathname === '/settings' || v === 'settings' ? 'settings' :
      location.pathname === '/analytics' || v === 'analytics' ? 'analytics' :
      location.pathname === '/orders' || v === 'orders' ? 'orders' : 'home'
    )
    setMode(null)
    setSizeGuideEditing(false)
    setPendingEdit(searchParams.get('edit') || null)
  }, [location.key])

  useEffect(() => {
    if (view !== 'settings' || !location.hash) return
    const id = location.hash.slice(1)
    if (id === 'size-guide') setSettingsTab('sizing')
  }, [view, location.hash])

  const isProductLive = (p) => isAdmin(plan)
    ? isLive(p, ownerBrandGuides[p.owner_id])
    : isLive(p, brandRawGuide)

  const fetchProducts = async () => {
    if (plan === null) return
    setLoading(true)
    const query = plan === 'business'
      ? supabase.from('products').select('*').eq('owner_id', user.id).order('id')
      : supabase.from('products').select('*').order('id')
    const { data, error } = await query
    if (!error && data) {
      setProducts(data)
      const ids = data.map(p => p.id)
      if (ids.length) {
        supabase.from('reviews').select('product_id, rating').in('product_id', ids)
          .then(({ data: reviews }) => {
            if (!reviews?.length) return
            const map = {}
            for (const r of reviews) {
              if (!map[r.product_id]) map[r.product_id] = { sum: 0, count: 0 }
              map[r.product_id].sum += r.rating
              map[r.product_id].count += 1
            }
            setRatingData(map)
          })
      }
      if (isAdmin(plan)) {
        const ownerIds = [...new Set(data.map(p => p.owner_id).filter(Boolean))]
        if (ownerIds.length) {
          supabase.from('profiles').select('user_id, default_size_guide').in('user_id', ownerIds)
            .then(({ data: profiles }) => {
              if (!profiles?.length) return
              const map = {}
              for (const p of profiles) map[p.user_id] = p.default_size_guide
              setOwnerBrandGuides(map)
            })
        }
      }
    }
    setLoading(false)
  }

  useEffect(() => { fetchProducts() }, [plan])

  useEffect(() => {
    if (plan !== 'admin' && plan !== 'master') return
    supabase.from('subscriptions').select('user_id').eq('plan', 'business')
      .then(({ data: subs }) => {
        if (!subs?.length) return
        const ids = subs.map(s => s.user_id)
        supabase.from('profiles').select('user_id, display_name').in('user_id', ids)
          .then(({ data }) => { if (data) setBusinesses(data) })
      })
  }, [plan])

  const applyRawSizeGuide = (raw) => {
    if (!raw) return
    const parsed = typeof raw === 'string'
      ? (() => { try { return JSON.parse(raw) } catch { return null } })()
      : raw
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return
    setBrandRawGuide(parsed)
    if (parsed._v === 2) {
      setBrandSizeGuide(parsed.apparel || {})
      setBrandPantsGuide(parsed.pants || {})
      setBrandShoeGuide(parsed.shoes || {})
    } else {
      setBrandSizeGuide(parsed)
      setBrandPantsGuide({})
      setBrandShoeGuide({})
    }
  }

  const guideLocalKey = user ? `sf_guide_${user.id}` : null

  const fetchSizeGuide = () => {
    if (!user) return
    supabase.from('profiles').select('social_links, delivery_fee, low_stock_threshold, default_size_guide, display_name, brand_bio, brand_cover_url, avatar_url').eq('user_id', user.id).limit(1)
      .then(({ data, error }) => {
        if (error) {
          supabase.from('profiles').select('social_links, delivery_fee').eq('user_id', user.id).limit(1)
            .then(({ data }) => {
              if (data?.[0]?.social_links) setSocialLinks(prev => ({ ...prev, ...data[0].social_links }))
              if (data?.[0]?.delivery_fee != null) setDeliveryFee(String(data[0].delivery_fee))
            })
          const c = storageGet(guideLocalKey); if (c) applyRawSizeGuide(JSON.parse(c))
          return
        }
        const p = data?.[0]
        if (p?.default_size_guide) {
          applyRawSizeGuide(p.default_size_guide)
          storageSet(guideLocalKey, JSON.stringify(p.default_size_guide))
        } else {
          const c = storageGet(guideLocalKey); if (c) applyRawSizeGuide(JSON.parse(c))
        }
        if (p?.social_links) setSocialLinks(prev => ({ ...prev, ...p.social_links }))
        if (p?.delivery_fee != null) setDeliveryFee(String(p.delivery_fee))
        if (p?.low_stock_threshold != null) setLowStockThreshold(String(p.low_stock_threshold))
        setBrandProfileDone(
          !!(p?.display_name?.trim()) &&
          !!(p?.brand_bio?.trim() || p?.brand_cover_url || p?.avatar_url)
        )
        setProfileLoaded(true)
      })
  }

  const fetchBrandSizeGuideOnly = () => {
    if (!user) return
    supabase.from('profiles').select('default_size_guide').eq('user_id', user.id).limit(1)
      .then(({ data, error }) => {
        if (!error) applyRawSizeGuide(data?.[0]?.default_size_guide)
      })
  }

  useEffect(fetchSizeGuide, [user])

  useEffect(() => {
    if (!user) return
    supabase.from('profiles').select('display_name, brand_bio, brand_cover_url, avatar_url').eq('user_id', user.id).limit(1)
      .then(({ data }) => {
        const p = data?.[0]
        if (!p) return
        setBrandProfileDone(!!(p.display_name?.trim()) && !!(p.brand_bio?.trim() || p.brand_cover_url || p.avatar_url))
      })
  }, [view, user])

  useEffect(() => {
    if (loading || !profileLoaded) return
    const allDone = brandProfileDone && hasFilledGuide(brandSizeGuide) && hasFilledGuide(brandPantsGuide) && products.length > 0
    const key = STORAGE_KEYS.bizOnboarded(user?.id)
    if (allDone) {
      setShowOnboarding(false)
      storageSet(key, '1')
    } else if (storageGet(key)) {
      storageRemove(key)
      setShowOnboarding(true)
    }
  }, [loading, profileLoaded, brandProfileDone, brandSizeGuide, brandPantsGuide, brandShoeGuide, products])

  useEffect(() => {
    if (!mode?.edit) { setEditBrandGuide({}); return }
    const ownerId = mode.edit.owner_id
    if (!ownerId) return  // own products use brandRawGuide directly from props
    supabase.from('profiles').select('default_size_guide').eq('user_id', ownerId).limit(1)
      .then(({ data }) => setEditBrandGuide(data?.[0]?.default_size_guide || {}))
  }, [mode?.edit?.id])

  const fetchDiscountCodes = async () => {
    if (!user) return
    setDcLoading(true)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setDcLoading(false); return }
    fetch('/api/discount-codes?action=list', { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(r => r.json()).then(json => { if (json.codes) setDiscountCodes(json.codes) })
      .finally(() => setDcLoading(false))
  }

  useEffect(() => { if (view === 'settings') fetchDiscountCodes() }, [view, user])

  useEffect(() => {
    if (view !== 'analytics' || !user) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return
      fetch('/api/orders?type=returns', { headers: { Authorization: `Bearer ${session.access_token}` } })
        .then(r => r.json())
        .then(json => { if (json.returnRequests) setAnalyticsReturns(json.returnRequests) })
        .catch(() => {})
    })
  }, [view, user])

  useEffect(() => {
    supabase.from('platform_settings').select('key, value').eq('key', 'new_badge_days').maybeSingle()
      .then(({ data }) => { if (data?.value) setNewBadgeDays(parseInt(data.value, 10) || 30) })
  }, [])

  const fetchReturnRequests = async () => {
    if (!user) return
    setReturnsLoading(true)
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) { setReturnsLoading(false); return }
    fetch('/api/orders?type=returns', { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(r => r.json())
      .then(json => { if (json.returnRequests) setReturnRequests(json.returnRequests) })
      .finally(() => setReturnsLoading(false))
  }

  useEffect(() => {
    if ((view === 'orders' && ordersSubview === 'returns') || view === 'home') fetchReturnRequests()
  }, [view, ordersSubview, user])

  const handleResolveReturn = async (rrId, resolution) => {
    setResolving(rrId)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'resolve_return', returnRequestId: rrId, resolution, businessResponse: resolveResponse[rrId] || '' }),
    })
    setResolving(null)
    if (res.ok) {
      setReturnRequests(prev => prev.map(rr => rr.id === rrId ? { ...rr, status: resolution, business_response: resolveResponse[rrId] || null } : rr))
      setResolveResponse(prev => { const n = { ...prev }; delete n[rrId]; return n })
    }
  }

  const handleCreateCode = async () => {
    if (!dcForm.code.trim() || !dcForm.discount_value) return
    setDcSaving(true); setDcError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/discount-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'create', ...dcForm }),
    })
    const json = await res.json()
    setDcSaving(false)
    if (json.error) { setDcError(json.error); return }
    logActivity('business.discount_code.created', 'discount_code', json.code?.id || dcForm.code, dcForm.code, { discount_type: dcForm.discount_type, discount_value: dcForm.discount_value })
    setDcForm({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '' })
    fetchDiscountCodes()
  }

  const handleDeleteCode = async (id) => {
    const { data: { session } } = await supabase.auth.getSession()
    const target = discountCodes.find(c => c.id === id)
    await fetch('/api/discount-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'delete', id }),
    })
    logActivity('business.discount_code.deleted', 'discount_code', id, target?.code)
    setDiscountCodes(prev => prev.filter(c => c.id !== id))
  }

  const handleSaveSocialLinks = async () => {
    setSocialSaving(true)
    const cleaned = {}
    for (const [k, v] of Object.entries(socialLinks)) { if (v.trim()) cleaned[k] = v.trim() }
    await supabase.from('profiles')
      .update({ social_links: cleaned, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .then(() => {})
    setSocialSaving(false)
    setSocialSaveMsg('Saved.')
    setTimeout(() => setSocialSaveMsg(null), 2500)
  }

  const handleSaveDelivery = async () => {
    setDeliverySaving(true)
    const fee = Math.max(0, parseFloat(deliveryFee) || 0)
    await supabase.from('profiles')
      .update({ delivery_fee: fee, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .then(() => {})
    setDeliveryFee(String(fee))
    setDeliverySaving(false)
    setDeliverySaveMsg('Saved.')
    setTimeout(() => setDeliverySaveMsg(null), 2500)
  }

  const handleSaveLowStockThreshold = async () => {
    setLowStockSaving(true)
    const val = Math.max(0, parseInt(lowStockThreshold) || 0)
    await supabase.from('profiles').update({ low_stock_threshold: val, updated_at: new Date().toISOString() }).eq('user_id', user.id)
    setLowStockThreshold(String(val))
    setLowStockSaving(false)
    setLowStockSaveMsg('Saved.')
    setTimeout(() => setLowStockSaveMsg(null), 2500)
  }

  const handleSaveBrandSettings = async () => {
    setBrandSizeError(null)
    const apparelFields = ['chest', 'waist', 'hip']
    const pantsFields   = ['waist', 'hip', 'inseam']
    const shoeFields    = ['uk', 'us', 'eu', 'foot_length']

    const incompleteApparel = ALL_SIZES.filter(size => {
      const row = brandSizeGuide?.[size]
      if (!row) return false
      const filled = apparelFields.filter(f => String(row[f] ?? '').trim())
      return filled.length > 0 && filled.length < apparelFields.length
    })
    const incompletePants = ALL_SIZES.filter(size => {
      const row = brandPantsGuide?.[size]
      if (!row) return false
      const filled = pantsFields.filter(f => String(row[f] ?? '').trim())
      return filled.length > 0 && filled.length < pantsFields.length
    })
    const incompleteShoes = SHOE_SIZES.filter(size => {
      const row = brandShoeGuide?.[size]
      if (!row) return false
      const filled = shoeFields.filter(f => String(row[f] ?? '').trim())
      return filled.length > 0 && filled.length < shoeFields.length
    })
    if (incompleteApparel.length > 0) {
      setBrandSizeError(`Fill in all measurements (chest, waist, hip) for: ${incompleteApparel.join(', ')}`)
      return false
    }
    if (incompletePants.length > 0) {
      setBrandSizeError(`Fill in all bottoms measurements (waist, hip, inseam) for: ${incompletePants.join(', ')}`)
      return false
    }
    if (incompleteShoes.length > 0) {
      setBrandSizeError(`Fill in all shoe measurements (UK, US, EU, length) for: ${incompleteShoes.join(', ')}`)
      return false
    }

    const cleanApparel = Object.fromEntries(
      ALL_SIZES
        .filter(s => { const row = brandSizeGuide?.[s]; return row && typeof row === 'object' && apparelFields.some(f => String(row[f] ?? '').trim()) })
        .map(s => [s, Object.fromEntries(apparelFields.map(f => [f, String(brandSizeGuide[s][f] ?? '')]))])
    )
    const cleanPants = Object.fromEntries(
      ALL_SIZES
        .filter(s => { const row = brandPantsGuide?.[s]; return row && typeof row === 'object' && pantsFields.some(f => String(row[f] ?? '').trim()) })
        .map(s => [s, Object.fromEntries(pantsFields.map(f => [f, String(brandPantsGuide[s][f] ?? '')]))])
    )
    const cleanShoes = Object.fromEntries(
      SHOE_SIZES
        .filter(s => { const row = brandShoeGuide?.[s]; return row && typeof row === 'object' && shoeFields.some(f => String(row[f] ?? '').trim()) })
        .map(s => [s, Object.fromEntries(shoeFields.map(f => [f, String(brandShoeGuide[s][f] ?? '')]))])
    )

    const cleanGuide = { _v: 2, apparel: cleanApparel, pants: cleanPants, shoes: cleanShoes }

    setBrandSaving(true)
    const { error } = await supabase.from('profiles')
      .upsert(
        { user_id: user.id, default_size_guide: cleanGuide, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' }
      )
    setBrandSaving(false)
    if (error) {
      console.error('Size guide save error:', error)
      setBrandSaveMsg(`Save failed: ${error.message}`)
      setTimeout(() => setBrandSaveMsg(null), 6000)
      return false
    }
    storageSet(guideLocalKey, JSON.stringify(cleanGuide))
    setBrandRawGuide(cleanGuide)
    setBrandSizeGuide(cleanApparel)
    setBrandPantsGuide(cleanPants)
    setBrandShoeGuide(cleanShoes)
    setSizeGuideEditing(false)
    const hasAny = Object.keys(cleanApparel).length > 0 || Object.keys(cleanPants).length > 0 || Object.keys(cleanShoes).length > 0
    const msg = hasAny ? 'Saved.' : 'Cleared.'
    setBrandSaveMsg(msg)
    setTimeout(() => setBrandSaveMsg(null), 3000)
    return true
  }

  useEffect(() => {
    if (!products.length) return
    supabase.from('saved_items').select('product_id').in('product_id', products.map(p => p.id))
      .then(({ data }) => {
        const counts = {}
        data?.forEach(r => { counts[r.product_id] = (counts[r.product_id] || 0) + 1 })
        setSaveCounts(counts)
      })
  }, [products])

  useEffect(() => {
    if (!products.length || plan === null) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return
      fetch('/api/orders', { headers: { Authorization: `Bearer ${session.access_token}` } })
        .then(r => r.json())
        .then(json => {
          if (!json.orders) return
          setRawOrders(json.orders)
          const counts = {}
          json.orders.forEach(o => {
            if (!o.product_id || o.status === 'cancelled') return
            if (!counts[o.product_id]) counts[o.product_id] = { orders: 0, units: 0, projectedRevenue: 0, currentRevenue: 0 }
            counts[o.product_id].orders++
            counts[o.product_id].units += o.quantity || 1
            counts[o.product_id].projectedRevenue += parseFloat(o.total_price || 0)
            if (o.status === 'delivered') {
              counts[o.product_id].currentRevenue += parseFloat(o.total_price || 0)
            }
          })
          setOrderCounts(counts)
        })
        .catch(() => {})
    })
  }, [products, plan])

  const handleTogglePublished = async (product) => {
    const next = !product.published
    if (next) {
      if (!hasColours(product)) {
        onShowToast?.('Add at least one colour variation before publishing.', 'error')
        return
      }
      const guideForProduct = isAdmin(plan) ? ownerBrandGuides[product.owner_id] : brandRawGuide
      if (!hasSizeChart(product, guideForProduct)) {
        onShowToast?.('Add a size chart before publishing. Set one on the product or the brand needs a default in Settings.', 'error')
        return
      }
    }
    if (!next && product.featured) {
      setConfirmDraftProduct(product)
      return
    }
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, published: next } : p))
    const { data: updated, error } = await supabase
      .from('products').update({ published: next }).eq('id', product.id).select('id')
    if (error || !updated?.length) {
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, published: !next } : p))
      onShowToast?.(error?.message || 'Update blocked. This product may not have an owner set. Try re-saving it from the edit form.', 'error')
    } else {
      logActivity(next ? 'business.product.published' : 'business.product.unpublished', 'product', product.id, product.name)
    }
  }

  const handleConfirmDraft = async (product) => {
    setConfirmDraftProduct(null)
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, published: false, featured: false } : p))
    await supabase.from('products').update({ published: false, featured: false }).eq('id', product.id)
  }

  const handleToggleFeatured = async (product) => {
    const next = !product.featured
    if (next && !isProductLive(product)) {
      onShowToast?.('Publish this product before featuring it.', 'error')
      return
    }
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, featured: next } : p))
    await supabase.from('products').update({ featured: next }).eq('id', product.id)
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return
      fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ type: next ? 'feature' : 'unfeature', productId: product.id }),
      }).catch(() => {})
    })
  }

  useEffect(() => {
    if (!pendingEdit || !products.length) return
    const p = products.find(x => x.id === pendingEdit)
    if (p) { setMode({ edit: p }); setPendingEdit(null) }
  }, [pendingEdit, products])

  const handleQuickStock = async (productId) => {
    const qty = quickStockVal === '' ? null : Math.max(0, parseInt(quickStockVal, 10) || 0)
    await supabase.from('products').update({ stock_qty: qty }).eq('id', productId)
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, stock_qty: qty } : p))
    setQuickStockId(null)
    onShowToast?.('Stock updated')
    if (qty > 0) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session) return
        fetch('/api/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ type: 'restock', productId }),
        }).catch(() => {})
      }).catch(() => {})
    }
  }

  const downloadCSV = (headers, rows, filename) => {
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url)
  }

  const exportDiscountCodesCSV = () => {
    if (!discountCodes.length) return
    const esc = v => `"${String(v || '').replace(/"/g, '""')}"`
    const headers = ['Code', 'Type', 'Value', 'Scope', 'Used', 'Max Uses', 'Revenue (SGD)', 'Expires', 'Active']
    const rows = discountCodes.map(dc => {
      const rev = rawOrders
        .filter(o => o.discount_code?.toUpperCase() === dc.code?.toUpperCase() && o.status !== 'cancelled')
        .reduce((s, o) => s + parseFloat(o.total_price || 0), 0)
      return [
        esc(dc.code), dc.discount_type, dc.discount_value, dc.scope || 'business',
        dc.used_count || 0, dc.max_uses ?? '', rev.toFixed(2),
        dc.expires_at ? new Date(dc.expires_at).toLocaleDateString('en-SG') : '',
        dc.active ? 'yes' : 'no',
      ]
    })
    downloadCSV(headers, rows, `surefit-discount-codes-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  const exportOrdersCSV = () => {
    if (!rawOrders.length) return
    const esc = v => `"${String(v || '').replace(/"/g, '""')}"`
    const headers = ['Order ID', 'Group ID', 'Date', 'Product', 'Brand', 'Category', 'Size', 'Color', 'Qty', 'Unit Price', 'Line Discount', 'Total', 'Delivery Fee', 'Status', 'Buyer Email']
    const rows = rawOrders.map(o => [
      o.id, o.group_id || '',
      new Date(o.created_at).toLocaleDateString('en-SG'),
      esc(o.product_name), esc(o.product_brand),
      o.category || '', o.size || '', o.color || '',
      o.quantity || 1, o.unit_price || '',
      o.line_discount || 0, o.total_price || '',
      o.delivery_fee || 0, o.status,
      o.buyer_email || '',
    ])
    downloadCSV(headers, rows, `surefit-orders-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  const formatSkipped = (skipped) => {
    const byReason = {}
    for (const s of skipped) {
      for (const r of s.reasons) {
        if (!byReason[r]) byReason[r] = []
        byReason[r].push(s.name)
      }
    }
    return Object.entries(byReason)
      .map(([reason, names]) => `${reason}: ${names.join(', ')}`)
      .join(', ')
  }

  const handleBulkPublish = async (publish) => {
    const ids = [...bulkSelected]
    if (!ids.length) return

    let eligible = ids
    let skipped = []
    if (publish) {
      eligible = []
      for (const id of ids) {
        const p = products.find(q => q.id === id)
        const reasons = []
        if (!hasColours(p)) reasons.push('no colour variants added')
        const guideForProduct = isAdmin(plan) ? ownerBrandGuides[p.owner_id] : brandRawGuide
        if (!hasSizeChart(p, guideForProduct)) reasons.push('no size chart set')
        if (reasons.length) skipped.push({ name: p?.name || id, reasons })
        else eligible.push(id)
      }
    }

    if (!publish) {
      const hasFeatured = eligible.some(id => products.find(p => p.id === id)?.featured)
      if (hasFeatured && !confirmBulkUnpublish) {
        setConfirmBulkUnpublish(true)
        return
      }
    }
    setConfirmBulkUnpublish(false)

    if (!eligible.length) {
      onShowToast?.(`Nothing published. ${formatSkipped(skipped)}.`, 'error')
      return
    }

    const update = publish ? { published: true } : { published: false, featured: false }
    setProducts(prev => prev.map(p => eligible.includes(p.id) ? { ...p, ...update } : p))
    setBulkSelected(new Set())

    const failed = []
    for (const id of eligible) {
      const { data: rows, error } = await supabase.from('products').update(update).eq('id', id).select('id')
      if (error || !rows?.length) {
        failed.push(products.find(p => p.id === id)?.name || id)
        setProducts(prev => prev.map(p => p.id === id ? { ...p, published: !publish } : p))
      }
    }

    const ok = eligible.length - failed.length
    if (failed.length && ok === 0) {
      onShowToast?.(`All updates failed. These products may be missing an owner: ${failed.join(', ')}.`, 'error')
    } else if (failed.length) {
      onShowToast?.(`${ok} ${publish ? 'published' : 'unpublished'}. Failed to update: ${failed.join(', ')}. They may be missing an owner.`, 'error')
    } else {
      const skipNote = skipped.length ? `, ${skipped.length} skipped. ${formatSkipped(skipped)}` : ''
      const msg = `${ok} product${ok !== 1 ? 's' : ''} ${publish ? 'published' : 'unpublished'}.${skipNote}`
      if (!publish) {
        const snapshot = eligible.map(id => ({ id, published: true, featured: products.find(p => p.id === id)?.featured || false }))
        showUndo(msg, async () => {
          for (const s of snapshot) {
            await supabase.from('products').update({ published: true }).eq('id', s.id)
          }
          setProducts(prev => prev.map(p => {
            const s = snapshot.find(x => x.id === p.id)
            return s ? { ...p, published: true } : p
          }))
          flash(`${snapshot.length} product${snapshot.length !== 1 ? 's' : ''} restored.`)
        })
      } else {
        flash(msg)
      }
    }
  }

  const handleSaveRevenueGoal = (val) => {
    const num = Math.max(0, parseFloat(val) || 0)
    setRevenueGoal(num ? String(num) : '')
    num ? storageSet(STORAGE_KEYS.revenueGoal(), num) : storageRemove(STORAGE_KEYS.revenueGoal())
    flash('Revenue goal saved.')
  }

  const flash = (msg) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(null), 3000)
  }

  const showUndo = (message, onUndo) => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current)
    setUndoPending({ message, onUndo })
    undoTimerRef.current = setTimeout(() => setUndoPending(null), 6000)
  }

  const handleDuplicate = async (product) => {
    const { id, created_at, updated_at, view_count, ...rest } = product
    const clone = { ...rest, id: crypto.randomUUID(), name: `${product.name} (Copy)`, published: false, featured: false }
    const { data, error } = await supabase.from('products').insert(clone).select().single()
    if (error) { onShowToast?.(error.message, 'error'); return }
    setProducts(prev => [...prev, data])
    flash(`"${product.name}" duplicated as draft.`)
  }

  const exportProductsCSV = () => {
    if (!filtered.length) return
    const esc = v => `"${String(v || '').replace(/"/g, '""')}"`
    const headers = ['ID', 'Name', 'Brand', 'Category', 'Price', 'Sale Price', 'Status', 'Views', 'Saves', 'Orders', 'Revenue (SGD)', 'Date Created']
    const rows = filtered.map(p => [
      p.id, esc(p.name), esc(p.brand || ''), p.category || '',
      p.price, p.sale_price || '',
      isProductLive(p) ? 'Live' : 'Draft',
      p.view_count || 0,
      saveCounts[p.id] || 0,
      orderCounts[p.id]?.orders || 0,
      (orderCounts[p.id]?.projectedRevenue || 0).toFixed(2),
      p.created_at ? new Date(p.created_at).toLocaleDateString('en-SG') : '',
    ])
    downloadCSV(headers, rows, `surefit-products-${new Date().toISOString().slice(0, 10)}.csv`)
  }

  useEffect(() => { setSaveResult(null) }, [mode])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && mode) setMode(null) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mode])

  const handleSave = async (form) => {
    setSaving(true)
    setError(null)
    const isEdit = mode?.edit
    try {
      const uploadedVariants = []
      for (const v of form.variants || []) {
        const existingUrls = Array.isArray(v.image_urls) && v.image_urls.length
          ? v.image_urls
          : (v.image_url ? [v.image_url] : [])
        const newUrls = []
        for (const pending of v._pendingFiles || []) {
          const colorKey = (v.color || '').replace('#', '')
          const slot = existingUrls.length + newUrls.length
          const ext = (pending.file?.name || 'jpg').split('.').pop()
          const path = `${form.id}/variant-${colorKey}-${slot}.${ext}`
          const { error: variantUploadError } = await supabase.storage
            .from(BUCKET).upload(path, pending.file, { upsert: true, contentType: pending.file.type })
          if (variantUploadError) {
            setError(`Image upload failed for ${v.color}: ${variantUploadError.message}`)
            return
          }
          newUrls.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl)
        }
        const image_urls = [...existingUrls, ...newUrls]
        uploadedVariants.push({ color: v.color, image_url: image_urls[0] || '', image_urls, sizes: v.sizes || ALL_SIZES, size_stock: v.size_stock || {} })
      }

      const payload = {
        id: form.id, name: form.name, category: form.category, brand: form.brand,
        price: form.price,
        swatch: uploadedVariants[0]?.color || '#2a2622',
        swatches: uploadedVariants.map(v => v.color),
        variants: uploadedVariants,
        garment_image_url: uploadedVariants[0]?.image_urls?.[0] || uploadedVariants[0]?.image_url || '',
        sizes: [...new Set(uploadedVariants.flatMap(v => v.sizes || ALL_SIZES))],
        han: form.han, is_new: form.is_new,
        gender: form.gender, tags: form.tags,
        description: form.description,
        size_guide: form.size_guide || null,
        published: form.published !== false,
        size_stock: form.size_stock || {},
        stock_qty: null,
        featured: (form.published !== false && uploadedVariants.length > 0) ? (form.featured || false) : false,
        sale_price: form.sale_price || null,
        sale_ends_at: form.sale_ends_at || null,
        ...(plan === 'business' && !isEdit ? { owner_id: user.id } : {}),
      }

      const { data: savedRows, error } = isEdit
        ? await supabase.from('products').update(payload).eq('id', payload.id).select('id')
        : await supabase.from('products').insert(payload).select('id')

      if (error) {
        setError(error.message)
      } else if (isEdit && !savedRows?.length) {
        setError('Update failed. This product may not have an owner set. Contact an admin to assign owner_id.')
      } else {
        await fetchProducts()
        const reasons = []
        if (!(uploadedVariants.length > 0)) reasons.push('Add at least one colour with product photos')
        else if (!uploadedVariants.some(v => v.image_url || v.image_urls?.length > 0)) reasons.push('Add photos to at least one colour variant')
        const brandGuideForCheck = isEdit && mode.edit?.owner_id ? editBrandGuide : brandRawGuide
        if (!hasFilledGuide(form.size_guide) && !hasFilledGuide(extractDefaultGuide(brandGuideForCheck, form.category))) reasons.push('Add a size guide (or set a brand default in Settings)')
        const readyButUnpublished = reasons.length === 0 && form.published === false
        setSaveResult({ name: form.name, published: form.published !== false, readyButUnpublished, reasons, freshProduct: payload })
        logActivity(isEdit ? 'business.product.updated' : 'business.product.created', 'product', payload.id, form.name, { category: form.category, published: form.published !== false })
        if (isEdit) {
          supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) return
            fetch('/api/notify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
              body: JSON.stringify({ type: 'restock', productId: payload.id }),
            }).catch(() => {})
            const prevPrice = mode.edit?.sale_price
            const newPrice = form.sale_price
            const hasPriceDrop = newPrice && (!prevPrice || parseFloat(newPrice) < parseFloat(prevPrice))
            if (hasPriceDrop) {
              fetch('/api/notify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
                body: JSON.stringify({ type: 'price_drop', productId: payload.id }),
              }).catch(() => {})
            }
          }).catch(() => {})
        }
        if (isEdit && form.featured && !mode.edit.featured) {
          supabase.auth.getSession().then(({ data: { session } }) => {
            if (!session) return
            fetch('/api/notify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
              body: JSON.stringify({ type: 'feature', productId: payload.id }),
            }).catch(() => {})
          }).catch(() => {})
        }
      }
    } catch (err) {
      setError(err?.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (deleting !== id) {
      setDeleting(id)
      const oc = orderCounts[id]
      if (oc?.orders > 0) {
        onShowToast?.(`This product has ${oc.orders} order${oc.orders !== 1 ? 's' : ''}. Deleting it will not cancel them. Click Delete again to confirm.`, 'error')
      }
      return
    }
    const product = products.find(p => p.id === id)
    await supabase.storage.from(BUCKET).remove([`${id}.jpg`, `${id}.jpeg`, `${id}.png`, `${id}.webp`])
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) { setError(error.message); setDeleting(null); return }
    setProducts(p => p.filter(x => x.id !== id))
    setDeleting(null)
    flash('Product deleted.')
    logActivity('business.product.deleted', 'product', id, product?.name)
  }

  const prodCategories = ['all', ...[...new Set(products.map(p => p.category).filter(Boolean))].sort()]

  const filtered = products
    .filter(p =>
      !search.trim() || (
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.brand?.toLowerCase().includes(search.toLowerCase()) ||
        p.category?.toLowerCase().includes(search.toLowerCase())
      )
    )
    .filter(p =>
      prodFilter === 'all' || prodFilter === 'featured' ||
      (prodFilter === 'live' && isProductLive(p)) ||
      (prodFilter === 'draft' && !isProductLive(p))
    )
    .filter(p => prodCategory === 'all' || p.category === prodCategory)
    .filter(p => prodFilter === 'featured' ? p.featured : true)
    .sort((a, b) => {
      if (prodSort === 'featured')  return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || new Date(b.created_at || 0) - new Date(a.created_at || 0)
      if (prodSort === 'newest')   return new Date(b.created_at || 0) - new Date(a.created_at || 0)
      if (prodSort === 'oldest')   return new Date(a.created_at || 0) - new Date(b.created_at || 0)
      if (prodSort === 'name')     return (a.name || '').localeCompare(b.name || '')
      if (prodSort === 'price-hi') return a.price - b.price
      if (prodSort === 'price-lo') return b.price - a.price
      if (prodSort === 'views')    return (b.view_count || 0) - (a.view_count || 0)
      if (prodSort === 'saves')    return (saveCounts[b.id] || 0) - (saveCounts[a.id] || 0)
      if (prodSort === 'revenue')  return (orderCounts[b.id]?.projectedRevenue || 0) - (orderCounts[a.id]?.projectedRevenue || 0)
      return 0
    })
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (!user || (plan !== null && plan !== 'business' && plan !== 'admin' && plan !== 'master')) {
    return (
      <div className="biz-gate">
        <div className="biz-gate__inner">
          <div className="biz-gate__icon" aria-hidden="true">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="8" y="20" width="32" height="24" rx="2" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M16 20v-6a8 8 0 0116 0v6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <circle cx="24" cy="32" r="2.5" fill="currentColor"/>
              <line x1="24" y1="34.5" x2="24" y2="38" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="section__kicker" style={{ justifyContent: 'center', marginBottom: 16 }}>
            <span>Business Portal</span>
          </div>
          <h1 className="biz-gate__title">Restricted Access</h1>
          <p className="biz-gate__sub">
            This area is reserved for Business accounts.<br/>
            Contact us to upgrade or sign in with a Business account.
          </p>
          <div className="biz-gate__actions">
            <Link to="/" style={{ textDecoration: 'none' }} className="btn btn--ghost">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const h = new Date().getHours()
  const greeting = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  const dateStr = new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const shortName = displayName || user?.email?.split('@')[0]

  const navOverview = () => {
    if (isProductsRoute) bizNavigate(plan === 'admin' ? '/admin' : '/business')
    else { setView('home'); setMode(null) }
  }
  const navProducts = () => { setView('products'); setMode(null) }
  const navAnalytics = () => {
    if (isProductsRoute || isSettingsRoute) bizNavigate('/analytics')
    else { setView('analytics'); setMode(null) }
  }
  const navSettings = () => {
    if (isProductsRoute || isSettingsRoute) bizNavigate('/settings')
    else { setView('settings'); setMode(null) }
  }
  const navSizeGuide = () => {
    if (isProductsRoute || isSettingsRoute) bizNavigate('/settings')
    else { setView('settings'); setMode(null) }
    setSettingsTab('sizing')
  }
  const navProfile = () => bizNavigate(`/brand/${user.id}`)
  const navOrders = () => {
    if (isProductsRoute || isSettingsRoute || isAnalyticsRoute) bizNavigate('/orders')
    else { setView('orders'); setMode(null) }
  }

  return (
    <div className="portal-page">
      <nav className="portal__mobile-nav" aria-label="Portal navigation">
        <button className={`portal__mobile-nav-item${view === 'home' ? ' is-active' : ''}`} onClick={navOverview}>
          <IcoOverview /><span>Home</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'products' ? ' is-active' : ''}`} onClick={navProducts}>
          <IcoProducts /><span>Products</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'orders' ? ' is-active' : ''}`} onClick={navOrders}>
          <IcoOrders /><span>Orders</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'analytics' ? ' is-active' : ''}`} onClick={navAnalytics}>
          <IcoAnalytics /><span>Analytics</span>
        </button>
        <button className={`portal__mobile-nav-item${view === 'settings' ? ' is-active' : ''}`} onClick={navSettings}>
          <IcoSettings /><span>Settings</span>
        </button>
      </nav>
      {success && <div className="biz-toast">{success}</div>}
      {undoPending && (
        <div className="biz-toast" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>{undoPending.message}</span>
          <button
            onClick={() => { clearTimeout(undoTimerRef.current); setUndoPending(null); undoPending.onUndo() }}
            style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '3px 10px', border: '1px solid currentColor', background: 'none', color: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >Undo</button>
          <button onClick={() => { clearTimeout(undoTimerRef.current); setUndoPending(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer', opacity: 0.6, fontSize: 14, lineHeight: 1 }}>×</button>
        </div>
      )}
      {error && (
        <div className="biz-error portal__error-banner">
          <strong>Error:</strong> {error}
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 12, opacity: 0.6 }}>×</button>
        </div>
      )}

        {/* ── Overview ── */}
        {view === 'home' && (() => {
          const totalProjectedRevenue = Object.values(orderCounts).reduce((s, c) => s + (c.projectedRevenue || 0), 0)
          const totalCurrentRevenue  = Object.values(orderCounts).reduce((s, c) => s + (c.currentRevenue || 0), 0)
          const totalUnits   = Object.values(orderCounts).reduce((s, c) => s + c.units, 0)
          const totalOrders  = Object.values(orderCounts).reduce((s, c) => s + c.orders, 0)
          const totalViews   = products.reduce((s, p) => s + (p.view_count || 0), 0)
          const totalSaves   = Object.values(saveCounts).reduce((s, n) => s + n, 0)
          const liveCount    = products.filter(p => isProductLive(p)).length

          const now = new Date()
          const sparkDays = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(now); d.setDate(d.getDate() - (6 - i)); d.setHours(0, 0, 0, 0); return d
          })
          const sparkData = sparkDays.map(day => {
            const next = new Date(day); next.setDate(next.getDate() + 1)
            return rawOrders
              .filter(o => o.status !== 'cancelled' && new Date(o.created_at) >= day && new Date(o.created_at) < next)
              .reduce((s, o) => s + parseFloat(o.total_price || 0), 0)
          })
          const maxSpark = Math.max(...sparkData, 1)
                    const hasSparkData = rawOrders.length > 0

          return (
            <>
              <div className="portal__header">
                <div className="portal__header-eyebrow"><span lang="ko">판매자 대시보드</span></div>
                <h1 className="portal__header-title">{greeting}, {shortName}</h1>
              </div>

              {/* ── Onboarding banner ── */}
              {showOnboarding && (
                <div className="biz-onboarding">
                  <div className="biz-onboarding__head">
                    <div>
                      <div className="biz-onboarding__title">Get Set Up, {shortName}</div>
                      {(() => {
                        const done = [brandProfileDone, hasFilledGuide(brandSizeGuide) && hasFilledGuide(brandPantsGuide), !loading && products.length > 0].filter(Boolean).length
                        return (
                          <div className="biz-onboarding__progress">
                            <span className="biz-onboarding__sub">{done} of 3 Done</span>
                            <span className="biz-onboarding__bar" aria-hidden="true"><i style={{ width: `${(done / 3) * 100}%` }} /></span>
                          </div>
                        )
                      })()}
                    </div>
                    <button className="biz-onboarding__dismiss" onClick={dismissOnboarding} aria-label="Dismiss setup guide">
                      Dismiss
                    </button>
                  </div>
                  <div className="biz-onboarding__steps">
                    {[
                      {
                        num: 1,
                        label: 'Set Up Your Brand Profile',
                        sub: 'Cover image, logo, name and bio',
                        done: brandProfileDone,
                        action: navProfile,
                      },
                      {
                        num: 2,
                        label: 'Add Your Size Guide',
                        sub: (() => {
                          const hasApparel = hasFilledGuide(brandSizeGuide)
                          const hasBottoms = hasFilledGuide(brandPantsGuide)
                          if (hasApparel && hasBottoms) return 'Buyers need this to see fit scores on your products'
                          if (hasApparel && !hasBottoms) return 'Bottoms missing. Add waist, hip and inseam measurements.'
                          if (!hasApparel && hasBottoms) return 'Apparel missing. Add chest, waist and hip measurements.'
                          return 'Apparel and bottoms are required. Shoes are optional.'
                        })(),
                        done: hasFilledGuide(brandSizeGuide) && hasFilledGuide(brandPantsGuide),
                        action: navSizeGuide,
                      },
                      {
                        num: 3,
                        label: 'Add Your First Product',
                        sub: 'List a piece so shoppers can find it and see their fit score.',
                        done: !loading && products.length > 0,
                        action: navProducts,
                      },
                    ].sort((x, y) => Number(x.done) - Number(y.done)).map(step => (
                      <button key={step.num} className={`biz-onboarding__step${step.done ? ' is-done' : ''}`} onClick={step.action}>
                        <div className="biz-onboarding__step-num">
                          {step.done
                            ? <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8l4 4 6-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                            : step.num
                          }
                        </div>
                        <div className="biz-onboarding__step-body">
                          <div className="biz-onboarding__step-label">{step.label}</div>
                          <div className="biz-onboarding__step-sub">{step.sub}</div>
                        </div>
                        {!step.done && <div className="biz-onboarding__step-arrow"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg></div>}
                      </button>
                    ))}
                  </div>
                  <div className="biz-onboarding__foot">
                    <button type="button" className="ui-btn ui-btn--outline ui-btn--sm"
                      onClick={!brandProfileDone ? navProfile : !(hasFilledGuide(brandSizeGuide) && hasFilledGuide(brandPantsGuide)) ? navSizeGuide : navProducts}>
                      Continue Setup
                    </button>
                  </div>
                </div>
              )}

              {/* ── To do ── */}
              {(() => {
                const groupsBy = (st) => new Set(rawOrders.filter(o => o.status === st).map(o => o.group_id || o.id)).size
                const lowStock = products.filter(p => ['low', 'oos'].includes(getStockAlert(p))).length
                const notLive = products.filter(p => !isProductLive(p)).length
                const pendingReturns = returnRequests.filter(r => r.status === 'pending').length
                return (
                  <TodoList
                    loading={loading}
                    items={[
                      { key: 'confirm', count: groupsBy('pending'), label: groupsBy('pending') === 1 ? 'Order to Confirm' : 'Orders to Confirm', hint: 'Buyers are waiting for you to accept these.', action: 'Review Orders', onClick: navOrders, urgent: true },
                      { key: 'ship', count: groupsBy('confirmed'), label: groupsBy('confirmed') === 1 ? 'Order to Ship' : 'Orders to Ship', hint: 'Add a tracking link when you send them.', action: 'Ship Orders', onClick: navOrders },
                      { key: 'returns', count: pendingReturns, label: pendingReturns === 1 ? 'Return Request' : 'Return Requests', hint: 'Approve or decline within 3 days.', action: 'View Returns', onClick: () => { navOrders(); setOrdersSubview('returns') } },
                      { key: 'stock', count: lowStock, label: lowStock === 1 ? 'Piece Low or Out of Stock' : 'Pieces Low or Out of Stock', action: 'Update Stock', onClick: navProducts },
                      { key: 'draft', count: notLive, label: notLive === 1 ? 'Piece Not Live Yet' : 'Pieces Not Live Yet', hint: 'They need colours and a size chart before buyers can see them.', action: 'Finish Listings', onClick: navProducts },
                    ]}
                  />
                )
              })()}

              {/* ── Numbers ── */}
              <div className="biz-home-body">
                <div className="ui-stats">
                  <Stat label="Revenue" value={`S$${totalProjectedRevenue.toFixed(0)}`} sub={totalProjectedRevenue > totalCurrentRevenue ? `S$${totalCurrentRevenue.toFixed(0)} delivered, S$${(totalProjectedRevenue - totalCurrentRevenue).toFixed(0)} in progress` : 'All delivered'} />
                  <Stat label="Units Sold" value={totalUnits} sub={`${totalOrders} order${totalOrders !== 1 ? 's' : ''}`} onClick={navOrders} />
                  <Stat label="Live Products" value={loading ? '–' : liveCount} sub={`${products.length - liveCount} not live yet`} onClick={navProducts} />
                  <Stat label="Views" value={totalViews.toLocaleString()} sub={`${totalSaves} save${totalSaves !== 1 ? 's' : ''}`} onClick={navAnalytics} />
                </div>
                <Panel title="Revenue, Last 7 Days" ko="최근 7일 매출" className="biz-chart7"
                  action={<span className="biz-chart7__head"><span className="biz-chart7__total">S${sparkData.reduce((a, b) => a + b, 0).toFixed(0)}</span>{!revenueGoal && !goalEditing && <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => { setGoalDraft(''); setGoalEditing(true) }}>Set Monthly Goal</button>}</span>}>
                  {hasSparkData ? (
                    <div className="biz-chart7__plot" role="img" aria-label={`Revenue by day: ${sparkDays.map((d, i) => `${d.toLocaleDateString('en-SG', { weekday: 'short' })} S$${sparkData[i].toFixed(0)}`).join(', ')}`}>
                      <div className="biz-chart7__axis" aria-hidden="true"><span>S${maxSpark.toFixed(0)}</span><span>S$0</span></div>
                      <div className="biz-chart7__bars">
                        {sparkDays.map((d, i) => (
                          <div key={i} className={'biz-chart7__col' + (i === 6 ? ' is-today' : '')} title={`S$${sparkData[i].toFixed(2)}`}>
                            <span className="biz-chart7__bar" style={{ height: `${Math.max(sparkData[i] > 0 ? 4 : 0, (sparkData[i] / maxSpark) * 100)}%` }} />
                            <span className="biz-chart7__day">{i === 6 ? 'Today' : d.toLocaleDateString('en-SG', { weekday: 'short' })}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="ui-barlist__empty">Sales show here once your first order comes in.</p>
                  )}
                </Panel>
              </div>

              {/* ── Revenue goal ── */}
              {revenueGoal ? (() => {
                const goal = parseFloat(revenueGoal)
                const pct = Math.min(100, Math.round((totalProjectedRevenue / goal) * 100))
                return (
                  <div className="portal__goal">
                    <div className="portal__goal__head">
                      <span className="portal__goal__label">Monthly Goal</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {goalEditing ? (
                          <form
                            onSubmit={e => {
                              e.preventDefault()
                              handleSaveRevenueGoal(goalDraft)
                              setGoalEditing(false)
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                          >
                            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>S$</span>
                            <input
                              autoFocus
                              type="number" min="0" step="100"
                              value={goalDraft}
                              onChange={e => setGoalDraft(e.target.value)}
                              onBlur={() => { handleSaveRevenueGoal(goalDraft); setGoalEditing(false) }}
                              style={{ width: 80, fontFamily: 'var(--mono)', fontSize: 12, padding: '2px 6px', border: '1px solid var(--hairline)', borderRadius: 4, background: 'var(--surface)', color: 'var(--ink)' }}
                            />
                          </form>
                        ) : (
                          <>
                            <span className="portal__goal__pct">{pct}%</span>
                            <button
                              onClick={() => { setGoalDraft(revenueGoal); setGoalEditing(true) }}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px', color: 'var(--ink-3)', display: 'flex', alignItems: 'center' }}
                              title="Edit goal"
                            >
                              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                                <path d="M11.5 2.5a1.5 1.5 0 012.12 2.12L5 13.25l-3 .75.75-3L11.5 2.5z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="portal__goal__bar-bg">
                      <div className="portal__goal__bar" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="portal__goal__foot">
                      <span>S${totalProjectedRevenue.toFixed(2)}</span>
                      <span style={{ color: 'var(--ink-3)' }}>of S${parseFloat(revenueGoal).toFixed(2)}</span>
                    </div>
                  </div>
                )
              })() : (
                goalEditing ? (
                  <div className="portal__goal">
                    <div className="portal__goal__head">
                      <span className="portal__goal__label">Monthly Goal</span>
                    </div>
                    <form
                      onSubmit={e => { e.preventDefault(); handleSaveRevenueGoal(goalDraft); setGoalEditing(false) }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}
                    >
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>S$</span>
                      <input
                        autoFocus
                        type="number" min="0" step="100"
                        value={goalDraft}
                        onChange={e => setGoalDraft(e.target.value)}
                        onBlur={() => { handleSaveRevenueGoal(goalDraft); setGoalEditing(false) }}
                        placeholder="e.g. 5000"
                        style={{ width: 100, fontFamily: 'var(--mono)', fontSize: 12, padding: '2px 6px', border: '1px solid var(--hairline)', borderRadius: 4, background: 'var(--surface)', color: 'var(--ink)' }}
                      />
                      <button type="submit" className="btn btn--solid" style={{ fontSize: 11, padding: '4px 14px' }}>Save</button>
                      <button type="button" className="btn btn--ghost" style={{ fontSize: 11, padding: '4px 14px' }} onClick={() => setGoalEditing(false)}>Cancel</button>
                    </form>
                  </div>
                ) : null
              )}

            </>
          )
        })()}

        {/* ── Analytics ── */}
        {view === 'analytics' && (() => {
          const [aSortBy, setASortBy] = [bizAnalyticsSortBy, setBizAnalyticsSortBy]
          const [aCatFilter, setACatFilter] = [bizAnalyticsCat, setBizAnalyticsCat]
          const [aStatusFilter, setAStatusFilter] = [bizAnalyticsStatus, setBizAnalyticsStatus]
          const [aTopN, setATopN] = [bizAnalyticsTopN, setBizAnalyticsTopN]
          const [aPeriod, setAPeriod] = [bizAnalyticsPeriod, setBizAnalyticsPeriod]

          const periodCutoff = aPeriod === 'all' ? null : (() => {
            const d = new Date(); d.setDate(d.getDate() - (aPeriod === '7d' ? 7 : 30)); return d
          })()
          const periodOrders = periodCutoff
            ? rawOrders.filter(o => o.created_at && new Date(o.created_at) >= periodCutoff)
            : rawOrders

          const now = new Date()
          const monthlyRevenue = Array.from({ length: 6 }, (_, i) => {
            const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
            const label = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]
            const total = periodOrders
              .filter(o => o.status !== 'cancelled' && o.created_at)
              .filter(o => {
                const od = new Date(o.created_at)
                return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth()
              })
              .reduce((s, o) => s + parseFloat(o.total_price || 0), 0)
            return { label, total }
          })
          const maxRev = Math.max(...monthlyRevenue.map(m => m.total), 1)

          const dailyOrders = Array.from({ length: 30 }, (_, i) => {
            const d = new Date(); d.setDate(d.getDate() - (29 - i))
            const key = d.toISOString().slice(0, 10)
            const dayRows = periodOrders.filter(o => o.created_at?.slice(0, 10) === key && o.status !== 'cancelled')
            return { key, count: dayRows.length, isToday: i === 29, label: `${d.getDate()}/${d.getMonth()+1}` }
          })
          const maxDailyCount = Math.max(...dailyOrders.map(d => d.count), 1)

          const cats = ['All', ...[...new Set(products.map(p => p.category).filter(Boolean))].sort()]
          const totalViews = products.reduce((s, p) => s + (p.view_count || 0), 0)
          const totalSaves = Object.values(saveCounts).reduce((s, n) => s + n, 0)
          const topViewed = [...products].sort((a, b) => (b.view_count || 0) - (a.view_count || 0))[0]
          const mostViewed = topViewed && (topViewed.view_count || 0) > 0 ? topViewed.name : '–'
          const topSaveEntry = Object.entries(saveCounts).sort((a, b) => b[1] - a[1])[0]
          const mostSaved = topSaveEntry ? (products.find(p => p.id === topSaveEntry[0])?.name || '–') : '–'

          const productRevenue = {}
          periodOrders.forEach(o => {
            if (!o.product_id || o.status === 'cancelled') return
            if (!productRevenue[o.product_id]) productRevenue[o.product_id] = { orders: 0, revenue: 0 }
            productRevenue[o.product_id].orders++
            productRevenue[o.product_id].revenue += parseFloat(o.total_price || 0)
          })

          const sizeBreakdown = {}
          periodOrders.forEach(o => {
            if (!o.size || o.status === 'cancelled') return
            sizeBreakdown[o.size] = (sizeBreakdown[o.size] || 0) + (o.quantity || 1)
          })
          const sizeOrder = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL']
          const sizeUnits = Object.entries(sizeBreakdown).sort((a, b) => {
            const ai = sizeOrder.indexOf(a[0]); const bi = sizeOrder.indexOf(b[0])
            if (ai !== -1 && bi !== -1) return ai - bi
            if (ai !== -1) return -1; if (bi !== -1) return 1
            return a[0].localeCompare(b[0])
          })
          const maxSizeCount = Math.max(...sizeUnits.map(([, v]) => v), 1)

          const returnsByProduct = {}
          analyticsReturns.forEach(rr => {
            const order = rawOrders.find(o => o.group_id === rr.group_id)
            if (!order?.product_id) return
            if (!returnsByProduct[order.product_id]) returnsByProduct[order.product_id] = 0
            returnsByProduct[order.product_id]++
          })

          const enriched = products.map(p => ({
            ...p,
            saves: saveCounts[p.id] || 0,
            periodOrders: productRevenue[p.id]?.orders || 0,
            periodRevenue: productRevenue[p.id]?.revenue || 0,
            periodReturns: returnsByProduct[p.id] || 0,
          }))
          const filtered = enriched
            .filter(p => aCatFilter === 'All' || p.category === aCatFilter)
            .filter(p => aStatusFilter === 'all' || (aStatusFilter === 'live' ? isProductLive(p) : !isProductLive(p)))
            .sort((a, b) => {
              if (aSortBy === 'views')   return (b.view_count || 0) - (a.view_count || 0)
              if (aSortBy === 'saves')   return b.saves - a.saves
              if (aSortBy === 'orders')  return b.periodOrders - a.periodOrders
              if (aSortBy === 'revenue') return b.periodRevenue - a.periodRevenue
              if (aSortBy === 'returns') return b.periodReturns - a.periodReturns
              return 0
            })
            .slice(0, aTopN)

          const rangeLabel = aPeriod === '7d' ? 'Last 7 Days' : aPeriod === '30d' ? 'Last 30 Days' : 'All Time'
          const liveOrders = periodOrders.filter(o => o.status !== 'cancelled')
          const periodRevenueTotal = liveOrders.reduce((t, o) => t + parseFloat(o.total_price || 0), 0)
          const periodGroups = new Set(liveOrders.map(o => o.group_id || o.id)).size
          const periodReturnGroups = analyticsReturns.filter(rr => !periodCutoff || (rr.created_at && new Date(rr.created_at) >= periodCutoff)).length
          const deliveredGroups = new Set(liveOrders.filter(o => o.status === 'delivered').map(o => o.group_id || o.id)).size
          const returnRate = deliveredGroups ? Math.round((periodReturnGroups / deliveredGroups) * 100) : null
          const fb = liveOrders.filter(o => o.fit_feedback)
          const trueToSize = fb.length ? Math.round((fb.filter(o => o.fit_feedback === 'up').length / fb.length) * 100) : null
          const returnsBySize = {}
          analyticsReturns.forEach(rr => {
            rawOrders.filter(o => o.group_id === rr.group_id && o.size).forEach(o => { returnsBySize[o.size] = (returnsBySize[o.size] || 0) + 1 })
          })
          const sizeRank = (a, b) => { const ai = sizeOrder.indexOf(a), bi = sizeOrder.indexOf(b); return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) }
          const fitByProduct = {}
          liveOrders.filter(o => o.fit_feedback && o.product_id).forEach(o => {
            const f = fitByProduct[o.product_id] || (fitByProduct[o.product_id] = { up: 0, n: 0 })
            f.n++; if (o.fit_feedback === 'up') f.up++
          })
          const shortDate = (d) => d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })
          const allZero = filtered.every(p => !(p.view_count || 0) && !p.saves && !p.periodOrders)

          return (
            <div className="portal__content biz-analytics" style={{ paddingTop: 40 }}>
              <div className="portal__content-header">
                <div>
                  <div className="portal__content-ko" lang="ko">분석</div>
                  <div className="portal__content-title">Analytics</div>
                  <div className="portal__content-sub">Sales, returns and fit for {rangeLabel.toLowerCase()}</div>
                </div>
                <Tabs label="Date range" value={aPeriod} onChange={setAPeriod}
                  items={[{ key: '7d', label: '7 Days' }, { key: '30d', label: '30 Days' }, { key: 'all', label: 'All Time' }]} />
              </div>

              <div className="ui-stats" style={{ marginBottom: 16 }}>
                <Stat label="Revenue" value={`S$${periodRevenueTotal.toFixed(0)}`} sub={rangeLabel} />
                <Stat label="Orders" value={periodGroups} sub={(() => { const u = liveOrders.reduce((t, o) => t + (o.quantity || 1), 0); return `${u} unit${u !== 1 ? 's' : ''}` })()} />
                <Stat label="Return Rate" value={deliveredGroups >= 5 ? `${returnRate}%` : '–'} sub={deliveredGroups >= 5 ? `${periodReturnGroups} of ${deliveredGroups} delivered orders` : `Too few deliveries to judge (${deliveredGroups})`} tone={deliveredGroups >= 5 && returnRate > 20 ? 'accent' : undefined} />
                <Stat label="True to Size" value={trueToSize == null ? '–' : `${trueToSize}%`} sub={fb.length ? `From ${fb.length} fit rating${fb.length !== 1 ? 's' : ''}` : 'No fit ratings yet'} tone={trueToSize != null && trueToSize >= 80 ? 'accent' : undefined} />
              </div>

              <div className="ui-panels" style={{ marginBottom: 16 }}>
                <Panel title={`Daily Orders, ${aPeriod === '7d' ? 'Last 7 Days' : 'Last 30 Days'}`} ko="일별 주문">
                  {dailyOrders.some(d => d.count > 0) ? (
                    <>
                      <div className="biz-days" role="img" aria-label="Orders per day">
                        {(aPeriod === '7d' ? dailyOrders.slice(-7) : dailyOrders).map(d => (
                          <span key={d.key} className={'biz-days__bar' + (d.isToday ? ' is-today' : '')} title={`${d.label}: ${d.count}`}
                            style={{ height: `${maxDailyCount ? Math.max(d.count ? 6 : 0, (d.count / maxDailyCount) * 100) : 0}%` }} />
                        ))}
                      </div>
                      <div className="biz-days__axis"><span>{shortDate(new Date(Date.now() - (aPeriod === '7d' ? 6 : 29) * 864e5))}</span><span>Today</span></div>
                    </>
                  ) : <p className="ui-barlist__empty">No orders in this range yet.</p>}
                </Panel>
                <Panel title="Monthly Revenue" ko="월별 매출">
                  <BarList rows={monthlyRevenue.map(m => ({ label: m.label, value: m.total }))} format={v => `S$${v.toFixed(0)}`} empty="Revenue shows here after your first sale." />
                </Panel>
                <Panel title="Units Sold by Size" ko="사이즈별 판매">
                  <BarList rows={sizeUnits.map(([k, v]) => ({ label: k, value: v }))} empty="No units sold in this range yet." />
                </Panel>
                <Panel title="Returns by Size" ko="사이즈별 반품">
                  <BarList rows={Object.entries(returnsBySize).sort((a, b) => sizeRank(a[0], b[0])).map(([k, v]) => ({ label: k, value: v }))} empty="No returns yet. A size that comes back often may run small or large." />
                </Panel>
              </div>

              <Panel title="Products" ko="상품별 성과" action={
                <div className="biz-analytics__filters">
                  <label className="biz-analytics__select"><span className="sr-only">Sort by</span>
                    <select value={aSortBy} onChange={e => setASortBy(e.target.value)}>
                      <option value="views">Most Views</option><option value="saves">Most Saves</option><option value="orders">Most Orders</option><option value="revenue">Most Revenue</option><option value="returns">Most Returns</option>
                    </select>
                  </label>
                  <label className="biz-analytics__select"><span className="sr-only">Category</span>
                    <select value={aCatFilter} onChange={e => setACatFilter(e.target.value)}>
                      {cats.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
                    </select>
                  </label>
                  <label className="biz-analytics__select"><span className="sr-only">Status</span>
                    <select value={aStatusFilter} onChange={e => setAStatusFilter(e.target.value)}>
                      <option value="all">All Statuses</option><option value="live">Live</option><option value="draft">Draft</option>
                    </select>
                  </label>
                  <label className="biz-analytics__select"><span className="sr-only">Show</span>
                    <select value={aTopN} onChange={e => setATopN(Number(e.target.value))}>
                      {[5, 10, 20, 50].map(n => <option key={n} value={n}>Top {n}</option>)}
                    </select>
                  </label>
                </div>
              }>
                {filtered.length === 0 ? (
                  <p className="ui-barlist__empty">No products match these filters.</p>
                ) : allZero ? (
                  <p className="ui-barlist__empty">No views, saves or orders in this range yet. Rankings appear once shoppers find your pieces.</p>
                ) : (
                  <div className="ptable-wrap">
                    <table className="ptable ptable--cards ptable--biz-an">
                      <thead><tr><th>Product</th><th className="ptable__num">Views</th><th className="ptable__num">Saves</th><th className="ptable__num">Orders</th><th className="ptable__num">Revenue</th><th className="ptable__num">Returns</th><th className="ptable__num">True to Size</th><th>Status</th></tr></thead>
                      <tbody>
                        {filtered.map(p => {
                          const f = fitByProduct[p.id]
                          return (
                            <tr key={p.id}>
                              <td>
                                <button type="button" className="ptable__prod" onClick={() => bizNavigate(`/product/${p.id}`, { state: { from: 'analytics', backTo: '/analytics' } })}>
                                  <span className="ptable__thumb">{p.garment_image_url ? <img src={p.garment_image_url} alt="" loading="lazy" /> : <span lang="ko">{p.han || p.category?.[0]}</span>}</span>
                                  <span className="ptable__name"><span>{p.name}</span><small>{p.category}</small></span>
                                </button>
                              </td>
                              <td className="ptable__num">{(p.view_count || 0).toLocaleString()}</td>
                              <td className="ptable__num">{p.saves || 0}</td>
                              <td className="ptable__num">{p.periodOrders || 0}</td>
                              <td className="ptable__num">S${(p.periodRevenue || 0).toFixed(0)}</td>
                              <td className="ptable__num">{p.periodReturns || 0}</td>
                              <td className="ptable__num">{f ? `${Math.round((f.up / f.n) * 100)}%` : '–'}</td>
                              <td><StatusBadge status={isProductLive(p) ? 'live' : 'draft'}>{isProductLive(p) ? 'Live' : 'Draft'}</StatusBadge></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Panel>
            </div>
          )
        })()}


        {/* ── Settings ── */}
        {view === 'settings' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">설정</div>
                <div className="portal__content-title">Settings</div>
                <div className="portal__content-sub">Manage your brand preferences and store settings</div>
              </div>
            </div>

            <div className="biz-orders-tabs">
              {plan === 'business' && <button className={'biz-orders-tab' + (settingsTab === 'sizing' ? ' is-active' : '')} onClick={() => setSettingsTab('sizing')}>Size Guide</button>}
              <button className={'biz-orders-tab' + (settingsTab === 'store' ? ' is-active' : '')} onClick={() => setSettingsTab('store')}>Store</button>
              <button className={'biz-orders-tab' + (settingsTab === 'social' ? ' is-active' : '')} onClick={() => setSettingsTab('social')}>Social</button>
            </div>

            {settingsTab === 'social' && (<>
            <div className="portal__section-title">Social Links</div>

            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Social Media Presence</div>
                <div className="settings-card__hint">
                  Links appear on your public brand profile. Use full URLs (e.g. https://instagram.com/yourbrand).
                </div>
              </div>
              <div className="settings-card__body--padded">
                <div className="social-links-grid">
                  {[
                    { key: 'instagram', placeholder: 'https://instagram.com/yourbrand', icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/>
                        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
                      </svg>
                    )},
                    { key: 'tiktok', placeholder: 'https://tiktok.com/@yourbrand', icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                        <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>
                      </svg>
                    )},
                    { key: 'twitter', placeholder: 'https://x.com/yourbrand', icon: (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.74l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                    )},
                    { key: 'facebook', placeholder: 'https://facebook.com/yourbrand', icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                      </svg>
                    )},
                    { key: 'website', placeholder: 'https://yourbrand.com', icon: (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                      </svg>
                    )},
                  ].map(({ key, placeholder, icon }) => (
                    <div key={key} className="social-link-row">
                      <div className="social-link-icon">{icon}</div>
                      <div className="social-link-input-wrap">
                        <input
                          className="social-link-input"
                          type="url"
                          value={socialLinks[key] || ''}
                          onChange={e => setSocialLinks(prev => ({ ...prev, [key]: e.target.value }))}
                          placeholder={placeholder}
                        />
                        {socialLinks[key] && (
                          <button
                            type="button"
                            className="social-link-clear"
                            onClick={() => setSocialLinks(prev => ({ ...prev, [key]: '' }))}
                            aria-label="Clear"
                          >×</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="settings-footer">
                  <button
                    type="button"
                    className="btn btn--solid"
                    onClick={handleSaveSocialLinks}
                    disabled={socialSaving}
                    style={{ fontSize: 12, padding: '9px 22px' }}
                  >
                    {socialSaving ? 'Saving…' : 'Save'}
                  </button>
                  {socialSaveMsg && <span className="settings-footer__feedback">{socialSaveMsg}</span>}
                </div>
              </div>
            </div>
            </>)}

            {settingsTab === 'sizing' && plan === 'business' && (() => {
              const anyFilled = hasFilledGuide(brandSizeGuide) || hasFilledGuide(brandPantsGuide) || hasFilledGuide(brandShoeGuide)
              const isReadOnly = !sizeGuideEditing && anyFilled
              return (<>
            <div className="portal__section-title" id="size-guide">Size Guide</div>

            <div className="settings-card">
              <div className="settings-card__head">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div className="settings-card__kicker">Default Measurements</div>
                    <div className="settings-card__hint">
                      Applied to products set to "Brand default". Apparel covers tops, dresses, outerwear and knitwear; Bottoms covers trousers, shorts and denim; Shoes apply to all shoe products.
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    {isReadOnly && (
                      <div className="pp-unit-toggle">
                        <button className={`pp-unit-btn${settingsGuideUnit === 'cm' ? ' is-active' : ''}`} onClick={() => { setSettingsGuideUnit('cm'); storageSet(STORAGE_KEYS.unit(user?.id), 'metric') }}>cm</button>
                        <button className={`pp-unit-btn${settingsGuideUnit === 'in' ? ' is-active' : ''}`} onClick={() => { setSettingsGuideUnit('in'); storageSet(STORAGE_KEYS.unit(user?.id), 'imperial') }}>in</button>
                      </div>
                    )}
                    {!sizeGuideEditing && anyFilled && (
                      <button
                        type="button"
                        className="btn btn--outline"
                        style={{ fontSize: 12, padding: '6px 16px', marginTop: 2 }}
                        onClick={() => {
                          brandGuideSnapshotRef.current = { apparel: brandSizeGuide, pants: brandPantsGuide, shoes: brandShoeGuide }
                          setSizeGuideEditing(true)
                        }}
                      >Edit</button>
                    )}
                  </div>
                </div>
              </div>
              <div className="settings-card__body--padded">
                {(() => {
                  const toIn = isReadOnly && settingsGuideUnit === 'in'
                  const dApparel = convertGuide(brandSizeGuide, toIn)
                  const dPants = convertGuide(brandPantsGuide, toIn)
                  const dShoes = brandShoeGuide
                  const u = isReadOnly ? settingsGuideUnit : 'cm'
                  return (<>
                {isReadOnly ? (() => {
                  const bothFilled = hasFilledGuide(brandSizeGuide) && hasFilledGuide(brandPantsGuide)
                  const anyFilled = bothFilled || hasFilledGuide(brandSizeGuide) || hasFilledGuide(brandPantsGuide) || hasFilledGuide(brandShoeGuide)
                  if (!anyFilled) return null
                  return (<>
                    {(hasFilledGuide(brandSizeGuide) || hasFilledGuide(brandPantsGuide)) && (
                      <div className={bothFilled ? 'brand-guide__grid-row' : ''} style={!bothFilled ? { marginBottom: 20 } : {}}>
                        {hasFilledGuide(brandSizeGuide) && (
                          <div className="brand-guide__section">
                            <div className="brand-guide__section-title">Apparel</div>
                            <div className="brand-guide__table-wrap">
                              <SizeGuideEditor guide={dApparel} readOnly syncOnLoad category="Outerwear" unit={u} />
                            </div>
                          </div>
                        )}
                        {hasFilledGuide(brandPantsGuide) && (
                          <div className="brand-guide__section">
                            <div className="brand-guide__section-title">Bottoms</div>
                            <div className="brand-guide__table-wrap">
                              <SizeGuideEditor guide={dPants} readOnly syncOnLoad category="Denim" unit={u} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    {hasFilledGuide(brandShoeGuide) && (
                      <div className="brand-guide__section" style={{ marginTop: (hasFilledGuide(brandSizeGuide) || hasFilledGuide(brandPantsGuide)) ? 20 : 0 }}>
                        <div className="brand-guide__section-title">Shoes</div>
                        <div className="brand-guide__table-wrap">
                          <SizeGuideEditor guide={dShoes} readOnly syncOnLoad category="Shoes" unit={u} />
                        </div>
                      </div>
                    )}
                  </>)
                })() : (<>
                  <p className="sge-intro">Enter the body measurement each size is cut for, in centimetres. Fit scores compare these with each shopper's body. Leave a row blank to hide it.</p>
                  <div className="sge-title">Apparel<small>Tops, dresses, outerwear and knitwear</small></div>
                  <SizeGuideEditor
                    guide={brandSizeGuide}
                    onChange={v => { setBrandSizeError(null); setBrandSizeGuide(v); if (!sizeGuideEditing) { brandGuideSnapshotRef.current = { apparel: brandSizeGuide, pants: brandPantsGuide, shoes: brandShoeGuide }; setSizeGuideEditing(true) } }}
                    syncOnLoad category="Outerwear" unit="cm"
                  />
                  <div className="sge-title">Bottoms<small>Trousers, shorts and denim</small></div>
                  <SizeGuideEditor
                    guide={brandPantsGuide}
                    onChange={v => { setBrandSizeError(null); setBrandPantsGuide(v); if (!sizeGuideEditing) { brandGuideSnapshotRef.current = { apparel: brandSizeGuide, pants: brandPantsGuide, shoes: brandShoeGuide }; setSizeGuideEditing(true) } }}
                    syncOnLoad category="Denim" unit="cm"
                  />
                  <div className="sge-title">Shoes (Optional)<small>Only needed if you sell shoes</small></div>
                  <SizeGuideEditor
                    guide={brandShoeGuide}
                    onChange={v => { setBrandSizeError(null); setBrandShoeGuide(v); if (!sizeGuideEditing) { brandGuideSnapshotRef.current = { apparel: brandSizeGuide, pants: brandPantsGuide, shoes: brandShoeGuide }; setSizeGuideEditing(true) } }}
                    syncOnLoad category="Shoes" unit="cm"
                  />
                </>)}
                  </>)
                })()}
                {brandSizeError && (
                  <p style={{ fontSize: 12, color: 'var(--error, #c0392b)', fontFamily: 'var(--mono)', margin: '8px 0 0', lineHeight: 1.5 }}>
                    {brandSizeError}
                  </p>
                )}
                {(sizeGuideEditing || !anyFilled) && (
                  <div className="settings-footer settings-footer--sticky">
                    <button
                      type="button"
                      className="btn btn--solid"
                      onClick={handleSaveBrandSettings}
                      disabled={brandSaving}
                      style={{ fontSize: 12, padding: '9px 22px' }}
                    >
                      {brandSaving ? 'Saving…' : 'Save'}
                    </button>
                    {sizeGuideEditing && (
                      <button
                        type="button"
                        className="btn btn--outline"
                        style={{ fontSize: 12, padding: '9px 22px' }}
                        onClick={() => {
                          if (brandGuideSnapshotRef.current) {
                            setBrandSizeGuide(brandGuideSnapshotRef.current.apparel)
                            setBrandPantsGuide(brandGuideSnapshotRef.current.pants)
                            setBrandShoeGuide(brandGuideSnapshotRef.current.shoes)
                          }
                          setSizeGuideEditing(false)
                        }}
                      >Cancel</button>
                    )}
                    {brandSaveMsg && <span className="settings-footer__feedback">{brandSaveMsg}</span>}
                  </div>
                )}
                {!sizeGuideEditing && brandSaveMsg && (
                  <div className="settings-footer">
                    <span className="settings-footer__feedback">{brandSaveMsg}</span>
                  </div>
                )}
              </div>
            </div>
              </>)
            })()}

            {settingsTab === 'store' && (<>
            <div className="portal__section-title" style={{ marginTop: 0 }}>Delivery</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Delivery Fee</div>
                <div className="settings-card__hint">Charged once per order from your store, regardless of item count.</div>
              </div>
              <div className="settings-card__body--padded">
                <div className="biz-form__field" style={{ maxWidth: 180 }}>
                  <label className="biz-form__label">Fee (S$)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--ink-2)' }}>S$</span>
                    <input
                      className="biz-form__input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={deliveryFee}
                      onChange={e => setDeliveryFee(e.target.value)}
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
                <div className="settings-footer">
                  <button type="button" className="btn btn--solid" onClick={handleSaveDelivery} disabled={deliverySaving} style={{ fontSize: 12, padding: '9px 22px' }}>
                    {deliverySaving ? 'Saving…' : 'Save'}
                  </button>
                  {deliverySaveMsg && <span className="settings-footer__feedback">{deliverySaveMsg}</span>}
                </div>
              </div>
            </div>

            <div className="portal__section-title" style={{ marginTop: 40 }}>Inventory Alerts</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Low-stock threshold</div>
                <div className="settings-card__hint">You'll receive an in-app notification when a size drops to or below this quantity. Set to 0 to disable alerts.</div>
              </div>
              <div className="settings-card__body--padded">
                <div className="biz-form__field" style={{ maxWidth: 140 }}>
                  <label className="biz-form__label">Units Remaining</label>
                  <input
                    className="biz-form__input"
                    type="number"
                    min="0"
                    max="99"
                    step="1"
                    value={lowStockThreshold}
                    onChange={e => setLowStockThreshold(e.target.value)}
                    style={{ flex: 1 }}
                  />
                </div>
                <div className="settings-footer">
                  <button type="button" className="btn btn--solid" onClick={handleSaveLowStockThreshold} disabled={lowStockSaving} style={{ fontSize: 12, padding: '9px 22px' }}>
                    {lowStockSaving ? 'Saving…' : 'Save'}
                  </button>
                  {lowStockSaveMsg && <span className="settings-footer__feedback">{lowStockSaveMsg}</span>}
                </div>
              </div>
            </div>

            <div className="portal__section-title" style={{ marginTop: 40 }}>Revenue Goal</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Monthly Target</div>
                <div className="settings-card__hint">Set a revenue target. A progress bar appears on your overview dashboard.</div>
              </div>
              <div className="settings-card__body--padded">
                <div className="biz-form__field" style={{ maxWidth: 200 }}>
                  <label className="biz-form__label">Target (S$)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--ink-2)' }}>S$</span>
                    <input
                      className="biz-form__input"
                      type="number" min="0" step="100"
                      value={revenueGoal}
                      onChange={e => setRevenueGoal(e.target.value)}
                      placeholder="e.g. 5000"
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
                <div className="settings-footer">
                  <button type="button" className="btn btn--solid" onClick={() => handleSaveRevenueGoal(revenueGoal)} style={{ fontSize: 12, padding: '9px 22px' }}>
                    Save
                  </button>
                  {revenueGoal && (
                    <button type="button" className="btn btn--ghost" onClick={() => handleSaveRevenueGoal('')} style={{ fontSize: 12, padding: '9px 22px' }}>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Discount codes section */}
            <div className="portal__section-title" style={{ marginTop: 40 }}>Discount Codes</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Promo & discount codes</div>
                <div className="settings-card__hint">Create codes buyers can enter at checkout for a discount.</div>
              </div>
              <div className="settings-card__body--padded">
                {dcError && <div style={{ marginBottom: 12, padding: '8px 12px', background: '#fdf0f0', border: '1px solid #e8b4b4', fontFamily: 'var(--mono)', fontSize: 11, color: '#b83232' }}>{dcError}</div>}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10, marginBottom: 12 }}>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Code</label>
                    <input className="biz-form__input" value={dcForm.code} onChange={e => setDcForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="SUMMER20" style={{ textTransform: 'uppercase', fontFamily: 'var(--mono)' }} />
                  </div>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Type</label>
                    <select className="biz-form__input" aria-label="Discount type" value={dcForm.discount_type} onChange={e => setDcForm(f => ({ ...f, discount_type: e.target.value }))}>
                      <option value="percent">Percent (%)</option>
                      <option value="fixed">Fixed (S$)</option>
                    </select>
                  </div>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Value</label>
                    <input className="biz-form__input" type="number" min="0" value={dcForm.discount_value} onChange={e => setDcForm(f => ({ ...f, discount_value: e.target.value }))} placeholder={dcForm.discount_type === 'percent' ? '20' : '10'} />
                  </div>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Max Uses</label>
                    <input className="biz-form__input" type="number" min="1" value={dcForm.max_uses} onChange={e => setDcForm(f => ({ ...f, max_uses: e.target.value }))} placeholder="Unlimited" />
                  </div>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Expires</label>
                    <input className="biz-form__input" type="date" value={dcForm.expires_at} onChange={e => setDcForm(f => ({ ...f, expires_at: e.target.value }))} />
                  </div>
                </div>
                <button type="button" className="btn btn--solid" onClick={handleCreateCode} disabled={dcSaving || !dcForm.code.trim() || !dcForm.discount_value} style={{ fontSize: 12, padding: '8px 20px' }}>
                  {dcSaving ? 'Creating…' : '+ Create code'}
                </button>

                {discountCodes.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <div className="biz-form__label">Active Codes</div>
                      <button className="btn btn--ghost" style={{ fontSize: 11, padding: '5px 14px' }} onClick={exportDiscountCodesCSV}>Export CSV</button>
                    </div>
                    <div className="biz-table-wrap">
                      <table className="biz-table" style={{ fontSize: 12 }}>
                        <thead><tr><th>Code</th><th>Scope</th><th>Discount</th><th>Used</th><th>Limit</th><th>Revenue</th><th>Expires</th><th></th></tr></thead>
                        <tbody>
                          {dcLoading ? (
                            <tr><td colSpan={8} style={{ textAlign: 'center', padding: '16px 0', color: 'var(--ink-3)' }}>Loading…</td></tr>
                          ) : discountCodes.slice((dcPage - 1) * DC_PAGE_SIZE, dcPage * DC_PAGE_SIZE).map(dc => {
                            const dcOrders = rawOrders.filter(o => o.discount_code?.toUpperCase() === dc.code?.toUpperCase() && o.status !== 'cancelled')
                            const dcRevenue = dcOrders.reduce((s, o) => s + parseFloat(o.total_price || 0), 0)
                            return (
                              <tr key={dc.id} style={{ opacity: dc.active ? 1 : 0.45 }}>
                                <td style={{ fontFamily: 'var(--mono)', fontWeight: 600 }}>{dc.code}</td>
                                <td><span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: dc.scope === 'global' ? '#1a5c9e' : '#7a4a1a' }}>{dc.scope || 'business'}</span></td>
                                <td style={{ fontFamily: 'var(--mono)' }}>{dc.discount_type === 'percent' ? `${dc.discount_value}%` : `S$${dc.discount_value}`}</td>
                                <td style={{ fontFamily: 'var(--mono)' }}>{dc.used_count || 0}</td>
                                <td style={{ fontFamily: 'var(--mono)' }}>{dc.max_uses ?? '∞'}</td>
                                <td style={{ fontFamily: 'var(--mono)', color: dcRevenue > 0 ? 'var(--ink)' : 'var(--ink-3)' }}>{dcRevenue > 0 ? `S$${dcRevenue.toFixed(2)}` : '–'}</td>
                                <td style={{ fontFamily: 'var(--mono)' }}>{dc.expires_at ? new Date(dc.expires_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: '2-digit' }) : '–'}</td>
                                <td><button onClick={() => handleDeleteCode(dc.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 16, padding: '0 4px' }} aria-label="Delete Code">×</button></td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                    {Math.ceil(discountCodes.length / DC_PAGE_SIZE) > 1 && (
                      <div className="pagination" style={{ marginTop: 16 }}>
                        <button className="pagination__btn" onClick={() => setDcPage(p => Math.max(1, p - 1))} disabled={dcPage === 1}>Previous</button>
                        <span className="pagination__info">{dcPage} / {Math.ceil(discountCodes.length / DC_PAGE_SIZE)}</span>
                        <button className="pagination__btn" onClick={() => setDcPage(p => Math.min(Math.ceil(discountCodes.length / DC_PAGE_SIZE), p + 1))} disabled={dcPage === Math.ceil(discountCodes.length / DC_PAGE_SIZE)}>Next</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            </>)}
          </div>
        )}

        {/* ── Orders ── */}
        {view === 'orders' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">주문 관리</div>
                <div className="portal__content-title">Orders</div>
                <div className="portal__content-sub">Track and manage orders for your products</div>
              </div>
              {ordersSubview === 'orders' && rawOrders.length > 0 && (
                <button className="btn btn--ghost" style={{ fontSize: 11, padding: '7px 16px' }} onClick={exportOrdersCSV}>
                  Export CSV
                </button>
              )}
            </div>

            {/* Sub-tabs */}
            <div className="biz-orders-tabs">
              <button
                className={'biz-orders-tab' + (ordersSubview === 'orders' ? ' is-active' : '')}
                onClick={() => setOrdersSubview('orders')}
              >Orders</button>
              <button
                className={'biz-orders-tab' + (ordersSubview === 'returns' ? ' is-active' : '')}
                onClick={() => setOrdersSubview('returns')}
              >
                Returns
                {returnRequests.filter(r => r.status === 'pending').length > 0 && (
                  <span className="biz-orders-tab__badge">{returnRequests.filter(r => r.status === 'pending').length}</span>
                )}
              </button>
            </div>

            {ordersSubview === 'orders' && <OrdersView plan={plan} userId={user?.id} />}

            {ordersSubview === 'returns' && (
              <div className="biz-returns">
                {returnRequests.length > 0 && !returnsLoading && (
                  <div style={{ marginBottom: 16 }}>
                    <input
                      className="om-search-input"
                      type="search"
                      placeholder="Search by order ref or reason…"
                      value={returnsSearch}
                      onChange={e => { setReturnsSearch(e.target.value); setReturnsPage(1) }}
                      style={{ width: '100%', maxWidth: 360 }}
                    />
                  </div>
                )}
                {returnsLoading ? (
                  <div style={{ padding: '32px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>Loading…</div>
                ) : returnRequests.length === 0 ? (
                  <div className="biz-returns__empty">
                    <div className="biz-returns__empty-title">No Return Requests</div>
                    <div className="biz-returns__empty-sub">When buyers request returns, they will appear here for your review.</div>
                  </div>
                ) : (
                  (() => {
                    const filteredReturns = returnRequests.filter(rr => {
                      if (!returnsSearch.trim()) return true
                      const q = returnsSearch.toLowerCase()
                      return (
                        rr.group_id?.slice(-8).toLowerCase().includes(q) ||
                        rr.reason_text?.toLowerCase().includes(q) ||
                        rr.reason_type?.toLowerCase().includes(q) ||
                        rr.orders?.some(o => o.product_name?.toLowerCase().includes(q))
                      )
                    })
                    const returnsPageCount = Math.ceil(filteredReturns.length / RETURNS_PAGE_SIZE)
                    const pagedReturns = filteredReturns.slice((returnsPage - 1) * RETURNS_PAGE_SIZE, returnsPage * RETURNS_PAGE_SIZE)
                    return (<>
                    {pagedReturns.map(rr => {
                    const REASON_LABELS = { wrong_size: 'Wrong size', defective: 'Defective / damaged', changed_mind: 'Changed mind', not_as_described: 'Not as described', other: 'Other' }
                    const STATUS_COLORS = { pending: 'var(--accent-text)', approved: 'var(--ink)', rejected: '#A23A2A' }
                    const ref = rr.group_id?.slice(-8).toUpperCase() || '–'
                    return (
                      <div key={rr.id} className="biz-return-card">
                        <div className="biz-return-card__hd">
                          <div className="biz-return-card__ref">#{ref}</div>
                          <span className="biz-return-card__status" style={{ color: STATUS_COLORS[rr.status] || '#999' }}>{rr.status}</span>
                          <div className="biz-return-card__date">
                            {new Date(rr.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                        </div>

                        {rr.orders?.length > 0 && (
                          <div className="biz-return-card__items">
                            {rr.orders.map((o, i) => (
                              <div key={i} className="biz-return-card__item">
                                {o.product_image_url && <img src={o.product_image_url} alt="" className="biz-return-card__item-img" />}
                                <div>
                                  <div className="biz-return-card__item-name">{o.product_name}</div>
                                  {o.size && <div className="biz-return-card__item-size">Size {o.size}</div>}
                                </div>
                              </div>
                            ))}
                            {rr.orders[0]?.buyer_email && (
                              <div className="biz-return-card__buyer">{rr.orders[0].buyer_email}</div>
                            )}
                          </div>
                        )}

                        <div className="biz-return-card__reason-row">
                          <span className="biz-return-card__reason-chip">{REASON_LABELS[rr.reason_type] || rr.reason_type}</span>
                        </div>
                        <p className="biz-return-card__text">{rr.reason_text}</p>

                        {rr.image_urls?.length > 0 && (
                          <div className="biz-return-card__imgs">
                            {rr.image_urls.map((url, i) => (
                              <a key={i} href={url} target="_blank" rel="noreferrer" className="biz-return-card__img-wrap">
                                <img src={url} alt={`Return photo ${i + 1}`} className="biz-return-card__img" />
                              </a>
                            ))}
                          </div>
                        )}

                        {rr.status === 'pending' && (
                          <div className="biz-return-card__resolve">
                            <div className="biz-return-card__templates">
                              {[
                                { label: 'Approve and Ship Back', text: 'Your return is approved. Please ship the item(s) back within 7 days using tracked postage and we\'ll process your refund on receipt.' },
                                { label: 'Offer Exchange', text: 'Happy to offer an exchange! Please ship the original back and we\'ll send your replacement within 3–5 business days of receiving it.' },
                                { label: 'Decline', text: 'Unfortunately this item falls outside our returns policy. Please review our policy for future reference. We apologise for any inconvenience.' },
                              ].map(t => (
                                <button
                                  key={t.label}
                                  type="button"
                                  className="biz-return-card__template-btn"
                                  onClick={() => setResolveResponse(prev => ({ ...prev, [rr.id]: t.text }))}
                                >{t.label}</button>
                              ))}
                            </div>
                            <textarea
                              className="biz-return-card__response"
                              placeholder="Optional message to buyer (shown in email)…"
                              value={resolveResponse[rr.id] || ''}
                              onChange={e => setResolveResponse(prev => ({ ...prev, [rr.id]: e.target.value }))}
                              maxLength={300}
                              rows={2}
                            />
                            <div className="biz-return-card__actions">
                              <button
                                className="biz-return-card__btn biz-return-card__btn--approve"
                                onClick={() => handleResolveReturn(rr.id, 'approved')}
                                disabled={resolving === rr.id}
                              >{resolving === rr.id ? '…' : 'Approve'}</button>
                              <button
                                className="biz-return-card__btn biz-return-card__btn--reject"
                                onClick={() => handleResolveReturn(rr.id, 'rejected')}
                                disabled={resolving === rr.id}
                              >{resolving === rr.id ? '…' : 'Decline'}</button>
                            </div>
                          </div>
                        )}

                        {rr.status !== 'pending' && rr.business_response && (
                          <div className="biz-return-card__response-done">
                            <span className="biz-return-card__response-lbl">Your response:</span> {rr.business_response}
                          </div>
                        )}
                      </div>
                    )
                  })}
                  {returnsPageCount > 1 && (
                    <div className="pagination" style={{ marginTop: 24 }}>
                      <button className="pagination__btn" onClick={() => setReturnsPage(p => Math.max(1, p - 1))} disabled={returnsPage === 1}>Previous</button>
                      <span className="pagination__info">{returnsPage} / {returnsPageCount}</span>
                      <button className="pagination__btn" onClick={() => setReturnsPage(p => Math.min(returnsPageCount, p + 1))} disabled={returnsPage === returnsPageCount}>Next</button>
                    </div>
                  )}
                  </>)
                  })()
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Products ── */}
        {view === 'products' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-ko" lang="ko">상품 관리</div>
                <div className="portal__content-title">Products</div>
                <div className="portal__content-sub">
                  {products.length} listing{products.length !== 1 ? 's' : ''}, {products.filter(p => isProductLive(p)).length} live
                </div>
              </div>
              {mode === null && (
                <button className="btn btn--solid" onClick={() => setMode('add')}>Add Product</button>
              )}
            </div>

            {mode === 'add' && (
              <div className="biz-section" ref={formRef}>
                {saveResult ? (
                  <div className="bp-save-result">
                    <div className={`bp-save-result__icon bp-save-result__icon--${saveResult.published ? 'live' : 'draft'}`}>
                      {saveResult.published ? (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M12 8v4m0 4v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5"/>
                        </svg>
                      )}
                    </div>
                    <p className="bp-save-result__status">{saveResult.published ? 'Your Product Is Live' : 'Saved as draft'}</p>
                    <p className="bp-save-result__sub">
                      {saveResult.published
                        ? <>&ldquo;{saveResult.name}&rdquo; is now visible in the catalog.</>
                        : saveResult.readyButUnpublished
                          ? <>Looks like you&apos;re ready to publish! Enable the <strong>Published</strong> toggle on the Publishing tab to go live.</>
                          : <>&ldquo;{saveResult.name}&rdquo; won&apos;t appear in the catalog until the following are fixed:</>
                      }
                    </p>
                    {!saveResult.published && !saveResult.readyButUnpublished && saveResult.reasons.length > 0 && (
                      <ul className="bp-save-result__reasons">
                        {saveResult.reasons.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    )}
                    <div className="bp-save-result__actions">
                      <button type="button" className="pf__actions-cancel" onClick={() => setMode({ edit: saveResult.freshProduct })}>Keep Editing</button>
                      <button type="button" className="pf__actions-save" onClick={() => { setMode(null); setSaveResult(null) }}>Done</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="biz-section__title">Add New Product</div>
                    <ProductForm onSave={handleSave} onCancel={() => { setMode(null); setSaveResult(null) }} saving={saving} brandName={displayName} isBusiness={plan === 'business'} brandRawGuide={brandRawGuide} businesses={businesses} onEditBrandGuide={() => { brandGuideSnapshotRef.current = { apparel: brandSizeGuide, pants: brandPantsGuide, shoes: brandShoeGuide }; setBrandGuideModalOpen(true) }} />
                  </>
                )}
              </div>
            )}

            {mode?.edit && (
              <div className="biz-section" ref={formRef}>
                {saveResult ? (
                  <div className="bp-save-result">
                    <div className={`bp-save-result__icon bp-save-result__icon--${saveResult.published ? 'live' : 'draft'}`}>
                      {saveResult.published ? (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      ) : (
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M12 8v4m0 4v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5"/>
                        </svg>
                      )}
                    </div>
                    <p className="bp-save-result__status">{saveResult.published ? 'Your Product Is Live' : 'Saved as draft'}</p>
                    <p className="bp-save-result__sub">
                      {saveResult.published
                        ? <>&ldquo;{saveResult.name}&rdquo; is now visible in the catalog.</>
                        : saveResult.readyButUnpublished
                          ? <>Looks like you&apos;re ready to publish! Enable the <strong>Published</strong> toggle on the Publishing tab to go live.</>
                          : <>&ldquo;{saveResult.name}&rdquo; won&apos;t appear in the catalog until the following are fixed:</>
                      }
                    </p>
                    {!saveResult.published && !saveResult.readyButUnpublished && saveResult.reasons.length > 0 && (
                      <ul className="bp-save-result__reasons">
                        {saveResult.reasons.map((r, i) => <li key={i}>{r}</li>)}
                      </ul>
                    )}
                    <div className="bp-save-result__actions">
                      <button type="button" className="pf__actions-cancel" onClick={() => setMode({ edit: saveResult.freshProduct })}>Keep Editing</button>
                      <button type="button" className="pf__actions-save" onClick={() => { setMode(null); setSaveResult(null) }}>Done</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="biz-section__title">Editing: {mode.edit.name}</div>
                    <ProductForm key={mode.edit.id} initial={mode.edit} onSave={handleSave} onCancel={() => { setMode(null); setSaveResult(null) }} onDelete={() => handleDelete(mode.edit.id)} saving={saving} brandName={displayName} isBusiness={plan === 'business'} brandRawGuide={mode.edit?.owner_id ? editBrandGuide : brandRawGuide} businesses={businesses} onEditBrandGuide={() => { brandGuideSnapshotRef.current = { apparel: brandSizeGuide, pants: brandPantsGuide, shoes: brandShoeGuide }; setBrandGuideModalOpen(true) }} />
                  </>
                )}
              </div>
            )}

            <div className="biz-section">
              {mode === null && (
                <div className="prod-toolbar">
                  <div className="prod-toolbar__row1">
                    <input
                      className="catalog-page__search prod-toolbar__search"
                      type="search"
                      placeholder="Search by name, brand, category…"
                      value={search}
                      onChange={e => { setSearch(e.target.value); setPage(1) }}
                    />
                    <select
                      className="prod-sort-select"
                      aria-label="Sort products"
                      value={prodSort}
                      onChange={e => { setProdSort(e.target.value); setPage(1) }}
                    >
                      <option value="featured">Featured First</option>
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="name">Name A–Z</option>
                      <option value="price-hi">Price: Low to High</option>
                      <option value="price-lo">Price: High to Low</option>
                      <option value="views">Most Views</option>
                      <option value="saves">Most Saves</option>
                      <option value="revenue">Most Revenue</option>
                    </select>
                    <button
                      className="btn btn--ghost"
                      style={{ fontSize: 12, padding: '5px 12px', whiteSpace: 'nowrap' }}
                      onClick={exportProductsCSV}
                      disabled={!filtered.length}
                      title="Export current view to CSV"
                    >Export CSV</button>
                    <div className="prod-viewtoggle" role="group" aria-label="Layout">
                      <button type="button" className={prodView === 'table' ? 'is-on' : ''} aria-pressed={prodView === 'table'} onClick={() => changeProdView('table')}>Table</button>
                      <button type="button" className={prodView === 'cards' ? 'is-on' : ''} aria-pressed={prodView === 'cards'} onClick={() => changeProdView('cards')}>Cards</button>
                    </div>
                  </div>
                  <div className="prod-toolbar__row2">
                    <div className="prod-toolbar__filters">
                      {[
                        { key: 'all',      label: `All ${products.length}` },
                        { key: 'live',     label: `Live ${products.filter(p => isProductLive(p)).length}` },
                        { key: 'draft',    label: `Draft ${products.filter(p => !isProductLive(p)).length}` },
                        { key: 'featured', label: `Featured ${products.filter(p => p.featured).length}` },
                      ].map(f => (
                        <button
                          key={f.key}
                          className={'prod-filter-chip' + (prodFilter === f.key ? ' is-active' : '')}
                          onClick={() => { setProdFilter(f.key); setPage(1) }}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    {prodCategories.length > 2 && (
                      <div className="prod-toolbar__filters prod-toolbar__cats">
                        {prodCategories.map(c => (
                          <button
                            key={c}
                            className={'prod-filter-chip' + (prodCategory === c ? ' is-active' : '')}
                            onClick={() => { setProdCategory(c); setPage(1) }}
                          >
                            {c === 'all' ? 'All Categories' : c}
                          </button>
                        ))}
                      </div>
                    )}
                    {paginated.length > 0 && (
                      <label className="prod-toolbar__select-all">
                        <input
                          type="checkbox"
                          checked={paginated.every(p => bulkSelected.has(p.id))}
                          onChange={e => setBulkSelected(prev => {
                            const next = new Set(prev)
                            paginated.forEach(p => e.target.checked ? next.add(p.id) : next.delete(p.id))
                            return next
                          })}
                        />
                        Select All
                      </label>
                    )}
                  </div>
                </div>
              )}

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
                  Loading products…
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState
                  title={products.length ? 'No Matching Products' : 'No Products Yet'}
                  body={products.length ? 'Try another filter or clear the search.' : 'Add your first piece. It goes live once it has colours and a size chart.'}
                  action={!products.length ? <button className="ui-btn ui-btn--primary ui-btn--sm" onClick={() => setMode('add')}>Add Product</button> : null} />
              ) : prodView === 'table' ? (
                <div className="ptable-wrap">
                  <table className="ptable">
                    <thead>
                      <tr>
                        <th className="ptable__sel"><span className="sr-only">Select</span></th>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Stock by Size</th>
                        <th>Status</th>
                        <th className="ptable__num">Views</th>
                        <th className="ptable__num">Orders</th>
                        <th className="ptable__act"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map(p => {
                        const oc = orderCounts[p.id]
                        const live = isProductLive(p)
                        const stock = {}
                        for (const v of (p.variants?.length ? p.variants : [{ size_stock: p.size_stock }])) {
                          for (const [sz, q] of Object.entries(v.size_stock || {})) stock[sz] = (stock[sz] || 0) + (Number(q) || 0)
                        }
                        const sizes = (p.sizes?.length ? p.sizes : Object.keys(stock)).filter(sz => sz in stock)
                        return (
                          <tr key={p.id} className={mode?.edit?.id === p.id ? 'is-editing' : ''}>
                            <td className="ptable__sel">
                              <input type="checkbox" aria-label={`Select ${p.name}`} checked={bulkSelected.has(p.id)}
                                onChange={e => setBulkSelected(prev => { const next = new Set(prev); e.target.checked ? next.add(p.id) : next.delete(p.id); return next })} />
                            </td>
                            <td>
                              <button type="button" className="ptable__prod" onClick={() => bizNavigate(`/product/${p.id}`)}>
                                <span className="ptable__thumb">
                                  {p.garment_image_url ? <img src={p.garment_image_url} alt="" loading="lazy" /> : <span lang="ko">{p.han || p.category?.[0]}</span>}
                                </span>
                                <span className="ptable__name">
                                  <span>{p.name}</span>
                                  <small>{p.category}{p.featured && <StatusBadge status="featured" className="ptable__feat">Featured</StatusBadge>}</small>
                                </span>
                              </button>
                            </td>
                            <td className="ptable__price">{p.sale_price ? <><s>S${p.price}</s> S${p.sale_price}</> : `S$${p.price}`}</td>
                            <td>
                              <span className="ptable__stock">
                                {sizes.length ? sizes.map(sz => (
                                  <span key={sz} className={'ptable__sz' + (stock[sz] === 0 ? ' is-out' : stock[sz] <= 3 ? ' is-low' : '')} title={`${sz}: ${stock[sz]} left`}>{sz} <b>{stock[sz]}</b></span>
                                )) : <span className="ptable__muted">Not set</span>}
                              </span>
                            </td>
                            <td>
                              <button type="button" className="ptable__status" onClick={() => handleTogglePublished(p)}
                                title={live ? 'Unpublish' : !hasColours(p) ? 'Add colour variations before publishing' : !hasSizeChart(p, brandRawGuide) ? 'Add a size chart before publishing' : 'Publish'}>
                                <StatusBadge status={live ? 'live' : 'draft'}>{live ? 'Live' : 'Draft'}</StatusBadge>
                              </button>
                            </td>
                            <td className="ptable__num">{(p.view_count || 0).toLocaleString()}</td>
                            <td className="ptable__num">{oc?.orders || 0}</td>
                            <td className="ptable__act">
                              <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => { setMode({ edit: p }); setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50) }}>Edit</button>
                              <details className="ptable__more">
                                <summary aria-label={`More actions for ${p.name}`}>More</summary>
                                <div className="ptable__menu">
                                  <a href={`/product/${p.id}`} target="_blank" rel="noreferrer">View Listing</a>
                                  <button type="button" onClick={() => handleDuplicate(p)}>Clone as Draft</button>
                                  <button type="button" className="is-danger" onClick={() => handleDelete(p.id)}>{deleting === p.id ? 'Confirm Delete' : 'Delete'}</button>
                                </div>
                              </details>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="prod-grid">
                  {paginated.map(p => {
                    const oc = orderCounts[p.id]
                    const prodIsLive = isProductLive(p)
                    const stockAlert = getStockAlert(p)
                    return (
                      <div key={p.id} className={'prod-card' + (mode?.edit?.id === p.id ? ' is-editing' : '')}>
                        <div className="prod-card__image" style={{ cursor: 'pointer' }} onClick={() => bizNavigate(`/product/${p.id}`)}>
                          {p.garment_image_url
                            ? <img src={p.garment_image_url} alt={p.name} />
                            : <div className="prod-card__image-empty" style={{ background: TONE_MAP[p.category] || '#3a3530' }}><GarmentSilhouette type={p.category} /></div>
                          }
                          <div className="prod-card__select" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${p.name}`}
                              checked={bulkSelected.has(p.id)}
                              onChange={e => setBulkSelected(prev => {
                                const next = new Set(prev)
                                e.target.checked ? next.add(p.id) : next.delete(p.id)
                                return next
                              })}
                            />
                          </div>
                          <button
                            className={'prod-card__live-chip' + (prodIsLive ? ' is-live' : '')}
                            onClick={e => { e.stopPropagation(); handleTogglePublished(p) }}
                            title={prodIsLive ? 'Click to unpublish' : !hasColours(p) ? 'Add colour variations before publishing' : !hasSizeChart(p, brandRawGuide) ? 'Add a size chart before publishing' : 'Click to publish'}
                          >
                            {prodIsLive ? 'Live' : 'Draft'}
                          </button>
                          {(plan === 'admin' || plan === 'master') && (
                            <button
                              className={'prod-card__feature-chip' + (p.featured ? ' is-featured' : '') + (!prodIsLive && !p.featured ? ' is-disabled' : '')}
                              onClick={e => { e.stopPropagation(); handleToggleFeatured(p) }}
                              title={p.featured ? 'Click to unfeature' : (prodIsLive ? 'Click to feature on homepage' : 'Publish product before featuring')}
                            >
                              {p.featured ? '★' : '☆'}
                            </button>
                          )}
                        </div>

                        <div className="prod-card__body" style={{ cursor: 'pointer' }} onClick={() => bizNavigate(`/product/${p.id}`)}>
                          <div className="prod-card__brand">{p.brand}{p.category ? `, ${p.category}` : ''}</div>
                          <div className="prod-card__name">{p.name}</div>
                          <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 2 }}>
                            {isAdmin(plan) && (
                              <span>{businesses.find(b => b.user_id === p.owner_id)?.display_name || (p.owner_id ? 'Unknown brand' : 'No owner')}{p.created_at ? ', ' : ''}</span>
                            )}
                            {p.created_at && `Added ${new Date(p.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}`}
                          </div>
                          <div className="prod-card__price-row">
                            {(() => { const onSale = p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date()); return onSale ? (
                              <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                                <span className="prod-card__price" style={{ color: '#A23A2A' }}>S${p.sale_price}</span>
                                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', textDecoration: 'line-through' }}>S${p.price}</span>
                              </div>
                            ) : <span className="prod-card__price">S${p.price}</span> })()}
                            <div className="prod-card__badges">
                              {p.is_new && (() => {
                                const createdAt = p.created_at ? new Date(p.created_at) : null
                                const daysLeft = createdAt ? Math.ceil((createdAt.getTime() + newBadgeDays * 86400000 - Date.now()) / 86400000) : null
                                return (
                                  <span className="prod-card__new-badge" title={daysLeft !== null ? `New badge expires in ${Math.max(0, daysLeft)} day${daysLeft !== 1 ? 's' : ''}` : ''}>
                                    New{daysLeft !== null && daysLeft <= 7 && daysLeft >= 0 ? ` ${daysLeft}d left` : ''}
                                  </span>
                                )
                              })()}
                              {p.featured && <span className="prod-card__featured-badge">Featured</span>}
                              {p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date()) && <span className="prod-card__new-badge">Sale</span>}
                              {stockAlert === 'oos' && <span className="prod-card__new-badge prod-card__stock-badge--oos">Out of Stock</span>}
                              {stockAlert === 'low' && <span className="prod-card__new-badge prod-card__stock-badge--low">Low Stock</span>}
                            </div>
                          </div>

                          <div className="prod-card__stats">
                            <div className="prod-card__stat">
                              <div className="prod-card__stat-val">{(p.view_count || 0).toLocaleString()}</div>
                              <div className="prod-card__stat-lbl">Views</div>
                            </div>
                            <div className="prod-card__stat">
                              <div className="prod-card__stat-val">{saveCounts[p.id] || 0}</div>
                              <div className="prod-card__stat-lbl">Saves</div>
                            </div>
                            <div className="prod-card__stat">
                              <div className="prod-card__stat-val">{oc ? oc.units : '–'}</div>
                              <div className="prod-card__stat-lbl">{oc ? `${oc.orders} order${oc.orders !== 1 ? 's' : ''}` : 'Orders'}</div>
                            </div>
                            <div className="prod-card__stat">
                              <div className="prod-card__stat-val">S${(oc?.projectedRevenue || 0).toFixed(0)}</div>
                              <div className="prod-card__stat-lbl">Revenue</div>
                            </div>
                            <div className="prod-card__stat">
                              {ratingData[p.id]
                                ? <><div className="prod-card__stat-val">{(ratingData[p.id].sum / ratingData[p.id].count).toFixed(1)}</div><div className="prod-card__stat-lbl">{ratingData[p.id].count} review{ratingData[p.id].count !== 1 ? 's' : ''}</div></>
                                : <><div className="prod-card__stat-val" style={{ opacity: 0.3 }}>–</div><div className="prod-card__stat-lbl">No Reviews</div></>
                              }
                            </div>
                          </div>
                          {quickStockId === p.id ? (
                            <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginTop: 4 }}>
                              <input
                                type="number" min="0" value={quickStockVal}
                                onChange={e => setQuickStockVal(e.target.value)}
                                autoFocus
                                onKeyDown={e => { if (e.key === 'Enter') handleQuickStock(p.id); if (e.key === 'Escape') setQuickStockId(null) }}
                                style={{ width: 60, fontSize: 12, padding: '2px 6px', border: '1px solid var(--hairline)', background: 'var(--surface)', color: 'var(--ink)', fontFamily: 'var(--mono)' }}
                                placeholder="qty"
                              />
                              <button onClick={() => handleQuickStock(p.id)} style={{ fontSize: 11, padding: '2px 7px', background: 'var(--accent-btn)', color: '#fff', border: 'none', cursor: 'pointer' }} aria-label="Save Stock">Save</button>
                              <button onClick={() => setQuickStockId(null)} style={{ fontSize: 13, padding: '1px 6px', background: 'none', border: '1px solid var(--hairline)', cursor: 'pointer', color: 'var(--ink-3)' }}>×</button>
                            </div>
                          ) : (
                            <StockGrid product={p} onScalarClick={() => { setQuickStockId(p.id); setQuickStockVal(p.stock_qty ?? '') }} />
                          )}
                        </div>

                        {confirmDraftProduct?.id === p.id && (
                          <div className="prod-card__draft-warn">
                            <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
                              <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.3"/>
                              <path d="M10 6v4m0 3v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                            </svg>
                            <div style={{ flex: 1 }}>
                              <div className="prod-card__draft-warn__text">
                                This Product Is <strong>featured</strong>: setting to draft will permanently remove the featured tag.
                              </div>
                              <div className="prod-card__draft-warn__btns">
                                <button type="button" className="prod-card__draft-warn__yes"
                                  onClick={e => { e.stopPropagation(); handleConfirmDraft(p) }}>
                                  Yes, set to draft
                                </button>
                                <button type="button" className="prod-card__draft-warn__no"
                                  onClick={e => { e.stopPropagation(); setConfirmDraftProduct(null) }}>
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="prod-card__foot">
                          <a
                            href={`/product/${p.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="prod-card__action"
                            title="View listing"
                          >View</a>
                          <button
                            className="prod-card__action"
                            onClick={() => {
                              setMode({ edit: p })
                              setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
                            }}
                          >Edit</button>
                          <button
                            className="prod-card__action"
                            onClick={() => handleDuplicate(p)}
                            title="Duplicate as draft"
                          >Clone</button>
                          <button
                            className={'prod-card__action prod-card__action--delete' + (deleting === p.id ? ' is-confirm' : '')}
                            onClick={() => handleDelete(p.id)}
                          >
                            {deleting === p.id ? 'Confirm?' : 'Delete'}
                          </button>
                          {deleting === p.id && (
                            <button className="prod-card__action" onClick={() => setDeleting(null)}>×</button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 28 }}>
                  <button className="btn btn--ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                    <button key={n} onClick={() => setPage(n)} style={{
                      width: 32, height: 32, border: '1px solid var(--hairline)',
                      background: n === page ? 'var(--ink)' : 'transparent',
                      color: n === page ? 'var(--surface)' : 'var(--ink)',
                      fontFamily: 'var(--mono)', fontSize: 12, cursor: 'pointer',
                    }}>{n}</button>
                  ))}
                  <button className="btn btn--ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bulk action bar */}
        {view === 'products' && bulkSelected.size > 0 && (
          <div className="bulk-bar">
            {confirmBulkUnpublish ? (
              <>
                <svg width="13" height="13" viewBox="0 0 20 20" fill="none" aria-hidden="true" style={{ flexShrink: 0, color: '#92400e' }}>
                  <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M10 6v4m0 3v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <span className="bulk-bar__warn">Some selected products are <strong>featured</strong>: unpublishing will remove their featured tags.</span>
                <button className="bulk-bar__btn bulk-bar__btn--confirm" onClick={() => handleBulkPublish(false)}>Yes, unpublish</button>
                <button className="bulk-bar__btn" onClick={() => setConfirmBulkUnpublish(false)}>Cancel</button>
              </>
            ) : (
              <>
                <span className="bulk-bar__info">{bulkSelected.size} selected</span>
                <button className="bulk-bar__btn" onClick={() => handleBulkPublish(true)}>Publish</button>
                <button className="bulk-bar__btn" onClick={() => handleBulkPublish(false)}>Unpublish</button>
                <button className="bulk-bar__clear" onClick={() => { setBulkSelected(new Set()); setConfirmBulkUnpublish(false) }} aria-label="Clear Selection">×</button>
              </>
            )}
          </div>
        )}

      {/* ── Brand guide inline modal (opened from product form) ── */}
      {brandGuideModalOpen && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) { if (brandGuideSnapshotRef.current) { setBrandSizeGuide(brandGuideSnapshotRef.current.apparel); setBrandPantsGuide(brandGuideSnapshotRef.current.pants); setBrandShoeGuide(brandGuideSnapshotRef.current.shoes) }; setBrandGuideModalOpen(false) } }}>
          <div className="modal-box" style={{ maxWidth: 640, width: '100%', padding: '28px 28px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15, letterSpacing: '-0.01em' }}>Brand Default Size Guide</div>
                <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 3, fontFamily: 'var(--mono)' }}>Saved here and applied to all products using the brand default</div>
              </div>
              <button
                type="button"
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--ink-3)', lineHeight: 1, padding: '4px 6px' }}
                onClick={() => { if (brandGuideSnapshotRef.current) { setBrandSizeGuide(brandGuideSnapshotRef.current.apparel); setBrandPantsGuide(brandGuideSnapshotRef.current.pants); setBrandShoeGuide(brandGuideSnapshotRef.current.shoes) }; setBrandGuideModalOpen(false) }}
                aria-label="Close"
              >×</button>
            </div>
            <div style={{ fontWeight: 600, fontSize: 11, marginBottom: 8, fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-2)' }}>Apparel</div>
            <SizeGuideEditor guide={brandSizeGuide} onChange={v => { setBrandSizeError(null); setBrandSizeGuide(v) }} syncOnLoad category="Outerwear" />
            <div style={{ fontWeight: 600, fontSize: 11, margin: '20px 0 8px', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-2)' }}>Bottoms</div>
            <SizeGuideEditor guide={brandPantsGuide} onChange={v => { setBrandSizeError(null); setBrandPantsGuide(v) }} syncOnLoad category="Denim" />
            <div style={{ fontWeight: 600, fontSize: 11, margin: '20px 0 8px', fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-2)' }}>Shoes</div>
            <SizeGuideEditor guide={brandShoeGuide} onChange={v => { setBrandSizeError(null); setBrandShoeGuide(v) }} syncOnLoad category="Shoes" />
            {brandSizeError && (
              <p style={{ fontSize: 12, color: 'var(--error, #c0392b)', fontFamily: 'var(--mono)', margin: '8px 0 0', lineHeight: 1.5 }}>{brandSizeError}</p>
            )}
            <div style={{ display: 'flex', gap: 10, marginTop: 20, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn--solid"
                style={{ fontSize: 12, padding: '9px 22px' }}
                disabled={brandSaving}
                onClick={async () => { const ok = await handleSaveBrandSettings(); if (ok) setBrandGuideModalOpen(false) }}
              >{brandSaving ? 'Saving…' : 'Save'}</button>
              <button
                type="button"
                className="btn btn--outline"
                style={{ fontSize: 12, padding: '9px 22px' }}
                onClick={() => { if (brandGuideSnapshotRef.current) { setBrandSizeGuide(brandGuideSnapshotRef.current.apparel); setBrandPantsGuide(brandGuideSnapshotRef.current.pants); setBrandShoeGuide(brandGuideSnapshotRef.current.shoes) }; setBrandGuideModalOpen(false) }}
              >Cancel</button>
              {brandSaveMsg && <span style={{ fontSize: 12, color: 'var(--ink-2)', fontFamily: 'var(--mono)' }}>{brandSaveMsg}</span>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
