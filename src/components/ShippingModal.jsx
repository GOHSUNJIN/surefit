import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

const EMPTY = { full_name: '', phone: '', address_line1: '', address_line2: '', postal_code: '' }

export default function ShippingModal({ open, user, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open || !user) return
    supabase.from('profiles')
      .select('full_name, phone, address_line1, address_line2, postal_code')
      .eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (data) setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v != null)) })
      })
  }, [open, user])

  if (!open) return null

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSave() {
    if (!form.address_line1 || !form.postal_code) {
      setError('Please fill in your address and postal code.')
      return
    }
    setLoading(true)
    setError('')
    const payload = {
      user_id: user.id,
      ...form,
      city: 'Singapore',
      country: 'Singapore',
      updated_at: new Date().toISOString(),
    }
    const { error: err } = await supabase.from('profiles')
      .upsert(payload, { onConflict: 'user_id' })
    setLoading(false)
    if (err) { setError(err.message); return }
    onSaved?.({ ...form, city: 'Singapore', country: 'Singapore' })
  }

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__panel">
        <button className="modal__x" onClick={onClose} aria-label="Close">×</button>

        <aside className="modal__aside">
          <div className="modal__aside-mark">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M5 11 Q 11 5 17 11 Q 11 17 5 11 Z" fill="currentColor"/>
            </svg>
            <span>SureFit</span>
          </div>
          <div className="modal__aside-quote" style={{ marginTop: 'auto' }}>
            <span className="modal__aside-italic" style={{ fontSize: 22 }}>Your address.</span>
            <span className="modal__aside-by" style={{ marginTop: 12, display: 'block', lineHeight: 1.6 }}>
              Saved once, auto-filled at every checkout. Never type it again.
            </span>
          </div>
          <div className="modal__aside-meta">
            <div>
              <div className="modal__aside-meta-num">1×</div>
              <div className="modal__aside-meta-lbl">entry only</div>
            </div>
            <div>
              <div className="modal__aside-meta-num">30s</div>
              <div className="modal__aside-meta-lbl">to fill in</div>
            </div>
            <div>
              <div className="modal__aside-meta-num">🔒</div>
              <div className="modal__aside-meta-lbl">encrypted</div>
            </div>
          </div>
        </aside>

        <div className="modal__main">
          <div className="modal__kicker">— Shipping details · Singapore</div>
          <h3 className="modal__title">
            Where do we <span className="modal__title-italic">send it?</span>
          </h3>

          <div className="modal__form" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label className="field">
                <span className="field__lbl">Full name</span>
                <input type="text" value={form.full_name} onChange={set('full_name')} placeholder="Jane Doe" />
              </label>
              <label className="field">
                <span className="field__lbl">Phone</span>
                <input type="tel" value={form.phone} onChange={set('phone')} placeholder="+65 9123 4567" />
              </label>
            </div>

            <label className="field">
              <span className="field__lbl">Block & street</span>
              <input type="text" value={form.address_line1} onChange={set('address_line1')} placeholder="123 Orchard Road" />
            </label>

            <label className="field">
              <span className="field__lbl">
                Unit / floor
                <span style={{ opacity: 0.5, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}> — optional</span>
              </span>
              <input type="text" value={form.address_line2} onChange={set('address_line2')} placeholder="#12-34" />
            </label>

            <label className="field">
              <span className="field__lbl">Postal code</span>
              <input type="text" value={form.postal_code} onChange={set('postal_code')} placeholder="123456" maxLength={6} />
            </label>

            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
              background: 'var(--surface-2)', borderLeft: '2px solid var(--hairline)',
              fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', letterSpacing: '0.06em',
            }}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2"/><path d="M8 5v3l2 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
              Singapore only · more regions coming soon
            </div>

            {error && <div style={{ fontSize: 13, color: 'var(--accent)' }}>{error}</div>}

            <button
              type="button"
              className="btn btn--solid btn--full btn--lg"
              onClick={handleSave}
              disabled={loading}
              style={{ marginTop: 4 }}
            >
              {loading ? 'Saving…' : 'Save address'}
              {!loading && <span className="btn__arrow">→</span>}
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onClose}
                style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink-3)' }}
              >
                Skip for now
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', letterSpacing: '0.06em' }}>
                <input
                  type="checkbox"
                  onChange={e => { if (e.target.checked) localStorage.setItem(`surefit_skip_shipping_${user?.id}`, '1') }}
                  style={{ width: 14, height: 14, cursor: 'pointer' }}
                />
                Don't remind me again
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
