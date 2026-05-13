import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

export default function AccountModal({ open, user, displayName, onClose, onUpdate, onDeleted }) {
  const [tab, setTab] = useState('profile')
  const [name, setName] = useState(displayName || '')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    if (open) { setName(displayName || ''); setMessage(''); setError(''); setConfirmDelete(false) }
  }, [open])

  if (!open) return null

  const reset = () => { setMessage(''); setError('') }

  async function handleSaveName(e) {
    e.preventDefault()
    setLoading(true); reset()
    const { error: err } = await supabase.from('profiles').upsert(
      { user_id: user.id, display_name: name, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    setLoading(false)
    if (err) { setError(err.message); return }
    setMessage('Name updated.')
    onUpdate?.(name)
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

  async function handleDeleteAccount() {
    setDeleteLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) { setError('Session expired — please sign in again.'); setDeleteLoading(false); return }

      const res = await fetch('/api/delete-account', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to delete account.'); setDeleteLoading(false); return }

      await supabase.auth.signOut({ scope: 'local' })
      onDeleted?.()
    } catch {
      setError('Something went wrong. Please try again.')
      setDeleteLoading(false)
    }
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

          <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid var(--hairline)' }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 12 }}>Danger zone</div>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                style={{ fontSize: 13, color: '#c0392b', borderBottom: '1px solid #c0392b', paddingBottom: 1 }}
              >
                Delete my account
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.6, margin: 0 }}>
                  This permanently deletes your account and all data. There is no undo.
                </p>
                {error && <div style={{ color: '#c0392b', fontSize: 13 }}>{error}</div>}
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={deleteLoading}
                    style={{ padding: '8px 18px', fontSize: 13, background: '#c0392b', color: '#fff', border: 'none', cursor: deleteLoading ? 'not-allowed' : 'pointer', opacity: deleteLoading ? 0.6 : 1 }}
                  >
                    {deleteLoading ? 'Deleting…' : 'Yes, delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setConfirmDelete(false); setError('') }}
                    style={{ padding: '8px 18px', fontSize: 13, border: '1px solid var(--line)', background: 'transparent', color: 'var(--ink-2)', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
