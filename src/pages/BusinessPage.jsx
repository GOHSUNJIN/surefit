import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

const CATEGORIES = ['Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
const GENDERS = ['unisex', 'women', 'men']
const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL']

const EMPTY_FORM = {
  id: '', name: '', category: 'Outerwear', brand: '', price: '',
  swatch: '#2a2622', han: '', is_new: false, gender: 'unisex',
  sizes: ['XS', 'S', 'M', 'L', 'XL'], tags: '', description: '',
  garment_image_url: '',
}

function ProductForm({ initial = EMPTY_FORM, onSave, onCancel, saving }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, ...initial, tags: (initial.tags || []).join(', ') })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const toggleSize = (s) => {
    set('sizes', form.sizes.includes(s) ? form.sizes.filter(x => x !== s) : [...form.sizes, s])
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!form.id.trim() || !form.name.trim() || !form.brand.trim() || !form.price) return
    onSave({
      ...form,
      price: parseInt(form.price, 10),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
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
          <label className="biz-form__label">Price (USD) *</label>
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
        <div className="biz-form__field">
          <label className="biz-form__label">Swatch colour</label>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="color" value={form.swatch} onChange={e => set('swatch', e.target.value)}
              style={{ width: 40, height: 32, border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', padding: 2 }} />
            <input className="biz-form__input" value={form.swatch} onChange={e => set('swatch', e.target.value)}
              placeholder="#2a2622" style={{ flex: 1 }} />
          </div>
        </div>
        <div className="biz-form__field">
          <label className="biz-form__label">Korean label (한)</label>
          <input className="biz-form__input" value={form.han} onChange={e => set('han', e.target.value)}
            placeholder="아우터" />
        </div>
        <div className="biz-form__field biz-form__field--full">
          <label className="biz-form__label">Tags <span style={{ opacity: 0.5 }}>(comma-separated)</span></label>
          <input className="biz-form__input" value={form.tags} onChange={e => set('tags', e.target.value)}
            placeholder="wool, overcoat, winter" />
        </div>
        <div className="biz-form__field biz-form__field--full">
          <label className="biz-form__label">Description</label>
          <textarea className="biz-form__input biz-form__textarea" value={form.description}
            onChange={e => set('description', e.target.value)}
            placeholder="A refined outer layer built for transitional weather…" rows={3} />
        </div>
        <div className="biz-form__field biz-form__field--full">
          <label className="biz-form__label">Garment image URL</label>
          <input className="biz-form__input" value={form.garment_image_url}
            onChange={e => set('garment_image_url', e.target.value)}
            placeholder="https://…" />
        </div>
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
          {saving ? 'Saving…' : 'Save product'}
        </button>
      </div>
    </form>
  )
}

export default function BusinessPage({ user }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState(null) // null | 'add' | { edit: product }
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [search, setSearch] = useState('')
  const [success, setSuccess] = useState(null)

  const fetchProducts = async () => {
    setLoading(true)
    const { data, error } = await supabase.from('products').select('*').order('id')
    if (!error && data) setProducts(data)
    setLoading(false)
  }

  useEffect(() => { fetchProducts() }, [])

  const flash = (msg) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(null), 3000)
  }

  const handleSave = async (form) => {
    setSaving(true)
    setError(null)
    const isEdit = mode?.edit

    const payload = {
      id: form.id, name: form.name, category: form.category, brand: form.brand,
      price: form.price, swatch: form.swatch, han: form.han, is_new: form.is_new,
      gender: form.gender, sizes: form.sizes, tags: form.tags,
      description: form.description, garment_image_url: form.garment_image_url,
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

  if (!user) {
    return (
      <div className="catalog-page" style={{ textAlign: 'center', paddingTop: 120 }}>
        <div className="catalog-page__empty-title">Sign in to access the business portal.</div>
        <Link to="/" className="btn btn--solid" style={{ display: 'inline-flex', marginTop: 24, textDecoration: 'none' }}>
          Back to home
        </Link>
      </div>
    )
  }

  return (
    <div className="biz-page">
      <div className="biz-page__head">
        <div className="catalog-page__breadcrumb" style={{ marginBottom: 12 }}>
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
          <div>
            <div className="section__kicker"><span>BUSINESS PORTAL</span></div>
            <h1 className="catalog-page__title" style={{ marginBottom: 0 }}>Product<br/><em>manager.</em></h1>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
            <p style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)', margin: 0 }}>
              {products.length} products in catalog
            </p>
            {mode === null && (
              <button className="btn btn--solid" onClick={() => setMode('add')}>+ Add product</button>
            )}
          </div>
        </div>
      </div>

      {success && (
        <div className="biz-toast">{success}</div>
      )}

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
                  <th>Name</th>
                  <th>Brand</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Gender</th>
                  <th>New</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className={mode?.edit?.id === p.id ? 'is-editing' : ''}>
                    <td><code style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{p.id}</code></td>
                    <td>{p.name}</td>
                    <td style={{ color: 'var(--ink-2)' }}>{p.brand}</td>
                    <td><span className="biz-badge">{p.category}</span></td>
                    <td>${p.price}</td>
                    <td style={{ color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 11 }}>{p.gender}</td>
                    <td>{p.is_new && <span className="cproduct__badge" style={{ position: 'static', fontSize: 9, padding: '2px 7px' }}>New</span>}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button
                          className="biz-btn-edit"
                          onClick={() => setMode({ edit: p })}
                          disabled={!!mode?.edit}
                        >Edit</button>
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
