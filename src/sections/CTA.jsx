export function CTA({ onSignUp }) {
  return (
    <section className="cta">
      <div className="cta__inner">
        <div className="cta__kicker">FINAL FITTING</div>
        <h2 className="cta__title">
          <span>Stop guessing.</span>
          <span className="cta__title-italic">Start wearing.</span>
        </h2>
        <p className="cta__lede">
          Build your body twin in 90 seconds. First ten try-ons on the house.
        </p>
        <button
          className="btn btn--solid btn--lg"
          style={{ background: 'var(--accent)', color: 'var(--surface)' }}
          onClick={onSignUp}
        >
          Create your twin
          <span className="btn__arrow">→</span>
        </button>
        <div className="cta__fine">NO CARD · WIPE YOUR DATA ANYTIME</div>
      </div>
    </section>
  )
}
