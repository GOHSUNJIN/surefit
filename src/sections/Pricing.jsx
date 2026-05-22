export function Pricing({ onSignUp, onUpgrade, plan, user }) {
  const CheckIco = () => (
    <svg className="pricing__check-ico" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )

  const consumerTiers = [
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
  ]

  const bizFeats = ['Bulk catalog ingestion', 'White-label widget', 'Returns analytics dashboard', 'Dedicated success lead']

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
        {/* ── Top row: Free + Member ── */}
        {consumerTiers.map(t => {
          const isCurrent = user && (
            (t.name === 'Free' && plan === 'free') ||
            (t.name === 'Member' && plan === 'member')
          )
          return (
            <div key={t.name} className={'pricing__card' + (t.highlight ? ' pricing__card--hi' : '')}>
              {t.highlight && <div className="pricing__flag">Most popular</div>}
              <div className="pricing__top">
                <div className="pricing__name">{t.name}</div>
                <div className="pricing__blurb">{t.blurb}</div>
              </div>
              <div className="pricing__price">
                <span className="pricing__price-num">{t.price}</span>
                <span className="pricing__price-cad">{t.cadence}</span>
              </div>
              <ul className="pricing__feats">
                {t.feats.map(f => (
                  <li key={f}><CheckIco /><span>{f}</span></li>
                ))}
              </ul>
              <button
                className={'btn ' + (t.highlight ? 'btn--solid' : 'btn--outline') + ' btn--full pricing__cta'}
                onClick={isCurrent ? undefined : (t.highlight ? onUpgrade : onSignUp)}
                disabled={isCurrent}
                style={isCurrent ? { opacity: 0.6, cursor: 'default' } : {}}
              >
                {isCurrent ? 'Current plan ✓' : t.cta}
                {!isCurrent && <span className="btn__arrow">→</span>}
              </button>
            </div>
          )
        })}

        {/* ── Bottom row: Business (full width) ── */}
        <div className="pricing__card pricing__card--biz">
          <div className="pricing__biz-left">
            <div className="pricing__name">Business</div>
            <div className="pricing__price">
              <span className="pricing__price-num pricing__price-custom">Talk to us.</span>
            </div>
            <div className="pricing__blurb">For brands and multi-label retailers.</div>
          </div>
          <ul className="pricing__feats pricing__biz-feats">
            {bizFeats.map(f => (
              <li key={f}><CheckIco /><span>{f}</span></li>
            ))}
          </ul>
          <a
            href="https://calendly.com/gohsunjin/30min"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--outline pricing__cta pricing__cta--biz"
          >
            Book a call <span className="btn__arrow">→</span>
          </a>
        </div>
      </div>
    </section>
  )
}
