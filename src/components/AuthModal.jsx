import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

export default function AuthModal({ open, mode, onClose, onSwitch, onAuth }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) {
      setSuccess(false)
      setLoading(false)
      setError('')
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
      const authCall = isSignup
        ? supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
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

  async function handleGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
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
          {success ? (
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

              <div className="modal__socials">
                <button className="social social--g" type="button" onClick={handleGoogle}>
                  <span className="social__mark">G</span>
                  <span>Continue with Google</span>
                </button>
                <button className="social social--a" type="button">
                  <span className="social__mark">⌘</span>
                  <span>Continue with Apple</span>
                </button>
                <button className="social social--e" type="button">
                  <span className="social__mark">@</span>
                  <span>Continue with email link</span>
                </button>
              </div>

              <div className="modal__or"><span>or with password</span></div>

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
                    {!isSignup && <a href="#" className="field__lbl-aux">forgot?</a>}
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
                  <label className="check">
                    <input type="checkbox" defaultChecked />
                    <span>Send me drop alerts and the weekly fit memo. Unsubscribe anytime.</span>
                  </label>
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
