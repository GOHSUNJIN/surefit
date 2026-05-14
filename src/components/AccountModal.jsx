import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase.js'

const ADDR_EMPTY = { full_name: '', phone: '', address_line1: '', address_line2: '', postal_code: '' }

export default function AccountModal({ open, user, displayName, avatarUrl, plan, passwordReset, onClose, onUpdate, onAvatarUpdate, onDeleted, onPlanChange, onUpgrade }) {
  const [tab, setTab] = useState('profile')
  const [name, setName] = useState(displayName || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelLoading, setCancelLoading] = useState(false)
  const [addr, setAddr] = useState(ADDR_EMPTY)
  const [addrLoading, setAddrLoading] = useState(false)
  const [addrMessage, setAddrMessage] = useState('')
  const [addrError, setAddrError] = useState('')
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const avatarRef = useRef(null)

  useEffect(() => {
    if (open) {
      setName(displayName || '')
      setMessage('')
      setError('')
      setConfirmDelete(false)
      setConfirmCancel(false)
      setAvatarPreview(avatarUrl || null)
      if (passwordReset) setTab('password')
    }
  }, [open])

  useEffect(() => {
    if (!open || !user) return
    supabase.from('profiles')
      .select('full_name, phone, address_line1, address_line2, postal_code')
      .eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (data) setAddr({ ...ADDR_EMPTY, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v != null)) })
      })
  }, [open, user])

  if (!open) return null

  const reset = () => { setMessage(''); setError('') }

  async function handleSaveName(e) {
    e.preventDefault()
    setLoading(true); reset()
    const { error: err } = await supabase.from('profiles').upsert(
      { user_id: user.id, display_name: name, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    if (err) { setLoading(false); setError(err.message); return }
    if (plan === 'business' || plan === 'admin') {
      const { error: prodErr } = await supabase.from('products').update({ brand: name }).eq('owner_id', user.id)
      if (prodErr) { setLoading(false); setError(prodErr.message); return }
    }
    setLoading(false)
    setMessage(plan === 'business' ? 'Brand name updated across all products.' : 'Name updated.')
    onUpdate?.(name)
  }

  async function handleChangePassword(e) {
    e.preventDefault()
    setLoading(true); reset()
    if (!passwordReset) {
      const { error: signInErr } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword })
      if (signInErr) { setLoading(false); setError('Current password is incorrect.'); return }
    }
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
    setCurrentPassword('')
    setNewPassword('')
  }

  async function handleSaveAddress(e) {
    e.preventDefault()
    if (!addr.address_line1 || !addr.postal_code) { setAddrError('Please fill in your address and postal code.'); return }
    setAddrLoading(true); setAddrMessage(''); setAddrError('')
    const { error: err } = await supabase.from('profiles').upsert(
      { user_id: user.id, ...addr, city: 'Singapore', country: 'Singapore', updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    setAddrLoading(false)
    if (err) { setAddrError(err.message); return }
    setAddrMessage('Address saved.')
  }

  async function handleCancelSubscription() {
    setCancelLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) { setError('Session expired — please sign in again.'); setCancelLoading(false); return }

      const res = await fetch('/api/cancel-subscription', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to cancel subscription.'); setCancelLoading(false); return }

      setConfirmCancel(false)
      setMessage('Subscription cancelled. Your plan has been downgraded to Free.')
      onPlanChange?.('free')
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setCancelLoading(false)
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

  const isPrivileged = plan === 'admin' || plan === 'master' || plan === 'business'
  const tabs = isPrivileged
    ? ['profile', 'password', 'plan']
    : ['profile', 'address', 'password', 'billing']

  const setA = (k) => (e) => setAddr(a => ({ ...a, [k]: e.target.value }))

  async function handleAvatarUpload(file) {
    if (!file || !file.type.startsWith('image/')) return
    setAvatarUploading(true)
    setError('')
    const ext = file.name.split('.').pop()
    const path = `${user.id}/avatar.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('avatars').upload(path, file, { upsert: true, contentType: file.type })
    if (uploadError) { setError(uploadError.message); setAvatarUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    const urlWithBuster = `${publicUrl}?t=${Date.now()}`
    await supabase.from('profiles').upsert(
      { user_id: user.id, avatar_url: urlWithBuster, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    setAvatarPreview(urlWithBuster)
    onAvatarUpdate?.(urlWithBuster)
    setAvatarUploading(false)
  }

  async function handleRemoveAvatar() {
    await supabase.from('profiles').upsert(
      { user_id: user.id, avatar_url: null, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    setAvatarPreview(null)
    onAvatarUpdate?.(null)
  }

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__panel" style={{ gridTemplateColumns: '1fr' }}>
        <button className="modal__x" onClick={onClose} aria-label="Close">×</button>

        <div className="modal__main">
          <div className="modal__kicker">
            — {plan === 'master' ? 'Master settings' : plan === 'admin' ? 'Admin settings' : plan === 'business' ? 'Business settings' : 'Account settings'}
          </div>
          <h3 className="modal__title">Your <span className="modal__title-italic">account.</span></h3>

          <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--hairline)', marginBottom: 28 }}>
            {tabs.map(t => (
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
            <div className="modal__form">
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingBottom: 28, marginBottom: 12, borderBottom: '1px solid var(--hairline)' }}>
                <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleAvatarUpload(e.target.files[0])} />
                <div
                  className="avatar-upload__wrap"
                  role="button"
                  tabIndex={0}
                  onClick={() => !avatarUploading && avatarRef.current?.click()}
                  onKeyDown={e => e.key === 'Enter' && !avatarUploading && avatarRef.current?.click()}
                  style={{ cursor: avatarUploading ? 'default' : 'pointer' }}
                >
                  {avatarPreview
                    ? <img src={avatarPreview} alt="" className="avatar-upload__img" style={{ opacity: avatarUploading ? 0.35 : 1 }} />
                    : <div className="avatar-upload__init" style={{ opacity: avatarUploading ? 0.35 : 1 }}>
                        {name?.[0]?.toUpperCase() || (
                          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                            <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                          </svg>
                        )}
                      </div>
                  }
                  {!avatarUploading && (
                    <div className="avatar-upload__overlay">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                        <circle cx="12" cy="13" r="4"/>
                      </svg>
                    </div>
                  )}
                  {avatarUploading && <div className="avatar-upload__spinner" />}
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
                    {avatarUploading ? 'Uploading…' : 'Click to upload · JPG PNG WEBP'}
                  </div>
                  {avatarPreview && !avatarUploading && (
                    <button type="button" onClick={handleRemoveAvatar}
                      style={{ marginTop: 8, fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em', color: 'var(--ink-3)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
              <form onSubmit={handleSaveName} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <label className="field">
                  <span className="field__lbl">{plan === 'business' ? 'Brand name' : 'Display name'}</span>
                  <input
                    type="text" value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Your name" maxLength={40}
                  />
                </label>
                {plan === 'business' && (
                  <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: -8, marginBottom: 4, lineHeight: 1.6 }}>
                    Updating your brand name will also rename it on all your existing products.
                  </div>
                )}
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

              <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid var(--hairline)' }}>
                <div style={{
                  fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em',
                  textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 14,
                }}>Danger zone</div>

                {(plan === 'admin' || plan === 'master') && (
                  <div style={{ padding: '12px 14px', background: '#fff8f0', border: '1px solid #f5c07a', marginBottom: 14, fontSize: 12, color: '#92540a', lineHeight: 1.6 }}>
                    <strong>{plan === 'master' ? 'Master' : 'Admin'} account warning:</strong> Deleting this account will remove all {plan === 'master' ? 'master' : 'admin'} access. Make sure another admin exists before proceeding.
                  </div>
                )}

                {!confirmDelete ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', border: '1px solid var(--hairline)' }}>
                    <div>
                      <div style={{ fontSize: 13, color: 'var(--ink)' }}>Delete account</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 3 }}>Permanently remove your account and all data</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      style={{
                        flexShrink: 0, marginLeft: 20,
                        fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase',
                        padding: '7px 16px', border: '1px solid #b83232', color: '#b83232',
                        background: 'transparent', cursor: 'pointer',
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ) : (
                  <div style={{ padding: '20px 20px 18px', border: '1px solid #b83232' }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#b83232', marginBottom: 10 }}>Confirm deletion</div>
                    <p style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.65, margin: '0 0 16px' }}>
                      This permanently deletes your account, body twin, and all saved data. There is no undo.
                    </p>
                    {error && <div style={{ fontSize: 12, color: '#b83232', marginBottom: 12 }}>{error}</div>}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={handleDeleteAccount}
                        disabled={deleteLoading}
                        style={{
                          flex: 1,
                          fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase',
                          padding: '9px 0', background: '#b83232', color: '#fff', border: 'none',
                          cursor: deleteLoading ? 'not-allowed' : 'pointer', opacity: deleteLoading ? 0.6 : 1,
                        }}
                      >
                        {deleteLoading ? 'Deleting…' : 'Yes, delete everything'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setConfirmDelete(false); setError('') }}
                        style={{
                          flex: 1,
                          fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase',
                          padding: '9px 0', border: '1px solid var(--line)', background: 'transparent',
                          color: 'var(--ink-2)', cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'address' && (
            <form onSubmit={handleSaveAddress} className="modal__form">
              <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.65, marginBottom: 4 }}>
                Singapore only · saved once, auto-filled at checkout.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="field">
                  <span className="field__lbl">Full name</span>
                  <input type="text" value={addr.full_name} onChange={setA('full_name')} placeholder="Jane Doe" />
                </label>
                <label className="field">
                  <span className="field__lbl">Phone</span>
                  <input type="tel" value={addr.phone} onChange={setA('phone')} placeholder="+65 9123 4567" />
                </label>
              </div>
              <label className="field">
                <span className="field__lbl">Block &amp; street</span>
                <input type="text" value={addr.address_line1} onChange={setA('address_line1')} placeholder="123 Orchard Road" />
              </label>
              <label className="field">
                <span className="field__lbl">
                  Unit / floor
                  <span style={{ opacity: 0.5, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}> — optional</span>
                </span>
                <input type="text" value={addr.address_line2} onChange={setA('address_line2')} placeholder="#12-34" />
              </label>
              <label className="field">
                <span className="field__lbl">Postal code</span>
                <input type="text" value={addr.postal_code} onChange={setA('postal_code')} placeholder="123456" maxLength={6} />
              </label>
              {addrMessage && <div style={{ color: 'var(--accent)', fontSize: 13 }}>{addrMessage}</div>}
              {addrError && <div style={{ color: 'red', fontSize: 13 }}>{addrError}</div>}
              <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={addrLoading}>
                {addrLoading ? 'Saving…' : 'Save address'}
                {!addrLoading && <span className="btn__arrow">→</span>}
              </button>
            </form>
          )}

          {tab === 'password' && (
            <form onSubmit={handleChangePassword} className="modal__form">
              {!passwordReset && (
                <label className="field">
                  <span className="field__lbl">Current password</span>
                  <input
                    type="password" value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    placeholder="••••••••" required
                  />
                </label>
              )}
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
                {loading ? 'Saving…' : passwordReset ? 'Set new password' : 'Update password'}
                {!loading && <span className="btn__arrow">→</span>}
              </button>
            </form>
          )}

          {tab === 'billing' && (
            <div className="modal__form">
              <div style={{ padding: '16px 18px', border: '1px solid var(--hairline)', marginBottom: 20 }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 8 }}>Current plan</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--ink)', textTransform: 'capitalize' }}>
                    {plan || 'Free'}
                  </div>
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase',
                    padding: '3px 9px',
                    background: plan === 'master' ? '#4a0080'
                      : plan === 'admin' ? 'var(--ink)'
                      : plan === 'business' ? '#1a3a5c'
                      : plan === 'member' ? 'var(--accent)'
                      : 'var(--surface-2)',
                    color: plan === 'free' || !plan ? 'var(--ink-3)' : 'var(--surface)',
                  }}>
                    {plan === 'master' ? 'Full access' : plan === 'admin' ? 'Full access' : plan === 'business' ? 'Business' : plan === 'member' ? 'Active' : 'Free tier'}
                  </span>
                </div>
              </div>

              {message && <div style={{ color: 'var(--accent)', fontSize: 13, marginBottom: 16 }}>{message}</div>}
              {error && <div style={{ color: 'red', fontSize: 13, marginBottom: 16 }}>{error}</div>}

              {plan === 'member' && !confirmCancel && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', border: '1px solid var(--hairline)' }}>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--ink)' }}>Cancel subscription</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 3 }}>Downgrade to Free immediately</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setConfirmCancel(true); reset() }}
                    style={{
                      flexShrink: 0, marginLeft: 20,
                      fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase',
                      padding: '7px 16px', border: '1px solid var(--hairline)', color: 'var(--ink-2)',
                      background: 'transparent', cursor: 'pointer',
                    }}
                  >Cancel</button>
                </div>
              )}

              {plan === 'member' && confirmCancel && (
                <div style={{ padding: '20px 20px 18px', border: '1px solid var(--hairline)' }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 10 }}>Confirm cancellation</div>
                  <p style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.65, margin: '0 0 16px' }}>
                    You'll lose access to Member features immediately. This cannot be undone.
                  </p>
                  {error && <div style={{ fontSize: 12, color: '#b83232', marginBottom: 12 }}>{error}</div>}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      onClick={handleCancelSubscription}
                      disabled={cancelLoading}
                      style={{
                        flex: 1,
                        fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase',
                        padding: '9px 0', background: 'var(--ink)', color: 'var(--surface)', border: 'none',
                        cursor: cancelLoading ? 'not-allowed' : 'pointer', opacity: cancelLoading ? 0.6 : 1,
                      }}
                    >
                      {cancelLoading ? 'Cancelling…' : 'Yes, cancel subscription'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setConfirmCancel(false); setError('') }}
                      style={{
                        flex: 1,
                        fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.09em', textTransform: 'uppercase',
                        padding: '9px 0', border: '1px solid var(--line)', background: 'transparent',
                        color: 'var(--ink-2)', cursor: 'pointer',
                      }}
                    >Keep plan</button>
                  </div>
                </div>
              )}

              {plan === 'free' && (
                <div style={{ padding: '20px', border: '1px solid var(--hairline)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)', marginBottom: 4 }}>Upgrade to Member</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.65 }}>
                      Unlimited try-ons · 3 body twins · paste-any-link import · detailed fit map
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontFamily: 'var(--display)', fontWeight: 200, fontSize: 36, letterSpacing: '-0.03em' }}>S$9</span>
                    <span style={{ fontSize: 13, color: 'var(--ink-3)' }}>/month · cancel anytime</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn--solid btn--full"
                    onClick={() => { onClose(); onUpgrade?.() }}
                  >
                    Start 14-day trial <span className="btn__arrow">→</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'plan' && (
            <div className="modal__form">
              <div style={{ padding: '16px 18px', border: '1px solid var(--hairline)', marginBottom: 20 }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 8 }}>Role</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--ink)', textTransform: 'capitalize' }}>{plan}</div>
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase',
                    padding: '3px 9px',
                    background: plan === 'master' ? '#4a0080' : plan === 'admin' ? 'var(--ink)' : '#1a3a5c',
                    color: 'var(--surface)',
                  }}>{plan === 'master' || plan === 'admin' ? 'Full access' : 'Business'}</span>
                </div>
              </div>

              {(plan === 'admin' || plan === 'master') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { label: 'User management', desc: 'View and manage all user accounts' },
                    { label: 'Product management', desc: 'Add, edit, and delete catalog products' },
                    { label: 'Catalog access', desc: 'Browse the full product catalog' },
                    { label: 'Analytics', desc: 'Platform analytics and reporting' },
                    { label: 'Settings', desc: 'Platform-wide configuration' },
                    ...(plan === 'master' ? [{ label: 'Protected account', desc: 'Your account cannot be modified or deleted by other admins' }] : []),
                  ].map(({ label, desc }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', border: '1px solid var(--hairline)' }}>
                      <div>
                        <div style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>{label}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>{desc}</div>
                      </div>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--accent)', letterSpacing: '0.08em' }}>✓ granted</span>
                    </div>
                  ))}
                  <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 4, lineHeight: 1.65 }}>
                    {plan === 'master' ? 'Master permissions are managed by the system owner.' : 'Admin permissions are managed by the platform. Contact the system owner to make changes.'}
                  </div>
                </div>
              )}

              {plan === 'business' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { label: 'Business Portal', desc: 'Manage your product listings' },
                    { label: 'Image uploads', desc: 'Upload garment images to Supabase Storage' },
                    { label: 'Product CRUD', desc: 'Add, edit, and delete your catalog entries' },
                  ].map(({ label, desc }) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', border: '1px solid var(--hairline)' }}>
                      <div>
                        <div style={{ fontSize: 13, color: 'var(--ink)', fontWeight: 500 }}>{label}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 2 }}>{desc}</div>
                      </div>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--accent)', letterSpacing: '0.08em' }}>✓ granted</span>
                    </div>
                  ))}
                  <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 4, lineHeight: 1.65 }}>
                    To modify your Business plan or access level, contact support.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
