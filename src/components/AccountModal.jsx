import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

export default function AccountModal({ open, user, onClose }) {
  const [tab, setTab] = useState('profile')
  const [name, setName] = useState(user?.user_metadata?.full_name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  if (!open) return null

  const reset = () => { setMessage(''); setError('') }

  async function handleSaveName(e) {
    e.preventDefault()
    setLoading(true); reset()
    const { error: err } = await supabase.auth.updateUser({ data: { full_name: name } })
    setLoading(false)
    if (err) setError(err.message)
    else setMessage('Name updated.')
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setLoading(true); reset()
    const { error: err } = await supabase.auth.updateUser({ password: newPassword })
    setLoading(false)
    if (err) setError(err.message)
    else { setMessage('Password updated.'); setCurrentPassword(''); setNewPassword('') }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__panel" style={{ gridTemplateColumns: '1fr' }}>
        <button className="modal__x" onClick={onClose} aria-label="Close">×</button>

        <div className="modal__main">
          <div className="modal__kicker">— Account settings</div>
          <h3 className="modal__title">Your <span className="modal__title-italic">account.</span></h3>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--hairline)', marginBottom: 28 }}>
            {['profile', 'password'].map(t => (
              <button
                key={t}
                onClick={() => { setTab(t); reset() }}
                style={{
                  padding: '10px 20px',
                  fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: tab === t ? 'var(--ink)' : 'var(--ink-3)',
                  borderBottom: tab === t ? '2px solid var(--ink)' : '2px solid transparent',
                  marginBottom: -1,
                  transition: 'color 160ms',
                }}
              >{t}</button>
            ))}
          </div>

          {tab === 'profile' && (
            <form onSubmit={handleSaveName} className="modal__form">
              <label className="field">
                <span className="field__lbl">Display name</span>
                <input
                  type="text" value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                />
              </label>
              <label className="field">
                <span className="field__lbl">Email</span>
                <input type="email" value={user?.email} disabled style={{ opacity: 0.5 }} />
              </label>
              {message && <div style={{ color: 'var(--accent)', fontSize: 13 }}>{message}</div>}
              {error && <div style={{ color: 'red', fontSize: 13 }}>{error}</div>}
              <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={loading}>
                {loading ? 'Saving…' : 'Save changes'}
                {!loading && <span className="btn__arrow">→</span>}
              </button>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={handleChangePassword} className="modal__form">
              <label className="field">
                <span className="field__lbl">New password</span>
                <input
                  type="password" value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="••••••••" minLength={6} required
                />
              </label>
              {message && <div style={{ color: 'var(--accent)', fontSize: 13 }}>{message}</div>}
              {error && <div style={{ color: 'red', fontSize: 13 }}>{error}</div>}
              <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={loading}>
                {loading ? 'Updating…' : 'Update password'}
                {!loading && <span className="btn__arrow">→</span>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
