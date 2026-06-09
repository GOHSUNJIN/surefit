import TryOn from '../components/TryOn.jsx'

export function Hero({ onSignUp, freeSignupsOpen = true }) {
  return (
    <section className="hero" id="top">
      <div className="hero__topbar">
        <span>SS / 26</span>
        <span className="hero__topbar-dot" />
        <span>VIRTUAL TRY-ON</span>
        <span className="hero__topbar-dot" />
        <span>SINGAPORE</span>
        <span className="hero__topbar-dot" />
        <span>120+ LABELS</span>
      </div>

      <div className="hero__stage">
        <div className="hero__stage-body">
          <div className="hero__eyebrow">NEW · REAL-TIME FIT AI</div>
          <h1 className="hero__title">
            Wear it<br />
            <em>before</em><br />
            you buy it.
          </h1>
          <p className="hero__lede">
            Build a body twin from four measurements.
            See any garment draped on you — in seconds.
          </p>
          <div className="hero__cta">
            <button className="btn btn--solid btn--lg" onClick={freeSignupsOpen ? onSignUp : undefined} disabled={!freeSignupsOpen} style={!freeSignupsOpen ? { opacity: 0.5, cursor: 'default' } : {}}>
              {freeSignupsOpen ? 'Try it free' : 'Registrations closed'}
              {freeSignupsOpen && <span className="btn__arrow">→</span>}
            </button>
            <a href="#how" className="btn btn--link btn--lg">How it works</a>
          </div>
        </div>

        <div className="hero__stage-index">
          <div className="hero__index-stat">
            <div className="hero__index-num">2.4M</div>
            <div className="hero__index-lbl">Try-ons rendered</div>
          </div>
          <div className="hero__index-stat">
            <div className="hero__index-num">−38%</div>
            <div className="hero__index-lbl">Avg. return rate</div>
          </div>
          <div className="hero__index-stat">
            <div className="hero__index-num">92%</div>
            <div className="hero__index-lbl">Size prediction accuracy</div>
          </div>
          <div className="hero__index-stat">
            <div className="hero__index-num">4.9</div>
            <div className="hero__index-lbl">App Store rating</div>
          </div>
        </div>
      </div>

      <div className="hero__demo">
        <div className="hero__demo-head">
          <span className="hero__demo-tag">DEMO</span>
          <span>Your body twin · any garment · real-time fit</span>
        </div>
        <div className="hero__widget">
          <TryOn onSignUp={onSignUp} />
        </div>
      </div>

      <div className="hero__marquee" aria-hidden="true">
        <div className="hero__marquee-track">
          {Array.from({ length: 2 }).map((_, k) => (
            <div className="hero__marquee-group" key={k}>
              <span>Maison Aera</span><span>·</span>
              <span>Holt &amp; Vale</span><span>·</span>
              <span>Studio Noir</span><span>·</span>
              <span>Petra Wool</span><span>·</span>
              <span>North Atelier</span><span>·</span>
              <span>Linen Society</span><span>·</span>
              <span>Hara Knitwear</span><span>·</span>
              <span>Field &amp; Form</span><span>·</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
