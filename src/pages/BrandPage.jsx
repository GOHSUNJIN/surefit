import { useState, useEffect, useMemo, useRef } from 'react'
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom'
import { useMetaTags } from '../lib/useMetaTags.js'
import { supabase } from '../lib/supabase.js'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'
import ProductForm, { ALL_SIZES, BUCKET } from '../components/ProductForm.jsx'
import ImageCropModal from '../components/ImageCropModal.jsx'
import ProductSkeleton from '../components/ProductSkeleton.jsx'
import { hasFilledGuide, extractDefaultGuide } from '../lib/parseGuide.js'
import { getSchema, SHOE_SIZES, APPAREL_SIZES, visibleFields } from '../lib/guideSchema.js'
import { fmtGuide, fmtGuideIn } from '../lib/units.js'
import { STORAGE_KEYS, storageGet, storageSet } from '../lib/storage.js'

const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram', icon: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
    </svg>
  )},
  { key: 'tiktok', label: 'TikTok', icon: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>
    </svg>
  )},
  { key: 'twitter', label: 'X / Twitter', icon: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.74l7.73-8.835L1.254 2.25H8.08l4.259 5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  )},
  { key: 'facebook', label: 'Facebook', icon: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
    </svg>
  )},
  { key: 'website', label: 'Website', icon: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/>
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  )},
]

const isLive = (p, brandGuide) =>
  p.published !== false &&
  (p.variants?.length > 0 || p.swatches?.length > 0) &&
  (hasFilledGuide(p.size_guide) || hasFilledGuide(extractDefaultGuide(brandGuide, p.category)))

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
]


function parseBrandGuideData(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (raw._v === 2) return { apparel: raw.apparel || {}, pants: raw.pants || {}, shoes: raw.shoes || {} }
  return { apparel: raw, pants: {}, shoes: {} }
}



