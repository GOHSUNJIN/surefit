export function Pricing({ embedded = false, onSignUp, onUpgrade, plan, user, freeSignupsOpen = true }) {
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

  const chk = <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 8.5l3 3 7-7" /></svg>
  return (
    <section className={'rd-plans' + (embedded ? ' rd-plans--embedded' : '')} id="pricing">
      <div className="rd-plans__inner">
        {!embedded && (
          <div className="rd-plans__head">
            <span className="rd-kicker" style={{ justifyContent: 'center' }}>— Pricing</span>
            <h2 className="rd-plans__title">Three plans. <em>One fits.</em></h2>
            <p className="rd-plans__sub">Start on the house. Upgrade when fit becomes a habit, or bring your whole label aboard.</p>
          </div>
        )}
        <div className="rd-plans__grid">
          {tiers.map(t => {
            const isCurrent = user && ((t.name === 'Free' && plan === 'free') || (t.name === 'Member' && plan === 'member'))
            const signupsClosed = !freeSignupsOpen && !t.highlight && !t.biz
            const disabled = isCurrent || signupsClosed
            return (
              <div key={t.name} className={'rd-plan' + (t.highlight ? ' rd-plan--featured' : '') + (isCurrent ? ' rd-plan--current' : '')}>
                {t.highlight && !isCurrent && <span className="rd-plan__flag">Most popular</span>}
                <div className="rd-plan__name">{t.name}</div>
                <div className="rd-plan__for">{t.blurb}</div>
                <div className="rd-plan__price">
                  {t.biz
                    ? <span className="rd-plan__amount" style={{ fontSize: 34, fontStyle: 'italic' }}>Reach out.</span>
                    : <><span className="rd-plan__amount">{t.price}</span><span className="rd-plan__per">{t.cadence === 'forever' ? '/ forever' : t.cadence}</span></>}
                </div>
                <div className="rd-plan__rule" />
                <ul className="rd-plan__feats">
                  {t.feats.map(f => <li key={f} className="rd-plan__feat">{chk}{f}</li>)}
                </ul>
                {t.href ? (
                  <a href={t.href} target="_blank" rel="noopener noreferrer" className="rd-plan__cta rd-plan__cta--ghost">{t.cta}</a>
                ) : (
                  <button
                    className={'rd-plan__cta ' + (isCurrent ? 'rd-plan__cta--current' : t.highlight ? 'rd-plan__cta--solid' : 'rd-plan__cta--ghost')}
                    onClick={disabled ? undefined : (t.highlight ? onUpgrade : onSignUp)}
                    disabled={disabled}
                  >
                    {isCurrent ? 'Your current plan' : signupsClosed ? 'Registrations closed' : t.cta}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
