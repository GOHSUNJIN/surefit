import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

const COUNTRY_CODES = [
  { dial: '+1',   code: 'US', name: 'United States' },
  { dial: '+1',   code: 'CA', name: 'Canada' },
  { dial: '+44',  code: 'GB', name: 'United Kingdom' },
  { dial: '+61',  code: 'AU', name: 'Australia' },
  { dial: '+64',  code: 'NZ', name: 'New Zealand' },
  { dial: '+65',  code: 'SG', name: 'Singapore' },
  { dial: '+60',  code: 'MY', name: 'Malaysia' },
  { dial: '+63',  code: 'PH', name: 'Philippines' },
  { dial: '+62',  code: 'ID', name: 'Indonesia' },
  { dial: '+66',  code: 'TH', name: 'Thailand' },
  { dial: '+84',  code: 'VN', name: 'Vietnam' },
  { dial: '+81',  code: 'JP', name: 'Japan' },
  { dial: '+82',  code: 'KR', name: 'South Korea' },
  { dial: '+86',  code: 'CN', name: 'China' },
  { dial: '+852', code: 'HK', name: 'Hong Kong' },
  { dial: '+886', code: 'TW', name: 'Taiwan' },
  { dial: '+91',  code: 'IN', name: 'India' },
  { dial: '+92',  code: 'PK', name: 'Pakistan' },
  { dial: '+880', code: 'BD', name: 'Bangladesh' },
  { dial: '+94',  code: 'LK', name: 'Sri Lanka' },
  { dial: '+971', code: 'AE', name: 'UAE' },
  { dial: '+966', code: 'SA', name: 'Saudi Arabia' },
  { dial: '+974', code: 'QA', name: 'Qatar' },
  { dial: '+20',  code: 'EG', name: 'Egypt' },
  { dial: '+27',  code: 'ZA', name: 'South Africa' },
  { dial: '+234', code: 'NG', name: 'Nigeria' },
  { dial: '+254', code: 'KE', name: 'Kenya' },
  { dial: '+49',  code: 'DE', name: 'Germany' },
  { dial: '+33',  code: 'FR', name: 'France' },
  { dial: '+39',  code: 'IT', name: 'Italy' },
  { dial: '+34',  code: 'ES', name: 'Spain' },
  { dial: '+31',  code: 'NL', name: 'Netherlands' },
  { dial: '+46',  code: 'SE', name: 'Sweden' },
  { dial: '+47',  code: 'NO', name: 'Norway' },
  { dial: '+45',  code: 'DK', name: 'Denmark' },
  { dial: '+358', code: 'FI', name: 'Finland' },
  { dial: '+41',  code: 'CH', name: 'Switzerland' },
  { dial: '+55',  code: 'BR', name: 'Brazil' },
  { dial: '+52',  code: 'MX', name: 'Mexico' },
  { dial: '+54',  code: 'AR', name: 'Argentina' },
  { dial: '+57',  code: 'CO', name: 'Colombia' },
]

