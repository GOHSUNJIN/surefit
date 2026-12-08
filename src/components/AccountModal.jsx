import { useState, useEffect, useRef } from 'react'
import { supabase, logActivity } from '../lib/supabase.js'
import ImageCropModal from './ImageCropModal.jsx'
import { useFocusTrap } from '../lib/useFocusTrap.js'
import { PLAN_COLORS } from '../constants/plans.js'
import { isPrivileged } from '../lib/planUtils.js'
import { useScrollLock } from '../lib/useScrollLock.js'
import { EMPTY_ADDRESS } from '../constants/address.js'

export default function AccountModal({ open, user, displayName, avatarUrl, plan, passwordReset, onClose, onUpdate, onAvatarUpdate, onDeleted, onPlanChange, onUpgrade }) {
  const trapRef = useFocusTrap(open)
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
  const [addr, setAddr] = useState(EMPTY_ADDRESS)
  const [addrLoading, setAddrLoading] = useState(false)
  const [addrMessage, setAddrMessage] = useState('')
  const [addrError, setAddrError] = useState('')
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarCropFile, setAvatarCropFile] = useState(null)
  const avatarRef = useRef(null)
  const [notifPrefs, setNotifPrefs] = useState({ email_order_updates: true, email_marketing: true })
  const [notifSaving, setNotifSaving] = useState(false)
  const [notifMsg, setNotifMsg] = useState('')
  const [notifMsgErr, setNotifMsgErr] = useState(false)

  useScrollLock(open)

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
      .select('full_name, phone, address_line1, address_line2, postal_code, email_order_updates, email_marketing')
      .eq('user_id', user.id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setAddr({ ...EMPTY_ADDRESS, ...Object.fromEntries(Object.entries(data).filter(([, v]) => v != null)) })
          setNotifPrefs({
            email_order_updates: data.email_order_updates !== false,
            email_marketing: data.email_marketing !== false,
          })
        }
      })
  }, [open, user])

  async function handleSaveNotifPrefs() {
    setNotifSaving(true)
    setNotifMsg('')
    setNotifMsgErr(false)
    const { error } = await supabase.from('profiles').upsert(
      { user_id: user.id, ...notifPrefs, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    setNotifSaving(false)
    if (error) {
      setNotifMsgErr(true)
      setNotifMsg('Failed to save preferences.')
    } else {
      logActivity('user.preferences.notifications_updated', 'user', user.id, user.email, notifPrefs)
      setNotifMsg('Preferences saved.')
    }
    setTimeout(() => setNotifMsg(''), 2500)
  }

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
    logActivity('user.profile.name_changed', 'user', user.id, user.email, { to: name })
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
      setError(err.message === 'timeout' ? 'The request timed out. Try again.' : 'Something went wrong.')
      return
    }
    setLoading(false)
    if (result.error) { setError(result.error.message); return }
    logActivity('user.account.password_changed', 'user', user.id, user.email)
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
    logActivity('user.profile.address_updated', 'user', user.id, user.email)
    setAddrMessage('Address saved.')
  }

  async function handleCancelSubscription() {
    setCancelLoading(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) { setError('Your session expired. Sign in again.'); setCancelLoading(false); return }
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'cancel' }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to cancel subscription.'); setCancelLoading(false); return }
      logActivity('user.subscription.cancelled', 'user', user.id, user.email, { previous_plan: plan })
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
      if (!token) { setError('Your session expired. Sign in again.'); setDeleteLoading(false); return }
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

  async function handleAvatarUpload(fileOrBlob, extOverride) {
    if (!fileOrBlob) return
    setAvatarUploading(true); setError('')
    const ext = extOverride || (fileOrBlob.name ? fileOrBlob.name.split('.').pop() : 'jpg')
    const contentType = fileOrBlob.type || 'image/jpeg'
    const path = `${user.id}/avatar.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('avatars').upload(path, fileOrBlob, { upsert: true, contentType })
    if (uploadError) { setError(uploadError.message); setAvatarUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    const urlWithBuster = `${publicUrl}?t=${Date.now()}`
    const { error: upsertErr } = await supabase.from('profiles').upsert(
      { user_id: user.id, avatar_url: urlWithBuster, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    if (upsertErr) { setError(upsertErr.message); setAvatarUploading(false); return }
    logActivity('user.profile.avatar_changed', 'user', user.id, user.email)
    setAvatarPreview(urlWithBuster)
    onAvatarUpdate?.(urlWithBuster)
    setAvatarUploading(false)
  }

  async function handleRemoveAvatar() {
    await supabase.from('profiles').upsert(
      { user_id: user.id, avatar_url: null, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    logActivity('user.profile.avatar_removed', 'user', user.id, user.email)
    setAvatarPreview(null)
    onAvatarUpdate?.(null)
  }

  const TAB_LABEL = { profile: 'Profile', address: 'Address', password: 'Password', billing: 'Billing', plan: 'Plan', notifications: 'Notifications' }
  const PLAN_LABEL = { free: 'Free', member: 'Member', business: 'Business', admin: 'Admin', master: 'Master' }
  const tabs = isPrivileged(plan)
    ? ['profile', 'password', 'plan', 'notifications']
    : ['profile', 'address', 'password', 'billing', 'notifications']

  const setA = (k) => (e) => setAddr(a => ({ ...a, [k]: e.target.value }))
  const planColors = PLAN_COLORS[plan] || PLAN_COLORS.free

  return (
    <>
    {avatarCropFile && (
      <ImageCropModal
        file={avatarCropFile}
        aspectRatio={1}
        onCancel={() => setAvatarCropFile(null)}
        onConfirm={blob => { setAvatarCropFile(null); handleAvatarUpload(blob, 'jpg') }}
      />
    )}
    <div className="modal modal--acct" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="acct-modal" ref={trapRef}>
        <button className="modal__x" onClick={onClose} aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>

        {/* ── Left: identity panel ── */}
        <div className="acct-modal__aside">
          <div className="acct-modal__aside-kicker">
            {plan === 'master' ? 'Master Account' : plan === 'admin' ? 'Admin Account' : plan === 'business' ? 'Business Account' : 'My Account'}<span className="acct-modal__han" lang="ko">내 계정</span>
          </div>

          <div className="acct-modal__avatar-area">
            {avatarPreview
              ? <img src={avatarPreview} alt="" className="acct-modal__avatar" />
              : <div className="acct-modal__avatar acct-modal__avatar--init" style={{ width: 68, height: 68, borderRadius: '50%' }}>
                  {name?.[0]?.toUpperCase() || (
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                      <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
                    </svg>
                  )}
                </div>
            }
            <div>
              <div className="acct-modal__identity-name">{name || 'No name yet'}</div>
              <div className="acct-modal__identity-email">{user?.email}</div>
            </div>
          </div>

          <div className="acct-modal__aside-badge" style={{ background: planColors.bg, color: planColors.color }}>
            {PLAN_LABEL[plan] || 'Free'}
          </div>

          {(plan === 'admin' || plan === 'master') && (
            <ul className="acct-modal__aside-perms">
              <li>User Management</li>
              <li>Product Management</li>
              <li>Platform Analytics</li>
              <li>Platform Settings</li>
              {plan === 'master' && <li>Protected Account</li>}
            </ul>
          )}

          {plan === 'business' && (
            <ul className="acct-modal__aside-perms">
              <li>Business Portal</li>
              <li>Product Listings</li>
              <li>Image Uploads</li>
            </ul>
          )}

          {plan === 'member' && (
            <div className="acct-modal__aside-info">
              <div className="acct-modal__aside-info-label">Member Plan</div>
              <div className="acct-modal__aside-info-sub">Unlimited saves, an advanced fit score and early access.</div>
            </div>
          )}

          {(plan === 'free' || !plan) && (
            <div className="acct-modal__aside-info">
              <div className="acct-modal__aside-info-label">Upgrade to Member</div>
              <div className="acct-modal__aside-info-sub">Unlimited saves, an advanced fit score and early access.</div>
              <div className="acct-modal__aside-price">S$9 <span>a month</span></div>
              <button type="button" className="btn btn--solid acct-modal__aside-cta" onClick={() => { onClose(); onUpgrade?.() }}>See Member Plan</button>
            </div>
          )}
        </div>

        {/* ── Right: tab content ── */}
        <div className="acct-modal__main">
          <div className="acct-modal__tabs">
            {tabs.map(t => (
              <button
                key={t}
                className={'acct-modal__tab' + (tab === t ? ' is-on' : '')}
                onClick={() => { setTab(t); reset() }}
              >
                {TAB_LABEL[t] || t}
              </button>
            ))}
          </div>

          <div className="acct-modal__body">

            {/* ── Profile tab ── */}
            {tab === 'profile' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                <div className="acct-profile-grid">
                  {/* Left: avatar */}
                  <div className="acct-profile-grid__avatar">
                    <input ref={avatarRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => { if (e.target.files[0]) { setAvatarCropFile(e.target.files[0]); e.target.value = '' } }} />
                    <div
                      className="avatar-upload__wrap"
                      role="button" tabIndex={0}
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
                    <div className="acct-modal__avatar-row-hint" style={{ textAlign: 'center', marginTop: 8 }}>
                      {avatarUploading ? 'Uploading…' : 'Change Photo'}
                    </div>
                    {avatarPreview && !avatarUploading && (
                      <button type="button" onClick={handleRemoveAvatar} className="acct-modal__avatar-remove" style={{ display: 'block', margin: '4px auto 0', textAlign: 'center' }}>
                        Remove Photo
                      </button>
                    )}
                  </div>

                  {/* Right: identity form */}
                  <form onSubmit={handleSaveName} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div className="acct-modal__section-label">Identity</div>
                    <label className="field">
                      <span className="field__lbl">{plan === 'business' ? 'Brand Name' : 'Display Name'}</span>
                      <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" maxLength={40} />
                      <span className="field__char-count">{name.length} / 40</span>
                    </label>
                    {plan === 'business' && (
                      <div className="acct-modal__field-note">
                        Updating your brand name will also rename it on all your existing products.
                      </div>
                    )}
                    <label className="field">
                      <span className="field__lbl">Email</span>
                      <input type="email" value={user?.email} disabled style={{ opacity: 0.6 }} />
                    </label>
                    {message && <div className="acct-modal__msg-ok">{message}</div>}
                    {error && !confirmDelete && <div className="acct-modal__msg-err">{error}</div>}
                    <button type="submit" className="btn btn--solid btn--lg" disabled={loading} style={{ alignSelf: 'flex-start', minWidth: 160 }}>
                      {loading ? 'Saving…' : 'Save Changes'}
                    </button>
                  </form>
                </div>

                {/* Danger zone */}
                <div className="acct-modal__danger">
                  <div className="acct-modal__danger-label">Delete Account</div>

                  {(plan === 'admin' || plan === 'master') && (
                    <div className="acct-modal__danger-warn">
                      <strong>{plan === 'master' ? 'Master' : 'Admin'} account warning:</strong>{' '}
                      Deleting this account will remove all {plan === 'master' ? 'master' : 'admin'} access. Make sure another admin exists before proceeding.
                    </div>
                  )}

                  {!confirmDelete ? (
                    <div className="acct-modal__danger-row">
                      <div>
                        <div className="acct-modal__danger-row-title">Delete My Account</div>
                        <div className="acct-modal__danger-row-sub">This removes your account and all your data for good.</div>
                      </div>
                      <button type="button" className="acct-modal__delete-btn" onClick={() => setConfirmDelete(true)}>Delete</button>
                    </div>
                  ) : (
                    <div className="acct-modal__danger-confirm">
                      <div className="acct-modal__danger-confirm-label">Confirm Deletion</div>
                      <p className="acct-modal__danger-confirm-body">
                        This permanently deletes your account, body twin and all saved data. There is no undo.
                      </p>
                      {error && <div className="acct-modal__msg-err" style={{ marginBottom: 12 }}>{error}</div>}
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" onClick={handleDeleteAccount} disabled={deleteLoading} className="acct-modal__del-yes">
                          {deleteLoading ? 'Deleting…' : 'Yes, Delete Everything'}
                        </button>
                        <button type="button" onClick={() => { setConfirmDelete(false); setError('') }} className="acct-modal__del-no">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── Address tab ── */}
            {tab === 'address' && (
              <form onSubmit={handleSaveAddress} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="acct-modal__section-label">Delivery Address</div>
                <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.65, marginTop: -4 }}>
                  Singapore only. Saved once and filled in for you at checkout.
                </div>
                <div className="modal__name-phone">
                  <label className="field">
                    <span className="field__lbl">Full Name</span>
                    <input type="text" value={addr.full_name} onChange={setA('full_name')} placeholder="Jane Doe" />
                  </label>
                  <label className="field">
                    <span className="field__lbl">Phone</span>
                    <input type="tel" value={addr.phone} onChange={setA('phone')} placeholder="+65 9123 4567" />
                  </label>
                </div>
                <label className="field">
                  <span className="field__lbl">Block and Street</span>
                  <input type="text" value={addr.address_line1} onChange={setA('address_line1')} placeholder="123 Orchard Road" />
                </label>
                <label className="field">
                  <span className="field__lbl">
                    Unit and Floor
                    <span className="field__opt"> (optional)</span>
                  </span>
                  <input type="text" value={addr.address_line2} onChange={setA('address_line2')} placeholder="#12-34" />
                </label>
                <label className="field">
                  <span className="field__lbl">Postal Code</span>
                  <input type="text" value={addr.postal_code} onChange={setA('postal_code')} placeholder="123456" maxLength={6} />
                </label>
                {addrMessage && <div className="acct-modal__msg-ok">{addrMessage}</div>}
                {addrError && <div className="acct-modal__msg-err">{addrError}</div>}
                <button type="submit" className="btn btn--solid btn--lg" disabled={addrLoading} style={{ alignSelf: 'flex-start', minWidth: 160 }}>
                  {addrLoading ? 'Saving…' : 'Save Address'}
                </button>
              </form>
            )}

            {/* ── Password tab ── */}
            {tab === 'password' && (
              <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="acct-modal__section-label">Change Password</div>
                {!passwordReset && (
                  <label className="field">
                    <span className="field__lbl">Current Password</span>
                    <input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="••••••••" required />
                  </label>
                )}
                <label className="field">
                  <span className="field__lbl">New Password</span>
                  <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" minLength={6} required />
                </label>
                {message && <div className="acct-modal__msg-ok">{message}</div>}
                {error && <div className="acct-modal__msg-err">{error}</div>}
                <button type="submit" className="btn btn--solid btn--lg" disabled={loading} style={{ alignSelf: 'flex-start', minWidth: 160 }}>
                  {loading ? 'Saving…' : passwordReset ? 'Set New Password' : 'Update Password'}
                </button>
              </form>
            )}

            {/* ── Billing tab ── */}
            {tab === 'billing' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                <div className="acct-modal__section-label">Plan and Billing</div>
                <div className="acct-modal__plan-card">
                  <div className="acct-modal__plan-card-name">{PLAN_LABEL[plan] || 'Free'}</div>
                  <span
                    className="acct-modal__plan-card-badge"
                    style={{ background: planColors.bg, color: planColors.color }}
                  >
                    {plan === 'member' ? 'Active' : 'Free Tier'}
                  </span>
                </div>

                {message && <div className="acct-modal__msg-ok" style={{ marginBottom: 16 }}>{message}</div>}
                {error && <div className="acct-modal__msg-err" style={{ marginBottom: 16 }}>{error}</div>}

                {plan === 'member' && !confirmCancel && (
                  <div className="acct-modal__cancel-row">
                    <div>
                      <div className="acct-modal__cancel-title">Cancel Subscription</div>
                      <div className="acct-modal__cancel-sub">Move back to Free straight away.</div>
                    </div>
                    <button type="button" className="acct-modal__cancel-btn" onClick={() => { setConfirmCancel(true); reset() }}>Cancel</button>
                  </div>
                )}

                {plan === 'member' && confirmCancel && (
                  <div className="acct-modal__cancel-confirm">
                    <div className="acct-modal__cancel-confirm-label">Confirm Cancellation</div>
                    <p className="acct-modal__cancel-confirm-body">
                      You'll lose access to Member features immediately. This cannot be undone.
                    </p>
                    {error && <div className="acct-modal__msg-err" style={{ marginBottom: 12 }}>{error}</div>}
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={handleCancelSubscription} disabled={cancelLoading} className="acct-modal__cancel-yes">
                        {cancelLoading ? 'Cancelling…' : 'Yes, Cancel Subscription'}
                      </button>
                      <button type="button" onClick={() => { setConfirmCancel(false); setError('') }} className="acct-modal__cancel-no">
                        Keep Plan
                      </button>
                    </div>
                  </div>
                )}

                {(plan === 'free' || !plan) && (
                  <div className="acct-modal__upgrade-card">
                    <div className="acct-modal__upgrade-title">Upgrade to Member</div>
                    <div className="acct-modal__upgrade-sub">
                      Unlimited saves, an advanced fit score, priority new drops and early access.
                    </div>
                    <div className="acct-modal__upgrade-price">
                      <span className="acct-modal__upgrade-price-num">S$9</span>
                      <span className="acct-modal__upgrade-price-period">a month, cancel anytime</span>
                    </div>
                    <button type="button" className="btn btn--solid btn--full" onClick={() => { onClose(); onUpgrade?.() }}>
                      See Member Plan
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── Plan tab (privileged) ── */}
            {tab === 'plan' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                <div className="acct-modal__section-label">Role and Permissions</div>
                <div className="acct-modal__role-header">
                  <div className="acct-modal__role-name">{PLAN_LABEL[plan] || plan}</div>
                  <span
                    className="acct-modal__role-badge"
                    style={{ background: planColors.bg, color: planColors.color }}
                  >
                    {plan === 'master' || plan === 'admin' ? 'Full Access' : 'Business'}
                  </span>
                </div>

                {(plan === 'admin' || plan === 'master') && (
                  <>
                    <div className="acct-modal__perm-list">
                      {[
                        { label: 'User Management',    desc: 'View and manage all user accounts' },
                        { label: 'Product Management', desc: 'Add, edit and delete catalog products' },
                        { label: 'Catalog Access',     desc: 'Browse the full product catalog' },
                        { label: 'Analytics',          desc: 'Platform analytics and reporting' },
                        { label: 'Settings',           desc: 'Platform-wide configuration' },
                        ...(plan === 'master' ? [{ label: 'Protected Account', desc: 'Cannot be modified or deleted by other admins' }] : []),
                      ].map(({ label, desc }) => (
                        <div key={label} className="acct-modal__perm-row">
                          <div>
                            <div className="acct-modal__perm-title">{label}</div>
                            <div className="acct-modal__perm-desc">{desc}</div>
                          </div>
                          <span className="acct-modal__perm-check">Granted</span>
                        </div>
                      ))}
                    </div>
                    <div className="acct-modal__plan-note">
                      {plan === 'master'
                        ? 'Master permissions are managed by the system owner.'
                        : 'Admin permissions are managed by the platform. Contact the system owner to make changes.'}
                    </div>
                  </>
                )}

                {plan === 'business' && (
                  <>
                    <div className="acct-modal__perm-list">
                      {[
                        { label: 'Business Portal', desc: 'Manage your product listings' },
                        { label: 'Image Uploads',   desc: 'Upload garment images to storage' },
                        { label: 'Product Editing', desc: 'Add, edit and delete your catalog entries' },
                      ].map(({ label, desc }) => (
                        <div key={label} className="acct-modal__perm-row">
                          <div>
                            <div className="acct-modal__perm-title">{label}</div>
                            <div className="acct-modal__perm-desc">{desc}</div>
                          </div>
                          <span className="acct-modal__perm-check">Granted</span>
                        </div>
                      ))}
                    </div>
                    <div className="acct-modal__plan-note">
                      To modify your Business plan or access level, contact support.
                    </div>
                  </>
                )}
              </div>
            )}

            {/* ── Notifications tab ── */}
            {tab === 'notifications' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                <div className="acct-modal__section-label">Email Preferences</div>
                <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.7, marginBottom: 20 }}>
                  Control which emails you receive from SureFit.
                </div>
                {[
                  { key: 'email_order_updates', label: 'Order Updates', desc: 'Confirmation, status changes and delivery notifications' },
                  { key: 'email_marketing',     label: 'Marketing Emails', desc: 'Announcements, promotions and new feature releases' },
                ].map(({ key, label, desc }) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 0', borderBottom: '1px solid var(--hairline)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={!!notifPrefs[key]}
                      onChange={e => setNotifPrefs(p => ({ ...p, [key]: e.target.checked }))}
                      style={{ width: 14, height: 14, marginTop: 3, flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--ink)', marginBottom: 3 }}>{label}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.5 }}>{desc}</div>
                    </div>
                  </label>
                ))}
                <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <button type="button" className="btn btn--solid" onClick={handleSaveNotifPrefs} disabled={notifSaving}
                    style={{ fontSize: 12, padding: '9px 22px' }}>
                    {notifSaving ? 'Saving…' : 'Save Preferences'}
                  </button>
                  {notifMsg && <span style={{ fontSize: 13, color: notifMsgErr ? '#c0392b' : 'var(--accent)' }}>{notifMsg}</span>}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
    </>
  )
}
