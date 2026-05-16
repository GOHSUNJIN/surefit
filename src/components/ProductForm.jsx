import { useState, useRef } from 'react'

export const CATEGORIES = ['Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
export const GENDERS = ['unisex', 'women', 'men']
export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL']
export const BUCKET = 'product-images'

export const EMPTY_FORM = {
  id: '', name: '', category: 'Outerwear', brand: '', price: '',
  variants: [], han: '', is_new: false, gender: 'unisex',
  tags: [], description: '', published: true, stock_qty: '', featured: false,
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
                aria-label="Remove image">×</button>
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
            <VariantRow key={i} variant={v} onUpdate={(u) => update(i, u)} onRemove={() => remove(i)} />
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

export function SizeGuideEditor({ guide = {}, onChange, readOnly = false }) {
  return (
    <div className="product-page__size-guide" style={{ maxWidth: 520 }}>
      <table className="product-page__size-table">
        <thead>
          <tr><th>Size</th><th>Chest</th><th>Waist</th><th>Hip</th></tr>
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

export default function ProductForm({ initial = EMPTY_FORM, onSave, onCancel, onDelete, saving, brandName, isBusiness, brandSizeGuide }) {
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

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.id.trim() || !form.name.trim() || !form.brand.trim() || !form.price) return
    onSave({
      ...form,
      price: parseInt(form.price, 10),
      stock_qty: form.stock_qty !== '' && form.stock_qty !== null ? parseInt(form.stock_qty, 10) : null,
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
          <label className="biz-form__label">Stock quantity</label>
          <input className="biz-form__input" type="number" min="0" value={form.stock_qty}
            onChange={e => set('stock_qty', e.target.value)} placeholder="Leave blank for unlimited" />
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
            <button type="button" className={'size-guide-mode-toggle__btn' + (sizeGuideMode === 'default' ? ' is-on' : '')} onClick={() => setSizeGuideMode('default')}>Brand default</button>
            <button type="button" className={'size-guide-mode-toggle__btn' + (sizeGuideMode === 'custom' ? ' is-on' : '')} onClick={() => setSizeGuideMode('custom')}>Custom</button>
          </div>
          {sizeGuideMode === 'custom'
            ? <SizeGuideEditor guide={form.size_guide || {}} onChange={v => set('size_guide', v)} />
            : brandSizeGuide && Object.keys(brandSizeGuide).length > 0
              ? <SizeGuideEditor guide={brandSizeGuide} readOnly />
              : <div style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', padding: '10px 0' }}>No brand default set.</div>
          }
        </div>
        <div className="biz-form__field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.is_new} onChange={e => set('is_new', e.target.checked)} style={{ width: 14, height: 14 }} />
            <span className="biz-form__label" style={{ margin: 0 }}>Mark as new</span>
          </label>
        </div>
        <div className="biz-form__field">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.published !== false} onChange={e => set('published', e.target.checked)} style={{ width: 14, height: 14 }} />
            <span className="biz-form__label" style={{ margin: 0 }}>Published <span style={{ opacity: 0.5, fontWeight: 400 }}>— visible in catalog</span></span>
          </label>
        </div>
        {!isBusiness && (
          <div className="biz-form__field">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!form.featured} onChange={e => set('featured', e.target.checked)} style={{ width: 14, height: 14 }} />
              <span className="biz-form__label" style={{ margin: 0 }}>Featured <span style={{ opacity: 0.5, fontWeight: 400 }}>— pinned on landing page</span></span>
            </label>
          </div>
        )}
      </div>

      <div className="biz-form__actions">
        <button type="button" onClick={onCancel} className="btn btn--ghost" disabled={saving}>Cancel</button>
        {onDelete && !confirmDelete && (
          <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(true)}
            disabled={saving} style={{ color: 'var(--ink-3)', marginLeft: 'auto', marginRight: 8 }}>Delete</button>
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
