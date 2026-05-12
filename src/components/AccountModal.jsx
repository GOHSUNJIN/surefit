import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

export default function AccountModal({ open, user, onClose, onUpdate }) {
  const [tab, setTab] = useState('profile')
  const [name, setName] = useState(user?.user_metadata?.full_name || '')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) setName(user?.user_metadata?.full_name || '')
  }, [open])

  if (!open) return null

  const reset = () => { setMessage(''); setError('') }

  async function handleSaveName(e) {
    e.preventDefault()
    setLoading(true); reset()
    let result
    try {
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10000))
      result = await Promise.race([supabase.auth.updateUser({ data: { full_name: name } }), timeout])
    } catch (err) {
      setLoading(false)
      setError(err.message === 'timeout' ? 'Request timed out — try again.' : 'Something went wrong.')
      return
    }
    setLoading(false)
    if (result.error) { setError(result.error.message); return }
    setMessage('Name updated.')
    onUpdate?.(result.data.user)
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setLoading(true); reset()
    let result
    try {
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 10000))
      result = await Promise.race([supabase.auth.updateUser({ password: newPassword }), timeout])
    } catch (err) {
      setLoading(false)
      setError(err.message === 'timeout' ? 'Request timed out — try again.' : 'Something went wrong.')
      return
    }
    setLoading(false)
    if (result.error) { setError(result.error.message); return }
    setMessage('Password updated.')
    setNewPassword('')
  }

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__panel" style={{ gridTemplateColumns: '1fr' }}>
        <button className="modal__x" onClick={onClose} aria-label="Close">×</button>

        <div className="modal__main">
          <div className="modal__kicker">— Account settings</div>
          <h3 className="modal__title">Your <span className="modal__title-italic">account.</span></h3>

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
