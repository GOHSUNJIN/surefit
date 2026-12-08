import { useState, useEffect, useRef } from 'react'
import { supabase, logActivity } from '../../lib/supabase.js'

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

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading settings…
    </div>
  )

  if (!settings) return (
    <div style={{ padding: '40px 0', color: '#A23A2A', fontSize: 13 }}>{error || 'Failed to load settings.'}</div>
  )

  return (
    <div>

      {/* Status strip */}
      <div className="sset-status">
        <div className={'sset-status__pill' + (settings.maintenance_mode ? ' is-warn' : ' is-ok')}>
          <span className="sset-status__dot" />
          {settings.maintenance_mode ? 'Maintenance Mode Active' : 'Platform live'}
        </div>
        <div className={'sset-status__pill' + (settings.business_signups_open ? ' is-ok' : ' is-dim')}>
          <span className="sset-status__dot" />
          Business applications {settings.business_signups_open ? 'open' : 'closed'}
        </div>
        <div className={'sset-status__pill' + ((settings.free_signups_open !== false) ? ' is-ok' : ' is-dim')}>
          <span className="sset-status__dot" />
          Free sign-ups {settings.free_signups_open !== false ? 'open' : 'closed'}
        </div>
        {settings.announcement_enabled && (
          <div className="sset-status__pill is-info">
            <span className="sset-status__dot" />
            Announcement Live
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="biz-orders-tabs" style={{ marginBottom: 24 }}>
        {[['platform', 'Platform'], ['catalog', 'Catalog'], ['discounts', 'Discounts']].map(([v, l]) => (
          <button key={v} className={'biz-orders-tab' + (tab === v ? ' is-active' : '')} onClick={() => setTab(v)}>{l}</button>
        ))}
      </div>

      {/* Platform tab */}
      {tab === 'platform' && (
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>
          <div className="settings-card" style={{ marginBottom: 0 }}>
            <div className="settings-card__head">
              <div className="settings-card__kicker">Access</div>
              <div className="settings-card__hint">Control who can reach the platform and what they can do.</div>
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">Maintenance Mode</div>
                <div className="settings-row__desc">All non-admin visitors are redirected to a maintenance screen.</div>
              </div>
              <button
                type="button"
                className={'settings-toggle' + (settings.maintenance_mode ? ' is-on' : '')}
                onClick={() => set('maintenance_mode', !settings.maintenance_mode)}
                aria-label="Toggle maintenance mode"
              />
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">Free Sign-Ups</div>
                <div className="settings-row__desc">Allow visitors to create free accounts. Disabling blocks new registrations without affecting existing users.</div>
              </div>
              <button
                type="button"
                className={'settings-toggle' + (settings.free_signups_open !== false ? ' is-on' : '')}
                onClick={() => set('free_signups_open', settings.free_signups_open === false ? true : false)}
                aria-label="Toggle free sign-ups"
              />
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">Business Applications</div>
                <div className="settings-row__desc">Allow sellers to apply for a Business account from the Plans page.</div>
              </div>
              <button
                type="button"
                className={'settings-toggle' + (settings.business_signups_open ? ' is-on' : '')}
                onClick={() => set('business_signups_open', !settings.business_signups_open)}
                aria-label="Toggle business applications"
              />
            </div>
          </div>

          <div className="settings-card" style={{ marginBottom: 0 }}>
            <div className="settings-card__head">
              <div className="settings-card__kicker">Announcement</div>
              <div className="settings-card__hint">Show a platform-wide banner to all logged-in users.</div>
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">Enable Banner</div>
                <div className="settings-row__desc">Displays the announcement text at the top of every page.</div>
              </div>
              <button
                type="button"
                className={'settings-toggle' + (settings.announcement_enabled ? ' is-on' : '')}
                onClick={() => set('announcement_enabled', !settings.announcement_enabled)}
                aria-label="Toggle announcement banner"
              />
            </div>
            <div className="settings-card__body--padded" style={{ borderTop: '1px solid var(--hairline)' }}>
              <textarea
                className="sset-textarea"
                rows={3}
                placeholder="e.g. We're upgrading servers on Saturday 22 June from 2–4am SGT. Expect brief downtime."
                value={settings.announcement_text || ''}
                onChange={e => set('announcement_text', e.target.value)}
                maxLength={240}
              />
              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6, textAlign: 'right' }}>
                {(settings.announcement_text || '').length} / 240
              </div>
            </div>
          </div>
          </div>{/* end platform grid */}

          <div className="settings-footer">
            <button type="submit" className="btn btn--solid" disabled={saving} style={{ minWidth: 128 }}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
            {saved && (
              <span className="settings-footer__feedback">
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ marginRight: 5 }}>
                  <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Saved
              </span>
            )}
            {error && <span className="settings-footer__feedback" style={{ color: '#A23A2A' }}>{error}</span>}
          </div>
        </form>
      )}

      {/* Catalog tab */}
      {tab === 'catalog' && (
        <form onSubmit={handleSave}>
          <div className="settings-card">
            <div className="settings-card__head">
              <div className="settings-card__kicker">Catalog</div>
              <div className="settings-card__hint">Controls how products appear across the store.</div>
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">"New" badge threshold</div>
                <div className="settings-row__desc">Products added within this many days show a New badge on the catalog.</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <input
                  className="biz-form__input"
                  type="number" min="1" max="365"
                  value={settings.new_badge_days}
                  onChange={e => set('new_badge_days', parseInt(e.target.value, 10))}
                  style={{ width: 68, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}
                />
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>days</span>
              </div>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card__head">
              <div className="settings-card__kicker">Virtual Try-on</div>
              <div className="settings-card__hint">Monthly try-on limits per tier. Applied when Fashn.ai integration goes live.</div>
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">Free Tier Limit</div>
                <div className="settings-row__desc">Maximum try-ons per month for Free plan users.</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <input
                  className="biz-form__input"
                  type="number" min="0" max="999"
                  value={settings.tryon_limit_free ?? 3}
                  onChange={e => set('tryon_limit_free', parseInt(e.target.value, 10))}
                  style={{ width: 68, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}
                />
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>/mo</span>
              </div>
            </div>
            <div className="settings-row">
              <div className="settings-row__info">
                <div className="settings-row__title">Member Tier Limit</div>
                <div className="settings-row__desc">Maximum try-ons per month for Member plan users.</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <input
                  className="biz-form__input"
                  type="number" min="0" max="999"
                  value={settings.tryon_limit_member ?? 20}
                  onChange={e => set('tryon_limit_member', parseInt(e.target.value, 10))}
                  style={{ width: 68, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}
                />
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>/mo</span>
              </div>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-card__head">
              <div className="settings-card__kicker">Category Images</div>
              <div className="settings-card__hint">Hero images for each category on the landing page. 4:5 ratio. 480 × 600 px minimum recommended.</div>
            </div>
            <div className="settings-card__body--padded">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 16 }}>
                {CAT_NAMES.map(cat => {
                  const url = settings.category_images?.[cat]
                  const uploading = catUploading === cat
                  return (
                    <div key={cat}>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 6 }}>{cat}</div>
                      {url ? (
                        <div style={{ position: 'relative' }}>
                          <img src={imgSrc(url)} alt={cat} style={{ width: '100%', aspectRatio: '4/5', objectFit: 'cover', display: 'block', border: '1px solid var(--hairline)' }} />
                          <button
                            type="button"
                            onClick={() => removeCatImage(cat)}
                            style={{ position: 'absolute', top: 4, right: 4, width: 22, height: 22, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 14, lineHeight: '22px', textAlign: 'center', padding: 0 }}
                            aria-label={`Remove ${cat} image`}
                          >×</button>
                        </div>
                      ) : (
                        <div
                          onClick={() => !uploading && catRefs.current[cat]?.click()}
                          style={{ width: '100%', aspectRatio: '4/5', border: '1px dashed var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: uploading ? 'default' : 'pointer', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.06em', transition: 'border-color 150ms' }}
                          onMouseEnter={e => !uploading && (e.currentTarget.style.borderColor = 'var(--ink-3)')}
                          onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--hairline)')}
                        >
                          {uploading ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                            </svg>
                          ) : '+ Upload'}
                        </div>
                      )}
                      <input
                        ref={el => catRefs.current[cat] = el}
                        type="file" accept="image/*"
                        style={{ display: 'none' }}
                        onChange={e => handleCatImage(cat, e.target.files[0])}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="settings-footer">
            <button type="submit" className="btn btn--solid" disabled={saving} style={{ minWidth: 128 }}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
            {saved && (
              <span className="settings-footer__feedback">
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ marginRight: 5 }}>
                  <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Saved
              </span>
            )}
            {error && <span className="settings-footer__feedback" style={{ color: '#A23A2A' }}>{error}</span>}
          </div>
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
  const [form, setForm] = useState({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '', scope: 'global', target_owner_id: '' })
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
    setForm({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '', scope: 'global', target_owner_id: '' })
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

  return (
    <div style={{ marginTop: 40 }}>
      <div className="portal__section-title">Discount Codes</div>
      <div className="settings-card" style={{ marginBottom: 32 }}>
        <div className="settings-card__head">
          <div className="settings-card__kicker">Create a Discount Code</div>
          <div className="settings-card__hint">Global codes apply to any cart. Business-specific codes only discount items from that seller.</div>
        </div>
        <div className="settings-card__body--padded">
          {error && <div style={{ marginBottom: 12, padding: '8px 12px', background: '#fdf0f0', border: '1px solid #e8b4b4', fontFamily: 'var(--mono)', fontSize: 11, color: '#b83232' }}>{error}</div>}

          {/* Scope toggle */}
          <div className="biz-form__field" style={{ marginBottom: 16 }}>
            <label className="biz-form__label">Scope</label>
            <div style={{ display: 'flex', gap: 0 }}>
              {[{ v: 'global', l: 'Global' }, { v: 'business', l: 'Business-specific' }].map(({ v, l }) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, scope: v, target_owner_id: '' }))}
                  style={{
                    flex: 1, padding: '8px 16px', border: '1px solid', fontFamily: 'var(--mono)', fontSize: 11,
                    letterSpacing: '0.06em', cursor: 'pointer', transition: 'all 120ms',
                    borderColor: form.scope === v ? 'var(--ink)' : 'var(--hairline)',
                    background: form.scope === v ? 'var(--ink)' : 'transparent',
                    color: form.scope === v ? 'var(--surface)' : 'var(--ink-3)',
                    marginRight: v === 'global' ? -1 : 0,
                  }}
                >{l}</button>
              ))}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6 }}>
              {form.scope === 'global' ? 'Applies to all items in the buyer\'s cart.' : 'Applies only to items from the selected seller.'}
            </div>
          </div>

          {/* Business picker. Only shown for business scope */}
          {form.scope === 'business' && (
            <div className="biz-form__field" style={{ marginBottom: 16 }}>
              <label className="biz-form__label">Target Seller</label>
              {selectedBiz ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', background: '#f4f8ff', border: '1px solid #c0d4f0' }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 12, fontWeight: 600, flexShrink: 0, overflow: 'hidden' }}>
                    {selectedBiz.avatar_url
                      ? <img src={selectedBiz.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : selectedBiz.label[0]?.toUpperCase()
                    }
                  </div>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{selectedBiz.label}</span>
                  <button type="button" onClick={() => { setForm(f => ({ ...f, target_owner_id: '' })); setBizSearch(''); setBizPickerOpen(true) }}
                    style={{ background: 'none', border: 'none', fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', cursor: 'pointer', textDecoration: 'underline' }}>
                    Change
                  </button>
                </div>
              ) : (
                <div style={{ position: 'relative' }} ref={bizPickerRef}>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="biz-form__input"
                      placeholder="Search sellers…"
                      value={bizSearch}
                      onChange={e => { setBizSearch(e.target.value); setBizPickerOpen(true) }}
                      onFocus={() => setBizPickerOpen(true)}
                      autoComplete="off"
                      style={{ paddingRight: 32 }}
                    />
                    {bizPickerOpen && (
                      <button
                        type="button"
                        onClick={() => { setBizPickerOpen(false); setBizSearch('') }}
                        style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 18, lineHeight: 1, padding: '0 2px' }}
                        aria-label="Close"
                      >×</button>
                    )}
                  </div>
                  {bizPickerOpen && filteredBiz.length > 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--hairline)', borderTop: 'none', zIndex: 10, maxHeight: 220, overflowY: 'auto', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
                      {filteredBiz.map(b => (
                        <button
                          key={b.user_id}
                          type="button"
                          onClick={() => { setForm(f => ({ ...f, target_owner_id: b.user_id })); setBizSearch(''); setBizPickerOpen(false) }}
                          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'none', border: 'none', borderBottom: '1px solid var(--hairline)', cursor: 'pointer', textAlign: 'left', fontSize: 13 }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'none'}
                        >
                          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--display)', fontSize: 13, fontWeight: 600, flexShrink: 0, color: 'var(--ink)', overflow: 'hidden' }}>
                            {b.avatar_url
                              ? <img src={b.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : b.label[0]?.toUpperCase()
                            }
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.label}</div>
                            {b.email && <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.email}</div>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {bizPickerOpen && filteredBiz.length === 0 && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'var(--surface)', border: '1px solid var(--hairline)', borderTop: 'none', zIndex: 10, padding: '14px 12px', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>
                      {bizSearch ? `No sellers match "${bizSearch}"` : 'No business accounts found'}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10, marginBottom: 16 }}>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Code</label>
              <input className="biz-form__input" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="GLOBAL10" style={{ textTransform: 'uppercase', fontFamily: 'var(--mono)' }} />
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Type</label>
              <select className="biz-form__input" value={form.discount_type} onChange={e => setForm(f => ({ ...f, discount_type: e.target.value }))}>
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (S$)</option>
              </select>
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Value</label>
              <input className="biz-form__input" type="number" min="0" value={form.discount_value} onChange={e => setForm(f => ({ ...f, discount_value: e.target.value }))} placeholder={form.discount_type === 'percent' ? '10' : '15'} />
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Max Uses</label>
              <input className="biz-form__input" type="number" min="1" value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))} placeholder="Unlimited" />
            </div>
            <div className="biz-form__field" style={{ margin: 0 }}>
              <label className="biz-form__label">Expires</label>
              <input className="biz-form__input" type="date" value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} />
            </div>
          </div>

          <button type="button" className="btn btn--solid" onClick={handleCreate}
            disabled={saving || !form.code.trim() || !form.discount_value || (form.scope === 'business' && !form.target_owner_id)}
            style={{ fontSize: 12, padding: '8px 20px' }}>
            {saving ? 'Creating…' : '+ Create code'}
          </button>

          {loading ? (
            <div style={{ marginTop: 20, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>Loading…</div>
          ) : codes.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div className="biz-form__label" style={{ marginBottom: 8 }}>All codes ({codes.length})</div>
              <div className="biz-table-wrap">
                <table className="biz-table" style={{ fontSize: 12 }}>
                  <thead><tr><th>Code</th><th>Applied to</th><th>Discount</th><th>Used</th><th>Limit</th><th>Expires</th><th></th></tr></thead>
                  <tbody>
                    {codes.map(dc => {
                      const biz = dc.scope === 'business' ? businesses.find(b => b.user_id === dc.owner_id) : null
                      return (
                        <tr key={dc.id} style={{ opacity: dc.active ? 1 : 0.45 }}>
                          <td style={{ fontFamily: 'var(--mono)', fontWeight: 600 }}>{dc.code}</td>
                          <td>
                            {dc.scope === 'global' ? (
                              <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: '#1a5c9e', background: '#eaf1fb', padding: '2px 7px', display: 'inline-block' }}>global</span>
                            ) : (
                              <span style={{ fontSize: 12, fontWeight: 500 }}>
                                {biz?.label || <span style={{ fontFamily: 'var(--mono)', color: 'var(--ink-3)', fontSize: 10 }}>{dc.owner_id?.slice(0, 8)}…</span>}
                              </span>
                            )}
                          </td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.discount_type === 'percent' ? `${dc.discount_value}%` : `S$${dc.discount_value}`}</td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.used_count || 0}</td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.max_uses ?? '∞'}</td>
                          <td style={{ fontFamily: 'var(--mono)' }}>{dc.expires_at ? new Date(dc.expires_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: '2-digit' }) : '–'}</td>
                          <td><button onClick={() => handleDelete(dc.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 16, padding: '0 4px' }} aria-label="Delete">×</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
