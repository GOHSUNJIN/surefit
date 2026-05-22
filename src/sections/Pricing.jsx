export function Pricing({ onSignUp, onUpgrade, plan, user }) {
  const tiers = [
    {
      name: 'Free',
      price: 'S$0', cadence: 'forever',
      blurb: 'Start exploring the catalog. No commitment.',
      feats: ['10 try-ons / month', '1 body twin', 'Full catalog access', 'Standard fit score'],
      cta: 'Create free account',
      highlight: false,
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

  const biz = {
    feats: ['Bulk catalog ingestion', 'White-label widget', 'Returns analytics dashboard', 'Dedicated success lead'],
    href: 'https://calendly.com/gohsunjin/30min',
  }

  const CheckIco = () => (
    <svg className="pricing__check-ico" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )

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
      </div>

      {/* ── Business — full-width banner ── */}
      <div className="pricing__banner">
        <div className="pricing__banner-left">
          <div className="pricing__name">Business</div>
          <div className="pricing__banner-headline">Built for brands.</div>
          <div className="pricing__blurb" style={{ marginTop: 6 }}>Custom pricing for multi-label retailers and agencies.</div>
        </div>
        <ul className="pricing__banner-feats">
          {biz.feats.map(f => (
            <li key={f}><CheckIco /><span>{f}</span></li>
          ))}
        </ul>
        <a href={biz.href} target="_blank" rel="noopener noreferrer" className="btn btn--outline pricing__banner-cta">
          Book a call <span className="btn__arrow">→</span>
        </a>
      </div>
    </section>
  )
}
