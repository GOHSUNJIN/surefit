import { useState, useEffect, useRef } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useScrollLock } from '../lib/useScrollLock.js'
import { TONE_MAP, HAN_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductForm, { ALL_SIZES, BUCKET } from '../components/ProductForm.jsx'
import ProductModal from '../components/ProductModal.jsx'
import { useMetaTags } from '../lib/useMetaTags.js'
import { Stars, RatingBar, Avatar } from '../components/Stars.jsx'
import ReviewForm from '../components/ReviewForm.jsx'
import { fitScore, fitCoverage, scoreColor, labelColor } from '../lib/fitScore.js'
import { parseGuide, hasFilledGuide, extractDefaultGuide } from '../lib/parseGuide.js'
import { getSizeStock } from '../lib/inventory.js'
import { getSchema, getSizes, visibleFields } from '../lib/guideSchema.js'
import { fmtGuide, fmtGuideIn } from '../lib/units.js'
import { STORAGE_KEYS, storageGet, storageSet } from '../lib/storage.js'
import { FitRing } from '../components/ui/index.jsx'

const FALLBACK_SIZE_GUIDE = {
  XS: { chest: '78–83', waist: '60–65', hip: '84–89' },
  S:  { chest: '84–89', waist: '66–71', hip: '90–95' },
  M:  { chest: '90–95', waist: '72–77', hip: '96–101' },
  L:  { chest: '96–101', waist: '78–83', hip: '102–107' },
  XL: { chest: '102–107', waist: '84–89', hip: '108–113' },
}

function pushRecentlyViewed(productId, userId) {
  const key = STORAGE_KEYS.recentlyViewed(userId)
  const stored = JSON.parse(storageGet(key, '[]'))
  const next = [productId, ...stored.filter(x => x !== productId)].slice(0, 10)
  storageSet(key, JSON.stringify(next))
}

function getRecentlyViewedIds(excludeId, userId) {
  return JSON.parse(storageGet(STORAGE_KEYS.recentlyViewed(userId), '[]')).filter(x => x !== excludeId).slice(0, 6)
}

function ProductPageSkeleton() {
  return (
    <div className="product-page">
      <div className="product-page__breadcrumb">
        <div className="skeleton-line" style={{ width: 120 }} />
      </div>
      <div className="product-page__hero">
        <div className="skeleton-block" style={{ aspectRatio: '3/4', width: '100%' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 8 }}>
          <div className="skeleton-line" style={{ width: '40%' }} />
          <div className="skeleton-line" style={{ width: '70%', height: 36 }} />
          <div className="skeleton-line" style={{ width: '25%', height: 24 }} />
          <div className="skeleton-line" style={{ width: '90%' }} />
          <div className="skeleton-line" style={{ width: '85%' }} />
          <div className="skeleton-line" style={{ width: '60%' }} />
        </div>
      </div>
    </div>
  )
}


function parseSizeRange(range) {
  if (!range) return null
  const m = String(range).match(/(\d+)[–\-](\d+)/)
  return m ? { min: parseInt(m[1]), max: parseInt(m[2]) } : null
}

function computeFitSize(bodyTwin, sizeGuide, sizes, category) {
  if (!bodyTwin || !sizeGuide) return null
  const schema = getSchema(category)
  if (schema.noFitScore) return null
  const scoreFields = schema.scoreFields.filter(f => bodyTwin[`${f}_cm`])
  if (!scoreFields.length) return null
  for (const size of sizes) {
    const guide = sizeGuide[size]
    if (!guide) continue
    const allOk = scoreFields.every(f => {
      const val = bodyTwin[`${f}_cm`]
      const r = parseSizeRange(guide[f])
      return !r || !val || (val >= r.min && val <= r.max)
    })
    if (allOk) return size
  }
  const primary = scoreFields[0]
  let best = null, bestDiff = Infinity
  for (const size of sizes) {
    const guide = sizeGuide[size]
    if (!guide) continue
    const val = bodyTwin[`${primary}_cm`]
    const r = parseSizeRange(guide[primary])
    if (!r || !val) continue
    const diff = Math.abs(val - (r.min + r.max) / 2)
    if (diff < bestDiff) { bestDiff = diff; best = size }
  }
  return best
}



function RecCard({ product, onClick }) {
  const tone = TONE_MAP[product.category] || '#2a2622'
  const isActiveSale = product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date())
  return (
    <div className="pp-rec-card" onClick={onClick}>
      <div className="pp-rec-card__visual" style={{ '--cat-tone': tone }}>
        <div className="pp-rec-card__visual-inner" />
        {product.garment_image_url
          ? <img src={product.garment_image_url} alt={product.name} className="pp-rec-card__img" loading="lazy" />
          : <GarmentSilhouette type={product.category} />
        }
        {product.is_new && <span className="cproduct__badge" style={{ fontSize: 8, padding: '2px 6px', top: 8, right: 8 }}>New</span>}
        {product.featured && <span className="cproduct__featured-badge" style={{ fontSize: 8, padding: '2px 6px', top: 8, left: 8 }}>★</span>}
        {isActiveSale && !product.featured && <span className="cproduct__sale-badge" style={{ top: 8, left: 8, fontSize: 8, padding: '2px 6px' }}>Sale</span>}
      </div>
      <div className="pp-rec-card__meta">
        <div className="pp-rec-card__brand">{product.brand}</div>
        <div className="pp-rec-card__name">{product.name}</div>
        {isActiveSale ? (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
            <span className="pp-rec-card__price" style={{ color: 'var(--accent-text)' }}>S${product.sale_price}</span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', textDecoration: 'line-through' }}>S${product.price}</span>
          </div>
        ) : (
          <div className="pp-rec-card__price">S${product.price}</div>
        )}
      </div>
    </div>
  )
}

