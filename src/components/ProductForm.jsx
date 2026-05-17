import { useState, useRef } from 'react'

export const CATEGORIES = ['Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
export const GENDERS = ['unisex', 'women', 'men']
export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL']
export const BUCKET = 'product-images'

export const EMPTY_FORM = {
  id: '', name: '', category: 'Outerwear', brand: '', price: '',
  variants: [], han: '', is_new: false, gender: 'unisex',
  tags: [], description: '', published: true, size_stock: {}, featured: false,
}

const TABS = [
  { key: 'details',   label: 'Details' },
  { key: 'colours',   label: 'Colours' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'guide',     label: 'Size guide' },
  { key: 'publishing',label: 'Publishing' },
]

function SizeStockEditor({ sizeStock = {}, onChange, sizes = ALL_SIZES }) {
  const getQty = (s) => {
    const v = sizeStock[s]
    return v === undefined || v === null ? '' : String(v)
  }

  const setQty = (s, raw) => {
    const next = { ...sizeStock }
    if (raw === '') {
      delete next[s]
    } else {
      const n = parseInt(raw, 10)
      if (!isNaN(n)) next[s] = Math.max(0, n)
    }
    onChange(next)
  }

  const getStatus = (s) => {
    const v = sizeStock[s]
    if (v === undefined || v === null) return 'unlimited'
    if (v === 0) return 'oos'
    if (v <= 3) return 'low'
    return 'ok'
  }

  return (
    <div className="pf-size-stock">
      <div className="pf-size-stock__hint">
        Leave blank for unlimited stock. Set to 0 to mark a size as out of stock — buyers won't be able to select it.
      </div>
      <div className="pf-size-stock__grid">
        {sizes.map(s => {
          const st = getStatus(s)
          return (
            <div key={s} className={`pf-size-stock__row pf-size-stock__row--${st}`}>
              <div className="pf-size-stock__size">{s}</div>
              <input
                className="pf-size-stock__input"
                type="number"
                min="0"
                value={getQty(s)}
                onChange={e => setQty(s, e.target.value)}
                placeholder="∞"
              />
              <div className="pf-size-stock__indicator">
                {st === 'oos'       && <span className="pf-stock-badge pf-stock-badge--oos">Out of stock</span>}
                {st === 'low'       && <span className="pf-stock-badge pf-stock-badge--low">Low</span>}
                {st === 'ok'        && <span className="pf-stock-badge pf-stock-badge--ok">In stock</span>}
                {st === 'unlimited' && <span className="pf-stock-badge pf-stock-badge--unlimited">Unlimited</span>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function VariantCard({ variant, onUpdate, onRemove }) {
  const fileRef = useRef(null)
  const sizes = variant.sizes || ALL_SIZES
  const hasImage = variant._preview || variant.image_url

  const handleFile = (f) => {
    if (!f || !f.type.startsWith('image/')) return
    onUpdate({ ...variant, _file: f, _preview: URL.createObjectURL(f) })
  }

  const toggleSize = (s) => {
    const next = sizes.includes(s) ? sizes.filter(x => x !== s) : [...sizes, s]
    onUpdate({ ...variant, sizes: next })
  }

  return (
    <div className="pf-variant">
      <div className="pf-variant__header">
        <div className="pf-variant__color-info">
          <span className="pf-variant__swatch" style={{ background: variant.color }} />
          <span className="pf-variant__hex">{variant.color}</span>
        </div>
        <button type="button" className="pf-variant__remove" onClick={onRemove} aria-label="Remove variant">
          <svg width="11" height="11" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      <div className="pf-variant__body">
        <div className="pf-variant__img-col">
          <div className="pf-variant__img-wrap" onClick={() => fileRef.current?.click()}>
            {hasImage
              ? <img src={variant._preview || variant.image_url} alt="" className="pf-variant__img" />
              : <div className="pf-variant__img-empty">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <span>Photo</span>
                </div>
            }
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
            onChange={e => handleFile(e.target.files[0])} />
          <div className="pf-variant__img-actions">
            <button type="button" className="pf-variant__img-btn" onClick={() => fileRef.current?.click()}>
              {hasImage ? 'Replace' : 'Upload'}
            </button>
            {hasImage && (
              <button type="button" className="pf-variant__img-btn pf-variant__img-btn--rm"
                onClick={() => onUpdate({ ...variant, _file: null, _preview: null, image_url: '' })}>
                Remove
              </button>
            )}
          </div>
        </div>

        <div className="pf-variant__sizes-col">
          <div className="pf-variant__sizes-label">Available sizes</div>
          <div className="pf-variant__sizes">
            {ALL_SIZES.map(s => (
              <button key={s} type="button"
                className={'pf-size-toggle' + (sizes.includes(s) ? ' is-on' : '')}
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
    <div className="pf-variants">
      {variants.length === 0 && (
        <div className="pf-variants__empty">No colour variations yet. Add one below.</div>
      )}
      <div className="pf-variant-list">
        {variants.map((v, i) => (
          <VariantCard key={i} variant={v} onUpdate={(u) => update(i, u)} onRemove={() => remove(i)} />
        ))}
      </div>
      <div className="pf-variant-add">
        <input type="color" value={newColor} onChange={e => setNewColor(e.target.value)}
          className="pf-color-picker" />
        <input className="pf__input" value={newColor} onChange={e => setNewColor(e.target.value)}
          placeholder="#2a2622" style={{ width: 100, flex: 'none', fontFamily: 'var(--mono)', fontSize: 12 }} />
        <button type="button" className="btn btn--ghost" onClick={add}
          style={{ padding: '7px 16px', fontSize: 12, flexShrink: 0 }}>
          + Add colour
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
                      : <input className="pf__input" value={row[field]}
                          onChange={e => onChange?.({ ...guide, [size]: { ...row, [field]: e.target.value } })}
                          style={{ width: 88, fontSize: 12, padding: '5px 8px' }}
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
  const [tab, setTab] = useState('details')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [sizeGuideMode, setSizeGuideMode] = useState(
    initial.size_guide && Object.keys(initial.size_guide).length > 0 ? 'custom' : 'default'
  )
  const initVariants = initial.variants?.length
    ? initial.variants.map(v => ({ sizes: ALL_SIZES, ...v }))
    : (initial.swatches?.length ? initial.swatches.map(c => ({ color: c, image_url: '', sizes: [...ALL_SIZES] })) : [])

  const autoId = initial.id || `p${Math.random().toString(36).slice(2, 7)}`
  const [form, setForm] = useState({
    ...EMPTY_FORM, ...initial,
    id: isBusiness ? autoId : (initial.id || ''),
    brand: isBusiness ? (brandName || initial.brand || '') : (initial.brand || ''),
    tags: initial.tags || [],
    variants: initVariants,
    size_stock: initial.size_stock || {},
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.id.trim() || !form.name.trim() || !form.brand.trim() || !form.price) return
    onSave({
      ...form,
      price: parseInt(form.price, 10),
      size_stock: form.size_stock || {},
      swatch: form.variants[0]?.color || form.swatch || '#2a2622',
      size_guide: sizeGuideMode === 'custom' ? form.size_guide : null,
    })
  }

  const detailsIncomplete = !form.name.trim() || !form.price

  return (
    <form onSubmit={handleSubmit} className="pf">
      {/* ── Tab nav ── */}
      <div className="pf__tabs">
        {TABS.map(t => (
          <button
            key={t.key}
            type="button"
            className={'pf__tab' + (tab === t.key ? ' is-on' : '') + (t.key === 'details' && detailsIncomplete ? ' has-error' : '')}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Details ── */}
      {tab === 'details' && (
        <div className="pf__panel">
          <div className="pf__grid">
            {!isBusiness && (
              <div className="pf__field">
                <label className="pf__label">ID *</label>
                <input className="pf__input" value={form.id} onChange={e => set('id', e.target.value)}
                  placeholder="p19" required disabled={!!initial.id && initial.id !== ''} />
              </div>
            )}
            <div className="pf__field">
              <label className="pf__label">Product name *</label>
              <input className="pf__input" value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Wool Overcoat" required />
            </div>
            <div className="pf__field">
              <label className="pf__label">Brand *</label>
              <input className="pf__input" value={form.brand} onChange={e => set('brand', e.target.value)}
                placeholder="Maison K." required disabled={isBusiness} />
            </div>
            <div className="pf__field">
              <label className="pf__label">Price (S$) *</label>
              <div className="pf__input-prefix-wrap">
                <span className="pf__input-prefix">S$</span>
                <input className="pf__input pf__input--prefixed" type="number" min="1" value={form.price}
                  onChange={e => set('price', e.target.value)} placeholder="248" required />
              </div>
            </div>
            <div className="pf__field">
              <label className="pf__label">Category</label>
              <select className="pf__input" value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="pf__field">
              <label className="pf__label">Gender</label>
              <select className="pf__input" value={form.gender} onChange={e => set('gender', e.target.value)}>
                {GENDERS.map(g => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div className="pf__field pf__field--full">
              <label className="pf__label">Description</label>
              <textarea className="pf__input pf__textarea" value={form.description}
                onChange={e => set('description', e.target.value)}
                placeholder="A refined outer layer built for transitional weather…" rows={4} />
            </div>
          </div>
        </div>
      )}

      {/* ── Colours ── */}
      {tab === 'colours' && (
        <div className="pf__panel">
          <div className="pf__section-hint">
            Add colour variations with optional photos. The first colour's image is used as the catalog thumbnail.
          </div>
          <VariantManager variants={form.variants} onChange={v => set('variants', v)} />
        </div>
      )}

      {/* ── Inventory ── */}
      {tab === 'inventory' && (
        <div className="pf__panel">
          {form.variants.length > 0 ? (
            <>
              <div className="pf__section-hint">
                Stock tracked per colour and size. Leave blank for unlimited. Set 0 to mark as out of stock.
              </div>
              <div className="pf-inv-variants">
                {form.variants.map((v, i) => (
                  <div key={i} className="pf-inv-variant">
                    <div className="pf-inv-variant__header">
                      <span className="pf-variant__swatch" style={{ background: v.color }} />
                      <span className="pf-variant__hex">{v.color}</span>
                    </div>
                    <SizeStockEditor
                      sizeStock={v.size_stock || {}}
                      sizes={v.sizes || ALL_SIZES}
                      onChange={val => set('variants', form.variants.map((vv, ii) => ii === i ? { ...vv, size_stock: val } : vv))}
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <SizeStockEditor sizeStock={form.size_stock || {}} onChange={v => set('size_stock', v)} />
          )}
        </div>
      )}

      {/* ── Size guide ── */}
      {tab === 'guide' && (
        <div className="pf__panel">
          <div className="pf__section-hint">Measurements in cm, shown on the product page below the size selector.</div>
          <div className="size-guide-mode-toggle" style={{ marginBottom: 20 }}>
            <button type="button" className={'size-guide-mode-toggle__btn' + (sizeGuideMode === 'default' ? ' is-on' : '')} onClick={() => setSizeGuideMode('default')}>Brand default</button>
            <button type="button" className={'size-guide-mode-toggle__btn' + (sizeGuideMode === 'custom' ? ' is-on' : '')} onClick={() => setSizeGuideMode('custom')}>Custom for this product</button>
          </div>
          {sizeGuideMode === 'custom'
            ? <SizeGuideEditor guide={form.size_guide || {}} onChange={v => set('size_guide', v)} />
            : brandSizeGuide && Object.keys(brandSizeGuide).length > 0
              ? <SizeGuideEditor guide={brandSizeGuide} readOnly />
              : <div style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', padding: '12px 0' }}>
                  No brand default set. Go to Settings → Size guide to configure it.
                </div>
          }
        </div>
      )}

      {/* ── Publishing ── */}
      {tab === 'publishing' && (
        <div className="pf__panel">
          <div className="pf__publishing-list">
            <label className="pf__toggle-row">
              <div className="pf__toggle-wrap">
                <input type="checkbox" checked={form.published !== false} onChange={e => set('published', e.target.checked)} className="pf__toggle-cb" />
                <span className="pf__toggle-dot" />
              </div>
              <div className="pf__toggle-text">
                <span className="pf__toggle-label">Published</span>
                <span className="pf__toggle-hint">Visible in the catalog to all buyers</span>
              </div>
            </label>
            <label className="pf__toggle-row">
              <div className="pf__toggle-wrap">
                <input type="checkbox" checked={form.is_new} onChange={e => set('is_new', e.target.checked)} className="pf__toggle-cb" />
                <span className="pf__toggle-dot" />
              </div>
              <div className="pf__toggle-text">
                <span className="pf__toggle-label">Mark as New</span>
                <span className="pf__toggle-hint">Shows a "New" badge on the catalog card</span>
              </div>
            </label>
            {!isBusiness && (
              <label className="pf__toggle-row">
                <div className="pf__toggle-wrap">
                  <input type="checkbox" checked={!!form.featured} onChange={e => set('featured', e.target.checked)} className="pf__toggle-cb" />
                  <span className="pf__toggle-dot" />
                </div>
                <div className="pf__toggle-text">
                  <span className="pf__toggle-label">Featured</span>
                  <span className="pf__toggle-hint">Pinned to the top of the catalog and landing page</span>
                </div>
              </label>
            )}
          </div>
        </div>
      )}

      <div className="pf__actions">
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
          {saving ? 'Saving…' : 'Save product'}
        </button>
      </div>
    </form>
  )
}