export default function BrandPage({ user, plan, savedItems = [], onToggleSave, onSignUp, onAddToCart, onDisplayNameChange, onAvatarChange, onAddToHistory }) {
  const { brandId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const backTo = location.state?.from === 'users' ? '/users' : '/catalog'
  const backLabel = location.state?.from === 'users' ? 'Users' : 'Catalog'
  const [brand, setBrand] = useState(null)
  const [products, setProducts] = useState([])
  const [avgRating, setAvgRating] = useState(null)
  const [reviewCount, setReviewCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All')
  const [sort, setSort] = useState('featured')
  const [selected, setSelected] = useState(null)
  const [shareCopied, setShareCopied] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [guideUnit, setGuideUnit] = useState(() => {
    if (!user) return 'cm'
    return storageGet(STORAGE_KEYS.unit(user.id)) === 'imperial' ? 'in' : 'cm'
  })

  // Owner inline-edit state
  const [editName, setEditName] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editCoverUrl, setEditCoverUrl] = useState(null)
  const [editAvatarUrl, setEditAvatarUrl] = useState(null)
  const [coverUploading, setCoverUploading] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [cropConfig, setCropConfig] = useState(null)
  const coverInputRef = useRef(null)
  const avatarInputRef = useRef(null)

  const [socialsOpen, setSocialsOpen] = useState(false)
  const socialsRef = useRef(null)

  // Product editing
  const [editProduct, setEditProduct] = useState(null)
  const [productSaving, setProductSaving] = useState(false)
  const [saveResult, setSaveResult] = useState(null)
  const [brandSizeGuide, setBrandSizeGuide] = useState(null)
  const [guestBrandGuide, setGuestBrandGuide] = useState(null)
  const [brandOwnerPlan, setBrandOwnerPlan] = useState(null)
  const [fitProfile, setFitProfile] = useState(null)

  const isOwner = user?.id === brandId && (plan === 'business' || plan === 'admin' || plan === 'master')
  const canEditProducts = isOwner
    || plan === 'master'
    || (plan === 'admin' && brandOwnerPlan !== null && brandOwnerPlan !== 'master')

  useEffect(() => {
    setLoading(true)
    setBrand(null)
    setProducts([])
    setAvgRating(null)
    setReviewCount(0)
    setFitProfile(null)
    setActiveCategory('All')
    setSort('featured')
    setEditName('')
    setEditBio('')
    setEditCoverUrl(null)
    setEditAvatarUrl(null)
    setBrandOwnerPlan(null)
    setGuestBrandGuide(null)
    setBrandSizeGuide(null)
    Promise.all([
      supabase.from('profiles').select('display_name, avatar_url, brand_bio, brand_cover_url, social_links, default_size_guide').eq('user_id', brandId).limit(1),
      supabase.from('products').select('*').eq('owner_id', brandId).eq('published', true).order('id'),
      supabase.from('subscriptions').select('plan').eq('user_id', brandId).single(),
    ]).then(async ([{ data: profileRows }, { data: prods }, { data: ownerSub }]) => {
      setBrandOwnerPlan(ownerSub?.plan || 'free')
      const profile = profileRows?.[0] || null
      const list = prods || []
      setBrand(profile || (list[0] ? { display_name: list[0].brand } : null))
      setGuestBrandGuide(profile?.default_size_guide || null)
      // If viewer is owner/admin, Effect 2 fetches the full list (incl. drafts). Skip here to avoid a race.
      const viewerCanEdit = plan === 'admin' || plan === 'master' || (user?.id === brandId && plan === 'business')
      if (!viewerCanEdit) setProducts(list)
      if (list.length > 0) {
        const ids = list.map(p => p.id)
        const [{ data: reviews }, { data: feedbacks }] = await Promise.all([
          supabase.from('reviews').select('rating').in('product_id', ids),
          supabase.from('orders').select('fit_feedback').in('product_id', ids).not('fit_feedback', 'is', null),
        ])
        if (reviews?.length) {
          setReviewCount(reviews.length)
          setAvgRating((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
        }
        if (feedbacks?.length >= 5) {
          const upCount = feedbacks.filter(f => f.fit_feedback === 'up').length
          const pct = Math.round((upCount / feedbacks.length) * 100)
          setFitProfile({ total: feedbacks.length, upPct: pct })
        }
      }
      setLoading(false)
    })
  }, [brandId])

  useEffect(() => {
    if (!socialsOpen) return
    const handler = (e) => { if (socialsRef.current && !socialsRef.current.contains(e.target)) setSocialsOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [socialsOpen])

  // Initialize owner edit state once both brand data and auth are ready.
  // Runs in a separate effect so it still fires even if auth resolves after the fetch.
  useEffect(() => {
    if (!isOwner || !brand) return
    setEditName(brand.display_name || '')
    setEditBio(brand.brand_bio || '')
    setEditCoverUrl(brand.brand_cover_url || null)
    setEditAvatarUrl(brand.avatar_url || null)
  }, [brand, isOwner])

  // Owner or admin/master: load all products (incl. drafts) and brand size guide.
  useEffect(() => {
    if (!isOwner && plan !== 'admin' && plan !== 'master') return
    supabase.from('products').select('*').eq('owner_id', brandId).order('id')
      .then(({ data }) => { if (data) setProducts(data) })
    supabase.from('profiles').select('default_size_guide').eq('user_id', brandId).limit(1)
      .then(({ data }) => { setBrandSizeGuide(data?.[0]?.default_size_guide || null) })
  }, [isOwner, plan, brandId])

  const persistProfile = (patch = {}) =>
    supabase.from('profiles')
      .upsert({
        user_id: user.id,
        display_name: editName.trim(),
        brand_bio: editBio,
        brand_cover_url: editCoverUrl,
        avatar_url: editAvatarUrl,
        updated_at: new Date().toISOString(),
        ...patch,
      }, { onConflict: 'user_id' })
      .then(({ error }) => { if (error) console.error('persistProfile error:', error) })

  const handleCoverUpload = async (fileOrBlob, extOverride) => {
    if (!fileOrBlob) return
    setCoverUploading(true)
    const ext = extOverride || (fileOrBlob.name ? fileOrBlob.name.split('.').pop() : 'jpg')
    const contentType = fileOrBlob.type || 'image/jpeg'
    const path = `${user.id}/brand-cover.${ext}`
    await supabase.storage.from(BUCKET).upload(path, fileOrBlob, { upsert: true, contentType })
    const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(path)
    const url = `${publicUrl}?t=${Date.now()}`
    setEditCoverUrl(url)
    persistProfile({ brand_cover_url: url })
    setCoverUploading(false)
  }

  const handleProductSave = async (form) => {
    setProductSaving(true)
    const isEdit = !!(form.id && products.find(p => p.id === form.id))

    const uploadedVariants = []
    for (const v of form.variants || []) {
      let image_url = v.image_url
      if (v._file) {
        const colorKey = v.color.replace('#', '')
        const ext = v._file.name.split('.').pop()
        const path = `${form.id}/variant-${colorKey}.${ext}`
        const { error: uploadError } = await supabase.storage
          .from(BUCKET).upload(path, v._file, { upsert: true, contentType: v._file.type })
        if (uploadError) { setProductSaving(false); return }
        image_url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
      }
      uploadedVariants.push({ color: v.color, image_url, sizes: v.sizes || ALL_SIZES })
    }

    const payload = {
      id: form.id, name: form.name, category: form.category, brand: form.brand,
      price: form.price,
      swatch: uploadedVariants[0]?.color || '#2a2622',
      swatches: uploadedVariants.map(v => v.color),
      variants: uploadedVariants,
      garment_image_url: uploadedVariants[0]?.image_url || '',
      sizes: [...new Set(uploadedVariants.flatMap(v => v.sizes || ALL_SIZES))],
      han: form.han, is_new: form.is_new,
      gender: form.gender, tags: form.tags,
      description: form.description,
      size_guide: form.size_guide || null,
      published: form.published !== false,
      sale_price: form.sale_price || null,
      sale_ends_at: form.sale_ends_at || null,
      ...(!isEdit ? { owner_id: user.id } : {}),
    }

    const { error } = isEdit
      ? await supabase.from('products').update(payload).eq('id', payload.id)
      : await supabase.from('products').insert(payload)

    if (!error) {
      const { data } = await supabase.from('products').select('*').eq('owner_id', brandId).order('id')
      if (data) {
        setProducts(data)
        const saved = data.find(p => p.id === payload.id)
        if (saved) setEditProduct(saved)
      }

      const reasons = []
      if (!(form.variants?.length > 0)) reasons.push('Add at least one colour with product photos')
      else if (!form.variants.some(v => v.image_url || v.image_urls?.length > 0)) reasons.push('Add photos to at least one colour variant')
      if (!hasFilledGuide(form.size_guide) && !hasFilledGuide(extractDefaultGuide(brandSizeGuide || guestBrandGuide, form.category))) reasons.push('Add a size guide (or set a brand default in Settings)')
      const readyButUnpublished = reasons.length === 0 && form.published === false
      setSaveResult({ name: form.name, published: form.published !== false, readyButUnpublished, reasons })
    }
    setProductSaving(false)
  }

  const handleProductDelete = async (id) => {
    await supabase.storage.from(BUCKET).remove([`${id}.jpg`, `${id}.jpeg`, `${id}.png`, `${id}.webp`])
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (!error) {
      setProducts(prev => prev.filter(p => p.id !== id))
      setEditProduct(null)
    }
  }

  const handleAvatarUpload = async (fileOrBlob, extOverride) => {
    if (!fileOrBlob) return
    setAvatarUploading(true)
    const ext = extOverride || (fileOrBlob.name ? fileOrBlob.name.split('.').pop() : 'jpg')
    const contentType = fileOrBlob.type || 'image/jpeg'
    const path = `${user.id}/avatar.${ext}`
    await supabase.storage.from('avatars').upload(path, fileOrBlob, { upsert: true, contentType })
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    const url = `${publicUrl}?t=${Date.now()}`
    setEditAvatarUrl(url)
    onAvatarChange?.(url)
    persistProfile({ avatar_url: url })
    setAvatarUploading(false)
  }

  const categories = useMemo(() => {
    const cats = [...new Set(products.map(p => p.category))].sort()
    return cats.length > 1 ? ['All', ...cats] : cats
  }, [products])

  const filtered = useMemo(() => {
    let list = (activeCategory === 'All' ? products : products.filter(p => p.category === activeCategory))
      .filter(p => canEditProducts ? true : isLive(p, guestBrandGuide))
    if (sort === 'featured')   list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    if (sort === 'price-asc')  list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'newest')     list = [...list].sort((a, b) => (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0))
    return list
  }, [products, activeCategory, sort, canEditProducts, guestBrandGuide])

  const pubCount = products.filter(p => canEditProducts ? p.published !== false : isLive(p, guestBrandGuide)).length

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2000)
    })
  }

  const hasSocials = !isOwner && brand?.social_links && Object.values(brand.social_links).some(v => v?.trim())
  const brandName = isOwner ? (editName || '–') : (brand?.display_name || '–')
  useMetaTags({
    title: brand ? brandName : null,
    description: brand?.brand_bio ? `${brandName}. ${brand.brand_bio}` : brand ? `Shop ${brandName} on SureFit` : null,
    image: brand?.avatar_url || brand?.brand_cover_url || null,
  })
  const initial = brandName[0]?.toUpperCase()

  return (
    <>
    {cropConfig && (
      <ImageCropModal
        file={cropConfig.file}
        aspectRatio={cropConfig.ratio}
        onCancel={() => setCropConfig(null)}
        onConfirm={blob => { cropConfig.onConfirm(blob); setCropConfig(null) }}
      />
    )}
    <div className="brand-page">
      {/* Hidden file inputs for owner uploads */}
      {isOwner && (
        <>
          <input ref={coverInputRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => { if (e.target.files[0]) { setCropConfig({ file: e.target.files[0], ratio: 3, onConfirm: blob => handleCoverUpload(blob, 'jpg') }); e.target.value = '' } }} />
          <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => { if (e.target.files[0]) { setCropConfig({ file: e.target.files[0], ratio: 1, onConfirm: blob => handleAvatarUpload(blob, 'jpg') }); e.target.value = '' } }} />
        </>
      )}

      {/* Owner bar */}
      {isOwner && !loading && (
        <div className="brand-page__owner-bar">
          <span className="brand-page__owner-label">Your brand page. Click to edit.</span>
          <div className="brand-page__owner-actions">
            <button className="brand-page__owner-btn brand-page__owner-btn--primary" onClick={() => setEditProduct({})}>+ Add product</button>
          </div>
        </div>
      )}

      {/* Cover image */}
      {!loading && (
        isOwner ? (
          <div
            className={'brand-page__cover brand-page__cover--editable' + (!editCoverUrl ? ' brand-page__cover--no-image' : '')}
            onClick={() => !coverUploading && coverInputRef.current?.click()}
          >
            {editCoverUrl && <img src={editCoverUrl} alt="" className="brand-page__cover-img" />}
            <div className="brand-page__cover-overlay">
              {coverUploading
                ? <div className="avatar-upload__spinner" />
                : <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                      <circle cx="12" cy="13" r="4"/>
                    </svg>
                    <span>{editCoverUrl ? 'Change cover' : 'Upload cover'}</span>
                  </>
              }
            </div>
            {editCoverUrl && !coverUploading && (
              <button
                className="brand-page__cover-remove"
                onClick={e => { e.stopPropagation(); setEditCoverUrl(null); persistProfile({ brand_cover_url: null }) }}
                aria-label="Remove Cover"
              >×</button>
            )}
          </div>
        ) : (
          <div className={'brand-page__cover' + (!brand?.brand_cover_url ? ' brand-page__cover--empty' : '')}>
            {brand?.brand_cover_url && <img src={brand.brand_cover_url} alt="" className="brand-page__cover-img" />}
          </div>
        )
      )}

      <div className="brand-page__inner">

        {location.state?.from && (
          <div className="brand-page__crumb">
            <Link to={backTo} className="catalog-page__back">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              {backLabel}
            </Link>
            <span className="catalog-page__sep">/</span>
            <span>{loading ? '…' : brandName}</span>
          </div>
        )}

        <div className="brand-page__head">
          <div className="brand-page__hero">
            <div className="brand-page__hero-left">
              <div className="brand-page__identity">
                {/* Avatar */}
                {isOwner ? (
                  <div className="brand-page__avatar-wrap">
                    <div
                      className="profile-edit__avatar-wrap profile-edit__avatar-wrap--lg brand-page__logo"
                      onClick={() => !avatarUploading && avatarInputRef.current?.click()}
                    >
                      {editAvatarUrl
                        ? <img src={editAvatarUrl} alt="" className="profile-edit__avatar-img" />
                        : <div className="profile-edit__avatar-init">{initial}</div>
                      }
                      <div className="profile-edit__avatar-overlay">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                          <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                          <circle cx="12" cy="13" r="4"/>
                        </svg>
                      </div>
                      {avatarUploading && <div className="profile-edit__avatar-spin"><div className="avatar-upload__spinner" /></div>}
                    </div>
                    {editAvatarUrl && !avatarUploading && (
                      <button
                        className="brand-page__avatar-remove"
                        onClick={() => { setEditAvatarUrl(null); onAvatarChange?.(null); persistProfile({ avatar_url: null }) }}
                        aria-label="Remove Profile Picture"
                      >×</button>
                    )}
                  </div>
                ) : (
                  brand?.avatar_url
                    ? <img src={brand.avatar_url} alt="" className="brand-page__logo" />
                    : <div className="brand-page__logo brand-page__logo--init">{initial}</div>
                )}

                {/* Name + kicker */}
                <div style={{ minWidth: 0 }}>
                  <div className="section__kicker" style={{ marginBottom: 10 }}>
                    <span>BRAND PROFILE</span>
                  </div>
                  {isOwner ? (
                    <input
                      className="profile-inline-input profile-inline-input--brand-name"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      onBlur={() => {
                        const name = editName.trim()
                        persistProfile({})
                        onDisplayNameChange?.(name)
                        if (name) {
                          supabase.from('products').update({ brand: name }).eq('owner_id', user.id)
                            .then(({ error }) => { if (error) console.error('product brand sync error:', error) })
                          setProducts(prev => prev.map(p => ({ ...p, brand: name })))
                        }
                      }}
                      placeholder="Your brand name"
                      maxLength={60}
                    />
                  ) : (
                    <h1 className="brand-page__name">
                      {loading ? <span style={{ opacity: 0.2 }}>…</span> : brandName}
                    </h1>
                  )}
                </div>
              </div>

              {/* Bio */}
              {isOwner ? (
                <textarea
                  className="profile-inline-input profile-inline-input--brand-bio"
                  value={editBio}
                  onChange={e => setEditBio(e.target.value)}
                  onBlur={() => persistProfile({})}
                  placeholder="A brief description of your brand…"
                  rows={3}
                  maxLength={280}
                  style={{ marginTop: 20 }}
                />
              ) : (
                brand?.brand_bio && <p className="brand-page__bio">{brand.brand_bio}</p>
              )}

              {!loading && pubCount > 0 && (
                <div className="brand-page__stats">
                  <div className="brand-page__stat-item">
                    <span className="brand-page__stat-num">{pubCount}</span>
                    <span className="brand-page__stat-label">{pubCount === 1 ? 'piece' : 'pieces'}</span>
                  </div>
                  {avgRating && (
                    <div className="brand-page__stat-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true" style={{ flexShrink: 0, marginTop: -1 }}>
                          <path d="M8 1l1.8 3.6 4 .6-2.9 2.8.7 4L8 10l-3.6 2 .7-4L2.2 5.2l4-.6z" fill="var(--accent,#c8a96e)" stroke="var(--accent,#c8a96e)" strokeWidth="1"/>
                        </svg>
                        <span className="brand-page__stat-num">{avgRating}</span>
                      </div>
                      <span className="brand-page__stat-label">{reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}</span>
                    </div>
                  )}
                  {fitProfile && (
                    <div className="brand-page__stat-item brand-page__stat-item--fit">
                      <span className="brand-page__stat-num" style={{ color: fitProfile.upPct >= 70 ? 'var(--ink)' : fitProfile.upPct >= 45 ? 'var(--accent-text)' : '#A23A2A' }}>
                        {fitProfile.upPct}%
                      </span>
                      <span className="brand-page__stat-label">
                        {fitProfile.upPct >= 70 ? 'say it fits well' : fitProfile.upPct >= 45 ? 'mixed fit reviews' : 'say sizing is off'}
                        <span style={{ color: 'var(--ink-3)', marginLeft: 4 }}>({fitProfile.total})</span>
                      </span>
                    </div>
                  )}
                  {categories.filter(c => c !== 'All').map(c => (
                    <div key={c} className="brand-page__stat-item brand-page__stat-item--cat">
                      <span className="brand-page__stat-cat">{c}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Brand size guide */}
        {(() => {
          const rawGuide = guestBrandGuide || brandSizeGuide
          const guideData = parseBrandGuideData(rawGuide)
          if (!guideData) return null
          const hasApparel = hasFilledGuide(guideData.apparel)
          const hasBottoms = hasFilledGuide(guideData.pants)
          const hasShoes   = hasFilledGuide(guideData.shoes)
          if (!hasApparel && !hasBottoms && !hasShoes) return null

          const isCm = guideUnit === 'cm'
          const cmFields = new Set(['chest', 'waist', 'hip', 'inseam', 'foot_length'])
          const cvt = (val, field) => (isCm || !cmFields.has(field)) ? fmtGuide(val) : fmtGuideIn(val)
          const lbl = (field, label) => isCm ? label : label.replace('(cm)', '(in)')
          const sortRows = (keys, ref) => [...keys].sort((a, b) => {
            const ai = ref.indexOf(a), bi = ref.indexOf(b)
            if (ai >= 0 && bi >= 0) return ai - bi
            if (ai >= 0) return -1
            if (bi >= 0) return 1
            return a.localeCompare(b)
          })
          const renderSection = (title, data, category, ref) => {
            if (!hasFilledGuide(data)) return null
            const schema = getSchema(category)
            return (
              <div className="brand-guide__section" key={title}>
                <div className="brand-guide__section-title">{title}</div>
                <div className="brand-guide__table-wrap">
                  <table className="product-page__size-table">
                    <thead>
                      <tr>
                        <th>Size</th>
                        {visibleFields(schema, data).map(f => <th key={f}>{lbl(f, schema.labels[f])}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {sortRows(Object.keys(data), ref).map(s => {
                        const row = data[s]
                        if (!row || !schema.fields.some(f => String(row[f] ?? '').trim())) return null
                        return (
                          <tr key={s}>
                            <td><strong>{s}</strong></td>
                            {visibleFields(schema, data).map(f => <td key={f}>{cvt(row[f], f)}</td>)}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          }

          return (
            <div className="brand-guide">
              <button className="brand-guide__toggle" onClick={() => setGuideOpen(v => !v)}>
                <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <rect x="1" y="3" width="14" height="1.5" rx="0.75" fill="currentColor"/>
                  <rect x="1" y="7.25" width="10" height="1.5" rx="0.75" fill="currentColor"/>
                  <rect x="1" y="11.5" width="6" height="1.5" rx="0.75" fill="currentColor"/>
                </svg>
                Size Guide
                <svg width="8" height="8" viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ transform: guideOpen ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}>
                  <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {guideOpen && (
                <div className="brand-guide__panel">
                  {(hasApparel || hasBottoms) && (
                    <div className="pp-unit-toggle" style={{ marginBottom: 20 }}>
                      <button className={`pp-unit-btn${isCm ? ' is-active' : ''}`} onClick={() => {
                        setGuideUnit('cm'); storageSet(STORAGE_KEYS.unit(user?.id), 'metric')
                      }}>cm</button>
                      <button className={`pp-unit-btn${!isCm ? ' is-active' : ''}`} onClick={() => {
                        setGuideUnit('in'); storageSet(STORAGE_KEYS.unit(user?.id), 'imperial')
                      }}>in</button>
                    </div>
                  )}
                  {(hasApparel || hasBottoms) && (
                    <div className={hasApparel && hasBottoms ? 'brand-guide__grid-row' : ''} style={!(hasApparel && hasBottoms) ? { marginBottom: 20 } : {}}>
                      {renderSection('Apparel', guideData.apparel, 'Outerwear', APPAREL_SIZES)}
                      {renderSection('Bottoms', guideData.pants, 'Denim', APPAREL_SIZES)}
                    </div>
                  )}
                  {hasShoes && renderSection('Shoes', guideData.shoes, 'Shoes', SHOE_SIZES)}
                  {(hasApparel || hasBottoms) && (
                    <div style={{ marginTop: 16, fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>
                      {`Measurements in ${guideUnit}. When between sizes, size up.`}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })()}

        {/* Toolbar */}
        <div className="brand-page__toolbar">
          <div className="catalog-page__filters">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat === activeCategory && cat !== 'All' ? 'All' : cat)}
                className={'catalog-page__filter' + (cat === activeCategory ? ' is-on' : '')}
              >
                {cat}
              </button>
            ))}
            {activeCategory !== 'All' && (
              <button
                className="catalog-page__filter--clear"
                onClick={() => setActiveCategory('All')}
              >Clear</button>
            )}
          </div>

          <div className="brand-page__toolbar-right">
            <div className="catalog-page__sort-wrap">
              <span className="catalog-page__sort-label">Sort</span>
              <select
                className="catalog-page__sort"
                value={sort}
                onChange={e => setSort(e.target.value)}
              >
                {SORT_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {hasSocials && (
              <div ref={socialsRef} style={{ position: 'relative' }}>
                <button className="brand-page__share" onClick={() => setSocialsOpen(s => !s)}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                  </svg>
                  <span>Socials</span>
                </button>
                {socialsOpen && (
                  <div className="brand-socials-popup">
                    {SOCIAL_PLATFORMS.map(({ key, label, icon }) => {
                      const val = brand?.social_links?.[key]?.trim()
                      if (!val) return null
                      return (
                        <a key={key} href={val} target="_blank" rel="noopener noreferrer" className="brand-socials-link">
                          <span className="brand-socials-link__icon">{icon}</span>
                          <span>{label}</span>
                          <svg width="9" height="9" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="brand-socials-link__ext">
                            <path d="M2 2h8v8M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                          </svg>
                        </a>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <button className="brand-page__share" onClick={handleShare}>
              {shareCopied ? (
                <span>Copied</span>
              ) : (
                <>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M10 2h4v4M14 2l-7 7M6 4H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1v-3"
                      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {!loading && (
          <div className="catalog-page__count">
            {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
            {activeCategory !== 'All' && <span> in {activeCategory}</span>}
          </div>
        )}

        {loading ? (
          <div className="catalog-page__grid">
            {Array.from({ length: 6 }).map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="catalog-page__empty">
            <div className="catalog-page__empty-title">No Pieces Yet</div>
            {isOwner && products.length === 0 ? (
              <>
                <div className="catalog-page__empty-sub">Start building your catalog by adding your first product.</div>
                <button className="btn btn--solid" onClick={() => setEditProduct({})}>+ Add product</button>
              </>
            ) : (
              <>
                <div className="catalog-page__empty-sub">Nothing in this category.</div>
                {activeCategory !== 'All' && (
                  <button className="btn btn--ghost" onClick={() => setActiveCategory('All')}>Show All</button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="catalog-page__grid">
            {filtered.map(product => {
              const tone = TONE_MAP[product.category] || '#2a2622'
              const isSaved = savedItems.includes(product.id)
              return (
                <div key={product.id} className="cproduct">
                  <div
                    className="cproduct__visual"
                    style={{ '--cat-tone': tone }}
                    onClick={() => navigate(`/product/${product.id}`, { state: { from: brand?.display_name || 'Brand', backTo: `/brand/${brandId}` } })}
                  >
                    <div className="cproduct__visual-inner" />
                    {product.garment_image_url
                      ? <img src={product.garment_image_url} alt={product.name} className="cproduct__img" loading="lazy" />
                      : <GarmentSilhouette type={product.category} />
                    }
                    <span className="cproduct__han">{product.han}</span>
                    {product.featured && <span className="cproduct__featured-badge">★ Featured</span>}
                    {canEditProducts && !isLive(product, brandSizeGuide || guestBrandGuide) && (
                      <span className="cproduct__draft-badge">Draft</span>
                    )}
                    {canEditProducts && (
                      <button
                        className="cproduct__edit"
                        onClick={e => { e.stopPropagation(); setEditProduct(product) }}
                        aria-label="Edit Product"
                      >
                        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    )}
                    {!isOwner && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
                      <button
                        className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                        onClick={e => { e.stopPropagation(); user ? onToggleSave?.(product.id, product) : onSignUp?.() }}
                        aria-label={isSaved ? 'Remove from saved' : 'Save'}
                      >
                        <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                          <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                            stroke="currentColor" strokeWidth="1.3"
                            fill={isSaved ? 'currentColor' : 'none'}
                          />
                        </svg>
                      </button>
                    )}
                    <button
                      className="cproduct__quickview"
                      onClick={e => { e.stopPropagation(); user ? (setSelected(product), onAddToHistory?.(product)) : onSignUp?.() }}
                    >
                      Quick View
                    </button>
                  </div>
                  <div className="cproduct__meta" style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${product.id}`, { state: { from: brand?.display_name || 'Brand', backTo: `/brand/${brandId}` } })}>
                    {(product.is_new || (product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()))) && (
                      <div className="cproduct__tags">
                        {product.is_new && <span className="cproduct__tag cproduct__tag--new">New</span>}
                        {product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()) && <span className="cproduct__tag cproduct__tag--sale">Sale</span>}
                      </div>
                    )}
                    <div className="cproduct__brand">{product.brand}</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                      <div className="cproduct__name">{product.name}</div>
                      {canEditProducts && (
                        <button
                          onClick={e => { e.stopPropagation(); setEditProduct(product) }}
                          style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', whiteSpace: 'nowrap', flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer', padding: 0, letterSpacing: '0.04em' }}
                          title="Edit product"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    <div className="cproduct__footer">
                      {product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()) ? (
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                          <span className="cproduct__price cproduct__price--sale">S${product.sale_price}</span>
                          <span className="cproduct__price--orig">S${product.price}</span>
                        </div>
                      ) : (
                        <span className="cproduct__price">S${product.price}</span>
                      )}
                      {product.swatches?.length > 0
                        ? (
                          <div className="cproduct__swatches">
                            {product.swatches.slice(0, 5).map(c => (
                              <span key={c} className="cproduct__swatch-dot" style={{ background: c }} title={c} />
                            ))}
                            {product.swatches.length > 5 && (
                              <span className="cproduct__swatch-more">+{product.swatches.length - 5}</span>
                            )}
                          </div>
                        )
                        : <span className="cproduct__cat">{product.category}</span>
                      }
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <ProductModal
        product={selected}
        isSaved={savedItems.includes(selected?.id)}
        onToggleSave={onToggleSave}
        onClose={() => setSelected(null)}
        user={user}
        plan={plan}
        onSignUp={onSignUp}
        onAddToCart={onAddToCart}
        onEdit={canEditProducts ? (p) => { setSelected(null); setEditProduct(p) } : undefined}
      />

      {/* Product edit modal */}
      {canEditProducts && editProduct !== null && (
        <div className="brand-product-modal-overlay" onClick={e => { if (e.target === e.currentTarget) { setEditProduct(null); setSaveResult(null) } }}>
          <div className="brand-product-modal">
            <div className="brand-product-modal__header">
              <div className="brand-product-modal__title">
                {saveResult ? (saveResult.published ? 'Product published' : 'Product saved') : (editProduct.id ? `Editing: ${editProduct.name}` : 'Add new product')}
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
                    <button type="button" className="pf__actions-cancel" onClick={() => setSaveResult(null)}>Keep Editing</button>
                    <button type="button" className="pf__actions-save" onClick={() => { setEditProduct(null); setSaveResult(null) }}>Done</button>
                  </div>
                </div>
              ) : (
                <ProductForm
                  initial={editProduct.id ? editProduct : undefined}
                  onSave={handleProductSave}
                  onCancel={() => { setEditProduct(null); setSaveResult(null) }}
                  onDelete={editProduct.id ? () => handleProductDelete(editProduct.id) : undefined}
                  saving={productSaving}
                  brandName={editName || brand?.display_name}
                  isBusiness={true}
                  brandRawGuide={brandSizeGuide}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  )
}
