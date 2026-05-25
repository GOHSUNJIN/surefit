import { Link } from 'react-router-dom'
import { useMetaTags } from '../lib/useMetaTags.js'

const FREE_FEATURES = [
  'Browse the full catalog',
  'Save up to 10 items',
  'Build your body twin profile',
  'Basic fit score',
]

const MEMBER_FEATURES = [
  'Browse the full catalog',
  'Save unlimited items',
  'Build your body twin profile',
  'Advanced fit score',
  'AI try-on — coming soon',
  'Priority new drops',
  'Early access to new features',
]

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}>
      <path d="M3 8l4 4 6-7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

export default function PlansPage({ user, plan, onSignUp, onUpgrade }) {
  useMetaTags({
    title: 'Plans & Pricing',
    description: 'Free, member, or business — find the SureFit plan that fits how you shop or sell. Unlimited try-ons, advanced fit scores, and brand tools.',
  })

  return (
    <div className="plans-page">

      <div className="plans-page__head">
        <div>
          <div className="section__kicker"><span>MEMBERSHIP</span></div>
          <h1 className="plans-page__title">Wear it before<br/><em>you buy it.</em></h1>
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
          <p className="plans-card__desc">
            Everything you need to start exploring fit.
          </p>
          <ul className="plans-card__features">
            {FREE_FEATURES.map(f => (
              <li key={f}><Check /><span>{f}</span></li>
            ))}
          </ul>
          <div className="plans-card__cta">
            {user ? (
              plan === 'free' ? (
                <div className="plans-card__current">Your current plan</div>
              ) : null
            ) : (
              <button className="btn btn--ghost btn--full btn--lg" onClick={onSignUp}>
                Get started free <span className="btn__arrow">→</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Member ── */}
        <div className="plans-card plans-card--member">
          <div className="plans-card__badge">Most popular</div>
          <div className="plans-card__tier">Member</div>
          <div className="plans-card__price">
            <span className="plans-card__amount">S$9</span>
            <span className="plans-card__per">/ month</span>
          </div>
          <p className="plans-card__desc">
            The full SureFit experience — including AI try-on as it rolls out.
          </p>
          <ul className="plans-card__features">
            {MEMBER_FEATURES.map(f => (
              <li key={f} className={f.includes('coming soon') ? 'is-soon' : ''}>
                <Check /><span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="plans-card__cta">
            {plan === 'member' ? (
              <div className="plans-card__current plans-card__current--member">Active plan</div>
            ) : (
              <button
                className="btn btn--inverted btn--full btn--lg"
                onClick={user ? onUpgrade : onSignUp}
              >
                {user ? 'Upgrade to Member' : 'Get started'}
                <span className="btn__arrow">→</span>
              </button>
            )}
          </div>
        </div>

      </div>

      <div className="plans-trust">
        <div className="plans-trust__item">
          <span className="plans-trust__dot" />
          No credit card required
        </div>
        <div className="plans-trust__sep" />
        <div className="plans-trust__item">
          <span className="plans-trust__dot" />
          Cancel anytime
        </div>
        <div className="plans-trust__sep" />
        <div className="plans-trust__item">
          <span className="plans-trust__dot" />
          Instant access
        </div>
      </div>

      <div className="plans-note">
        <p>Manage your plan anytime from account settings.</p>
        {!user && (
          <p>Already have an account? <Link to="/" style={{ color: 'var(--ink)', borderBottom: '1px solid var(--hairline)' }}>Sign in</Link></p>
        )}
      </div>

    </div>
  )
}
