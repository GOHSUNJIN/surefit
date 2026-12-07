export function CTA({ onSignUp, freeSignupsOpen = true }) {
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  return (
    <div className="lcta">
      <div className="lcta__panel">
        <span className="lcta__dots" />
        <span className="lcta__kicker">Final fitting</span>
        <h2 className="lcta__title">Stop guessing.<br /><em>Start wearing.</em></h2>
        <p className="lcta__lede">Build your body twin in 90 seconds. First ten try-ons on the house.</p>
        <div className="lcta__row">
          <button className="lcta__btn" onClick={freeSignupsOpen ? onSignUp : undefined} disabled={!freeSignupsOpen}>
            {freeSignupsOpen ? 'Create your twin →' : 'Registrations closed'}
          </button>
          <button className="lcta__demo" onClick={() => scrollTo('tryon')}>Try the live demo</button>
        </div>
        <div className="lcta__assure"><span>No card needed</span><span className="d" /><span>Wipe your data anytime</span></div>
      </div>
    </div>
  )
}