export default function AuthModal({ open, mode, onClose, onSwitch, onAuth }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [dialCode, setDialCode] = useState('+1')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [forgotMode, setForgotMode] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  useEffect(() => {
    if (!open) {
      setSuccess(false)
      setLoading(false)
      setError('')
      setPhone('')
      setDialCode('+1')
      setForgotMode(false)
      setForgotSent(false)
    }
  }, [open, mode])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && open) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const isSignup = mode === 'signup'

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    let result
    try {
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 30000)
      )
      const fullPhone = phone.trim() ? `${dialCode}${phone.trim().replace(/\s/g, '')}` : undefined
      const authCall = isSignup
        ? supabase.auth.signUp({ email, password, options: { data: { full_name: name, ...(fullPhone && { phone: fullPhone }) } } })
        : supabase.auth.signInWithPassword({ email, password })
      result = await Promise.race([authCall, timeout])
    } catch (err) {
      setLoading(false)
      setError(err.message === 'timeout'
        ? 'Request timed out — check your connection and try again.'
        : 'Something went wrong. Please try again.')
      return
    }

    setLoading(false)

    if (result.error) {
      setError(result.error.message)
      return
    }

    if (isSignup && result.data.user) {
      const identities = result.data.user.identities
      if (!identities || identities.length === 0) {
        setError('An account with this email already exists. Try signing in instead.')
        return
      }
    }

    setSuccess(true)
    onAuth?.(result.data.user)
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    setLoading(false)
    if (err) { setError(err.message); return }
    setForgotSent(true)
  }

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__panel">
        <button className="modal__x" onClick={onClose} aria-label="Close">×</button>

        <aside className="modal__aside">
          <div className="modal__aside-han" aria-hidden="true"></div>
          <div className="modal__aside-mark">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M5 11 Q 11 5 17 11 Q 11 17 5 11 Z" fill="currentColor" />
            </svg>
            <span>SureFit</span>
          </div>
          <div className="modal__aside-quote">
            <span className="modal__aside-italic">"It just fits."</span>
            <span className="modal__aside-by">— what 94% of members tell us in week one.</span>
          </div>
          <div className="modal__aside-meta">
            <div>
              <div className="modal__aside-meta-num">2.4M</div>
              <div className="modal__aside-meta-lbl">try-ons</div>
            </div>
            <div>
              <div className="modal__aside-meta-num">120+</div>
              <div className="modal__aside-meta-lbl">labels</div>
            </div>
            <div>
              <div className="modal__aside-meta-num">−38%</div>
              <div className="modal__aside-meta-lbl">returns</div>
            </div>
          </div>
        </aside>

        <div className="modal__main">
          {forgotMode ? (
            forgotSent ? (
              <div className="modal__success">
                <div className="modal__success-glyph">
                  <svg viewBox="0 0 60 60" width="60" height="60">
                    <circle cx="30" cy="30" r="28" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
                    <path d="M11 30 L22 30 M38 30 L49 30 M30 11 L30 22 M30 38 L30 49"
                      stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h3 className="modal__title">Check your <span className="modal__title-italic">email.</span></h3>
                <p className="modal__sub">
                  We sent a reset link to <strong>{email}</strong>. Click it to set a new password.
                </p>
                <button className="btn btn--solid btn--full btn--lg" onClick={onClose}>
                  Got it
                  <span className="btn__arrow">→</span>
                </button>
                <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink-3)', marginTop: 16 }}>
                  Didn't get it?{' '}
                  <button
                    onClick={() => setForgotSent(false)}
                    style={{ color: 'var(--ink-2)', borderBottom: '1px solid var(--hairline)', fontSize: 12 }}
                  >
                    try again
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="modal__kicker">— Reset password</div>
                <h3 className="modal__title">Forgot your <span className="modal__title-italic">password?</span></h3>
                <p className="modal__sub" style={{ marginBottom: 24 }}>
                  Enter your email and we'll send you a link to set a new one.
                </p>
                <form className="modal__form" onSubmit={handleForgotPassword}>
                  <label className="field">
                    <span className="field__lbl">Email</span>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@yours.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                  {error && <div style={{ color: 'var(--accent)', fontSize: 13 }}>{error}</div>}
                  <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={loading}>
                    {loading ? 'Sending…' : 'Send reset link'}
                    {!loading && <span className="btn__arrow">→</span>}
                  </button>
                </form>
                <div className="modal__switch">
                  <button onClick={() => { setForgotMode(false); setError('') }} className="modal__switch-btn">
                    ← Back to sign in
                  </button>
                </div>
              </>
            )
          ) : success ? (
            <div className="modal__success">
              {isSignup ? (
                <>
                  <div className="modal__success-glyph">
                    <svg viewBox="0 0 60 60" width="60" height="60">
                      <circle cx="30" cy="30" r="28" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
                      <path d="M11 30 L22 30 M38 30 L49 30 M30 11 L30 22 M30 38 L30 49"
                        stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <h3 className="modal__title">Check your <span className="modal__title-italic">email.</span></h3>
                  <p className="modal__sub">
                    We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account — then come back to build your body twin.
                  </p>
                  <div style={{
                    border: '1px solid var(--hairline)',
                    padding: '16px 20px',
                    marginBottom: 20,
                    fontSize: 13,
                    color: 'var(--ink-2)',
                    lineHeight: 1.6,
                  }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 8 }}>What happens next</div>
                    <div>① Check your inbox for an email from SureFit</div>
                    <div>② Click the confirmation link</div>
                    <div>③ You'll be brought back here to build your twin</div>
                  </div>
                  <button className="btn btn--solid btn--full btn--lg" onClick={onClose}>
                    Got it
                    <span className="btn__arrow">→</span>
                  </button>
                  <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink-3)', marginTop: 16 }}>
                    Didn't get it? Check your spam folder or{' '}
                    <button
                      onClick={() => setSuccess(false)}
                      style={{ color: 'var(--ink-2)', borderBottom: '1px solid var(--hairline)', fontSize: 12 }}
                    >
                      try again
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="modal__success-glyph">
                    <svg viewBox="0 0 60 60" width="60" height="60">
                      <circle cx="30" cy="30" r="28" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
                      <path d="M 18 31 L 27 39 L 43 22" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <h3 className="modal__title">Signed <span className="modal__title-italic">in.</span></h3>
                  <p className="modal__sub">Picking up where you left off — your closet is loading.</p>
                  <button className="btn btn--solid btn--full btn--lg" onClick={onClose}>
                    Continue
                    <span className="btn__arrow">→</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="modal__kicker">— {isSignup ? 'Create account' : 'Welcome back'}</div>
              <h3 className="modal__title">
                {isSignup ? (
                  <>Start your <span className="modal__title-italic">closet.</span></>
                ) : (
                  <>Sign <span className="modal__title-italic">in.</span></>
                )}
              </h3>


              <form className="modal__form" onSubmit={handleSubmit}>
                {isSignup && (
                  <label className="field">
                    <span className="field__lbl">Name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Iris Mehta"
                      autoComplete="name"
                    />
                  </label>
                )}
                <label className="field">
                  <span className="field__lbl">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@yours.com"
                    autoComplete="email"
                    required
                  />
                </label>
                <label className="field">
                  <span className="field__lbl">
                    Password
                    {!isSignup && (
                      <button type="button" className="field__lbl-aux" onClick={() => { setForgotMode(true); setError('') }}>
                        forgot password?
                      </button>
                    )}
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                  />
                </label>

                {isSignup && (
                  <div className="field">
                    <span className="field__lbl">
                      Phone
                      <span style={{ fontFamily: 'var(--sans)', textTransform: 'none', letterSpacing: 0, color: 'var(--ink-3)', fontSize: 11, marginLeft: 6 }}>optional</span>
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr' }}>
                      <select
                        value={dialCode}
                        onChange={e => setDialCode(e.target.value)}
                        style={{
                          fontFamily: 'var(--mono)',
                          fontSize: 12,
                          letterSpacing: '0.04em',
                          padding: '0 10px',
                          border: '1px solid var(--line)',
                          borderRight: 'none',
                          background: 'var(--surface)',
                          color: 'var(--ink-2)',
                          cursor: 'pointer',
                          minWidth: 72,
                        }}
                      >
                        {COUNTRY_CODES.map(c => (
                          <option key={`${c.code}-${c.dial}`} value={c.dial}>
                            {c.dial} {c.code}
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="8123 4567"
                        autoComplete="tel-national"
                        style={{ borderLeft: 'none' }}
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div style={{ color: 'var(--accent)', fontSize: 13, marginTop: -4 }}>
                    {error}
                  </div>
                )}

                <button type="submit" className="btn btn--solid btn--full btn--lg" disabled={loading}>
                  {loading ? 'One moment…' : (isSignup ? 'Create account' : 'Sign in')}
                  {!loading && <span className="btn__arrow">→</span>}
                </button>
              </form>

              <div className="modal__switch">
                {isSignup ? 'Already with us?' : 'First time here?'}{' '}
                <button onClick={onSwitch} className="modal__switch-btn">
                  {isSignup ? 'Sign in' : 'Create an account'}
                </button>
              </div>

              {isSignup && (
                <div className="modal__legal">
                  By creating an account you agree to the <a href="#">Terms</a> and our <a href="#">Privacy</a> approach to body data.
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
