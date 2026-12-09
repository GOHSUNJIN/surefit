import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useMetaTags } from '../lib/useMetaTags.js'

const COMPARE = [
  { label: 'Full Catalog Access', free: true,       member: true },
  { label: 'Body Twin Profile',   free: true,       member: true },
  { label: 'Saved Pieces',        free: 'Up to 10', member: 'Unlimited' },
  { label: 'Fit Score',           free: 'Basic',    member: 'Advanced' },
  { label: 'Fit Insights',        free: false,      member: true },
  { label: 'AI Try-On',           free: false,      member: 'Soon' },
  { label: 'Priority New Drops',  free: false,      member: true },
  { label: 'Early Access',        free: false,      member: true },
]

function Check() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8l4 4 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

function Val({ v }) {
  if (v === true)  return <span className="plans-compare__check"><Check /></span>
  if (v === false) return <span className="plans-compare__dash">–</span>
  return <span className="plans-compare__text">{v}</span>
}

export default function PlansPage({ user, plan, onSignUp, onUpgrade, businessSignupsOpen = true }) {
  const [applyOpen, setApplyOpen] = useState(false)
  const [applyForm, setApplyForm] = useState({ brandName: '', category: '', website: '', pitch: '' })
  const [applying, setApplying] = useState(false)
  const [applyDone, setApplyDone] = useState(false)
  const [applyError, setApplyError] = useState(null)

  const handleApply = async (e) => {
    e.preventDefault()
    if (!user) { onSignUp?.(); return }
    setApplying(true); setApplyError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/business-apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify(applyForm),
    })
    const json = await res.json()
    setApplying(false)
    if (!res.ok) { setApplyError(json.error || 'Something went wrong.'); return }
    setApplyDone(true)
  }
  useMetaTags({
    title: 'Plans & Pricing',
    description: 'Free, Member or Business: find the SureFit plan that fits how you shop or sell, with advanced fit scores and brand tools.',
  })

  return (
    <div className="plans-page">

      <div className="plans-page__head">
        <div>
          <p className="page-han" lang="ko">멤버십</p>
          <h1 className="plans-page__title">Know Your Fit Before You Buy</h1>
        </div>
        <p className="plans-page__sub">
          Start free. Upgrade when you're ready.<br/>
          No commitment, cancel anytime.
        </p>
      </div>

      <div className="plans-grid">

        {/* ── Free ── */}
        <div className="plans-card">
          <div className="plans-card__tier">Free</div>
          <div className="plans-card__price">
            <span className="plans-card__amount">S$0</span>
            <span className="plans-card__per">/ forever</span>
          </div>
          <p className="plans-card__tagline">Start exploring fit at no cost.</p>
          <div className="plans-card__cta">
            {user ? (
              plan === 'free' ? (
                <div className="plans-card__current">Your Current Plan</div>
              ) : null
            ) : (
              <button className="btn btn--ghost btn--full btn--lg" onClick={onSignUp}>
                Get Started Free
              </button>
            )}
          </div>
        </div>

        {/* ── Member ── */}
        <div className="plans-card plans-card--member">
          <div className="plans-card__tier">Member</div>
          <div className="plans-card__price">
            <span className="plans-card__amount">S$9</span>
            <span className="plans-card__per">/ month</span>
          </div>
          <p className="plans-card__tagline">The complete SureFit experience.</p>
          <div className="plans-card__cta">
            {plan === 'member' ? (
              <div className="plans-card__current plans-card__current--member">Your Current Plan</div>
            ) : (
              <button
                className="btn btn--inverted btn--full btn--lg"
                onClick={user ? onUpgrade : onSignUp}
              >
                {user ? 'Upgrade to Member' : 'Get Started'}
              </button>
            )}
            {plan !== 'member' && user && (
              <p className="plans-card__soon">Payments open soon. Nothing is charged yet.</p>
            )}
          </div>
        </div>

      </div>

      {/* ── Comparison table ── */}
      <div className="plans-compare">
        <div className="plans-compare__head">
          <div />
          <div>Free</div>
          <div>Member</div>
        </div>
        {COMPARE.map(row => (
          <div key={row.label} className="plans-compare__row">
            <div className="plans-compare__feat">{row.label}</div>
            <Val v={row.free} />
            <Val v={row.member} />
          </div>
        ))}
      </div>

      <div className="plans-trust">
        <div className="plans-trust__item">
          <span className="plans-trust__dot" />
          No Card Needed
        </div>
        <div className="plans-trust__sep" />
        <div className="plans-trust__item">
          <span className="plans-trust__dot" />
          Cancel Anytime
        </div>
        <div className="plans-trust__sep" />
        <div className="plans-trust__item">
          <span className="plans-trust__dot" />
          Nothing Is Charged in the App Yet
        </div>
      </div>

      <div className="plans-note">
        <p>Manage your plan anytime from account settings.</p>
        {!user && (
          <p>Already have an account? <Link to="/" style={{ color: 'var(--ink)', borderBottom: '1px solid var(--hairline)' }}>Sign in</Link></p>
        )}
      </div>

      {/* ── Business application ── */}
      {plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
        <div className="plans-biz">
          <div className="plans-biz__left">
            <p className="sf-ko" lang="ko">입점 안내</p>
            <h2 className="plans-biz__title">Bring Your Brand to Market</h2>
            <p className="plans-biz__sub">List products, manage inventory, and reach shoppers who already know their size.</p>
          </div>
          <div className="plans-biz__right">
            {!businessSignupsOpen ? (
              <div className="plans-biz__closed">
                <p className="plans-biz__closed-ko" lang="ko">입점 신청</p>
                <p className="plans-biz__closed-t">Applications Are Closed for Now</p>
                <p className="plans-biz__closed-b">We're getting ready for our first labels. Check back soon, or read the Journal for updates.</p>
                <Link to="/blog" className="sf-btn sf-btn--line plans-biz__closed-btn">Read the Journal</Link>
              </div>
            ) : applyDone ? (
              <div className="plans-biz__done">
                <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden="true">
                  <circle cx="11" cy="11" r="10" stroke="var(--accent)" strokeWidth="1.4"/>
                  <path d="M6 11l4 4 6-6" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>Application Received</div>
                  <div style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 4 }}>We'll review it and get back to you within a few days.</div>
                </div>
              </div>
            ) : applyOpen ? (
              <form className="plans-biz__form" onSubmit={handleApply}>
                <div className="biz-form__field" style={{ margin: '0 0 12px' }}>
                  <label className="biz-form__label">Brand Name <span style={{ color: 'var(--accent-text)' }}>*</span></label>
                  <input
                    className="biz-form__input"
                    value={applyForm.brandName}
                    onChange={e => setApplyForm(f => ({ ...f, brandName: e.target.value }))}
                    placeholder="e.g. Lemain Second"
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Category</label>
                    <select className="biz-form__input" value={applyForm.category} onChange={e => setApplyForm(f => ({ ...f, category: e.target.value }))}>
                      <option value="">Select…</option>
                      {['Outerwear','Knitwear','Dresses','Shirting','Denim','Suiting','Trousers','Shorts','Shoes'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="biz-form__field" style={{ margin: 0 }}>
                    <label className="biz-form__label">Website / Instagram</label>
                    <input className="biz-form__input" value={applyForm.website} onChange={e => setApplyForm(f => ({ ...f, website: e.target.value }))} placeholder="Optional" />
                  </div>
                </div>
                <div className="biz-form__field" style={{ margin: '0 0 16px' }}>
                  <label className="biz-form__label">Tell us about your brand <span style={{ color: 'var(--accent-text)' }}>*</span></label>
                  <textarea
                    className="biz-form__input"
                    rows={3}
                    value={applyForm.pitch}
                    onChange={e => setApplyForm(f => ({ ...f, pitch: e.target.value }))}
                    placeholder="What do you make, who's it for, and why SureFit?"
                    required
                    style={{ resize: 'vertical', minHeight: 80 }}
                  />
                </div>
                {applyError && <div style={{ marginBottom: 12, fontSize: 12, color: '#A23A2A', fontFamily: 'var(--mono)' }}>{applyError}</div>}
                <div style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn--solid" disabled={applying} style={{ flex: 1 }}>
                    {applying ? 'Sending…' : user ? 'Submit application' : 'Sign up to apply'}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setApplyOpen(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <button className="btn btn--ghost btn--lg" onClick={() => user ? setApplyOpen(true) : onSignUp?.()}>
                Apply to Sell
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
