import { useState, useEffect, useRef } from 'react'
import { supabase, logActivity } from '../../lib/supabase.js'
import { Tabs, Section, SettingRow, Switch, Field, List, ListRow, StatusBadge } from '../ui/index.jsx'

const CAT_NAMES = ['Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
const imgSrc = (url) => url?.includes('/storage/v1/') ? `${url}?width=480&quality=80` : url

/* ── SettingsView ───────────────────────────────────────── */
export function SettingsView() {
  const [tab, setTab] = useState('platform')
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/admin-settings', {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error); setLoading(false); return }
      setSettings(json.settings)
      setLoading(false)
    }
    load()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true); setError(null); setSaved(false)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/admin-settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(settings),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) { setError(json.error); return }
    logActivity('admin.settings.saved', 'settings', 1, 'platform', {
      maintenance_mode: settings.maintenance_mode,
      free_signups_open: settings.free_signups_open,
      business_signups_open: settings.business_signups_open,
      announcement_enabled: settings.announcement_enabled,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const set = (k, v) => setSettings(s => ({ ...s, [k]: v }))
  const [catUploading, setCatUploading] = useState(null)
  const catRefs = useRef({})

  const handleCatImage = async (cat, file) => {
    if (!file) return
    setCatUploading(cat)
    const ext = file.name.split('.').pop()
    const path = `category-covers/${cat.toLowerCase()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, { upsert: true })
    if (uploadError) { setError('Upload failed: ' + uploadError.message); setCatUploading(null); return }
    const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
    set('category_images', { ...(settings.category_images || {}), [cat]: publicUrl })
    setCatUploading(null)
  }

  const removeCatImage = (cat) => {
    const updated = { ...(settings.category_images || {}) }
    delete updated[cat]
    set('category_images', updated)
  }

  if (loading) return <p className="ui-loading">Loading settings…</p>
  if (!settings) return <p className="ui-note ui-note--error">{error || 'Settings could not load. Refresh to try again.'}</p>

  const footer = (
    <div className="ui-savebar">
      <button type="submit" className="ui-btn ui-btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save Settings'}</button>
      {saved && <span className="ui-savebar__ok">Saved</span>}
      {error && <span className="ui-savebar__error">{error}</span>}
    </div>
  )
  const num = (key, fallback, unit, min = 0, max = 999) => (
    <>
      <input type="number" min={min} max={max} value={settings[key] ?? fallback} aria-label={unit}
        onChange={e => set(key, parseInt(e.target.value, 10))} />
      <span>{unit}</span>
    </>
  )

  return (
    <div>
      {settings.maintenance_mode && <p className="ui-note ui-note--error">Maintenance mode is on. Shoppers and sellers see a holding page until you turn it off and save.</p>}

      <Tabs label="Settings" value={tab} onChange={setTab}
        items={[{ key: 'platform', label: 'Platform' }, { key: 'catalog', label: 'Catalog' }, { key: 'discounts', label: 'Discounts' }]} />

      {tab === 'platform' && (
        <form onSubmit={handleSave}>
          <div className="ui-sections ui-sections--two">
            <Section title="Access" description="Who can reach the platform and what they can do.">
              <SettingRow title="Maintenance Mode" description="Everyone except staff sees a holding page.">
                <Switch on={!!settings.maintenance_mode} label="Maintenance mode" onChange={v => set('maintenance_mode', v)} />
              </SettingRow>
              <SettingRow title="Shopper Sign-Ups" description="Lets new shoppers create a free account. Existing accounts are not affected.">
                <Switch on={settings.free_signups_open !== false} label="Shopper sign-ups" onChange={v => set('free_signups_open', v)} />
              </SettingRow>
              <SettingRow title="Seller Applications" description="Lets new labels apply to sell from the Plans page.">
                <Switch on={!!settings.business_signups_open} label="Seller applications" onChange={v => set('business_signups_open', v)} />
              </SettingRow>
            </Section>
            <Section title="Announcement" description="A banner at the top of every page for signed-in users.">
              <SettingRow title="Show Banner" description="Turn on to show the text below.">
                <Switch on={!!settings.announcement_enabled} label="Show banner" onChange={v => set('announcement_enabled', v)} />
              </SettingRow>
              <Field label="Banner Text" hint="Keep it to one sentence.">
                <textarea rows={3} maxLength={240} value={settings.announcement_text || ''}
                  placeholder="Deliveries pause from 24 to 26 December."
                  onChange={e => set('announcement_text', e.target.value)} />
                <span className="ui-field__count">{(settings.announcement_text || '').length} / 240</span>
              </Field>
            </Section>
          </div>
          {footer}
        </form>
      )}

      {tab === 'catalog' && (
        <form onSubmit={handleSave}>
          <div className="ui-sections">
            <Section title="Catalog" description="How products appear across the shop.">
              <SettingRow title="New Badge" description="Products added within this many days show a New badge.">
                {num('new_badge_days', 14, 'days', 1, 365)}
              </SettingRow>
            </Section>
            <Section title="Virtual Try-On" description="Monthly try-on limits for each plan. These apply once try-on goes live.">
              <SettingRow title="Free Plan" description="Try-ons a month for free shoppers.">{num('tryon_limit_free', 3, 'a month')}</SettingRow>
              <SettingRow title="Member Plan" description="Try-ons a month for members.">{num('tryon_limit_member', 20, 'a month')}</SettingRow>
            </Section>
            <Section title="Category Images" description="Pictures for each category on the home page. Portrait, at least 480 by 600 pixels.">
              <div className="ui-imagegrid">
                {CAT_NAMES.map(cat => {
                  const url = settings.category_images?.[cat]
                  const uploading = catUploading === cat
                  return (
                    <div key={cat} className="ui-imagegrid__item">
                      <p className="ui-field__label">{cat}</p>
                      {url ? (
                        <>
                          <img src={imgSrc(url)} alt={cat} />
                          <button type="button" className="ui-link" onClick={() => removeCatImage(cat)}>Remove</button>
                        </>
                      ) : (
                        <button type="button" className="ui-upload ui-upload--tall" disabled={uploading} onClick={() => catRefs.current[cat]?.click()}>
                          {uploading ? 'Uploading…' : 'Upload'}
                        </button>
                      )}
                      <input ref={el => catRefs.current[cat] = el} type="file" accept="image/*" style={{ display: 'none' }}
                        onChange={e => handleCatImage(cat, e.target.files[0])} />
                    </div>
                  )
                })}
              </div>
            </Section>
          </div>
          {footer}
        </form>
      )}

      {/* Discounts tab */}
      {tab === 'discounts' && <AdminDiscountCodesView />}

    </div>
  )
}

/* ── AdminDiscountCodesView ────────────────────────────── */
export function AdminDiscountCodesView() {
  const [codes, setCodes] = useState([])
  const [businesses, setBusinesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '', scope: 'global', target_owner_id: '', once_per_user: false })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [bizSearch, setBizSearch] = useState('')
  const [bizPickerOpen, setBizPickerOpen] = useState(false)
  const bizPickerRef = useRef(null)

  const fetchAll = async () => {
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    setLoading(true)
    const [codesRes, bizRes] = await Promise.all([
      fetch('/api/discount-codes?action=list', { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch('/api/discount-codes', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ action: 'list-businesses' }) }).then(r => r.json()),
    ])
    if (codesRes.codes) setCodes(codesRes.codes)
    if (bizRes.businesses) setBusinesses(bizRes.businesses)
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [])

  useEffect(() => {
    if (!bizPickerOpen) return
    const close = (e) => { if (bizPickerRef.current && !bizPickerRef.current.contains(e.target)) setBizPickerOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [bizPickerOpen])

  const handleCreate = async () => {
    if (!form.code.trim() || !form.discount_value) return
    setSaving(true); setError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/discount-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'create', ...form }),
    })
    const json = await res.json()
    setSaving(false)
    if (json.error) { setError(json.error); return }
    logActivity('admin.discount_code.created', 'discount_code', json.code?.id || form.code, form.code, { scope: form.scope, discount_type: form.discount_type, discount_value: form.discount_value })
    setForm({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '', scope: 'global', target_owner_id: '', once_per_user: false })
    setBizSearch('')
    fetchAll()
  }

  const handleDelete = async (id) => {
    const { data: { session } } = await supabase.auth.getSession()
    const target = codes.find(c => c.id === id)
    await fetch('/api/discount-codes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action: 'delete', id }),
    })
    logActivity('admin.discount_code.deleted', 'discount_code', id, target?.code)
    setCodes(prev => prev.filter(c => c.id !== id))
  }

  const selectedBiz = businesses.find(b => b.user_id === form.target_owner_id)
  const filteredBiz = businesses.filter(b =>
    !bizSearch.trim() || b.label.toLowerCase().includes(bizSearch.toLowerCase())
  )

  const fmtDate = d => d ? new Date(d).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0') : 'no end date'
  const canCreate = form.code.trim() && form.discount_value && !(form.scope === 'business' && !form.target_owner_id)
  return (
    <div className="ui-sections">
      <Section title="Create a Code" description="Shop-wide codes work on any cart. Seller codes only discount that seller's pieces."
        footer={<button type="button" className="ui-btn ui-btn--primary" onClick={handleCreate} disabled={saving || !canCreate}>{saving ? 'Creating…' : 'Create Code'}</button>}>
        {error && <p className="ui-note ui-note--error">{error}</p>}
        <Field label="Applies To">
          <div className="ui-seg" role="group" aria-label="Applies to">
            {[{ v: 'global', l: 'Whole Shop' }, { v: 'business', l: 'One Seller' }].map(({ v, l }) => (
              <button key={v} type="button" className={form.scope === v ? 'is-on' : ''} aria-pressed={form.scope === v}
                onClick={() => setForm(f => ({ ...f, scope: v, target_owner_id: '' }))}>{l}</button>
            ))}
          </div>
        </Field>

        {form.scope === 'business' && (
          <Field label="Seller">
            {selectedBiz ? (
              <div className="ui-picked">
                <span className="ui-picked__avatar">{selectedBiz.avatar_url ? <img src={selectedBiz.avatar_url} alt="" /> : selectedBiz.label[0]?.toUpperCase()}</span>
                <span className="ui-picked__name">{selectedBiz.label}</span>
                <button type="button" className="ui-link" onClick={() => { setForm(f => ({ ...f, target_owner_id: '' })); setBizSearch(''); setBizPickerOpen(true) }}>Change</button>
              </div>
            ) : (
              <div className="ui-combo" ref={bizPickerRef}>
                <input placeholder="Search sellers" value={bizSearch} autoComplete="off"
                  onChange={e => { setBizSearch(e.target.value); setBizPickerOpen(true) }} onFocus={() => setBizPickerOpen(true)} />
                {bizPickerOpen && (
                  <div className="ui-combo__menu" role="listbox">
                    {filteredBiz.length ? filteredBiz.map(b => (
                      <button key={b.user_id} type="button" role="option" aria-selected="false" className="ui-combo__option"
                        onClick={() => { setForm(f => ({ ...f, target_owner_id: b.user_id })); setBizSearch(''); setBizPickerOpen(false) }}>
                        <span className="ui-picked__avatar">{b.avatar_url ? <img src={b.avatar_url} alt="" /> : b.label[0]?.toUpperCase()}</span>
                        <span><strong>{b.label}</strong>{b.email && <small>{b.email}</small>}</span>
                      </button>
                    )) : <p className="ui-combo__empty">{bizSearch ? `No sellers match "${bizSearch}".` : 'No seller accounts yet.'}</p>}
                  </div>
                )}
              </div>
            )}
          </Field>
        )}

        <div className="ui-fields" style={{ marginTop: 16 }}>
          <Field label="Code"><input value={form.code} placeholder="WINTER10" style={{ textTransform: 'uppercase' }} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} /></Field>
          <Field label="Type">
            <select value={form.discount_type} onChange={e => setForm(f => ({ ...f, discount_type: e.target.value }))}>
              <option value="percent">Percent Off</option>
              <option value="fixed">Amount Off (S$)</option>
            </select>
          </Field>
          <Field label="Value"><input type="number" min="0" value={form.discount_value} placeholder={form.discount_type === 'percent' ? '10' : '15'} onChange={e => setForm(f => ({ ...f, discount_value: e.target.value }))} /></Field>
          <Field label="Max Uses" optional><input type="number" min="1" value={form.max_uses} placeholder="No limit" onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))} /></Field>
          <Field label="Ends On" optional><input type="date" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} /></Field>
        </div>
        <label className="ui-check"><input type="checkbox" checked={!!form.once_per_user} onChange={e => setForm(f => ({ ...f, once_per_user: e.target.checked }))} /> Once per shopper</label>
      </Section>

      <Section title="Codes" description={loading ? 'Loading codes…' : `${codes.length} code${codes.length !== 1 ? 's' : ''}`}>
        {!loading && codes.length === 0 && <p className="ui-field__hint">No codes yet. Create one above.</p>}
        {codes.length > 0 && (
          <List label="Discount codes" className="ui-list--flush">
            {codes.map(dc => {
              const biz = dc.scope === 'business' || dc.scope === 'brand' ? businesses.find(b => b.user_id === dc.owner_id) : null
              const used = `${dc.used_count || 0} of ${dc.max_uses ?? 'unlimited'} used${dc.once_per_user ? ', once per shopper' : ''}`
              return (
                <ListRow key={dc.id} muted={!dc.active}
                  eyebrow={dc.scope === 'global' || dc.scope === 'platform' ? 'Whole shop' : (biz?.label || 'One seller')}
                  title={<span className="ui-code">{dc.code}</span>}
                  meta={`${dc.discount_type === 'percent' ? `${dc.discount_value}% off` : `S$${dc.discount_value} off`}, ${used}, ends ${fmtDate(dc.expires_at)}`}
                  aside={<StatusBadge status={dc.active ? 'live' : 'off'}>{dc.active ? 'Active' : 'Ended'}</StatusBadge>}
                  actions={<button type="button" className="ui-link ui-link--danger" onClick={() => handleDelete(dc.id)}>Delete</button>} />
              )
            })}
          </List>
        )}
      </Section>
    </div>
  )
}
