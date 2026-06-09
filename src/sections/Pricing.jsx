export function Pricing({ onSignUp, onUpgrade, plan, user, freeSignupsOpen = true }) {
  const CheckIco = ({ light }) => (
    <svg className="pricing__check-ico" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"
      style={light ? { color: 'rgba(255,255,255,0.75)' } : {}}>
      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )

  const tiers = [
    {
      name: 'Free',
      price: 'S$0', cadence: 'forever',
      blurb: 'Start exploring the catalog. No commitment.',
      feats: ['10 try-ons / month', '1 body twin', 'Full catalog access', 'Standard fit score'],
      cta: 'Create free account',
    },
    {
      name: 'Member',
      price: 'S$9', cadence: '/ month',
      blurb: 'For shoppers who take fit seriously.',
      feats: ['Unlimited try-ons', '3 body twins', 'Paste-any-link import', 'Detailed fit map + alterations', 'Early access to drops'],
      cta: 'Start 14-day trial',
      highlight: true,
    },
    {
      name: 'Business',
      blurb: 'For brands and multi-label retailers.',
      feats: ['Bulk catalog ingestion', 'White-label widget', 'Returns analytics dashboard', 'Dedicated success lead'],
      cta: 'Book a call',
      href: 'https://calendly.com/gohsunjin/30min',
      biz: true,
    },
  ]

  return (
    <section className="pricing" id="pricing">
      <div className="section__head">
        <div className="section__kicker">
          <span>PRICING</span>
        </div>
        <h2 className="section__title">
          <span>Three plans.</span>
          <span className="section__title-italic">One fits.</span>
        </h2>
      </div>

      <div className="pricing__grid">
        {tiers.map(t => {
          const isCurrent = user && (
            (t.name === 'Free' && plan === 'free') ||
            (t.name === 'Member' && plan === 'member')
          )
          const cls = 'pricing__card'
            + (t.highlight ? ' pricing__card--hi' : '')
            + (t.biz      ? ' pricing__card--biz' : '')

          return (
            <div key={t.name} className={cls}>
              {t.highlight && <div className="pricing__flag">Most popular</div>}

              <div className="pricing__top">
                <div className="pricing__name">{t.name}</div>
                <div className="pricing__blurb">{t.blurb}</div>
              </div>

              <div className="pricing__price">
                {t.biz ? (
                  <span className="pricing__price-num" style={{ fontStyle: 'italic' }}>Reach out.</span>
                ) : (
                  <>
                    <span className="pricing__price-num">{t.price}</span>
                    <span className="pricing__price-cad">{t.cadence}</span>
                  </>
                )}
              </div>

              <ul className="pricing__feats">
                {t.feats.map(f => (
                  <li key={f}>
                    <CheckIco light={t.highlight || t.biz} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              {t.href ? (
                <a href={t.href} target="_blank" rel="noopener noreferrer"
                  className="btn btn--outline btn--full pricing__cta pricing__cta--biz">
                  {t.cta} <span className="btn__arrow">→</span>
                </a>
              ) : (
                {(() => {
                  const signupsClosed = !freeSignupsOpen && !t.highlight
                  const disabled = isCurrent || signupsClosed
                  return (
                    <button
                      className={'btn ' + (t.highlight ? 'btn--solid' : 'btn--outline') + ' btn--full pricing__cta'}
                      onClick={disabled ? undefined : (t.highlight ? onUpgrade : onSignUp)}
                      disabled={disabled}
                      style={disabled ? { opacity: 0.5, cursor: 'default' } : {}}
                    >
                      {isCurrent ? 'Current plan ✓' : signupsClosed ? 'Registrations closed' : t.cta}
                      {!disabled && <span className="btn__arrow">→</span>}
                    </button>
                  )
                })()}
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
