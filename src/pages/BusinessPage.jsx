import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useSearchParams, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const CATEGORIES = ['Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
const GENDERS = ['unisex', 'women', 'men']
const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL']
const BUCKET = 'product-images'

const AVAILABLE_TAGS = [
  'band collar', 'blazer', 'cardigan', 'cashmere', 'classic', 'coat',
  'cotton', 'crewneck', 'denim', 'double-breasted', 'dress', 'evening',
  'formal', 'indigo', 'jacket', 'knit', 'layering', 'linen', 'luxury',
  'merino', 'midi', 'minimal', 'outerwear', 'overcoat', 'oversize',
  'oxford', 'pleated', 'poplin', 'raw hem', 'ribbed', 'selvedge',
  'shirt', 'silk', 'single-breasted', 'skirt', 'slip', 'straight leg',
  'suit', 'summer', 'tailored', 'trench', 'trousers', 'turtleneck',
  'versatile', 'winter', 'wool', 'wrap',
]

const EMPTY_FORM = {
  id: '', name: '', category: 'Outerwear', brand: '', price: '',
  variants: [], han: '', is_new: false, gender: 'unisex',
  tags: [], description: '', published: true,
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
const IcoPlus = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <line x1="8" y1="2" x2="8" y2="14"/>
    <line x1="2" y1="8" x2="14" y2="8"/>
  </svg>
)
const IcoProfile = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden="true">
    <circle cx="8" cy="5.5" r="2.5"/>
    <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/>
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

/* ── VariantRow ─────────────────────────────────────────── */
function VariantRow({ variant, onUpdate, onRemove }) {
  const fileRef = useRef(null)
  const sizes = variant.sizes || ALL_SIZES

  const handleFile = (f) => {
    if (!f || !f.type.startsWith('image/')) return
    onUpdate({ ...variant, _file: f, _preview: URL.createObjectURL(f) })
  }

  const toggleSize = (s) => {
    const next = sizes.includes(s) ? sizes.filter(x => x !== s) : [...sizes, s]
    onUpdate({ ...variant, sizes: next })
  }

  const hasImage = variant._preview || variant.image_url

  return (
    <div className="biz-variant-card">
      <div className="biz-variant-card__header">
        <span className="biz-swatch-chip__dot" style={{ background: variant.color, width: 16, height: 16 }} />
        <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-2)' }}>{variant.color}</span>
        <button type="button" className="biz-swatch-chip__rm" style={{ marginLeft: 'auto' }} onClick={onRemove} aria-label="Remove">×</button>
      </div>
      <div className="biz-variant-card__body">
        <div className="biz-variant-card__img-col">
          {hasImage
            ? <img src={variant._preview || variant.image_url} alt="" className="biz-variant-thumb" />
            : <div className="biz-variant-nophoto-box">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
              </div>
          }
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
          <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
            <button type="button" className="biz-btn-edit" style={{ fontSize: 11, padding: '4px 10px', flex: 1 }}
              onClick={() => fileRef.current?.click()}>
              {hasImage ? 'Replace' : 'Upload'}
            </button>
            {hasImage && (
              <button type="button" className="biz-btn-edit" style={{ fontSize: 11, padding: '4px 8px', color: 'var(--ink-3)' }}
                onClick={() => onUpdate({ ...variant, _file: null, _preview: null, image_url: '' })}
                aria-label="Remove image">
                ×
              </button>
            )}
          </div>
        </div>
        <div className="biz-variant-card__sizes-col">
          <div className="biz-form__label" style={{ marginBottom: 8 }}>Sizes available</div>
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {ALL_SIZES.map(s => (
              <button key={s} type="button"
                className={'pmodal__size' + (sizes.includes(s) ? ' is-on' : '')}
                style={{ minWidth: 38, height: 38, fontSize: 11 }}
                onClick={() => toggleSize(s)}
              >{s}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── VariantManager ─────────────────────────────────────── */
function VariantManager({ variants, onChange }) {
  const [newColor, setNewColor] = useState('#2a2622')

  const add = () => {
    const c = newColor.trim()
    if (!c || variants.find(v => v.color === c)) return
    onChange([...variants, { color: c, image_url: '', sizes: [...ALL_SIZES] }])
  }

  const update = (i, updated) => onChange(variants.map((v, idx) => idx === i ? updated : v))
  const remove = (i) => onChange(variants.filter((_, idx) => idx !== i))

  return (
    <div className="biz-variant-manager">
      {variants.length > 0 && (
        <div className="biz-variant-list">
          {variants.map((v, i) => (
            <VariantRow
              key={i}
              variant={v}
              onUpdate={(updated) => update(i, updated)}
              onRemove={() => remove(i)}
            />
          ))}
        </div>
      )}
      <div className="biz-variant-add">
        <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)}
          style={{ width: 40, height: 32, border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', padding: 2 }} />
        <input className="biz-form__input" value={newColor} onChange={e => setNewColor(e.target.value)}
          placeholder="#2a2622" style={{ width: 90, flex: 'none' }} />
        <button type="button" className="btn btn--ghost" onClick={add}
          style={{ padding: '7px 14px', fontSize: 12, flexShrink: 0 }}>
          Add colour
        </button>
      </div>
    </div>
  )
}

/* ── SizeGuideEditor ────────────────────────────────────── */
function SizeGuideEditor({ guide = {}, onChange, readOnly = false }) {
  return (
    <div className="product-page__size-guide" style={{ maxWidth: 520 }}>
      <table className="product-page__size-table">
        <thead>
          <tr>
            <th>Size</th><th>Chest</th><th>Waist</th><th>Hip</th>
          </tr>
        </thead>
        <tbody>
          {ALL_SIZES.map(size => {
            const row = guide?.[size] || { chest: '', waist: '', hip: '' }
            return (
              <tr key={size}>
                <td><strong>{size}</strong></td>
                {['chest', 'waist', 'hip'].map(field => (
                  <td key={field}>
                    {readOnly
                      ? row[field] || <span style={{ opacity: 0.35 }}>—</span>
                      : <input className="biz-form__input" value={row[field]}
                          onChange={e => onChange?.({ ...guide, [size]: { ...row, [field]: e.target.value } })}
                          style={{ width: 88, fontSize: 12, padding: '5px 8px', background: 'transparent' }}
                          placeholder="e.g. 84–89" />
                    }
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!readOnly && (
        <div style={{ marginTop: 10, fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>
          Measurements in cm. Leave blank to omit a row.
        </div>
      )}
    </div>
  )
}

/* ── ProductForm ────────────────────────────────────────── */
function ProductForm({ initial = EMPTY_FORM, onSave, onCancel, onDelete, saving, brandName, isBusiness, brandSizeGuide }) {
  const initVariants = initial.variants?.length
    ? initial.variants.map(v => ({ sizes: ALL_SIZES, ...v }))
    : (initial.swatches?.length ? initial.swatches.map(c => ({ color: c, image_url: '', sizes: [...ALL_SIZES] })) : [])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [sizeGuideMode, setSizeGuideMode] = useState(
    initial.size_guide && Object.keys(initial.size_guide).length > 0 ? 'custom' : 'default'
  )
  const autoId = initial.id || `p${Math.random().toString(36).slice(2, 7)}`
  const [form, setForm] = useState({
    ...EMPTY_FORM, ...initial,
    id: isBusiness ? autoId : (initial.id || ''),
    brand: isBusiness ? (brandName || initial.brand || '') : (initial.brand || ''),
    tags: initial.tags || [], variants: initVariants,
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const toggleTag = (t) => {
    set('tags', form.tags.includes(t) ? form.tags.filter(x => x !== t) : [...form.tags, t])
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.id.trim() || !form.name.trim() || !form.brand.trim() || !form.price) return
    onSave({
      ...form,
      price: parseInt(form.price, 10),
      swatch: form.variants[0]?.color || form.swatch || '#2a2622',
      size_guide: sizeGuideMode === 'custom' ? form.size_guide : null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="biz-form">
      <div className="biz-form__grid">
        <div className="biz-form__field">
          <label className="biz-form__label">ID *</label>
          <input className="biz-form__input" value={form.id} onChange={e => set('id', e.target.value)}
            placeholder="p19" required disabled={isBusiness || (!!initial.id && initial.id !== '')} />
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Name *</label>
          <input className="biz-form__input" value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="Wool Overcoat" required />
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Brand *</label>
          <input className="biz-form__input" value={form.brand} onChange={e => set('brand', e.target.value)}
            placeholder="Maison K." required disabled={isBusiness} />
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Price (SGD) *</label>
          <input className="biz-form__input" type="number" min="1" value={form.price}
            onChange={e => set('price', e.target.value)} placeholder="248" required />
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Category</label>
          <select className="biz-form__input" value={form.category} onChange={e => set('category', e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Gender</label>
          <select className="biz-form__input" value={form.gender} onChange={e => set('gender', e.target.value)}>
            {GENDERS.map(g => <option key={g}>{g}</option>)}
          </select>
        </div>
        <div className="biz-form__field biz-form__field--full">
          <label className="biz-form__label">Description</label>
          <textarea className="biz-form__input biz-form__textarea" value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="A refined outer layer built for transitional weather…" rows={3} />
        </div>
        <div className="biz-form__field biz-form__field--full">
          <label className="biz-form__label">
            Colour variations
            {form.variants.length > 0 && <span style={{ opacity: 0.5, marginLeft: 8 }}>{form.variants.length} colour{form.variants.length !== 1 ? 's' : ''} · first image used on catalog card</span>}
          </label>
          <VariantManager variants={form.variants} onChange={v => set('variants', v)} />
        </div>
        <div className="biz-form__field biz-form__field--full">
          <label className="biz-form__label" style={{ marginBottom: 10 }}>
            Size guide (cm) <span style={{ opacity: 0.5, fontWeight: 400 }}>— shown on product page</span>
          </label>
          <div className="size-guide-mode-toggle">
            <button type="button"
              className={'size-guide-mode-toggle__btn' + (sizeGuideMode === 'default' ? ' is-on' : '')}
              onClick={() => setSizeGuideMode('default')}
            >
              Brand default
            </button>
            <button type="button"
              className={'size-guide-mode-toggle__btn' + (sizeGuideMode === 'custom' ? ' is-on' : '')}
              onClick={() => setSizeGuideMode('custom')}
            >
              Custom
            </button>
          </div>
          {sizeGuideMode === 'custom'
            ? <SizeGuideEditor
                guide={form.size_guide || {}}
                onChange={v => set('size_guide', v)}
              />
            : brandSizeGuide && Object.keys(brandSizeGuide).length > 0
              ? <SizeGuideEditor guide={brandSizeGuide} readOnly />
              : <div style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', padding: '10px 0' }}>
                  No brand default set — configure one in Settings.
                </div>
          }
        </div>
        <div className="biz-form__field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.is_new} onChange={e => set('is_new', e.target.checked)}
              style={{ width: 14, height: 14 }} />
            <span className="biz-form__label" style={{ margin: 0 }}>Mark as new</span>
          </label>
        </div>
        <div className="biz-form__field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.published !== false} onChange={e => set('published', e.target.checked)}
              style={{ width: 14, height: 14 }} />
            <span className="biz-form__label" style={{ margin: 0 }}>Published <span style={{ opacity: 0.5, fontWeight: 400 }}>— visible in catalog</span></span>
          </label>
        </div>
      </div>

      <div className="biz-form__actions">
        <button type="button" onClick={onCancel} className="btn btn--ghost" disabled={saving}>Cancel</button>
        {onDelete && !confirmDelete && (
          <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(true)}
            disabled={saving} style={{ color: 'var(--ink-3)', marginLeft: 'auto', marginRight: 8 }}>
            Delete
          </button>
        )}
        {onDelete && confirmDelete && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', marginRight: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>Delete this product?</span>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(false)} style={{ padding: '5px 12px', fontSize: 12 }}>No</button>
            <button type="button" className="btn btn--solid" onClick={onDelete} style={{ padding: '5px 12px', fontSize: 12, background: '#c0392b', borderColor: '#c0392b' }}>Yes, delete</button>
          </div>
        )}
        <button type="submit" className="btn btn--solid" disabled={saving}>
          {saving ? 'Uploading…' : 'Save product'}
        </button>
      </div>
    </form>
  )
}

/* ── BusinessPage ───────────────────────────────────────── */
export default function BusinessPage({ user, plan, displayName }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [saveCounts, setSaveCounts] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10
  const [success, setSuccess] = useState(null)
  const [brandSizeGuide, setBrandSizeGuide] = useState({})
  const [brandBio, setBrandBio] = useState('')
  const [brandCoverUrl, setBrandCoverUrl] = useState(null)
  const [coverUploading, setCoverUploading] = useState(false)
  const [brandSaving, setBrandSaving] = useState(false)
  const [brandSaveMsg, setBrandSaveMsg] = useState(null)
  const [profileName, setProfileName] = useState(displayName || '')
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(null)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const coverRef = useRef(null)
  const avatarRef = useRef(null)
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const bizNavigate = useNavigate()
  const isProductsRoute = location.pathname === '/products'
  const isSettingsRoute = location.pathname === '/settings'
  const isProfileRoute = location.pathname === '/profile'
  const [view, setView] = useState(() => {
    if (isProductsRoute || searchParams.get('view') === 'products') return 'products'
    if (isSettingsRoute || searchParams.get('view') === 'settings') return 'settings'
    if (isProfileRoute) return 'profile'
    return 'home'
  })
  const [pendingEdit, setPendingEdit] = useState(() => searchParams.get('edit') || null)

  useEffect(() => {
    const v = searchParams.get('view')
    setView(
      location.pathname === '/products' || v === 'products' ? 'products' :
      location.pathname === '/settings' || v === 'settings' ? 'settings' :
      location.pathname === '/profile' ? 'profile' : 'home'
    )
    setMode(null)
    setPendingEdit(searchParams.get('edit') || null)
  }, [location.key])

  const fetchProducts = async () => {
    if (plan === null) return
    setLoading(true)
    const query = plan === 'business'
      ? supabase.from('products').select('*').eq('owner_id', user.id).order('id')
      : supabase.from('products').select('*').order('id')
    const { data, error } = await query
    if (!error && data) setProducts(data)
    setLoading(false)
  }

  useEffect(() => { fetchProducts() }, [plan])

  useEffect(() => {
    if (!user) return
    supabase.from('profiles').select('display_name, avatar_url, default_size_guide, brand_bio, brand_cover_url').eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (data?.default_size_guide) setBrandSizeGuide(data.default_size_guide)
        if (data?.brand_bio) setBrandBio(data.brand_bio)
        if (data?.brand_cover_url) setBrandCoverUrl(data.brand_cover_url)
        if (data?.display_name) setProfileName(data.display_name)
        if (data?.avatar_url) setProfileAvatarUrl(data.avatar_url)
      })
  }, [user])

  const handleCoverUpload = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setCoverUploading(true)
    const ext = file.name.split('.').pop()
    const path = `${user.id}/brand-cover.${ext}`
    await supabase.storage.from(BUCKET).upload(path, file, { upsert: true, contentType: file.type })
    const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(path)
    const url = `${publicUrl}?t=${Date.now()}`
    setBrandCoverUrl(url)
    await supabase.from('profiles').upsert({ user_id: user.id, brand_cover_url: url, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(() => {})
    setCoverUploading(false)
  }

  const handleAvatarUpload = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setAvatarUploading(true)
    const ext = file.name.split('.').pop()
    const path = `${user.id}/avatar.${ext}`
    await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type })
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    const url = `${publicUrl}?t=${Date.now()}`
    setProfileAvatarUrl(url)
    await supabase.from('profiles').upsert({ user_id: user.id, avatar_url: url, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(() => {})
    setAvatarUploading(false)
  }

  const handleSaveProfile = async () => {
    setBrandSaving(true)
    await supabase.from('profiles')
      .upsert({ user_id: user.id, display_name: profileName.trim(), brand_bio: brandBio, brand_cover_url: brandCoverUrl, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      .then(() => {})
    setBrandSaving(false)
    setBrandSaveMsg('Saved.')
    setTimeout(() => setBrandSaveMsg(null), 2500)
  }

  const handleSaveBrandSettings = async () => {
    setBrandSaving(true)
    await supabase.from('profiles')
      .upsert({ user_id: user.id, default_size_guide: brandSizeGuide, brand_bio: brandBio, brand_cover_url: brandCoverUrl, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
      .then(() => {})
    setBrandSaving(false)
    setBrandSaveMsg('Saved.')
    setTimeout(() => setBrandSaveMsg(null), 2500)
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

  const handleTogglePublished = async (product) => {
    const next = !product.published
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, published: next } : p))
    await supabase.from('products').update({ published: next }).eq('id', product.id)
  }

  useEffect(() => {
    if (!pendingEdit || !products.length) return
    const p = products.find(x => x.id === pendingEdit)
    if (p) { setMode({ edit: p }); setPendingEdit(null) }
  }, [pendingEdit, products])

  const flash = (msg) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(null), 3000)
  }

  const handleSave = async (form) => {
    setSaving(true)
    setError(null)
    const isEdit = mode?.edit

    const uploadedVariants = []
    for (const v of form.variants || []) {
      let image_url = v.image_url
      if (v._file) {
        const colorKey = v.color.replace('#', '')
        const ext = v._file.name.split('.').pop()
        const path = `${form.id}/variant-${colorKey}.${ext}`
        const { error: variantUploadError } = await supabase.storage
          .from(BUCKET).upload(path, v._file, { upsert: true, contentType: v._file.type })
        if (variantUploadError) {
          setError(`Image upload failed for ${v.color}: ${variantUploadError.message}`)
          setSaving(false)
          return
        }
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
      ...(plan === 'business' && !isEdit ? { owner_id: user.id } : {}),
    }

    const { error } = isEdit
      ? await supabase.from('products').update(payload).eq('id', payload.id)
      : await supabase.from('products').insert(payload)

    if (error) {
      setError(error.message)
    } else {
      await fetchProducts()
      setMode(null)
      flash(isEdit ? 'Product updated.' : 'Product added.')
    }
    setSaving(false)
  }

  const handleDelete = async (id) => {
    if (deleting !== id) { setDeleting(id); return }
    await supabase.storage.from(BUCKET).remove([`${id}.jpg`, `${id}.jpeg`, `${id}.png`, `${id}.webp`])
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) { setError(error.message); setDeleting(null); return }
    setProducts(p => p.filter(x => x.id !== id))
    setDeleting(null)
    flash('Product deleted.')
  }

  const filtered = search.trim()
    ? products.filter(p =>
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.brand?.toLowerCase().includes(search.toLowerCase()) ||
        p.category?.toLowerCase().includes(search.toLowerCase())
      )
    : products
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  if (!user || (plan !== null && plan !== 'business' && plan !== 'admin')) {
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
          <h1 className="biz-gate__title">Restricted<br/><em>access.</em></h1>
          <p className="biz-gate__sub">
            This area is reserved for Business accounts.<br/>
            Contact us to upgrade or sign in with a Business account.
          </p>
          <div className="biz-gate__actions">
            <Link to="/" style={{ textDecoration: 'none' }} className="btn btn--ghost">
              ← Back to home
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
  const navAnalytics = () => setView('analytics')
  const navSettings = () => {
    if (isProductsRoute || isSettingsRoute || isProfileRoute) bizNavigate('/settings')
    else { setView('settings'); setMode(null) }
  }
  const navProfile = () => {
    if (isProductsRoute || isSettingsRoute) bizNavigate('/profile')
    else { setView('profile'); setMode(null) }
  }

  return (
    <div className="portal-page">
      <input ref={coverRef} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={e => handleCoverUpload(e.target.files[0])} />
      <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={e => handleAvatarUpload(e.target.files[0])} />
      {success && <div className="biz-toast">{success}</div>}
      {error && (
        <div className="biz-error" style={{ margin: '24px 48px 0' }}>
          <strong>Error:</strong> {error}
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 12, opacity: 0.6 }}>×</button>
        </div>
      )}

        {/* ── Overview ── */}
        {view === 'home' && (
          <>
            <div className="portal__header">
              <div className="portal__header-eyebrow">{dateStr}</div>
              <h1 className="portal__header-title">{greeting},<br/><em>{shortName}.</em></h1>
            </div>

            <div className="portal__stats" style={{ margin: '0 0 0' }}>
              <div className="portal__stat portal__stat--link" onClick={navProducts}>
                <div className="portal__stat__num">{loading ? '—' : products.length}</div>
                <div className="portal__stat__label">Total products</div>
                <div className="portal__stat__hint">View all →</div>
              </div>
              <div className="portal__stat">
                <div className="portal__stat__num">{loading ? '—' : products.filter(p => p.published !== false).length}</div>
                <div className="portal__stat__label">Published</div>
              </div>
              <div className="portal__stat">
                <div className="portal__stat__num">{loading ? '—' : products.reduce((s, p) => s + (p.view_count || 0), 0).toLocaleString()}</div>
                <div className="portal__stat__label">Total views</div>
              </div>
              <div className="portal__stat">
                <div className="portal__stat__num">{loading ? '—' : Object.values(saveCounts).reduce((s, n) => s + n, 0)}</div>
                <div className="portal__stat__label">Total saves</div>
              </div>
            </div>

            <div className="portal__content" style={{ paddingTop: 40 }}>
              <div className="portal__section-title">Quick actions</div>
              <div className="portal__actions">
                <button className="portal__action" onClick={() => { setView('products'); setMode('add') }}>
                  <div className="portal__action__icon"><IcoPlus /></div>
                  <div>
                    <div className="portal__action__title">Add product</div>
                    <div className="portal__action__sub">List a new item in the catalog</div>
                  </div>
                </button>
                <button className="portal__action" onClick={navProducts}>
                  <div className="portal__action__icon"><IcoProducts /></div>
                  <div>
                    <div className="portal__action__title">Manage products</div>
                    <div className="portal__action__sub">Edit, publish, or remove listings</div>
                  </div>
                </button>
                <button className="portal__action" onClick={navAnalytics}>
                  <div className="portal__action__icon"><IcoAnalytics /></div>
                  <div>
                    <div className="portal__action__title">Analytics</div>
                    <div className="portal__action__sub">Views and saves per product</div>
                  </div>
                </button>
                <button className="portal__action" onClick={navProfile}>
                  <div className="portal__action__icon"><IcoProfile /></div>
                  <div>
                    <div className="portal__action__title">Edit profile</div>
                    <div className="portal__action__sub">Cover, logo, name and bio</div>
                  </div>
                </button>
                <button className="portal__action" onClick={navSettings}>
                  <div className="portal__action__icon"><IcoSettings /></div>
                  <div>
                    <div className="portal__action__title">Settings</div>
                    <div className="portal__action__sub">Size guides and brand defaults</div>
                  </div>
                </button>
              </div>

              {!loading && products.length > 0 && (
                <>
                  <div className="portal__section-title">
                    Recent products
                    <button className="portal__section-link" onClick={navProducts}>View all →</button>
                  </div>
                  {products.slice(0, 5).map(p => (
                    <div key={p.id} className="portal__recent-row">
                      {p.garment_image_url
                        ? <img src={p.garment_image_url} alt="" className="portal__recent-thumb" />
                        : <div className="portal__recent-thumb portal__recent-thumb--empty" />
                      }
                      <div className="portal__recent-info">
                        <div className="portal__recent-name">{p.name}</div>
                        <div className="portal__recent-meta">{p.brand} · {p.category}</div>
                      </div>
                      <div className="portal__recent-price">S${p.price}</div>
                      <span className={'portal__recent-status' + (p.published !== false ? ' is-live' : '')}>
                        {p.published !== false ? 'Live' : 'Draft'}
                      </span>
                      <button className="biz-btn-edit" onClick={() => { setView('products'); setMode({ edit: p }) }}>Edit</button>
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        )}

        {/* ── Analytics ── */}
        {view === 'analytics' && (
          <div className="portal__content" style={{ paddingTop: 48 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Analytics</div>
                <div className="portal__content-sub">Views and saves across your catalog</div>
              </div>
            </div>

            <div className="portal__stats" style={{ margin: '0 0 32px' }}>
              {[
                { label: 'Total views', value: products.reduce((s, p) => s + (p.view_count || 0), 0).toLocaleString() },
                { label: 'Total saves', value: Object.values(saveCounts).reduce((s, n) => s + n, 0) },
                { label: 'Most viewed', value: [...products].sort((a, b) => (b.view_count || 0) - (a.view_count || 0))[0]?.name || '—' },
                { label: 'Most saved', value: (() => { const top = Object.entries(saveCounts).sort((a, b) => b[1] - a[1])[0]; return top ? (products.find(p => p.id === top[0])?.name || '—') : '—' })() },
              ].map(({ label, value }) => (
                <div key={label} className="portal__stat">
                  <div className="portal__stat__num" style={{ fontSize: value.length > 10 ? 16 : 28 }}>{value}</div>
                  <div className="portal__stat__label">{label}</div>
                </div>
              ))}
            </div>

            <div className="biz-table-wrap">
              <table className="biz-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Views</th>
                    <th>Saves</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...products].sort((a, b) => (b.view_count || 0) - (a.view_count || 0)).map(p => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {p.garment_image_url
                            ? <img src={p.garment_image_url} alt="" className="biz-table__thumb" />
                            : <div className="biz-table__thumb biz-table__thumb--empty" />
                          }
                          <div>
                            <div style={{ fontWeight: 500, fontSize: 13 }}>{p.name}</div>
                            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>{p.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td><span className="biz-badge">{p.category}</span></td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>{(p.view_count || 0).toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>{saveCounts[p.id] || 0}</td>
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
          </div>
        )}

        {/* ── Profile ── */}
        {view === 'profile' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Brand Profile</div>
                <div className="portal__content-sub">How your brand appears to shoppers</div>
              </div>
              <Link to={`/brand/${user.id}`} className="btn btn--ghost" style={{ fontSize: 12, padding: '8px 18px', whiteSpace: 'nowrap' }}>
                View public page →
              </Link>
            </div>

            {/* Cover image */}
            <div className="portal__section-title">Cover image</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Banner</div>
                <div className="settings-card__hint">Displayed at the top of your brand page. Recommended: 1400 × 400px.</div>
              </div>
              <div className="settings-card__body--padded" style={{ paddingBottom: 20 }}>
                <div
                  className={'brand-cover-upload' + (brandCoverUrl ? ' has-cover' : '')}
                  style={{ maxWidth: '100%', height: 180 }}
                  onClick={() => !coverUploading && coverRef.current?.click()}
                >
                  {brandCoverUrl
                    ? <img src={brandCoverUrl} alt="" className="brand-cover-upload__img" />
                    : <div className="brand-cover-upload__empty">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                        <span>Upload cover image</span>
                      </div>
                  }
                  {coverUploading && <div className="brand-cover-upload__overlay"><div className="avatar-upload__spinner" /></div>}
                </div>
                {brandCoverUrl && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button type="button" className="btn btn--ghost" style={{ fontSize: 11, padding: '5px 14px' }}
                      onClick={() => coverRef.current?.click()} disabled={coverUploading}>Replace</button>
                    <button type="button" className="btn btn--ghost" style={{ fontSize: 11, padding: '5px 14px', color: 'var(--ink-3)' }}
                      onClick={async () => {
                        setBrandCoverUrl(null)
                        await supabase.from('profiles').upsert({ user_id: user.id, brand_cover_url: null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(() => {})
                      }}>Remove</button>
                  </div>
                )}
              </div>
            </div>

            {/* Logo & name */}
            <div className="portal__section-title">Identity</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Logo &amp; name</div>
                <div className="settings-card__hint">Your logo appears on your brand page and next to your listings.</div>
              </div>
              <div className="settings-card__body--padded">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
                  <div style={{ flexShrink: 0 }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 8 }}>Logo</div>
                    <div
                      className="profile-edit__avatar-wrap"
                      onClick={() => !avatarUploading && avatarRef.current?.click()}
                    >
                      {profileAvatarUrl
                        ? <img src={profileAvatarUrl} alt="" className="profile-edit__avatar-img" />
                        : <div className="profile-edit__avatar-init">{(profileName || '?')[0].toUpperCase()}</div>
                      }
                      <div className="profile-edit__avatar-overlay">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                          <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                          <circle cx="12" cy="13" r="4"/>
                        </svg>
                      </div>
                      {avatarUploading && <div className="profile-edit__avatar-spin"><div className="avatar-upload__spinner" /></div>}
                    </div>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 8, textAlign: 'center' }}>Click to change</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="biz-form__label" style={{ display: 'block', marginBottom: 8 }}>Brand name</label>
                    <input
                      className="biz-form__input"
                      value={profileName}
                      onChange={e => setProfileName(e.target.value)}
                      placeholder="Your brand name"
                      maxLength={60}
                      style={{ maxWidth: 360 }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bio */}
            <div className="portal__section-title">About</div>
            <div className="settings-card" style={{ marginBottom: 32 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Bio</div>
                <div className="settings-card__hint">Shown on your brand page. Keep it short — two or three sentences.</div>
              </div>
              <div className="settings-card__body--padded">
                <textarea
                  className="biz-form__input biz-form__textarea"
                  value={brandBio}
                  onChange={e => setBrandBio(e.target.value)}
                  placeholder="A brief description of your brand, aesthetic, and what you make…"
                  rows={4}
                  maxLength={280}
                  style={{ width: '100%', maxWidth: 560, resize: 'vertical' }}
                />
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6 }}>
                  {brandBio.length} / 280
                </div>
              </div>
            </div>

            <div className="settings-footer">
              <button className="btn btn--solid" onClick={handleSaveProfile} disabled={brandSaving} style={{ fontSize: 12, padding: '9px 22px' }}>
                {brandSaving ? 'Saving…' : 'Save profile'}
              </button>
              {brandSaveMsg && <span className="settings-footer__feedback">{brandSaveMsg}</span>}
            </div>
          </div>
        )}

        {/* ── Settings ── */}
        {view === 'settings' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Brand Settings</div>
                <div className="portal__content-sub">Default values applied across all your products</div>
              </div>
            </div>

            <div className="portal__section-title">Brand profile</div>

            <div className="settings-card" style={{ marginBottom: 40 }}>
              <div className="settings-card__head">
                <div className="settings-card__kicker">Cover image</div>
                <div className="settings-card__hint">
                  Displayed as a banner at the top of your brand page. Recommended: 1400 × 400px.
                </div>
              </div>
              <div className="settings-card__body--padded" style={{ paddingBottom: 20 }}>
                <div
                  className={'brand-cover-upload' + (brandCoverUrl ? ' has-cover' : '')}
                  onClick={() => !coverUploading && coverRef.current?.click()}
                >
                  {brandCoverUrl
                    ? <img src={brandCoverUrl} alt="" className="brand-cover-upload__img" />
                    : <div className="brand-cover-upload__empty">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                          <rect x="3" y="3" width="18" height="18" rx="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                        <span>Upload cover image</span>
                      </div>
                  }
                  {coverUploading && (
                    <div className="brand-cover-upload__overlay">
                      <div className="avatar-upload__spinner" />
                    </div>
                  )}
                </div>
                {brandCoverUrl && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button type="button" className="btn btn--ghost" style={{ fontSize: 11, padding: '5px 14px' }}
                      onClick={() => coverRef.current?.click()} disabled={coverUploading}>
                      Replace
                    </button>
                    <button type="button" className="btn btn--ghost" style={{ fontSize: 11, padding: '5px 14px', color: 'var(--ink-3)' }}
                      onClick={async () => {
                        setBrandCoverUrl(null)
                        await supabase.from('profiles').upsert({ user_id: user.id, brand_cover_url: null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(() => {})
                      }}>
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="settings-card__head" style={{ borderTop: '1px solid var(--hairline)', borderBottom: 'none' }}>
                <div className="settings-card__kicker">Bio</div>
                <div className="settings-card__hint">
                  Shown on your public brand page. Keep it short — two or three sentences.
                </div>
              </div>
              <div className="settings-card__body--padded">
                <textarea
                  className="biz-form__input biz-form__textarea"
                  value={brandBio}
                  onChange={e => setBrandBio(e.target.value)}
                  placeholder="A brief description of your brand, aesthetic, and what you make…"
                  rows={3}
                  maxLength={280}
                  style={{ width: '100%', maxWidth: 560, resize: 'vertical' }}
                />
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6 }}>
                  {brandBio.length} / 280
                </div>
              </div>
            </div>

            <div className="portal__section-title">Size guide</div>

            <div className="settings-card">
              <div className="settings-card__head">
                <div className="settings-card__kicker">Default measurements</div>
                <div className="settings-card__hint">
                  Applied to all products set to "Brand default". Updating this won't affect products that have their own custom size guide.
                </div>
              </div>
              <div className="settings-card__body--padded">
                <SizeGuideEditor guide={brandSizeGuide} onChange={setBrandSizeGuide} />
                <div className="settings-footer">
                  <button
                    type="button"
                    className="btn btn--solid"
                    onClick={handleSaveBrandSettings}
                    disabled={brandSaving}
                    style={{ fontSize: 12, padding: '9px 22px' }}
                  >
                    {brandSaving ? 'Saving…' : 'Save'}
                  </button>
                  {brandSaveMsg && <span className="settings-footer__feedback">{brandSaveMsg}</span>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Products ── */}
        {view === 'products' && (
          <div className="portal__content" style={{ paddingTop: 40 }}>
            <div className="portal__content-header">
              <div>
                <div className="portal__content-title">Products</div>
                <div className="portal__content-sub">
                  {products.length} listing{products.length !== 1 ? 's' : ''} · {products.filter(p => p.published !== false).length} live
                </div>
              </div>
              {mode === null && (
                <button className="btn btn--solid" onClick={() => setMode('add')}>+ Add product</button>
              )}
            </div>

            {mode === 'add' && (
              <div className="biz-section">
                <div className="biz-section__title">Add new product</div>
                <ProductForm onSave={handleSave} onCancel={() => setMode(null)} saving={saving} brandName={displayName} isBusiness={plan === 'business'} brandSizeGuide={brandSizeGuide} />
              </div>
            )}

            {mode?.edit && (
              <div className="biz-section">
                <div className="biz-section__title">Editing: {mode.edit.name}</div>
                <ProductForm initial={mode.edit} onSave={handleSave} onCancel={() => setMode(null)} onDelete={() => handleDelete(mode.edit.id)} saving={saving} brandName={displayName} isBusiness={plan === 'business'} brandSizeGuide={brandSizeGuide} />
              </div>
            )}

            <div className="biz-section">
              {mode === null && (
                <div style={{ marginBottom: 20 }}>
                  <input
                    className="catalog-page__search"
                    type="search"
                    placeholder="Search by name, brand, category…"
                    value={search}
                    onChange={e => { setSearch(e.target.value); setPage(1) }}
                    style={{ maxWidth: 360 }}
                  />
                </div>
              )}

              {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
                  Loading products…
                </div>
              ) : (
                <div className="biz-table-wrap">
                  <table className="biz-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Views</th>
                        <th>Saves</th>
                        <th>Status</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginated.map(p => (
                        <tr key={p.id} className={mode?.edit?.id === p.id ? 'is-editing' : ''}>
                          <td><code style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{p.id}</code></td>
                          <td>
                            {p.garment_image_url
                              ? <img src={p.garment_image_url} alt="" className="biz-table__thumb" />
                              : <div className="biz-table__thumb biz-table__thumb--empty" />
                            }
                          </td>
                          <td>
                            <div style={{ fontWeight: 500, fontSize: 13 }}>{p.name}</div>
                            {p.is_new && <span className="cproduct__badge" style={{ position: 'static', fontSize: 9, padding: '2px 7px', marginTop: 4, display: 'inline-block' }}>New</span>}
                          </td>
                          <td><span className="biz-badge">{p.category}</span></td>
                          <td>S${p.price}</td>
                          <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>{(p.view_count || 0).toLocaleString()}</td>
                          <td style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>{saveCounts[p.id] || 0}</td>
                          <td>
                            <button
                              className={'biz-publish-toggle' + (p.published !== false ? ' is-live' : '')}
                              onClick={() => handleTogglePublished(p)}
                              title={p.published !== false ? 'Click to unpublish' : 'Click to publish'}
                            >
                              {p.published !== false ? 'Live' : 'Draft'}
                            </button>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                              <a href={`/product/${p.id}`} target="_blank" rel="noreferrer" className="biz-btn-edit" style={{ textDecoration: 'none' }} title="View full page">↗</a>
                              <button className="biz-btn-edit" onClick={() => setMode({ edit: p })} disabled={!!mode?.edit}>Edit</button>
                              <button
                                className={'biz-btn-delete' + (deleting === p.id ? ' is-confirm' : '')}
                                onClick={() => handleDelete(p.id)}
                              >
                                {deleting === p.id ? 'Confirm?' : 'Delete'}
                              </button>
                              {deleting === p.id && (
                                <button className="biz-btn-cancel" onClick={() => setDeleting(null)}>×</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-3)' }}>
                            No products found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24 }}>
                  <button className="btn btn--ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>←</button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                    <button key={n} onClick={() => setPage(n)} style={{
                      width: 32, height: 32, border: '1px solid var(--hairline)',
                      background: n === page ? 'var(--ink)' : 'transparent',
                      color: n === page ? 'var(--surface)' : 'var(--ink)',
                      fontFamily: 'var(--mono)', fontSize: 12, cursor: 'pointer',
                    }}>{n}</button>
                  ))}
                  <button className="btn btn--ghost" style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>→</button>
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  )
}
