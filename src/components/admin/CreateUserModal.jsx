import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { PLANS } from '../../lib/planUtils.js'

export default function CreateUserModal({ onClose, onCreated, adminPlan }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [plan, setPlan] = useState('free')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [showPw, setShowPw] = useState(false)

  const [displayName, setDisplayName] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true); setError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/admin-users', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ email: email.trim(), password, plan, displayName: displayName.trim() }),
    })
    const json = await res.json()
    setSaving(false)
    if (!res.ok) { setError(json.error); return }
    onCreated(json.user)
    onClose()
  }

  return (
    <div className="brand-product-modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="brand-product-modal" style={{ maxWidth: 440 }}>
        <div className="brand-product-modal__header">
          <div className="brand-product-modal__title">Create New User</div>
          <button className="brand-product-modal__close" onClick={onClose}>×</button>
        </div>
        <div className="brand-product-modal__body">
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="biz-form__field">
              <label className="biz-form__label">Email *</label>
              <input className="biz-form__input" type="email" value={email}
                onChange={e => setEmail(e.target.value)} placeholder="user@example.com" required autoFocus />
            </div>
            <div className="biz-form__field">
              <label className="biz-form__label">Display Name</label>
              <input className="biz-form__input" value={displayName}
                onChange={e => setDisplayName(e.target.value)} placeholder="Jane Doe" maxLength={40} />
            </div>
            <div className="biz-form__field">
              <label className="biz-form__label">Password *</label>
              <div style={{ position: 'relative' }}>
                <input className="biz-form__input" type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters"
                  required minLength={6} style={{ width: '100%', paddingRight: 56 }} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--mono)',
                    fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>
                  {showPw ? 'hide' : 'show'}
                </button>
              </div>
            </div>
            <div className="biz-form__field">
              <label className="biz-form__label">Plan</label>
              <select className="biz-form__input" value={plan} onChange={e => setPlan(e.target.value)}>
                {PLANS.filter(p => adminPlan === 'master' ? true : !['admin', 'master'].includes(p)).map(p => <option key={p} value={p}>{p === 'business' ? 'Seller' : p[0].toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            {error && <div style={{ fontSize: 12, color: 'red', fontFamily: 'var(--mono)' }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 4 }}>
              <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn--solid" disabled={saving}>
                {saving ? 'Creating…' : 'Create user'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
