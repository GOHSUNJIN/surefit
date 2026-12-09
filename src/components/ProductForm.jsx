import { useState, useRef, useEffect } from 'react'
import { getSchema, getSizes } from '../lib/guideSchema.js'
import { extractDefaultGuide } from '../lib/parseGuide.js'

export const CATEGORIES = ['Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting', 'Trousers', 'Shorts', 'Shoes']
export const GENDERS = ['unisex', 'women', 'men']
export const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL']
export const BUCKET = 'product-images'

export const EMPTY_FORM = {
  id: '', name: '', category: 'Outerwear', fabric_type: 'woven', brand: '', price: '',
  variants: [], han: '', is_new: false, gender: 'unisex',
  tags: [], description: '', published: true, size_stock: {}, featured: false,
  sale_price: '', sale_ends_at: '',
}

const STEPS = [
  { num: 1, label: 'Details',    hint: 'Name, price & description',     tab: 'details'    },
  { num: 2, label: 'Colours',    hint: 'Add colours and product photos', tab: 'colours'    },
  { num: 3, label: 'Size Guide', hint: 'Help shoppers find their fit',   tab: 'guide'      },
  { num: 4, label: 'Publishing', hint: 'Go live when ready',            tab: 'publishing' },
]

/* ─── Inventory: cross-reference table (multi-colour) ─── */
function InventoryTable({ variants, onChange, allSizes = ALL_SIZES }) {
  const activeSizes = allSizes.filter(s => variants.some(v => (v.sizes || allSizes).includes(s)))

  const getQty = (vi, s) => {
    const v = variants[vi].size_stock?.[s]
    return v === undefined || v === null ? '' : String(v)
  }

  const setQty = (vi, s, raw) => {
    const next = variants.map((v, i) => {
      if (i !== vi) return v
      const ss = { ...(v.size_stock || {}) }
      if (raw === '') { delete ss[s] } else {
        const n = parseInt(raw, 10)
        if (!isNaN(n)) ss[s] = Math.max(0, n)
      }
      return { ...v, size_stock: ss }
    })
    onChange(next)
  }

  const getStatus = (vi, s) => {
    const v = variants[vi].size_stock?.[s]
    if (v === undefined || v === null) return 'unlimited'
    if (v === 0) return 'oos'
    if (v <= 3) return 'low'
    return 'ok'
  }

  return (
    <div className="pf-inv-wrap">
      <div className="pf-inv-table-scroll">
        <table className="pf-inv-table">
          <thead>
            <tr>
              <th className="pf-inv-table__th pf-inv-table__th--size">Size</th>
              {variants.map((v, i) => (
                <th key={i} className="pf-inv-table__th pf-inv-table__th--color">
                  <div className="pf-inv-table__col-head">
                    <span className="pf-inv-table__swatch" style={{ background: v.color }} />
                    <span className="pf-inv-table__col-hex">{v.color}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeSizes.map(s => (
              <tr key={s}>
                <td className="pf-inv-table__size">{s}</td>
                {variants.map((v, vi) => {
                  const inVariant = (v.sizes || allSizes).includes(s)
                  const st = inVariant ? getStatus(vi, s) : null
                  return (
                    <td key={vi} className={'pf-inv-table__cell' + (st ? ` pf-inv-table__cell--${st}` : ' pf-inv-table__cell--na')}>
                      {inVariant
                        ? <input
                            className={`pf-inv-table__input pf-inv-table__input--${st}`}
                            type="number" min="0"
                            value={getQty(vi, s)}
                            onChange={e => setQty(vi, s, e.target.value)}
                            placeholder="∞"
                          />
                        : <span className="pf-inv-table__dash">–</span>
                      }
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ─── Inventory: single column (no variants) ─── */
function SizeStockEditor({ sizeStock = {}, onChange, sizes = ALL_SIZES }) {
  const getQty = (s) => {
    const v = sizeStock[s]
    return v === undefined || v === null ? '' : String(v)
  }
  const setQty = (s, raw) => {
    const next = { ...sizeStock }
    if (raw === '') { delete next[s] } else {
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
    <div className="pf-inv-wrap">
      <div className="pf-inv-table-scroll">
        <table className="pf-inv-table">
          <thead>
            <tr>
              <th className="pf-inv-table__th pf-inv-table__th--size">Size</th>
              <th className="pf-inv-table__th pf-inv-table__th--color">Stock Qty</th>
              <th className="pf-inv-table__th pf-inv-table__th--status">Status</th>
            </tr>
          </thead>
          <tbody>
            {sizes.map(s => {
              const st = getStatus(s)
              return (
                <tr key={s}>
                  <td className="pf-inv-table__size">{s}</td>
                  <td className={`pf-inv-table__cell pf-inv-table__cell--${st}`}>
                    <input
                      className={`pf-inv-table__input pf-inv-table__input--${st}`}
                      type="number" min="0"
                      value={getQty(s)}
                      onChange={e => setQty(s, e.target.value)}
                      placeholder="∞"
                    />
                  </td>
                  <td className="pf-inv-table__cell pf-inv-table__cell--badge">
                    {st === 'oos'       && <span className="pf-status-badge pf-status-badge--oos">Out of Stock</span>}
                    {st === 'low'       && <span className="pf-status-badge pf-status-badge--low">Low</span>}
                    {st === 'ok'        && <span className="pf-status-badge pf-status-badge--ok">In Stock</span>}
                    {st === 'unlimited' && <span className="pf-status-badge pf-status-badge--unlimited">Unlimited</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ─── Colours: compact horizontal variant row ─── */
function VariantRow({ variant, onUpdate, onRemove, allSizes }) {
  const fileRef = useRef(null)
  const [fileError, setFileError] = useState('')
  const sizes = variant.sizes || allSizes
  const imageUrls = variant.image_urls?.length ? variant.image_urls : (variant.image_url ? [variant.image_url] : [])
  const pendingFiles = variant._pendingFiles || []
  const totalImages = imageUrls.length + pendingFiles.length
  const canAddMore = totalImages < 4

  const handleFiles = (files) => {
    const typed = Array.from(files).filter(f => f.type.startsWith('image/'))
    const valid = typed.slice(0, 4 - totalImages)
    if (!valid.length) {
      const msg = !typed.length ? 'Only image files are accepted.' : 'Maximum 4 images per variant.'
      setFileError(msg)
      setTimeout(() => setFileError(''), 3000)
      return
    }
    setFileError('')
    const newPending = valid.map(f => ({ file: f, preview: URL.createObjectURL(f) }))
    onUpdate({ ...variant, _pendingFiles: [...pendingFiles, ...newPending] })
  }

  const removeExisting = (idx) => {
    const next = imageUrls.filter((_, i) => i !== idx)
    onUpdate({ ...variant, image_urls: next, image_url: next[0] || '' })
  }

  const removePending = (idx) => {
    const removed = pendingFiles[idx]
    if (removed?.preview) URL.revokeObjectURL(removed.preview)
    onUpdate({ ...variant, _pendingFiles: pendingFiles.filter((_, i) => i !== idx) })
  }

  const toggleSize = (s) => {
    const next = sizes.includes(s) ? sizes.filter(x => x !== s) : [...sizes, s]
    onUpdate({ ...variant, sizes: next })
  }

  const CameraIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  )

  return (
    <div className="pf-vrow">
      <div className="pf-vrow__color">
        <span className="pf-vrow__swatch" style={{ background: variant.color }} />
        <span className="pf-vrow__hex">{variant.color}</span>
      </div>

      <div className="pf-vrow__imgs">
        {imageUrls.map((url, i) => (
          <div key={i + ':' + url} className="pf-vrow__img-slot">
            <img src={url} alt="" />
            <button type="button" className="pf-vrow__img-remove" onClick={() => removeExisting(i)} aria-label="Remove Photo">×</button>
          </div>
        ))}
        {pendingFiles.map((p, i) => (
          <div key={i} className="pf-vrow__img-slot pf-vrow__img-slot--pending">
            <img src={p.preview} alt="" />
            <button type="button" className="pf-vrow__img-remove" onClick={() => removePending(i)} aria-label="Remove Photo">×</button>
          </div>
        ))}
        {canAddMore && (
          <div className="pf-vrow__img-slot pf-vrow__img-slot--add" onClick={() => fileRef.current?.click()} title="Add photo">
            <CameraIcon />
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }}
          onChange={e => handleFiles(e.target.files)} />
        {fileError && (
          <div style={{ fontSize: 11, color: '#c0392b', fontFamily: 'var(--mono)', letterSpacing: '0.04em', marginTop: 4 }}>
            {fileError}
          </div>
        )}
      </div>

      <div className="pf-vrow__sizes">
        <div className="pf-vrow__sizes-quick">
          <button type="button" className="pf-vrow__sizes-quick-btn" onClick={() => onUpdate({ ...variant, sizes: [...allSizes] })}>All</button>
          <button type="button" className="pf-vrow__sizes-quick-btn" onClick={() => onUpdate({ ...variant, sizes: [] })}>None</button>
        </div>
        <div className="pf-vrow__sizes-grid">
          {allSizes.map(s => (
            <button key={s} type="button"
              className={'pf-size-toggle' + (sizes.includes(s) ? ' is-on' : '')}
              onClick={() => toggleSize(s)}
            >{s}</button>
          ))}
        </div>
      </div>

      <button type="button" className="pf-vrow__remove" onClick={onRemove} aria-label="Remove Colour">
        <svg width="10" height="10" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>
    </div>
  )
}

function VariantManager({ variants, onChange, category }) {
  const customInputRef = useRef(null)
  const allSizes = getSizes(category)

  const add = (c) => {
    if (!c || variants.find(v => v.color === c)) return
    onChange([...variants, { color: c, image_url: '', image_urls: [], sizes: [...allSizes], _pendingFiles: [] }])
  }

  const handleCustomPick = () => {
    const el = customInputRef.current
    if (!el) return
    const onchange = (e) => {
      add(e.target.value)
      el.removeEventListener('change', onchange)
    }
    el.addEventListener('change', onchange)
    el.click()
  }

  const update = (i, updated) => onChange(variants.map((v, idx) => idx === i ? updated : v))
  const remove = (i) => {
    const v = variants[i]
    v?._pendingFiles?.forEach(p => { if (p.preview) URL.revokeObjectURL(p.preview) })
    onChange(variants.filter((_, idx) => idx !== i))
  }

  const addedValues = new Set(variants.map(v => v.color))

  return (
    <div className="pf-variants">
      {variants.length === 0 && (
        <div className="pf-variants__empty">
          No colour variations yet. Pick from the palette below. Each colour can have its own photo and size availability.
        </div>
      )}

      {variants.length > 0 && (
        <div className="pf-vrow-header">
          <span style={{ minWidth: 112 }}>Colour</span>
          <span style={{ minWidth: 80 }}>Photos (up to 4)</span>
          <span style={{ flex: 1 }}>Available Sizes</span>
        </div>
      )}

      <div className="pf-vrow-list">
        {variants.map((v, i) => (
          <VariantRow key={i} variant={v} onUpdate={u => update(i, u)} onRemove={() => remove(i)} allSizes={allSizes} />
        ))}
      </div>

      <div className="pf-palette">
        <div className="pf-palette__header">
          <div className="pf-palette__label">Add Colour</div>
          <button
            type="button"
            className="pf-palette__swatch pf-palette__swatch--custom"
            title="Pick a colour"
            onClick={handleCustomPick}
            aria-label="Pick a Colour"
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <line x1="6" y1="1" x2="6" y2="11" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
              <line x1="1" y1="6" x2="11" y2="6" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
          </button>
          <input
            ref={customInputRef}
            type="color"
            tabIndex={-1}
            style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }}
          />
        </div>
      </div>
    </div>
  )
}

/* ─── Size guide editor ─── */
const getSizeGuideNonEmpty = (g, category) => {
  const schema = getSchema(category)
  return schema.sizes.filter(s => {
    const row = g?.[s]
    return row && typeof row === 'object' &&
      schema.fields.some(f => String(row[f] ?? '').trim())
  })
}

export function SizeGuideEditor({ guide = {}, onChange, readOnly = false, syncOnLoad = false, requiredSizes = [], category, unit = 'cm' }) {
  const schema = getSchema(category)
  const { fields, labels, hints: schemaHints, template, sizes: allCategorySizes, templateLabel } = schema

  const nonEmpty = (g) => allCategorySizes.filter(s => {
    const row = g?.[s]
    return row && typeof row === 'object' && fields.some(f => String(row[f] ?? '').trim())
  })

  const [shownSizes, setShownSizes] = useState(() => {
    const ne = nonEmpty(guide)
    const base = ne.length > 0 ? ne : (requiredSizes.length > 0 ? requiredSizes : [...allCategorySizes])
    return allCategorySizes.filter(s => base.includes(s) || requiredSizes.includes(s))
  })

  const syncedRef = useRef(nonEmpty(guide).length > 0)
  useEffect(() => {
    if (!syncOnLoad) return
    if (syncedRef.current) return
    const ne = nonEmpty(guide)
    if (ne.length > 0) { syncedRef.current = true; setShownSizes(ne) }
  }, [guide, syncOnLoad])

  useEffect(() => {
    if (requiredSizes.length === 0) return
    setShownSizes(prev => {
      const next = allCategorySizes.filter(s => prev.includes(s) || requiredSizes.includes(s))
      if (next.length === prev.length && next.every((s, i) => s === prev[i])) return prev
      return next
    })
  }, [requiredSizes.join(',')])

  const hiddenSizes = allCategorySizes.filter(s => !shownSizes.includes(s))

  const addSize = (s) => setShownSizes(prev => allCategorySizes.filter(x => prev.includes(x) || x === s))

  const removeSize = (s) => {
    if (requiredSizes.includes(s)) return
    setShownSizes(prev => prev.filter(x => x !== s))
    const updated = { ...guide }
    delete updated[s]
    onChange?.(updated)
  }

  const displaySizes = readOnly ? nonEmpty(guide) : shownSizes

  return (
    <div style={{ overflowX: 'auto' }}>
      <table className={`pf-guide-table${readOnly ? ' pf-guide-table--readonly' : ''}`}>
        <thead>
          <tr>
            <th>{schema.noFitScore ? 'EU' : 'Size'}</th>
            {fields.map(f => <th key={f}>{unit === 'in' ? labels[f].replace('(cm)', '(in)') : labels[f]}{(schema.optionalFields || []).includes(f) && <span className="pf-guide-opt"> (Optional)</span>}</th>)}
            {!readOnly && <th style={{ width: 28 }}></th>}
          </tr>
        </thead>
        <tbody>
          {displaySizes.map(size => {
            const savedRow = guide?.[size] || {}
            const row = Object.fromEntries(fields.map(f => [f, savedRow[f] ?? '']))
            const ph = schemaHints[size] || {}
            const isRequired = requiredSizes.includes(size)
            const isComplete = fields.filter(f => !(schema.optionalFields || []).includes(f)).every(f => String(row[f] ?? '').trim())
            const rowError = !readOnly && isRequired && !isComplete
            return (
              <tr key={size} className={rowError ? 'pf-guide-table__row--error' : ''}>
                <td className="pf-guide-table__size">
                  {size}
                  {isRequired && <span className="pf-guide-req-star" title="Required">*</span>}
                </td>
                {fields.map(f => (
                  <td key={f}>
                    {readOnly
                      ? <span style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{row[f] || <span style={{ opacity: 0.3 }}>–</span>}</span>
                      : <input
                          className={'pf__input' + (rowError && !String(row[f] ?? '').trim() ? ' pf__input--error' : '')}
                          value={row[f] ?? ''}
                          onChange={e => onChange?.({ ...guide, [size]: { ...savedRow, [f]: e.target.value } })}
                          style={{ width: '100%' }}
                          placeholder={ph[f] || ''}
                        />
                    }
                  </td>
                ))}
                {!readOnly && (
                  <td style={{ padding: '0 6px', textAlign: 'center' }}>
                    <button
                      type="button"
                      className="pf-guide-remove-btn"
                      onClick={() => removeSize(size)}
                      disabled={isRequired}
                      title={isRequired ? 'Required. Set in Colours tab' : `Remove ${size}`}
                      aria-label={`Remove ${size}`}
                    >×</button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
      {!readOnly && (
        <div className="pf-guide-footer">
          <div className="pf-guide-add-sizes">
            {hiddenSizes.length > 0 && (
              <span className="pf-guide-add-sizes__label">Add Size</span>
            )}
            {hiddenSizes.map(s => (
              <button key={s} type="button" className="pf-guide-add-sizes__btn" onClick={() => addSize(s)}>{s}</button>
            ))}
          </div>
          <button
            type="button"
            className="pf-guide-template-btn"
            onClick={() => { setShownSizes([...allCategorySizes]); onChange?.(template) }}
          >
            {templateLabel}
          </button>
        </div>
      )}
      {!readOnly && (
        <p className="pf-guide-hint">
          {schema.noFitScore ? 'Enter size conversion values for each EU size.' : 'Enter the body measurement each size fits, in centimetres, not the garment laid flat. Fit scores compare these with the shopper\'s body.'}
          {requiredSizes.length > 0
            ? <> Sizes marked <span className="pf-guide-req-star">*</span> are required. They match the sizes available in your Colours tab.</>
            : <> Leave blank to hide a row.</>
          }
        </p>
      )}
    </div>
  )
}

/* ─── Main form ─── */
export default function ProductForm({ initial = EMPTY_FORM, onSave, onCancel, onDelete, saving, brandName, isBusiness, brandRawGuide, businesses = [], onEditBrandGuide }) {
  const [tab, setTab] = useState('details')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmDraft, setConfirmDraft] = useState(false)
  const [sizeGuideError, setSizeGuideError] = useState(null)
  const [nameError, setNameError] = useState(false)
  const [priceError, setPriceError] = useState(false)
  const [sizeGuideMode, setSizeGuideMode] = useState(
    initial.size_guide && Object.keys(initial.size_guide).length > 0 ? 'custom' : 'default'
  )
  const initVariants = initial.variants?.length
    ? initial.variants.map(v => ({
        sizes: getSizes(initial.category), ...v,
        image_urls: v.image_urls?.length ? v.image_urls : (v.image_url ? [v.image_url] : []),
        _pendingFiles: [],
      }))
    : []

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
  const allSizesForCategory = getSizes(form.category)
  const effectiveBrandGuide = extractDefaultGuide(brandRawGuide, form.category)
  const hasSizeChart = getSizeGuideNonEmpty(sizeGuideMode === 'custom' ? form.size_guide : effectiveBrandGuide, form.category).length > 0

  const availableSizes = form.variants.length > 0
    ? allSizesForCategory.filter(s => form.variants.some(v => (v.sizes || allSizesForCategory).includes(s)))
    : []

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setNameError(true); setTab('details'); return }
    if (!form.price) { setPriceError(true); setTab('details'); return }
    if (form.sale_price && parseInt(form.sale_price, 10) >= parseInt(form.price, 10)) { setPriceError(true); setTab('details'); return }
    if (!form.id.trim() || !form.brand.trim()) return
    if (sizeGuideMode === 'custom') {
      // Required sizes (from colour variants) must all have complete rows
      const schemaFields = getSchema(form.category).fields.filter(f => !(getSchema(form.category).optionalFields || []).includes(f))
      const missingRequired = availableSizes.filter(s => {
        const row = form.size_guide?.[s]
        if (!row) return true
        return schemaFields.some(f => !String(row[f] ?? '').trim())
      })
      if (missingRequired.length > 0) {
        setSizeGuideError(`Fill in all measurements for: ${missingRequired.join(', ')}`)
        setTab('guide')
        return
      }
      // Non-required rows can't be partially filled
      const partialOther = allSizesForCategory.filter(s => {
        if (availableSizes.includes(s)) return false
        const row = form.size_guide?.[s]
        if (!row) return false
        const filled = schemaFields.filter(f => String(row[f] ?? '').trim())
        return filled.length > 0 && filled.length < schemaFields.length
      })
      if (partialOther.length > 0) {
        setSizeGuideError(`Fill in all measurements for: ${partialOther.join(', ')}`)
        setTab('guide')
        return
      }
    }
    setSizeGuideError(null)
    const hasColours = form.variants.length > 0
    const canPublish = hasColours && hasSizeChart && !!form.price
    onSave({
      ...form,
      price: form.price ? parseInt(form.price, 10) : 0,
      sale_price: form.sale_price ? parseInt(form.sale_price, 10) : null,
      sale_ends_at: form.sale_ends_at || null,
      size_stock: form.size_stock || {},
      swatch: form.variants[0]?.color || form.swatch || '#2a2622',
      size_guide: sizeGuideMode === 'custom' ? form.size_guide : null,
      published: canPublish ? form.published !== false : false,
      featured: (canPublish && form.published !== false) ? (form.featured || false) : false,
    })
  }

  const detailsIncomplete = !form.name.trim() || !form.price
  const guideIncomplete = !!sizeGuideError

  const hasImages = form.variants.some(v =>
    (v.image_urls?.length > 0) || !!v.image_url || (v._pendingFiles?.length > 0)
  )
  const step1Done = !detailsIncomplete
  const step2Done = form.variants.length > 0 && hasImages
  const step3Done = hasSizeChart

  const blockers = []
  if (!form.name.trim()) blockers.push({ msg: 'Add a product name', tab: 'details' })
  if (!form.price) blockers.push({ msg: 'Set a price', tab: 'details' })
  if (form.variants.length === 0) {
    blockers.push({ msg: 'Add at least one colour', tab: 'colours' })
  } else if (!hasImages) {
    blockers.push({ msg: 'Add photos to at least one colour', tab: 'colours' })
  }
  if (!hasSizeChart) blockers.push({ msg: 'Add a size guide', tab: 'guide' })

  const step4Done = blockers.length === 0
  const stepDone = [step1Done, step2Done, step3Done, step4Done]
  const firstIncomplete = stepDone.findIndex(d => !d)
  const seqProgress = firstIncomplete === -1 ? 100 : Math.round(firstIncomplete / (STEPS.length - 1) * 100)

  return (
    <form onSubmit={handleSubmit} className="pf">

      {/* ── Mobile header (full-screen sheet) ── */}
      <div className="pf__mobile-head">
        <span className="pf__mobile-head-title">{form.name || 'New Product'}</span>
        <button type="button" className="pf__mobile-close" onClick={onCancel} aria-label="Close">×</button>
      </div>

      {/* ── Step progress bar ── */}
      <div className="pf__steps" aria-label="Setup Progress">
        <div className="pf__steps-track" aria-hidden="true">
          <div className="pf__steps-track-fill" style={{ width: `${seqProgress}%` }} />
        </div>
        {STEPS.map((step, i) => {
          const sequentialDone = stepDone[i] && stepDone.slice(0, i).every(Boolean)
          const state = tab === step.tab ? 'current' : sequentialDone ? 'done' : 'upcoming'
          return (
            <button
              key={step.num}
              type="button"
              className={`pf__step pf__step--${state}`}
              onClick={() => setTab(step.tab)}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <div className="pf__step-num">
                {sequentialDone
                  ? <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                      <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  : step.num
                }
              </div>
              <span className="pf__step-label">{step.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── Tab nav ── */}
      <div className="pf__tabs">
        {STEPS.map(s => (
          <button key={s.tab} type="button"
            className={'pf__tab' + (tab === s.tab ? ' is-on' : '') + (s.tab === 'details' && detailsIncomplete ? ' has-error' : '') + (s.tab === 'guide' && guideIncomplete ? ' has-error' : '')}
            onClick={() => setTab(s.tab)}
          >
            {stepDone[STEPS.indexOf(s)] && <span className="pf__tab-done" aria-label="Done">✓</span>}
            {s.label}
            {s.tab === 'colours' && form.variants.length > 0 && (
              <span className="pf__tab-count">{form.variants.length}</span>
            )}
          </button>
        ))}
        <button type="button"
          className={'pf__tab pf__tab--extra' + (tab === 'inventory' ? ' is-on' : '')}
          onClick={() => setTab('inventory')}
        >
          Inventory
        </button>
      </div>

      {/* ── Details ── */}
      {tab === 'details' && (
        <div className="pf__panel">
          <div className="pf__grid">
            {!isBusiness && !initial.id && (
              <div className="pf__field">
                <label className="pf__label">ID *</label>
                <input className="pf__input" value={form.id} onChange={e => set('id', e.target.value)}
                  placeholder="p19" required />
              </div>
            )}
            <div className="pf__field">
              <label className="pf__label">Product Name *</label>
              <input className={`pf__input${nameError ? ' pf__input--error' : ''}`} value={form.name}
                onChange={e => { set('name', e.target.value); if (e.target.value.trim()) setNameError(false) }}
                placeholder="Product name" autoFocus={!form.name} />
              {nameError && <p className="pf__field-error">Product name is required</p>}
            </div>
            {!isBusiness && (
            <div className="pf__field">
              <label className="pf__label">Brand *</label>
              {businesses.length > 0 ? (
                <select
                  className="pf__input"
                  value={businesses.find(b => b.display_name === form.brand)?.user_id || ''}
                  onChange={e => {
                    const biz = businesses.find(b => b.user_id === e.target.value)
                    if (biz) { set('brand', biz.display_name); set('owner_id', biz.user_id) }
                  }}
                  required
                >
                  <option value="" disabled>Select a Business</option>
                  {businesses.map(b => (
                    <option key={b.user_id} value={b.user_id}>{b.display_name}</option>
                  ))}
                </select>
              ) : (
                <input className="pf__input" value={form.brand} onChange={e => set('brand', e.target.value)}
                  placeholder="Brand name" required />
              )}
            </div>
            )}
            <div className="pf__field">
              <label className="pf__label">Price (S$) *</label>
              <div className={`pf__input-prefix-wrap${priceError ? ' pf__input-prefix-wrap--error' : ''}`}>
                <span className="pf__input-prefix">S$</span>
                <input className="pf__input pf__input--prefixed" type="number" min="1" value={form.price}
                  onChange={e => { set('price', e.target.value); if (e.target.value) setPriceError(false) }} placeholder="0" />
              </div>
              {priceError && <p className="pf__field-error">Price is required</p>}
            </div>
            <div className="pf__field">
              <label className="pf__label">Sale Price <span className="ui-field__opt">(Optional)</span></label>
              <div className={`pf__input-prefix-wrap${form.sale_price && form.price && parseInt(form.sale_price, 10) >= parseInt(form.price, 10) ? ' pf__input-prefix-wrap--error' : ''}`}>
                <span className="pf__input-prefix">S$</span>
                <input className="pf__input pf__input--prefixed" type="number" min="1" value={form.sale_price || ''}
                  onChange={e => { set('sale_price', e.target.value); setPriceError(false) }} placeholder="Leave blank for no sale" />
              </div>
              {form.sale_price && form.price && parseInt(form.sale_price, 10) >= parseInt(form.price, 10) && (
                <p className="pf__field-error">Sale price must be lower than the regular price</p>
              )}
            </div>
            {!!form.sale_price && (
            <div className="pf__field">
              <label className="pf__label">Sale Ends <span className="ui-field__opt">(Optional)</span></label>
              <input className="pf__input" type="datetime-local" value={form.sale_ends_at || ''}
                onChange={e => set('sale_ends_at', e.target.value)} />
            </div>
            )}
            <div className="pf__field">
              <label className="pf__label">Category</label>
              <select className="pf__input" value={form.category} onChange={e => {
                const newCat = e.target.value
                const oldSizes = getSizes(form.category)
                const newSizes = getSizes(newCat)
                if (oldSizes[0] !== newSizes[0]) {
                  const newBrandGuide = extractDefaultGuide(brandRawGuide, newCat)
                  const hasBrandGuide = !!(newBrandGuide && Object.keys(newBrandGuide).length > 0)
                  setSizeGuideMode(hasBrandGuide ? 'default' : 'custom')
                  setForm(f => {
                    let fabric = f.fabric_type || 'woven'
                    if (newCat === 'Knitwear') fabric = 'knit'
                    else if (['Denim', 'Shirting', 'Suiting', 'Trousers', 'Outerwear'].includes(newCat)) fabric = 'woven'
                    const newGuide = hasBrandGuide ? {} : getSchema(newCat).template
                    return { ...f, category: newCat, fabric_type: fabric, variants: f.variants.map(v => ({ ...v, sizes: [...newSizes] })), size_guide: newGuide }
                  })
                } else {
                  setForm(f => {
                    let fabric = f.fabric_type || 'woven'
                    if (newCat === 'Knitwear') fabric = 'knit'
                    else if (['Denim', 'Shirting', 'Suiting', 'Trousers', 'Outerwear'].includes(newCat)) fabric = 'woven'
                    return { ...f, category: newCat, fabric_type: fabric }
                  })
                }
              }}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            {form.category !== 'Shoes' && (
            <div className="pf__field">
              <label className="pf__label">Fabric Type</label>
              <select key={form.category} className="pf__input" value={form.fabric_type || 'woven'} onChange={e => set('fabric_type', e.target.value)}>
                <option value="woven">Woven (cotton, denim, linen)</option>
                <option value="stretch">Stretch (jersey, spandex, modal)</option>
                <option value="knit">Knit (knitwear, ribbed)</option>
              </select>
              <p className="ui-field__hint">Changes how strict the fit score is.</p>
            </div>
            )}
            <div className="pf__field">
              <label className="pf__label">Gender</label>
              <select className="pf__input" value={form.gender} onChange={e => set('gender', e.target.value)}>
                {GENDERS.map(g => <option key={g} value={g}>{g[0].toUpperCase() + g.slice(1)}</option>)}
              </select>
            </div>
            <div className="pf__field pf__field--full">
              <label className="pf__label">Description</label>
              <textarea className="pf__input pf__textarea" value={form.description}
                onChange={e => set('description', e.target.value)}
                placeholder="Product description" rows={4} />
            </div>
          </div>
          <div className="pf__continue-row">
            <button type="button" className="pf__continue-btn" onClick={() => setTab('colours')}>
              Continue to Colours
            </button>
          </div>
        </div>
      )}

      {/* ── Colours ── */}
      {tab === 'colours' && (
        <div className="pf__panel">
          <p className="pf__section-hint">
            The first colour's first photo is the catalog thumbnail. Each colour can have up to 4 photos (front, back, detail).
          </p>
          <VariantManager variants={form.variants} onChange={v => set('variants', v)} category={form.category} />
          <div className="pf__continue-row">
            <button type="button" className="pf__continue-btn" onClick={() => setTab('guide')}>
              Continue to Size Guide
            </button>
          </div>
        </div>
      )}

      {/* ── Inventory ── */}
      {tab === 'inventory' && (
        <div className="pf__panel">
          {form.variants.length > 0 ? (
            <>
              <p className="pf__section-hint">Set stock per colour and size. Sizes marked with a dash are not offered in that colour.</p>
              <InventoryTable variants={form.variants} onChange={v => set('variants', v)} allSizes={allSizesForCategory} />
            </>
          ) : (
            <div className="pf__no-colours-warning">
              Add at least one colourway to manage inventory. Stock is tracked per colour and size.
            </div>
          )}
          <div className="pf__continue-row">
            <button type="button" className="pf__continue-btn" onClick={() => setTab('publishing')}>
              Continue to Publishing
            </button>
          </div>
        </div>
      )}

      {/* ── Size guide ── */}
      {tab === 'guide' && (
        <div className="pf__panel">
          <p className="pf__section-hint">Measurements in cm, shown below the size selector on the product page.</p>
          <div className="pf__mode-toggle">
            <button type="button"
              className={'pf__mode-btn' + (sizeGuideMode === 'default' ? ' is-on' : '')}
              onClick={() => setSizeGuideMode('default')}>Brand Default</button>
            <button type="button"
              className={'pf__mode-btn' + (sizeGuideMode === 'custom' ? ' is-on' : '')}
              onClick={() => setSizeGuideMode('custom')}>Custom for this product</button>
          </div>
          {sizeGuideMode === 'custom'
            ? <>
                <SizeGuideEditor key="custom" guide={form.size_guide || {}} onChange={v => { setSizeGuideError(null); set('size_guide', v) }} requiredSizes={availableSizes} category={form.category} />
                {sizeGuideError && (
                  <p style={{ fontSize: 12, color: 'var(--error, #c0392b)', fontFamily: 'var(--mono)', margin: '8px 0 0', lineHeight: 1.5, animation: 'slideUp 180ms ease' }}>
                    {sizeGuideError}
                  </p>
                )}
              </>
            : effectiveBrandGuide && Object.keys(effectiveBrandGuide).length > 0
              ? <SizeGuideEditor key="default" guide={effectiveBrandGuide} readOnly category={form.category} />
              : <p style={{ fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', margin: '12px 0 0', lineHeight: 1.6 }}>
                  No brand default set.{isBusiness && onEditBrandGuide && (
                    <> <button type="button" onClick={onEditBrandGuide} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--ink-2)', textDecoration: 'underline', font: 'inherit', fontSize: 12 }}>Set Brand Default</button></>
                  )}
                </p>
          }
          <div className="pf__continue-row">
            <button type="button" className="pf__continue-btn" onClick={() => setTab('publishing')}>
              Continue to Publishing
            </button>
          </div>
        </div>
      )}

      {/* ── Publishing ── */}
      {tab === 'publishing' && (
        <div className="pf__panel">
          {blockers.length > 0 && (
            <div className="pf__blockers">
              <p className="pf__blockers-title">Why Isn't My Product Live?</p>
              <ul className="pf__blockers-list">
                {blockers.map((b, i) => (
                  <li key={i} className="pf__blocker-item">
                    <span className="pf__blocker-msg">{b.msg}</span>
                    <button type="button" className="pf__blocker-fix" onClick={() => setTab(b.tab)}>
                      Fix It
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="pf__publishing-list">
            <label className={'pf__toggle-row' + (!form.price || form.variants.length === 0 || !hasSizeChart ? ' pf__toggle-row--disabled' : '')}>
              <div className="pf__toggle-wrap">
                <input type="checkbox" checked={!!form.price && form.variants.length > 0 && hasSizeChart && form.published !== false}
                  onChange={e => {
                    if (!e.target.checked && form.featured) {
                      setConfirmDraft(true)
                    } else {
                      set('published', e.target.checked)
                    }
                  }}
                  className="pf__toggle-cb"
                  disabled={!form.price || form.variants.length === 0 || !hasSizeChart} />
                <span className="pf__toggle-dot" />
              </div>
              <div className="pf__toggle-text">
                <span className="pf__toggle-label">Published</span>
                <span className="pf__toggle-hint">Visible in the catalog to all buyers</span>
              </div>
            </label>
            {confirmDraft && (
              <div className="pf__draft-warning">
                <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
                  <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.3"/>
                  <path d="M10 6v4m0 3v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <div className="pf__draft-warning__body">
                  <p className="pf__draft-warning__text">
                    This Product Is Currently <strong>featured</strong>. Setting it to draft will remove the featured tag. It won't be restored when you publish again.
                  </p>
                  <div className="pf__draft-warning__btns">
                    <button type="button" className="pf__draft-warning__confirm"
                      onClick={() => { set('published', false); set('featured', false); setConfirmDraft(false) }}>
                      Yes, set to draft
                    </button>
                    <button type="button" className="pf__draft-warning__cancel"
                      onClick={() => setConfirmDraft(false)}>
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
            <label className="pf__toggle-row">
              <div className="pf__toggle-wrap">
                <input type="checkbox" checked={form.is_new}
                  onChange={e => set('is_new', e.target.checked)} className="pf__toggle-cb" />
                <span className="pf__toggle-dot" />
              </div>
              <div className="pf__toggle-text">
                <span className="pf__toggle-label">Mark as New</span>
                <span className="pf__toggle-hint">Shows a "New" badge on the catalog card</span>
              </div>
            </label>
            {!isBusiness && (
              <label className={'pf__toggle-row' + (form.variants.length === 0 || form.published === false ? ' pf__toggle-row--disabled' : '')}>
                <div className="pf__toggle-wrap">
                  <input type="checkbox" checked={!!form.featured && form.variants.length > 0 && form.published !== false}
                    onChange={e => set('featured', e.target.checked)} className="pf__toggle-cb"
                    disabled={form.variants.length === 0 || form.published === false} />
                  <span className="pf__toggle-dot" />
                </div>
                <div className="pf__toggle-text">
                  <span className="pf__toggle-label">Featured</span>
                  <span className="pf__toggle-hint">
                    {form.variants.length === 0 || form.published === false
                      ? 'Product must be live before it can be featured'
                      : 'Pinned to the top of the catalog and landing page'}
                  </span>
                </div>
              </label>
            )}
          </div>
        </div>
      )}

      {/* ── Actions ── */}
      <div className="pf__actions">
        {onDelete && !confirmDelete && (
          <button type="button" className="pf__delete-btn"
            onClick={() => setConfirmDelete(true)} disabled={saving}>Delete Product</button>
        )}
        {onDelete && confirmDelete && (
          <div className="pf__delete-confirm">
            <span className="pf__delete-confirm__label">Delete this product? This can't be undone.</span>
            <button type="button" className="pf__delete-confirm__no"
              onClick={() => setConfirmDelete(false)}>Keep It</button>
            <button type="button" className="pf__delete-final" onClick={onDelete}>Delete Product</button>
          </div>
        )}
        <div className="pf__actions-right">
          <button type="button" onClick={onCancel} className="pf__actions-cancel" disabled={saving}>Cancel</button>
          <button type="submit" className="pf__actions-save" disabled={saving}>
            {saving ? 'Saving…' : 'Save Product'}
          </button>
        </div>
      </div>
    </form>
  )
}