export default function ProductPage({ user, plan, savedItems = [], onToggleSave, onSignUp, onAddToCart, onAddToHistory, onEditTwin, onSwitchTwin, initialBodyTwin }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = location.state?.backTo || '/catalog'
  const backLabel = location.state?.from || 'Products'
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeIdx, setActiveIdx] = useState(0)
  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [size, setSize] = useState(null)
  const [sizeError, setSizeError] = useState(false)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [guideUnit, setGuideUnit] = useState(() => {
    if (!user) return 'cm'
    return storageGet(STORAGE_KEYS.unit(user.id)) === 'imperial' ? 'in' : 'cm'
  })
  const [reviews, setReviews] = useState([])
  const [reviewProfiles, setReviewProfiles] = useState({})
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [recs, setRecs] = useState([])
  const [sellerFee, setSellerFee] = useState(null)
  const [moreBrand, setMoreBrand] = useState([])
  const [recentlyViewed, setRecentlyViewed] = useState([])
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [sizeGuide, setSizeGuide] = useState(null)
  const [brandDefaultGuide, setBrandDefaultGuide] = useState(null)
  const [brandRawGuide, setBrandRawGuide] = useState(null)
  const [copied, setCopied] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [productSaving, setProductSaving] = useState(false)
  const [saveResult, setSaveResult] = useState(null)
  const [ownerPlan, setOwnerPlan] = useState(null)
  const [confirmDeleteReview, setConfirmDeleteReview] = useState(null)
  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [recSelected, setRecSelected] = useState(null)
  const [verifiedBuyerIds, setVerifiedBuyerIds] = useState(new Set())
  const [hasDeliveredOrder, setHasDeliveredOrder] = useState(false)
  const [hasPurchased, setHasPurchased] = useState(false)
  const [editingMyReview, setEditingMyReview] = useState(false)
  const [bodyTwin, setBodyTwin] = useState(initialBodyTwin ?? null)
  const [bodyTwins, setBodyTwins] = useState([])
  const [activeTwinId, setActiveTwinId] = useState(initialBodyTwin?.id ?? null)
  const [showFitBreakdown, setShowFitBreakdown] = useState(true)
  const [pastOrderSize, setPastOrderSize] = useState(null)
  const [notifiedSizes, setNotifiedSizes] = useState(new Set())
  const [oosError, setOosError] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [flagOpen, setFlagOpen] = useState(false)
  const [flagReason, setFlagReason] = useState('')
  const [flagSubmitting, setFlagSubmitting] = useState(false)
  const [flagDone, setFlagDone] = useState(false)
  const [flagRevoking, setFlagRevoking] = useState(false)
  const [showGuestPreview, setShowGuestPreview] = useState(false)
  const [fitFeedbackStats, setFitFeedbackStats] = useState(null)
  const [guestChest, setGuestChest] = useState(91)
  const [guestWaist, setGuestWaist] = useState(71)
  const [guestHip, setGuestHip] = useState(97)

  useScrollLock(!!(editProduct || zoomOpen))

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 400)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!zoomOpen) return
    const h = (e) => { if (e.key === 'Escape') setZoomOpen(false) }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [zoomOpen])

  useEffect(() => { setActiveImgIdx(0) }, [activeIdx])
  const [reviewSort, setReviewSort] = useState('newest')
  const [ratingFilter, setRatingFilter] = useState(null)
  const [businesses, setBusinesses] = useState([])
  useMetaTags({
    title: product ? `${product.name} by ${product.brand}` : null,
    description: product ? (product.description || `${product.name} by ${product.brand}, sized for you on SureFit`) : null,
    image: product?.garment_image_url || null,
    type: 'product',
    price: product ? (product.sale_price && product.sale_ends_at && new Date(product.sale_ends_at) > new Date() ? product.sale_price : product.price) : undefined,
  })

  useEffect(() => {
    if (plan !== 'admin' && plan !== 'master') return
    supabase.from('subscriptions').select('user_id').eq('plan', 'business')
      .then(({ data: subs }) => {
        if (!subs?.length) return
        supabase.from('profiles').select('user_id, display_name').in('user_id', subs.map(s => s.user_id))
          .then(({ data }) => { if (data) setBusinesses(data) })
      })
  }, [plan])

  // Restore last-used size for this product
  useEffect(() => {
    if (!product) return
    try {
      // A size in the link (from Fit Insights or Fit History) wins over the remembered one
      const fromLink = new URLSearchParams(location.search).get('size')
      const saved = fromLink || localStorage.getItem(`sf_size_${product.id}`)
      if (!saved) return
      const allSizes = product.variants?.length
        ? [...new Set(product.variants.flatMap(v => v.sizes || []))]
        : (product.sizes || [])
      if (allSizes.includes(saved) && getSizeStock(product, null, saved) !== 0) setSize(saved)
    } catch {}
  }, [product?.id])

  useEffect(() => {
    setLoading(true)
    setProduct(null)
    setSize(null)
    setSizeGuide(null)
    setActiveIdx(0)
    setActiveImgIdx(0)
    setSizeError(false)
    setAddedToCart(false)
    supabase.from('products').select('*').eq('id', id).single()
    .then(async ({ data: prod }) => {
      setProduct(prod || null)
      setLoading(false)
      if (prod) {
        onAddToHistory?.(prod)
        if (user) pushRecentlyViewed(prod.id, user.id)
      }
      const productGuide = parseGuide(prod?.size_guide)
      if (hasFilledGuide(productGuide)) {
        setSizeGuide(productGuide)
      }
      let localBrandGuide = null
      let localBrandRaw = null
      if (prod?.owner_id) {
        const { data: profile } = await supabase.from('profiles').select('default_size_guide').eq('user_id', prod.owner_id).maybeSingle()
        localBrandRaw = profile?.default_size_guide || null
        localBrandGuide = extractDefaultGuide(localBrandRaw, prod?.category)
        setBrandDefaultGuide(localBrandGuide || null)
        setBrandRawGuide(localBrandRaw || null)
        if (!hasFilledGuide(productGuide) && hasFilledGuide(localBrandGuide)) setSizeGuide(localBrandGuide)
      }
      if (prod) {
        if (!['admin', 'master', 'business'].includes(plan)) {
          supabase.rpc('increment_view_count', { pid: prod.id }).then(() => {})
        }
        if (prod.owner_id) {
          supabase.from('subscriptions').select('plan').eq('user_id', prod.owner_id).single()
            .then(({ data }) => setOwnerPlan(data?.plan || 'free'))
        }
        if (prod.owner_id) {
          supabase.from('products').select('*').eq('owner_id', prod.owner_id).eq('published', true).neq('id', prod.id).limit(10)
            .then(({ data }) => {
              const live = (data || []).filter(p =>
                (p.variants?.length > 0 || p.swatches?.length > 0) &&
                (hasFilledGuide(parseGuide(p.size_guide)) || hasFilledGuide(extractDefaultGuide(localBrandRaw, p.category)))
              )
              setMoreBrand(live.slice(0, 6))
            })
        }
      }
    })
  }, [id])

  useEffect(() => {
    if (!product?.owner_id) return
    let cancelled = false
    supabase.from('profiles').select('delivery_fee').eq('user_id', product.owner_id).limit(1)
      .then(({ data }) => { if (!cancelled) setSellerFee(data?.[0]?.delivery_fee ?? 4.99) })
    return () => { cancelled = true }
  }, [product?.owner_id])

  useEffect(() => {
    if (!user || !product) return
    const plan2 = ['admin','master','business']
    if (plan2.includes(plan)) return
    let cancelled = false
    supabase.from('body_twins').select('id,name,chest_cm,waist_cm,hip_cm,height_cm,shoulder_cm,inseam_cm,shoe_size_eu,fit_preference,is_active').eq('user_id', user.id).order('created_at', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return
        const twins = data || []
        setBodyTwins(twins)
        const active = twins.find(t => t.id === initialBodyTwin?.id) || twins.find(t => t.is_active) || twins[0] || null
        setBodyTwin(active)
        setActiveTwinId(active?.id || null)
      })
    supabase.from('stock_notifications').select('size').eq('user_id', user.id).eq('product_id', product.id)
      .then(({ data }) => { if (!cancelled) setNotifiedSizes(new Set((data || []).map(r => r.size))) })
    return () => { cancelled = true }
  }, [user, product, plan])

  useEffect(() => {
    setVerifiedBuyerIds(new Set())
    setHasDeliveredOrder(false)
    setHasPurchased(false)
    setPastOrderSize(null)
    if (!product) return
    let cancelled = false
    supabase.from('orders')
      .select('user_id, size')
      .eq('product_id', product.id)
      .eq('status', 'delivered')
      .then(({ data }) => {
        if (cancelled) return
        const ids = new Set((data || []).map(o => o.user_id))
        setVerifiedBuyerIds(ids)
        if (user) {
          setHasDeliveredOrder(ids.has(user.id))
          const mine = (data || []).find(o => o.user_id === user.id)
          if (mine?.size) setPastOrderSize(mine.size)
        }
      })
    if (user) {
      supabase.from('orders')
        .select('id')
        .eq('product_id', product.id)
        .eq('user_id', user.id)
        .neq('status', 'cancelled')
        .limit(1)
        .then(({ data }) => { if (!cancelled) setHasPurchased((data || []).length > 0) })
      supabase.from('product_flags')
        .select('id')
        .eq('product_id', product.id)
        .eq('user_id', user.id)
        .limit(1)
        .then(({ data }) => { if (!cancelled && (data || []).length > 0) setFlagDone(true) })
    }
    return () => { cancelled = true }
  }, [product, user])

  const fetchReviews = () => {
    setReviewsLoading(true)
    supabase.from('reviews').select('*').eq('product_id', id).order('created_at', { ascending: false })
      .then(async ({ data }) => {
        setReviews(data || [])
        if (data?.length) {
          const ids = [...new Set(data.map(r => r.user_id))]
          const { data: profiles } = await supabase.from('profiles').select('user_id, display_name, avatar_url').in('user_id', ids)
          setReviewProfiles(Object.fromEntries((profiles || []).map(p => [p.user_id, { display_name: p.display_name, avatar_url: p.avatar_url }])))
        }
        setReviewsLoading(false)
      })
  }

  const handleDeleteReview = async (reviewId) => {
    const { error } = await supabase.from('reviews').delete().eq('id', reviewId)
    if (!error) {
      setReviews(prev => prev.filter(r => r.id !== reviewId))
      setConfirmDeleteReview(null)
    }
  }

  const handleSubmitReply = async (reviewId) => {
    if (!replyText.trim()) return
    const { error } = await supabase.rpc('set_review_reply', { p_review_id: reviewId, p_reply: replyText.trim() })
    if (!error) {
      setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, reply: replyText.trim(), replied_at: new Date().toISOString() } : r))
      setReplyingTo(null)
      setReplyText('')
    }
  }

  const handleDeleteReply = async (reviewId) => {
    const { error } = await supabase.rpc('set_review_reply', { p_review_id: reviewId, p_reply: '' })
    if (!error) setReviews(prev => prev.map(r => r.id === reviewId ? { ...r, reply: null, replied_at: null } : r))
  }

  useEffect(() => {
    if (!product) return
    setFitFeedbackStats(null)
    supabase.from('orders').select('fit_feedback, fit_note').eq('product_id', id).not('fit_feedback', 'is', null)
      .then(({ data }) => {
        if (!data?.length) return
        const up = data.filter(o => o.fit_feedback === 'up').length
        const down = data.filter(o => o.fit_feedback === 'down').length
        const noteCounts = {}
        data.forEach(o => { if (o.fit_note?.trim()) noteCounts[o.fit_note.trim()] = (noteCounts[o.fit_note.trim()] || 0) + 1 })
        const topNotes = Object.entries(noteCounts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([note, count]) => ({ note, count }))
        setFitFeedbackStats({ up, down, total: up + down, topNotes })
      })
    fetchReviews()

    const liveFilter = async (rows) => {
      if (!rows?.length) return []
      const withColour = rows.filter(p => p.variants?.length > 0 || p.swatches?.length > 0)
      const ownerIds = [...new Set(withColour.map(p => p.owner_id).filter(Boolean))]
      const { data: profiles } = await supabase.from('profiles').select('user_id, default_size_guide').in('user_id', ownerIds)
      const guideMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p.default_size_guide]))
      return withColour.filter(p => hasFilledGuide(parseGuide(p.size_guide)) || hasFilledGuide(extractDefaultGuide(guideMap[p.owner_id], p.category)))
    }

    supabase.from('products').select('*').eq('category', product.category).neq('id', id).neq('published', false).limit(12)
      .then(async ({ data }) => setRecs((await liveFilter(data)).filter(p => String(p.id) !== String(id)).slice(0, 4)))

    const recentIds = user ? getRecentlyViewedIds(id, user.id) : []
    if (recentIds.length) {
      supabase.from('products').select('*').in('id', recentIds).neq('published', false)
        .then(async ({ data }) => {
          const live = await liveFilter(data)
          if (live.length) {
            const sorted = recentIds.map(rid => live.find(p => p.id === rid)).filter(Boolean)
            setRecentlyViewed(sorted)
          }
        })
    }
  }, [product])

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const selectSize = (s) => {
    setSize(s)
    setSizeError(false)
    setOosError(false)
    try { localStorage.setItem(`sf_size_${product.id}`, s) } catch {}
  }

  const isSizeOos = (s) => (plan === 'business' && user?.id === product?.owner_id)
    ? false
    : (noColours || getSizeStock(product, activeVariant, s) === 0)

  const handleAddToCart = async () => {
    if (!user) { onSignUp?.(); return }
    if (!size) { setSizeError(true); return }
    if (isSizeOos(size)) return
    setSizeError(false)
    setOosError(false)
    const cartProduct = (!product.size_guide && sizeGuide) ? { ...product, size_guide: sizeGuide } : product
    const result = await onAddToCart?.(cartProduct, size, activeVariant?.color || null)
    if (result?.ok === false) {
      const { data: fresh } = await supabase.from('products').select('stock_qty, size_stock, variants').eq('id', product.id).single()
      if (fresh) setProduct(prev => ({ ...prev, ...fresh }))
      setOosError(true)
      return
    }
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const isProductOwner = user?.id === product?.owner_id
  const ownerIsMaster = ownerPlan === 'master'
  const canEdit = isProductOwner
    ? (plan === 'business' || plan === 'admin' || plan === 'master')
    : plan === 'master' || (plan === 'admin' && !ownerIsMaster)

  const handleProductSave = async (form) => {
    setProductSaving(true)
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
          const { error: uploadError } = await supabase.storage
            .from(BUCKET).upload(path, pending.file, { upsert: true, contentType: pending.file.type })
          if (uploadError) return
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
        featured: form.featured || false,
        sale_price: form.sale_price || null,
        sale_ends_at: form.sale_ends_at || null,
      }
      const { error, data } = await supabase.from('products').update(payload).eq('id', payload.id).select().single()
      if (!error && data) {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.access_token) {
            fetch('/api/notify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
              body: JSON.stringify({ type: 'restock', productId: payload.id }),
            }).catch(() => {})
          }
        })
        setProduct(data)
        setEditProduct(data)
        const pg = parseGuide(data.size_guide)
        const savedBrandGuide = extractDefaultGuide(brandRawGuide, form.category)
        if (hasFilledGuide(pg)) setSizeGuide(pg)
        else if (hasFilledGuide(savedBrandGuide)) setSizeGuide(savedBrandGuide)
        else setSizeGuide(null)

        const reasons = []
        if (!(form.variants?.length > 0)) reasons.push('Add at least one colour with product photos')
        else if (!form.variants.some(v => v.image_url || v.image_urls?.length > 0)) reasons.push('Add photos to at least one colour variant')
        if (!hasFilledGuide(form.size_guide) && !hasFilledGuide(savedBrandGuide)) reasons.push('Add a size guide (or set a brand default in Settings)')
        const readyButUnpublished = reasons.length === 0 && form.published === false
        setSaveResult({ name: form.name, published: form.published !== false, readyButUnpublished, reasons })
      }
    } catch (err) {
      console.error('Product save error:', err)
    } finally {
      setProductSaving(false)
    }
  }

  const handleProductDelete = async () => {
    await supabase.storage.from(BUCKET).remove([`${product.id}.jpg`, `${product.id}.jpeg`, `${product.id}.png`, `${product.id}.webp`])
    await supabase.from('products').delete().eq('id', product.id)
    navigate('/catalog')
  }

  // The sticky bar only shows while the page's own Add to Cart button is off screen
  const [inlineCartEl, inlineCartRef] = useState(null)
  const [inlineCartVisible, setInlineCartVisible] = useState(false)
  useEffect(() => {
    if (!inlineCartEl || typeof IntersectionObserver === 'undefined') { setInlineCartVisible(false); return }
    const io = new IntersectionObserver(([e]) => setInlineCartVisible(e.isIntersecting), { rootMargin: '0px 0px -60px 0px' })
    io.observe(inlineCartEl)
    return () => io.disconnect()
  }, [inlineCartEl])

  if (loading) return <ProductPageSkeleton />

  if (!product) return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <div style={{ fontSize: 14, color: 'var(--ink-3)' }}>Product not found.</div>
      <Link to="/catalog" className="btn btn--ghost">Back to catalog</Link>
    </div>
  )

  const noColours = !product.variants?.length && !product.swatches?.length
  const isActiveSale = product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date())

  const colorVariants = noColours
    ? []
    : (product.variants?.length
        ? product.variants
        : product.swatches?.map(c => ({ color: c, image_url: '' })) || [])

  const activeVariant = colorVariants[activeIdx]
  const activeTone = noColours ? '#d6d3cd' : (activeVariant?.color || product.swatch || '#d6d3cd')
  const activeImages = activeVariant
    ? (activeVariant.image_urls?.length ? activeVariant.image_urls : (activeVariant.image_url ? [activeVariant.image_url] : []))
    : (product.garment_image_url ? [product.garment_image_url] : [])
  const activeImage = activeImages[activeImgIdx] || activeImages[0] || null
  const rawSizes = activeVariant?.sizes?.length ? activeVariant.sizes : (product.sizes?.length ? product.sizes : getSizes(product?.category))
  const categorySizes = getSizes(product?.category)
  const sizes = [...rawSizes].sort((a, b) => {
    const ai = categorySizes.indexOf(a), bi = categorySizes.indexOf(b)
    if (ai >= 0 && bi >= 0) return ai - bi
    return a.localeCompare(b)
  })
  const isSaved = savedItems.includes(product.id)

  const filteredSizeGuide = sizeGuide
    ? Object.fromEntries(Object.entries(sizeGuide).filter(([s]) => sizes.includes(s)))
    : null

  const fitResult = fitScore(bodyTwin, filteredSizeGuide, product?.category, product?.fabric_type || 'woven', bodyTwin?.fit_preference || 'regular')
  const fitSize = fitResult?.recommendedSize ?? null

  const bestInStockSize = (() => {
    if (!fitResult) return null
    if (fitSize && !isSizeOos(fitSize)) return fitSize
    return Object.entries(fitResult.allSizes)
      .sort((a, b) => b[1].overall - a[1].overall)
      .map(([s]) => s)
      .find(s => !isSizeOos(s)) || null
  })()

  const showGuestPanel = !bodyTwin && plan !== 'business' && plan !== 'admin' && plan !== 'master'
  const guestTwin = showGuestPanel && showGuestPreview && !getSchema(product?.category).noFitScore
    ? { chest_cm: guestChest, waist_cm: guestWaist, hip_cm: guestHip, fit_preference: 'regular' }
    : null
  const guestResult = guestTwin ? fitScore(guestTwin, filteredSizeGuide, product?.category, product?.fabric_type || 'woven', 'regular') : null
  // Guests see a score straight away, worked out for a sample body (the same defaults as the Try Your Measurements panel)
  const sampleResult = showGuestPanel && !guestTwin && !getSchema(product?.category).noFitScore
    ? fitScore({ chest_cm: 91, waist_cm: 71, hip_cm: 97, fit_preference: 'regular' }, filteredSizeGuide, product?.category, product?.fabric_type || 'woven', 'regular')
    : null
  const joinWords = (a) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`
  const coverage = fitResult ? fitCoverage(bodyTwin, filteredSizeGuide, product?.category) : null
  const heroFit = fitResult
    ? {
        score: fitResult.score, size: bestInStockSize || fitSize,
        note: coverage?.used?.length ? `Based on your ${joinWords(coverage.used)}` : `Scored against ${bodyTwin?.name && bodyTwin.name !== 'Me' ? bodyTwin.name : 'your body twin'}`,
        add: coverage?.addToTwin?.length ? coverage.addToTwin : null,
      }
    : guestResult
      ? { score: guestResult.score, size: guestResult.recommendedSize, note: 'Scored against the measurements you entered' }
      : sampleResult
        ? { score: sampleResult.score, size: sampleResult.recommendedSize, note: 'Sample body: chest 91, waist 71, hip 97 cm', sample: true }
        : null

  const handleNotifyOos = (s) => {
    if (!user) return
    setNotifiedSizes(prev => new Set([...prev, s]))
    supabase.from('stock_notifications')
      .upsert({ user_id: user.id, product_id: product.id, size: s }, { ignoreDuplicates: true })
      .then(() => {})
  }

  const handleCancelNotify = (s) => {
    setNotifiedSizes(prev => { const next = new Set(prev); next.delete(s); return next })
    supabase.from('stock_notifications')
      .delete().eq('user_id', user.id).eq('product_id', product.id).eq('size', s)
      .then(() => {})
  }

  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null
  const myReview = user ? reviews.find(r => r.user_id === user.id) : null
  const canReview = user && plan !== 'business' && plan !== 'admin' && plan !== 'master' && hasDeliveredOrder
  const ratingCounts = [5, 4, 3, 2, 1].map(n => ({ n, count: reviews.filter(r => r.rating === n).length }))
  const sortedReviews =[...reviews]
    .filter(r => ratingFilter === null || r.rating === ratingFilter)
    .sort((a, b) => {
      if (reviewSort === 'newest') return new Date(b.created_at) - new Date(a.created_at)
      if (reviewSort === 'oldest') return new Date(a.created_at) - new Date(b.created_at)
      if (reviewSort === 'highest') return b.rating - a.rating
      if (reviewSort === 'lowest') return a.rating - b.rating
      return 0
    })

  return (
    <div className="product-page">
      {/* Breadcrumb */}
      <div className="product-page__breadcrumb">
        <Link to={backTo} className="catalog-page__back">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          {backLabel}
        </Link>
        <span className="catalog-page__sep">/</span>
        {product.owner_id
          ? <Link to={`/brand/${product.owner_id}`} className="pp-brand-link" style={{ color: 'var(--ink-3)' }}>{product.brand}</Link>
          : <span style={{ color: 'var(--ink-3)' }}>{product.brand}</span>
        }
        <span className="catalog-page__sep">/</span>
        <span style={{ color: 'var(--ink)' }}>{product.name}</span>
      </div>

      {/* Hero */}
      <div className="product-page__hero">
        {/* Visual column */}
        <div className="product-page__visual-col">
          <div className="pp-gallery">
            {activeImages.length > 1 && (
              <div className="pp-img-strip">
                {activeImages.map((url, i) => (
                  <button key={i} type="button"
                    className={'pp-img-strip__thumb' + (i === activeImgIdx ? ' is-on' : '')}
                    onClick={() => setActiveImgIdx(i)}
                    aria-label={`Photo ${i + 1}`}
                  >
                    <img src={url} alt="" />
                  </button>
                ))}
              </div>
            )}
            <div
              className="product-page__visual"
              style={{ '--cat-tone': activeTone, cursor: activeImage ? 'zoom-in' : 'default' }}
              onClick={() => activeImage && setZoomOpen(true)}
            >
              {activeImage
                ? <img src={activeImage} alt={product.name} className="product-page__img" />
                : <GarmentSilhouette type={product.category} />
              }
              {product.han && <span className="product-page__han">{product.han}</span>}
              {activeImage && <span className="pp-zoom-hint">Click to zoom</span>}
            </div>
          </div>
          {colorVariants.length > 1 && (
            <div className="product-page__thumb-row">
              {colorVariants.map((v, i) => {
                const firstImg = v.image_urls?.[0] || v.image_url
                return (
                  <button
                    key={v.color} type="button"
                    className={'product-page__thumb' + (i === activeIdx ? ' is-on' : '')}
                    onClick={() => { setActiveIdx(i); setSize(null); setOosError(false) }}
                    aria-label={v.color}
                  >
                    {firstImg
                      ? <img src={firstImg} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      : <div style={{ width: '100%', height: '100%', background: v.color }} />
                    }
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Info column */}
        <div className="product-page__info">
          <div className="product-page__info-inner">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
              <div className="product-page__kicker">
                {product.owner_id
                  ? <Link to={`/brand/${product.owner_id}`} className="pp-brand-link">{product.brand}</Link>
                  : <span className="pp-brand-link">{product.brand}</span>
                }
                <span className="pp-cat">{product.category}{HAN_MAP[product.category] && <span lang="ko"> {HAN_MAP[product.category]}</span>}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {canEdit && (
                  <button onClick={() => setEditProduct(product)} className="pp-share-btn">
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                    </svg>
                    Edit
                  </button>
                )}
                <button onClick={handleShare} className="pp-share-btn">
                  {copied ? '✓ Copied' : (
                    <>
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M10 2h4v4M14 2l-7 7M6 4H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1v-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Share
                    </>
                  )}
                </button>
              </div>
            </div>

            {(product.is_new || product.featured || isActiveSale) && (
              <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                {product.is_new && <span className="pp-new-inline-badge">New</span>}
                {product.featured && <span className="pp-featured-inline-badge">★ Featured</span>}
                {isActiveSale && <span className="pp-sale-inline-badge">Sale</span>}
              </div>
            )}

            <h1 className="product-page__name">{product.name}</h1>

            <div className="product-page__price-row">
              {isActiveSale ? (
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <span className="product-page__price product-page__price--sale">S${product.sale_price}</span>
                  <span className="product-page__price--orig">S${product.price}</span>
                  {product.sale_ends_at && new Date(product.sale_ends_at) > new Date() && (
                    <span className="pp-sale-ends-label">
                      Ends {new Date(product.sale_ends_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                </div>
              ) : (
                <span className="product-page__price">S${product.price}</span>
              )}
              {avgRating && (
                <div className="product-page__rating-inline">
                  <Stars rating={Math.round(avgRating)} size="sm" />
                  <span style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--ink-3)', letterSpacing: '0.04em' }}>
                    {avgRating} ({reviews.length})
                  </span>
                </div>
              )}
            </div>

            {product.description && (
              <p className="product-page__desc" style={{ marginBottom: 18 }}>{product.description}</p>
            )}

            {!noColours && colorVariants.length > 0 && (
              <div className="product-page__section">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div className="product-page__label" style={{ marginBottom: 0 }}>Colourway</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {colorVariants.map((v, i) => (
                    <button
                      key={v.color} type="button"
                      className={'pmodal__swatch' + (i === activeIdx ? ' is-on' : '')}
                      style={{ background: v.color }}
                      onClick={() => { setActiveIdx(i); setSize(null); setOosError(false) }}
                      aria-label={v.color}
                    />
                  ))}
                </div>
              </div>
            )}
            {noColours && canEdit && (
              <div className="pp-no-colours-prompt">
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true" style={{ flexShrink: 0, opacity: 0.45 }}>
                  <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M10 6v4m0 3v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                </svg>
                <span>No colourways yet.</span>
                <button type="button" className="pp-no-colours-prompt__btn" onClick={() => setEditProduct(product)}>
                  Add One
                </button>
              </div>
            )}

            {/* Size */}
            <div className="product-page__section">
              {bodyTwins.length > 1 && (
                <div className="pp-twin-switcher">
                  {bodyTwins.map((t, i) => (
                    <button
                      key={t.id}
                      type="button"
                      className={'pp-twin-tab' + (t.id === activeTwinId ? ' is-on' : '')}
                      onClick={() => {
                        setBodyTwin(t); setActiveTwinId(t.id); setShowFitBreakdown(false)
                        onSwitchTwin?.(t)
                        supabase.from('body_twins').update({ is_active: false }).eq('user_id', user.id).then(() => {})
                        supabase.from('body_twins').update({ is_active: true }).eq('id', t.id).then(() => {})
                      }}
                    >
                      {t.name || `Twin ${i + 1}`}
                    </button>
                  ))}
                </div>
              )}
              {pastOrderSize && !['admin', 'master', 'business'].includes(plan) && (
                <div className="pp-past-order-note">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.3"/>
                    <path d="M8 5v3.5l2 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                  </svg>
                  You ordered size {pastOrderSize} here before
                </div>
              )}
              {heroFit && (
                <div className={'pp-fit-hero' + (heroFit.sample ? ' is-sample' : '')}>
                  <FitRing score={heroFit.score} size={72} animate label={`Fit score ${heroFit.score} out of 100 in size ${heroFit.size}`} />
                  <div className="pp-fit-hero__txt">
                    <div className="pp-fit-hero__title">{heroFit.sample ? `A Typical Body Fits Best in ${heroFit.size}` : `Fits You Best in ${heroFit.size}`}</div>
                    <div className="pp-fit-hero__note">{heroFit.note}</div>
                    {heroFit.sample && (
                      <button type="button" className="pp-fit-hero__cta" onClick={() => setShowGuestPreview(true)}>Use My Measurements</button>
                    )}
                    {heroFit.add && onEditTwin && (
                      <button type="button" className="pp-fit-hero__cta" onClick={() => onEditTwin(activeTwinId)}>
                        Add Your {heroFit.add.map(m => m[0].toUpperCase() + m.slice(1)).join(' and ')} for a Closer Score
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="product-page__label" style={{ marginBottom: 0, color: sizeError ? 'var(--accent)' : undefined }}>
                    {sizeError ? 'Select a size to continue' : (size ? `Size ${size}` : 'Size')}
                  </div>
                  {user && filteredSizeGuide && !getSchema(product?.category).noFitScore && !fitResult && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
                    <div className="pp-no-twin-nudge">
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="6" r="3" stroke="currentColor" strokeWidth="1.3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                      {!bodyTwin ? 'No body twin set up' : 'Add measurements to your twin'}
                      {onEditTwin && <button type="button" className="pp-no-twin-nudge__btn" onClick={() => onEditTwin(bodyTwin ? activeTwinId : null)}>{bodyTwin ? 'Edit' : 'Set Up'}</button>}
                    </div>
                  )}
                  {fitResult && (
                    <button
                      type="button"
                      className={'pp-fit-badge' + (showFitBreakdown ? ' is-open' : '')}
                      onClick={() => setShowFitBreakdown(v => !v)}
                    >
                      <span className={`pp-fit-badge__score pp-fit-badge__score--${scoreColor(fitResult.score)}`}>{fitResult.score}</span>
                      {bestInStockSize && bestInStockSize !== fitSize ? (
                        <span className="pp-fit-badge__label">
                          {fitSize} is sold out, best in stock: <strong>{bestInStockSize}</strong>
                        </span>
                      ) : (
                        <span className="pp-fit-badge__label">Fits {fitSize ?? bestInStockSize}</span>
                      )}
                      <svg width="8" height="6" viewBox="0 0 8 6" fill="none" aria-hidden="true" style={{ transition: 'transform 160ms', transform: showFitBreakdown ? 'rotate(180deg)' : 'none' }}><path d="M1 1l3 3.5L7 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                    </button>
                  )}
                </div>
                <button onClick={() => setSizeGuideOpen(v => !v)} className="pp-link-btn">
                  {sizeGuideOpen ? 'Hide Size Guide' : 'Size Guide'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'nowrap', overflowX: 'auto', paddingBottom: 4 }}>
                {sizes.map(s => {
                  const oos = isSizeOos(s)
                  return (
                    <div key={s} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                      <button type="button"
                        className={'pmodal__size' + (s === size ? ' is-on' : '') + (sizeError && !size ? ' size-error' : '') + (oos ? ' is-oos' : '') + (s === fitSize ? ' is-fit' : '') + (fitResult?.allSizes?.[s] ? ' has-score' : '')}
                        onClick={() => { if (!oos) selectSize(s) }}
                        disabled={oos}
                        title={oos ? 'Out of stock' : s === fitSize ? 'Recommended for your measurements' : undefined}
                      >
                        <span className="pmodal__size-label">{s}</span>
                        {fitResult?.allSizes?.[s] && (
                          <span className={`pp-size-score pp-size-score--${scoreColor(fitResult.allSizes[s].overall)}`}>
                            {fitResult.allSizes[s].overall}
                          </span>
                        )}
                      </button>
                      {oos && user && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
                        <button
                          className={'pp-notify-btn' + (notifiedSizes.has(s) ? ' is-notified' : '')}
                          onClick={() => notifiedSizes.has(s) ? handleCancelNotify(s) : handleNotifyOos(s)}
                          title={notifiedSizes.has(s) ? 'Cancel alert' : 'Alert me when back in stock'}
                        >
                          {notifiedSizes.has(s) ? (
                            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2 6l3 3 5-5"/></svg>
                          ) : (
                            <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 1a4 4 0 014 4c0 4 1.5 5 1.5 5H1.5S3 9 3 5a4 4 0 014-4z"/><path d="M5.5 10a1.5 1.5 0 003 0"/></svg>
                          )}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
              {(() => {
                const cur = size && fitResult?.allSizes?.[size]?.overall
                const best = bestInStockSize || fitSize
                const bestScore = best && fitResult?.allSizes?.[best]?.overall
                if (!cur || !best || best === size || bestScore - cur < 10) return null
                return (
                  <div className="pp-size-nudge" role="status">
                    <span>Size {size} scores {cur} for you. Size {best} scores {bestScore}.</span>
                    <button type="button" onClick={() => selectSize(best)}>Switch to {best}</button>
                  </div>
                )
              })()}

              {fitFeedbackStats && fitFeedbackStats.total >= 3 && plan !== 'business' && (
                <div style={{ marginTop: 14, padding: '10px 12px', background: 'var(--surface-2)', border: '1px solid var(--hairline)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: fitFeedbackStats.topNotes.length ? 8 : 0 }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                      {fitFeedbackStats.total} buyer{fitFeedbackStats.total !== 1 ? 's' : ''} rated fit
                    </span>
                    <div style={{ flex: 1, height: 4, background: 'var(--hairline)', position: 'relative', minWidth: 40, borderRadius: 2 }}>
                      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 2, width: `${Math.round(fitFeedbackStats.up / fitFeedbackStats.total * 100)}%`, background: 'var(--ink)' }} />
                    </div>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink)', whiteSpace: 'nowrap' }}>↑ {fitFeedbackStats.up}</span>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: '#A23A2A', whiteSpace: 'nowrap' }}>↓ {fitFeedbackStats.down}</span>
                  </div>
                  {fitFeedbackStats.topNotes.length > 0 && (
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {fitFeedbackStats.topNotes.map(({ note, count }) => (
                        <span key={note} style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-2)', padding: '2px 8px', border: '1px solid var(--hairline)', background: 'var(--surface)' }}>
                          {note}{count > 1 ? ` ×${count}` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {showGuestPanel && (
              <div className="pp-guest-preview">
                <button
                  type="button"
                  className={'pp-guest-preview__toggle' + (showGuestPreview ? ' is-open' : '')}
                  onClick={() => setShowGuestPreview(v => !v)}
                >
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="6" r="3.5" stroke="currentColor" strokeWidth="1.2"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                  Try Your Measurements
                  <svg width="8" height="6" viewBox="0 0 8 6" fill="none" aria-hidden="true" style={{ marginLeft: 'auto', transition: 'transform 160ms', transform: showGuestPreview ? 'rotate(180deg)' : 'none' }}><path d="M1 1l3 3.5L7 1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
                </button>
                {showGuestPreview && !getSchema(product?.category).noFitScore && (
                  <div className="pp-guest-preview__body">
                    <div className="pp-guest-preview__inputs">
                      {[['chest', 'Chest', guestChest, setGuestChest], ['waist', 'Waist', guestWaist, setGuestWaist], ['hip', 'Hip', guestHip, setGuestHip]]
                        .filter(([f]) => getSchema(product?.category).scoreFields.includes(f))
                        .map(([, lbl, val, setVal]) => (
                          <label key={lbl} className="pp-guest-preview__field">
                            <span>{lbl}</span>
                            <div style={{ position: 'relative' }}>
                              <input type="number" min={50} max={180} value={val} onChange={e => setVal(Number(e.target.value))} />
                              <span className="pp-guest-preview__unit">cm</span>
                            </div>
                          </label>
                        ))}
                    </div>
                    {guestResult && (
                      <div className="pp-guest-preview__result">
                        <span className={`pp-fit-badge pp-fit-badge--inline pp-fit-badge__score--${scoreColor(guestResult.score)}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px' }}>
                          <span className={`pp-fit-badge__score pp-fit-badge__score--${scoreColor(guestResult.score)}`}>{guestResult.score}</span>
                          Best fit: <strong>{guestResult.recommendedSize}</strong>
                        </span>
                        {user ? (
                          <button type="button" className="pp-guest-preview__cta" onClick={onEditTwin}>Save Measurements</button>
                        ) : (
                          <button type="button" className="pp-guest-preview__cta" onClick={onSignUp}>Sign Up to Save</button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {showFitBreakdown && fitResult && (
                <div className="pp-fit-details">
                  <div className="pp-score-legend">
                    <span className="pp-score-legend__item pp-score-legend__item--good">85+ Great Fit</span>
                                        <span className="pp-score-legend__item pp-score-legend__item--ok">68 to 84 Good Fit</span>
                                        <span className="pp-score-legend__item pp-score-legend__item--poor">Under 68 May Not Fit</span>
                  </div>
                  {getSchema(product?.category).scoreFields.map(m => {
                    const row = fitResult.breakdown[m]
                    if (!row) return null
                    return (
                      <div key={m} className="pp-fit-row">
                        <span className="pp-fit-row__name">{m === 'height' ? 'Length' : m.charAt(0).toUpperCase() + m.slice(1)}</span>
                        <span className="pp-fit-row__ease">{row.ease >= 0 ? '+' : ''}{row.ease} cm</span>
                        <span className={`pp-fit-row__tag pp-fit-row__tag--${labelColor(row.label)}`}>{row.label}</span>
                      </div>
                    )
                  })}
                  {fitResult.verdict && <div className="pp-fit-verdict">{fitResult.verdict}</div>}
                  {bodyTwin && (
                    <div className="pp-quick-edit">
                      <span className="pp-quick-edit__meas">
                        {getSchema(product?.category).scoreFields
                          .filter(f => bodyTwin[`${f}_cm`])
                          .map(f => `${f[0].toUpperCase()} ${bodyTwin[`${f}_cm`]}cm`)
                          .join(', ')}
                      </span>
                      {onEditTwin && (
                        <button type="button" className="pp-quick-edit__btn" onClick={() => onEditTwin(activeTwinId)}>Edit</button>
                      )}
                    </div>
                  )}
                  {size && size !== fitResult.recommendedSize && fitResult.allSizes[size] && (
                    <div className="pp-fit-compare">
                      <div className="pp-fit-compare__label">Comparing Sizes</div>
                      <div className="pp-fit-compare__cards">
                        {[
                          { sizeKey: fitResult.recommendedSize, data: fitResult.breakdown, isRec: true },
                          { sizeKey: size, data: fitResult.allSizes[size]?.breakdown, isRec: false },
                        ].map(({ sizeKey, data, isRec }) => (
                          <div key={sizeKey} className={'pp-fit-compare__card' + (isRec ? ' is-rec' : '')}>
                            <div className="pp-fit-compare__card-head">
                              <span className="pp-fit-compare__card-size">{sizeKey}</span>
                              {isRec && <span className="pp-fit-compare__rec-pill">Rec</span>}
                            </div>
                            {['chest', 'waist', 'hip'].map(m => {
                              const row = data?.[m]
                              return (
                                <div key={m} className="pp-fit-compare__card-row">
                                  <span className="pp-fit-compare__card-name">{m.charAt(0).toUpperCase() + m.slice(1)}</span>
                                  <div className={`pp-fit-compare__card-val pp-fit-compare__card-val--${labelColor(row?.label)}`}>
                                    <span className="pp-fit-compare__card-ease">{row ? `${row.ease >= 0 ? '+' : ''}${row.ease} cm` : '–'}</span>
                                    <span className="pp-fit-compare__card-lbl">{row?.label || ''}</span>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {sizeGuideOpen && (
                <div className="product-page__size-guide">
                  {sizeGuide === null ? (
                    <div style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', padding: '8px 0', letterSpacing: '0.04em' }}>
                      No size guide available for this product.
                    </div>
                  ) : (
                    <>
                      {(() => {
                        const guideSchema = getSchema(product?.category)
                        const isCm = guideUnit === 'cm'
                        const cmFields = new Set(['chest', 'waist', 'hip', 'inseam', 'foot_length'])
                        const cvt = (val, field) => (isCm || !cmFields.has(field)) ? fmtGuide(val) : fmtGuideIn(val)
                        const lbl = (field, label) => isCm ? label : label.replace('(cm)', '(in)')
                        return (<>
                          {!guideSchema.noFitScore && (
                            <div className="pp-unit-toggle">
                              <button className={`pp-unit-btn${isCm ? ' is-active' : ''}`} onClick={() => {
                                setGuideUnit('cm'); storageSet(STORAGE_KEYS.unit(user?.id), 'metric')
                              }}>cm</button>
                              <button className={`pp-unit-btn${!isCm ? ' is-active' : ''}`} onClick={() => {
                                setGuideUnit('in'); storageSet(STORAGE_KEYS.unit(user?.id), 'imperial')
                              }}>in</button>
                            </div>
                          )}
                          <table className="product-page__size-table">
                          <thead>
                            <tr>
                              <th>Size</th>
                              {visibleFields(guideSchema, sizeGuide).map(f => <th key={f}>{lbl(f, guideSchema.labels[f])}</th>)}
                              {fitResult && <th>Fit</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {Object.keys(sizeGuide)
                              .filter(s => {
                                const row = sizeGuide[s]
                                return sizes.includes(s) && row && typeof row === 'object' && guideSchema.fields.some(f => String(row[f] ?? '').trim())
                              })
                              .sort((a, b) => {
                                const ai = ALL_SIZES.indexOf(a), bi = ALL_SIZES.indexOf(b)
                                if (ai >= 0 && bi >= 0) return ai - bi
                                if (ai >= 0) return -1
                                if (bi >= 0) return 1
                                return a.localeCompare(b)
                              })
                              .map(s => {
                                const sizeScore = fitResult?.allSizes?.[s]
                                return (
                                  <tr key={s} className={s === size ? 'is-active' : ''}>
                                    <td><strong>{s}</strong></td>
                                    {visibleFields(guideSchema, sizeGuide).map(f => <td key={f}>{cvt(sizeGuide[s][f], f)}</td>)}
                                    {fitResult && (
                                      <td className={sizeScore ? `pp-size-fit pp-size-fit--${scoreColor(sizeScore.overall)}` : ''}>
                                        {sizeScore ? sizeScore.overall : '–'}
                                      </td>
                                    )}
                                  </tr>
                                )
                              })
                            }
                          </tbody>
                        </table>
                        </>)
                      })()}
                      <div style={{ marginTop: 10, fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>
                        {getSchema(product?.category).noFitScore ? 'Size conversion chart.' : `Measurements in ${guideUnit}. When between sizes, size up.`}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="product-page__divider" />

            {/* Low stock nudge (buyers only) */}
            {plan !== 'admin' && plan !== 'master' && plan !== 'business' && size && (() => {
              const qty = getSizeStock(product, activeVariant, size)
              if (qty === null || qty === undefined || qty > 5 || qty < 0) return null
              return (
                <div className="pp-stock-nudge">
                  {qty === 0
                    ? `Size ${size} is out of stock`
                    : `Only ${qty} left in size ${size}`}
                </div>
              )
            })()}

            {/* CTAs */}
            <div className="product-page__cta-col">
              {oosError && (
                <div className="pp-oos-error">
                  This size just sold out. Stock updated.
                </div>
              )}
              {plan !== 'admin' && plan !== 'master' && plan !== 'business' && (
                <div className="product-page__cta-row">
                  <button
                    className={'pmodal__save-btn' + (isSaved ? ' is-saved' : '')}
                    onClick={() => user ? onToggleSave?.(product.id, product) : onSignUp?.()}
                    aria-label={isSaved ? 'Saved' : 'Save'}
                    title={isSaved ? 'Saved' : 'Save'}
                  >
                    <svg width="17" height="17" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                      <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                        stroke="currentColor" strokeWidth="1.3" fill={isSaved ? 'currentColor' : 'none'} />
                    </svg>
                  </button>
                  <button
                    ref={inlineCartRef}
                    className={'btn btn--solid pp-cart-btn' + (addedToCart ? ' is-added' : '')}
                    onClick={handleAddToCart}
                    style={{ flex: 1 }}
                    disabled={addedToCart || noColours || product.stock_qty === 0 || (size && isSizeOos(size))}
                  >
                    {noColours || product.stock_qty === 0 || (size && isSizeOos(size)) ? 'Out of Stock' : addedToCart ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3 8l3.5 3.5L13 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        Added to Bag
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M3 4h10l-1.5 7H4.5L3 4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
                          <circle cx="6" cy="13" r="1" fill="currentColor"/>
                          <circle cx="10.5" cy="13" r="1" fill="currentColor"/>
                          <path d="M1.5 2h1.5l2 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                        Add to Bag
                      </>
                    )}
                  </button>
                </div>
              )}
              <button className="pp-tryon-btn" disabled>
                <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M9 3C6.5 3 4.5 5 4.5 7.5c0 3.5 4.5 8 4.5 8s4.5-4.5 4.5-8C13.5 5 11.5 3 9 3z" stroke="currentColor" strokeWidth="1.2"/>
                  <circle cx="9" cy="7.5" r="1.5" fill="currentColor"/>
                </svg>
                Try On
                <span className="pmodal__soon">Coming Soon</span>
              </button>

              {user && plan !== 'admin' && plan !== 'master' && plan !== 'business' && !canEdit && hasPurchased && (
                <div style={{ marginTop: 12 }}>
                  {flagDone ? (
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: '#2a7a4a', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      Report submitted ✓
                      <button
                        disabled={flagRevoking}
                        onClick={async () => {
                          setFlagRevoking(true)
                          await supabase.from('product_flags').delete().eq('product_id', product.id).eq('user_id', user.id)
                          setFlagDone(false)
                          setFlagRevoking(false)
                        }}
                        style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', background: 'none', border: 'none', cursor: flagRevoking ? 'default' : 'pointer', padding: 0, textDecoration: 'underline' }}
                      >{flagRevoking ? 'Withdrawing…' : '· Withdraw'}</button>
                    </span>
                  ) : flagOpen ? (
                    <div style={{ padding: '12px', border: '1px solid var(--hairline)', background: 'var(--surface-2)' }}>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em', color: 'var(--ink-3)', marginBottom: 8 }}>REPORT PRODUCT</div>
                      <textarea
                        style={{ width: '100%', boxSizing: 'border-box', border: '1px solid var(--hairline)', padding: '8px', fontSize: 12, fontFamily: 'inherit', background: 'var(--surface)', color: 'var(--ink)', resize: 'none', outline: 'none' }}
                        rows={3}
                        placeholder="Describe the issue (misleading info, wrong sizing, etc.)"
                        value={flagReason}
                        onChange={e => setFlagReason(e.target.value)}
                        maxLength={300}
                      />
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <button
                          className="btn btn--solid"
                          style={{ fontSize: 11, padding: '6px 14px' }}
                          disabled={flagSubmitting || !flagReason.trim()}
                          onClick={async () => {
                            setFlagSubmitting(true)
                            await supabase.from('product_flags').upsert(
                              { product_id: product.id, user_id: user.id, reason: flagReason.trim(), status: 'open' },
                              { onConflict: 'product_id,user_id' }
                            )
                            setFlagDone(true)
                            setFlagOpen(false)
                            setFlagSubmitting(false)
                          }}
                        >{flagSubmitting ? 'Submitting…' : 'Submit'}</button>
                        <button className="btn btn--ghost" style={{ fontSize: 11, padding: '6px 14px' }} onClick={() => { setFlagOpen(false); setFlagReason('') }}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setFlagOpen(true)}
                      style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, letterSpacing: '0.04em', textDecoration: 'underline' }}
                    >Report Product</button>
                  )}
                </div>
              )}
            </div>

            {/* Inventory. Visible to owner / admin / master */}
            {canEdit && (
              <div className="pp-inventory">
                <div className="pp-inventory__head">
                  <span className="product-page__label" style={{ marginBottom: 0 }}>Inventory</span>
                  {activeVariant?.color && (
                    <span className="pp-inventory__variant-label" style={{ background: activeVariant.color }} />
                  )}
                </div>
                <div className="pp-inventory__grid">
                  {(() => {
                    const ss = product.variants?.length
                      ? (activeVariant?.size_stock || {})
                      : (product.size_stock || {})
                    return sizes.map(s => {
                      const qty = ss[s]
                      const unlimited = qty === undefined
                      const oos = qty === 0
                      const low = qty > 0 && qty <= 3
                      return (
                        <span key={s} className={
                          'pp-inventory__cell' +
                          (oos ? ' is-oos' : low ? ' is-low' : unlimited ? ' is-unlimited' : '')
                        }>
                          <span className="pp-inventory__qty">{unlimited ? '∞' : qty}</span>
                          <span className="pp-inventory__size-lbl">{s}</span>
                        </span>
                      )
                    })
                  })()}
                </div>
              </div>
            )}

            {/* Seller, delivery, returns and payment */}
            {!['admin', 'master', 'business'].includes(plan) && (
              <dl className="pp-facts">
                <div className="pp-facts__row">
                  <dt>Sold By</dt>
                  <dd>{product.owner_id ? <Link to={`/brand/${product.owner_id}`}>{product.brand}</Link> : product.brand}</dd>
                </div>
                <div className="pp-facts__row">
                  <dt>Delivery</dt>
                  <dd>{sellerFee == null ? 'Set by the seller' : Number(sellerFee) === 0 ? 'Free from this seller' : `S$${Number(sellerFee).toFixed(2)} from this seller`}, Singapore only</dd>
                </div>
                <div className="pp-facts__row">
                  <dt>Returns</dt>
                  <dd>Within 14 days of delivery, unworn with tags on. <Link to="/refund-policy">Return policy</Link></dd>
                </div>
                <div className="pp-facts__row">
                  <dt>Payment</dt>
                  <dd>Request to buy. Nothing is charged in SureFit. The seller confirms, then sends you a payment link.</dd>
                </div>
              </dl>
            )}

            {/* Product details */}
            <div className="product-page__details">
              {['admin', 'master', 'business'].includes(plan) && (
                <div className="product-page__detail-row">
                  <span className="product-page__detail-key">Product ID</span>
                  <span className="product-page__detail-val">{product.id}</span>
                </div>
              )}
              <div className="product-page__detail-row">
                <span className="product-page__detail-key">Category</span>
                <span className="product-page__detail-val">{product.category}</span>
              </div>
              <div className="product-page__detail-row">
                <span className="product-page__detail-key">Brand</span>
                <span className="product-page__detail-val">
                  {product.owner_id
                    ? <Link to={`/brand/${product.owner_id}`} className="pp-brand-link">{product.brand}</Link>
                    : product.brand
                  }
                </span>
              </div>
            </div>

            {product.tags?.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 16 }}>
                {product.tags.map(t => (
                  <span key={t} className="biz-badge" style={{ fontSize: 10 }}>{t}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="product-page__reviews">
        <div className="product-page__section-head">
          <div><p lang="ko" className="sf-ko">구매 후기</p><h2 className="product-page__section-title">Reviews</h2></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {reviews.length > 1 && (
              <select
                className="pp-review-sort"
                aria-label="Sort reviews"
                value={reviewSort}
                onChange={e => setReviewSort(e.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            )}
            {canReview && !myReview && !showReviewForm && !editingMyReview && (
              <button className="btn btn--ghost" onClick={() => setShowReviewForm(true)}>Write a Review</button>
            )}
            {canReview && myReview && !editingMyReview && (
              <button className="btn btn--ghost" onClick={() => setEditingMyReview(true)}>Edit your review</button>
            )}
            {user && !hasDeliveredOrder && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
              <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.04em' }}>
                Buy This Piece to Review It
              </span>
            )}
          </div>
        </div>

        {reviews.length > 0 && (
          <div className="product-page__rating-summary">
            <div className="product-page__rating-big">
              <div style={{ fontFamily: 'var(--display)', fontSize: 64, fontWeight: 200, lineHeight: 1, color: 'var(--ink)' }}>{avgRating}</div>
              <Stars rating={Math.round(avgRating)} />
              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', marginTop: 8 }}>
                {reviews.length} Review{reviews.length !== 1 ? 's' : ''}
              </div>
            </div>
            <div className="product-page__rating-bars" style={{ cursor: 'pointer' }}>
              {ratingFilter !== null && (
                <button className="pp-review-filter-clear" onClick={() => setRatingFilter(null)}>
                  Showing {ratingFilter}★ only, clear ×
                </button>
              )}
              {ratingCounts.map(({ n, count }) => (
                <div key={n} onClick={() => setRatingFilter(ratingFilter === n ? null : n)} style={{ opacity: ratingFilter !== null && ratingFilter !== n ? 0.4 : 1, transition: 'opacity 150ms' }}>
                  <RatingBar label={n} count={count} total={reviews.length} />
                </div>
              ))}
            </div>
          </div>
        )}

        {canReview && (showReviewForm || editingMyReview) && (
          <div className="product-page__review-form-wrap">
            <ReviewForm
              productId={product.id}
              user={user}
              initialRating={editingMyReview && myReview ? myReview.rating : 0}
              initialBody={editingMyReview && myReview ? (myReview.body || '') : ''}
              initialImageUrl={editingMyReview && myReview ? (myReview.image_url || null) : null}
              isEdit={editingMyReview}
              onSubmitted={() => { setShowReviewForm(false); setEditingMyReview(false); fetchReviews() }}
            />
          </div>
        )}

        {!reviewsLoading && reviews.length === 0 && !showReviewForm && (
          <div className="product-page__empty-reviews">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true" style={{ opacity: 0.25, marginBottom: 12 }}>
              <path d="M16 3l2.8 5.6 6.2.9-4.5 4.4 1.1 6.2L16 17l-5.6 3 1.1-6.2L7 9.5l6.2-.9z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
            </svg>
            <p style={{ margin: 0 }}>No reviews yet.{canReview ? ' Be the first.' : ''}</p>
          </div>
        )}

        {sortedReviews.some(r => !r.body?.trim()) && (
          <p className="product-page__review-note">
            {sortedReviews.filter(r => !r.body?.trim()).length} rating{sortedReviews.filter(r => !r.body?.trim()).length !== 1 ? 's' : ''} without a written review {sortedReviews.filter(r => !r.body?.trim()).length !== 1 ? 'are' : 'is'} counted in the score above.
          </p>
        )}
        <div className="product-page__review-list">
          {sortedReviews.filter(r => r.body?.trim() || r.user_id === user?.id || plan === 'admin' || plan === 'master').map(r => (
            <div key={r.id} className="product-page__review">
              <div className="product-page__review-head">
                <Avatar name={reviewProfiles[r.user_id]?.display_name || 'A'} avatarUrl={reviewProfiles[r.user_id]?.avatar_url} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 7 }}>
                    <Stars rating={r.rating} size="md" />
                    {verifiedBuyerIds.has(r.user_id) && (
                      <span className="pp-verified-badge">✓ Verified purchase</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="pp-reviewer-name">
                      {reviewProfiles[r.user_id]?.display_name || 'Anonymous'}
                    </span>
                    {r.user_id === user?.id && (
                      <span className="biz-badge" style={{ fontSize: 11 }}>You</span>
                    )}
                    {r.created_at && !Number.isNaN(new Date(r.created_at).getTime()) && (
                      <span className="pp-review-date">
                        {new Date(r.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    )}
                    {(plan === 'admin' || plan === 'master') && (
                      confirmDeleteReview === r.id ? (
                        <>
                          <button className="pp-review-delete pp-review-delete--confirm" onClick={() => handleDeleteReview(r.id)}>Confirm?</button>
                          <button className="pp-review-delete pp-review-delete--cancel" onClick={() => setConfirmDeleteReview(null)}>×</button>
                        </>
                      ) : (
                        <button className="pp-review-delete" onClick={() => setConfirmDeleteReview(r.id)}>Delete</button>
                      )
                    )}
                  </div>
                </div>
              </div>
              {r.body && <p className="product-page__review-body">{r.body}</p>}
              {r.image_url && (
                <img src={r.image_url} alt="Review" style={{ marginTop: 10, width: 120, height: 120, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--hairline)', display: 'block' }} />
              )}

              {/* Owner reply */}
              {r.reply && replyingTo !== r.id && (
                <div className="pp-review-reply">
                  <div className="pp-review-reply__head">
                    <span className="pp-review-reply__label">Response from seller</span>
                    {(isProductOwner || plan === 'admin' || plan === 'master') && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        {isProductOwner && (
                          <button className="pp-review-delete" onClick={() => { setReplyingTo(r.id); setReplyText(r.reply) }}>Edit</button>
                        )}
                        <button className="pp-review-delete" onClick={() => handleDeleteReply(r.id)}>Delete</button>
                      </div>
                    )}
                  </div>
                  <p className="pp-review-reply__body">{r.reply}</p>
                </div>
              )}

              {/* Reply input for owner */}
              {isProductOwner && !r.reply && replyingTo !== r.id && (
                <button className="pp-review-reply-btn" onClick={() => { setReplyingTo(r.id); setReplyText('') }}>Reply</button>
              )}
              {isProductOwner && replyingTo === r.id && (
                <div className="pp-review-reply-form">
                  <textarea
                    className="biz-form__input biz-form__textarea"
                    placeholder="Write a public response to this review…"
                    value={replyText}
                    onChange={e => setReplyText(e.target.value)}
                    rows={3}
                    style={{ resize: 'none', fontSize: 13 }}
                    autoFocus
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn--solid" style={{ fontSize: 12, padding: '7px 16px' }} onClick={() => handleSubmitReply(r.id)} disabled={!replyText.trim()}>Post reply</button>
                    <button className="btn btn--ghost" style={{ fontSize: 12, padding: '7px 16px' }} onClick={() => { setReplyingTo(null); setReplyText('') }}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      {plan !== 'business' && plan !== 'admin' && plan !== 'master' && recs.length > 0 && (
        <div className="product-page__recs">
          <p lang="ko" className="sf-ko">함께 보면 좋은 상품</p>
          <h2 className="product-page__section-title" style={{ marginBottom: 20 }}>You May Also Like</h2>
          <div className="pp-recs-row" tabIndex={0} role="region" aria-label="More pieces, scroll sideways">
            {recs.map(p => (
              <RecCard key={p.id} product={p} onClick={() => navigate(`/product/${p.id}`, { state: { from: backLabel, backTo } })} />
            ))}
          </div>
        </div>
      )}

      {/* More from this brand */}
      {plan !== 'business' && plan !== 'admin' && plan !== 'master' && moreBrand.length > 0 && (
        <div className="product-page__recs">
          <div className="product-page__section-head" style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 20 }}>
            <h2 className="product-page__section-title">More from {product.brand}</h2>
            <Link to={`/brand/${product.owner_id}`} className="pp-link-btn">View Label</Link>
          </div>
          <div className="pp-recs-row" tabIndex={0} role="region" aria-label="More pieces, scroll sideways">
            {moreBrand.map(p => (
              <RecCard key={p.id} product={p} onClick={() => navigate(`/product/${p.id}`, { state: { from: backLabel, backTo } })} />
            ))}
          </div>
        </div>
      )}

      {/* Recently viewed */}
      {plan !== 'business' && plan !== 'admin' && plan !== 'master' && recentlyViewed.length > 0 && (
        <div className="product-page__recs">
          <h2 className="product-page__section-title" style={{ marginBottom: 20 }}>Recently Viewed</h2>
          <div className="pp-recs-row" tabIndex={0} role="region" aria-label="More pieces, scroll sideways">
            {recentlyViewed.map(p => (
              <RecCard key={p.id} product={p} onClick={() => navigate(`/product/${p.id}`, { state: { from: backLabel, backTo } })} />
            ))}
          </div>
        </div>
      )}

      {zoomOpen && activeImage && (
        <div className="pp-zoom-overlay" onClick={() => setZoomOpen(false)}>
          <button className="pp-zoom-close" onClick={() => setZoomOpen(false)} aria-label="Close zoom">×</button>
          <div className="pp-zoom-panel" onClick={e => e.stopPropagation()}>
            <img src={activeImage} alt={product.name} className="pp-zoom-img" />
          </div>
        </div>
      )}

      <ProductModal
        product={recSelected}
        isSaved={savedItems.includes(recSelected?.id)}
        onToggleSave={onToggleSave}
        onClose={() => setRecSelected(null)}
        user={user}
        plan={plan}
        onAddToCart={onAddToCart}
        onSignUp={onSignUp}
      />

      {/* Product edit modal */}
      {canEdit && editProduct && (
        <div className="brand-product-modal-overlay" onClick={e => { if (e.target === e.currentTarget) { setEditProduct(null); setSaveResult(null) } }}>
          <div className="brand-product-modal">
            <div className="brand-product-modal__header">
              <div className="brand-product-modal__title">
                {saveResult ? (saveResult.published ? 'Product published' : 'Product saved') : `Editing: ${editProduct.name}`}
              </div>
              <button className="brand-product-modal__close" onClick={() => { setEditProduct(null); setSaveResult(null) }}>×</button>
            </div>
            <div className="brand-product-modal__body">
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
                  <p className="bp-save-result__status">
                    {saveResult.published ? 'Your product is live' : 'Saved as draft'}
                  </p>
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
                    <button type="button" className="pf__actions-cancel" onClick={() => setSaveResult(null)}>Keep editing</button>
                    <button type="button" className="pf__actions-save" onClick={() => { setEditProduct(null); setSaveResult(null) }}>Done</button>
                  </div>
                </div>
              ) : (
                <ProductForm
                  initial={editProduct}
                  onSave={handleProductSave}
                  onCancel={() => { setEditProduct(null); setSaveResult(null) }}
                  onDelete={handleProductDelete}
                  saving={productSaving}
                  brandName={editProduct.brand}
                  isBusiness={plan === 'business'}
                  businesses={businesses}
                  brandRawGuide={brandRawGuide}
                />
              )}
            </div>
          </div>
        </div>
      )}
      {product && plan !== 'business' && plan !== 'admin' && plan !== 'master' && !noColours && product.stock_qty !== 0 && (
        <div className={'pp-sticky-cart' + (inlineCartVisible ? ' is-hidden' : '')} aria-hidden={inlineCartVisible || undefined}>
          <div className="pp-sticky-cart__info">
            <span className="pp-sticky-cart__name">{product.name}</span>
            {size && <span className="pp-sticky-cart__size">Size {size}</span>}
          </div>
          <button
            className={'btn btn--solid pp-sticky-cart__btn' + (addedToCart ? ' is-added' : '')}
            onClick={handleAddToCart}
            disabled={addedToCart || (size && isSizeOos(size))}
          >
            {addedToCart ? 'Added to Bag' : size && isSizeOos(size) ? 'Out of Stock' : 'Add to Bag'}
          </button>
        </div>
      )}
      {showBackToTop && (
        <button className="back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 12V4M4 8l4-4 4 4"/></svg>
        </button>
      )}
    </div>
  )
}
