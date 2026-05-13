import { useState, useEffect, useRef } from 'react'
import { Link, useSearchParams, useLocation } from 'react-router-dom'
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
  swatch: '#2a2622', swatches: [], variants: [], han: '', is_new: false, gender: 'unisex',
  sizes: ['XS', 'S', 'M', 'L', 'XL'], tags: [], description: '',
  garment_image_url: '',
}

function ImageUpload({ currentUrl, onChange }) {
  const [preview, setPreview] = useState(currentUrl || null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setPreview(URL.createObjectURL(file))
    onChange(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleRemove = () => {
    setPreview(null)
    onChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="biz-upload">
      {preview ? (
        <div className="biz-upload__preview">
          <img src={preview} alt="Product preview" className="biz-upload__img" />
          <div className="biz-upload__preview-actions">
            <button type="button" className="biz-btn-edit" onClick={() => inputRef.current?.click()}>
              Replace
            </button>
            <button type="button" className="biz-btn-delete" onClick={handleRemove}>
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          className={'biz-upload__zone' + (dragging ? ' is-dragging' : '')}
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
          <div className="biz-upload__hint">
            <span>Click to upload</span> or drag and drop
          </div>
          <div className="biz-upload__sub">PNG, JPG, WebP</div>
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={e => handleFile(e.target.files[0])}
      />
    </div>
  )
}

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
            : <div className="biz-variant-nophoto-box">No image</div>
          }
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
          <button type="button" className="biz-btn-edit" style={{ fontSize: 11, padding: '4px 10px', marginTop: 6, width: '100%' }}
            onClick={() => fileRef.current?.click()}>
            {hasImage ? 'Replace' : 'Upload'}
          </button>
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

function VariantManager({ variants, onChange }) {
  const [newColor, setNewColor] = useState('#2a2622')
  const [newFile, setNewFile] = useState(null)
  const [newPreview, setNewPreview] = useState(null)
  const fileRef = useRef(null)

  const handleFile = (f) => {
    if (!f || !f.type.startsWith('image/')) return
    setNewFile(f)
    setNewPreview(URL.createObjectURL(f))
  }

  const add = () => {
    const c = newColor.trim()
    if (!c || variants.find(v => v.color === c)) return
    onChange([...variants, { color: c, image_url: '', sizes: [...ALL_SIZES], _file: newFile, _preview: newPreview }])
    setNewFile(null)
    setNewPreview(null)
    if (fileRef.current) fileRef.current.value = ''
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
        <div className="biz-variant-upload-btn" onClick={() => fileRef.current?.click()}>
          {newPreview
            ? <img src={newPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <span>+ Photo</span>
          }
        </div>
        <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
          onChange={e => handleFile(e.target.files[0])} />
        <button type="button" className="btn btn--ghost" onClick={add}
          style={{ padding: '7px 14px', fontSize: 12, flexShrink: 0 }}>
          Add colour
        </button>
      </div>
    </div>
  )
}

function ProductForm({ initial = EMPTY_FORM, onSave, onCancel, saving }) {
  const initVariants = initial.variants?.length
    ? initial.variants.map(v => ({ sizes: ALL_SIZES, ...v }))
    : (initial.swatches?.length ? initial.swatches.map(c => ({ color: c, image_url: '', sizes: [...ALL_SIZES] })) : [])
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial, tags: initial.tags || [], variants: initVariants })
  const [imageFile, setImageFile] = useState(null)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const toggleSize = (s) => {
    set('sizes', form.sizes.includes(s) ? form.sizes.filter(x => x !== s) : [...form.sizes, s])
  }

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
      _imageFile: imageFile,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="biz-form">
      <div className="biz-form__grid">
        <div className="biz-form__field">
          <label className="biz-form__label">ID *</label>
          <input className="biz-form__input" value={form.id} onChange={e => set('id', e.target.value)}
            placeholder="p19" required disabled={!!initial.id && initial.id !== ''} />
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Name *</label>
          <input className="biz-form__input" value={form.name} onChange={e => set('name', e.target.value)}
            placeholder="Wool Overcoat" required />
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Brand *</label>
          <input className="biz-form__input" value={form.brand} onChange={e => set('brand', e.target.value)}
            placeholder="Maison K." required />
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
        {form.variants.length === 0 && (
          <div className="biz-form__field biz-form__field--full">
            <label className="biz-form__label">Garment image</label>
            <ImageUpload
              currentUrl={form.garment_image_url}
              onChange={(file) => {
                setImageFile(file)
                if (!file) set('garment_image_url', '')
              }}
            />
          </div>
        )}
        {form.variants.length === 0 && (
          <div className="biz-form__field biz-form__field--full">
            <label className="biz-form__label">Available sizes</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {ALL_SIZES.map(s => (
                <button key={s} type="button"
                  onClick={() => toggleSize(s)}
                  className={'pmodal__size' + (form.sizes.includes(s) ? ' is-on' : '')}
                  style={{ minWidth: 40 }}
                >{s}</button>
              ))}
            </div>
          </div>
        )}
        <div className="biz-form__field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.is_new} onChange={e => set('is_new', e.target.checked)}
              style={{ width: 14, height: 14 }} />
            <span className="biz-form__label" style={{ margin: 0 }}>Mark as new</span>
          </label>
        </div>
      </div>

      <div className="biz-form__actions">
        <button type="button" onClick={onCancel} className="btn btn--ghost" disabled={saving}>Cancel</button>
        <button type="submit" className="btn btn--solid" disabled={saving}>
          {saving ? 'Uploading…' : 'Save product'}
        </button>
      </div>
    </form>
  )
}

export default function BusinessPage({ user, plan }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [search, setSearch] = useState('')
  const [success, setSuccess] = useState(null)
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const [view, setView] = useState(() => searchParams.get('view') === 'products' ? 'products' : 'home')
  const [pendingEdit, setPendingEdit] = useState(() => searchParams.get('edit') || null)

  useEffect(() => {
    setView(searchParams.get('view') === 'products' ? 'products' : 'home')
    setMode(null)
    setPendingEdit(searchParams.get('edit') || null)
  }, [location.key])

  const fetchProducts = async () => {
    setLoading(true)
    const { data, error } = await supabase.from('products').select('*').order('id')
    if (!error && data) setProducts(data)
    setLoading(false)
  }

  useEffect(() => { fetchProducts() }, [])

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
    const { _imageFile, ...rest } = form

    let garment_image_url = rest.garment_image_url

    if (_imageFile) {
      const ext = _imageFile.name.split('.').pop()
      const path = `${rest.id}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, _imageFile, { upsert: true, contentType: _imageFile.type })
      if (uploadError) {
        setError(`Image upload failed: ${uploadError.message}`)
        setSaving(false)
        return
      }
      const { data: { publicUrl } } = supabase.storage.from(BUCKET).getPublicUrl(path)
      garment_image_url = publicUrl
    }

    const uploadedVariants = []
    for (const v of rest.variants || []) {
      let image_url = v.image_url
      if (v._file) {
        const colorKey = v.color.replace('#', '')
        const ext = v._file.name.split('.').pop()
        const path = `${rest.id}/variant-${colorKey}.${ext}`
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

    // First variant's image becomes the primary card image when available
    const primaryVariantImage = uploadedVariants[0]?.image_url
    if (primaryVariantImage) garment_image_url = primaryVariantImage

    const payload = {
      id: rest.id, name: rest.name, category: rest.category, brand: rest.brand,
      price: rest.price,
      swatch: uploadedVariants[0]?.color || rest.swatch || '#2a2622',
      swatches: uploadedVariants.map(v => v.color),
      variants: uploadedVariants,
      han: rest.han, is_new: rest.is_new,
      gender: rest.gender,
      sizes: uploadedVariants.length
        ? [...new Set(uploadedVariants.flatMap(v => v.sizes || ALL_SIZES))]
        : rest.sizes,
      tags: rest.tags,
      description: rest.description, garment_image_url,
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

  if (view === 'home') {
    const newCount = products.filter(p => p.is_new).length
    return (
      <div className="biz-page">
        <div className="biz-home">
          <div className="biz-home__greeting">
            <div className="section__kicker"><span>BUSINESS PORTAL</span></div>
            <h1 className="biz-home__title">Welcome back,<br/><em>{user?.email?.split('@')[0]}.</em></h1>
          </div>

          <div className="biz-home__stats">
            {[
              { label: 'Total products', value: loading ? '—' : products.length, action: () => setView('products') },
              { label: 'New arrivals', value: loading ? '—' : newCount },
              { label: 'Categories', value: loading ? '—' : new Set(products.map(p => p.category)).size },
              { label: 'Avg. price', value: loading || !products.length ? '—' : `S$${Math.round(products.reduce((s, p) => s + p.price, 0) / products.length)}` },
            ].map(({ label, value, action }) => (
              <div key={label} className="biz-stat" onClick={action} style={{ cursor: action ? 'pointer' : 'default' }}>
                <div className="biz-stat__value">{value}</div>
                <div className="biz-stat__label">{label}</div>
                {action && <div className="biz-stat__hint">View →</div>}
              </div>
            ))}
          </div>

          <div className="biz-home__actions">
            <button className="biz-home__card" onClick={() => { setView('products'); setMode('add') }}>
              <div className="biz-home__card-icon">+</div>
              <div className="biz-home__card-title">Add product</div>
              <div className="biz-home__card-sub">List a new item in the catalog</div>
            </button>
            <button className="biz-home__card" onClick={() => setView('products')}>
              <div className="biz-home__card-icon">☰</div>
              <div className="biz-home__card-title">Manage products</div>
              <div className="biz-home__card-sub">Edit or remove existing listings</div>
            </button>
            <button className="biz-home__card" style={{ opacity: 0.45, cursor: 'not-allowed' }}>
              <div className="biz-home__card-icon">↗</div>
              <div className="biz-home__card-title">Analytics <span style={{ fontFamily: 'var(--mono)', fontSize: 9, opacity: 0.7 }}>· soon</span></div>
              <div className="biz-home__card-sub">Track views and saves per product</div>
            </button>
            <button className="biz-home__card" style={{ opacity: 0.45, cursor: 'not-allowed' }}>
              <div className="biz-home__card-icon">⚙</div>
              <div className="biz-home__card-title">Settings <span style={{ fontFamily: 'var(--mono)', fontSize: 9, opacity: 0.7 }}>· soon</span></div>
              <div className="biz-home__card-sub">Store details and preferences</div>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="biz-page">
      <div className="biz-page__toolbar">
        <button
          onClick={() => { setView('home'); setMode(null) }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', display: 'flex', alignItems: 'center', gap: 6 }}
        >← Dashboard</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <p style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)', margin: 0 }}>
            {products.length} products
          </p>
          {mode === null && (
            <button className="btn btn--solid" onClick={() => setMode('add')}>+ Add product</button>
          )}
        </div>
      </div>

      {success && <div className="biz-toast">{success}</div>}

      {error && (
        <div className="biz-error">
          <strong>Error:</strong> {error}
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 12, opacity: 0.6 }}>×</button>
        </div>
      )}

      {mode === 'add' && (
        <div className="biz-section">
          <div className="biz-section__title">Add new product</div>
          <ProductForm onSave={handleSave} onCancel={() => setMode(null)} saving={saving} />
        </div>
      )}

      {mode?.edit && (
        <div className="biz-section">
          <div className="biz-section__title">Editing: {mode.edit.name}</div>
          <ProductForm initial={mode.edit} onSave={handleSave} onCancel={() => setMode(null)} saving={saving} />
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
              onChange={e => setSearch(e.target.value)}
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
                  <th>Brand</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>New</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className={mode?.edit?.id === p.id ? 'is-editing' : ''}>
                    <td><code style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{p.id}</code></td>
                    <td>
                      {p.garment_image_url
                        ? <img src={p.garment_image_url} alt="" className="biz-table__thumb" />
                        : <div className="biz-table__thumb biz-table__thumb--empty" />
                      }
                    </td>
                    <td>{p.name}</td>
                    <td style={{ color: 'var(--ink-2)' }}>{p.brand}</td>
                    <td><span className="biz-badge">{p.category}</span></td>
                    <td>S${p.price}</td>
                    <td>{p.is_new && <span className="cproduct__badge" style={{ position: 'static', fontSize: 9, padding: '2px 7px' }}>New</span>}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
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
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ink-3)' }}>
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
