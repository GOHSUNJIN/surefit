function StepVisual({ which }) {
  if (which === '01') {
    return (
      <svg viewBox="0 0 200 150" width="100%" height="100%">
        <rect x="0" y="0" width="200" height="150" fill="var(--surface-2)" />
        <g transform="translate(60 18)">
          <ellipse cx="40" cy="22" rx="14" ry="16" fill="var(--ink)" opacity="0.85" />
          <path d="M 22 42 Q 22 38 28 38 L 52 38 Q 58 38 58 42 L 62 116 L 18 116 Z" fill="var(--ink)" opacity="0.85" />
        </g>
        <g stroke="var(--ink-3)" strokeWidth="0.6" strokeDasharray="2 3" fill="none">
          <line x1="20" y1="20" x2="80" y2="20" />
          <line x1="20" y1="20" x2="20" y2="130" />
          <line x1="20" y1="130" x2="180" y2="130" />
          <line x1="180" y1="20" x2="180" y2="130" />
        </g>
        <text x="14" y="14" fontSize="7" fontFamily="ui-monospace, monospace" fill="var(--ink-3)" letterSpacing="0.1em">170CM</text>
        <text x="146" y="142" fontSize="7" fontFamily="ui-monospace, monospace" fill="var(--ink-3)" letterSpacing="0.1em">71CM</text>
      </svg>
    )
  }
  if (which === '02') {
    return (
      <svg viewBox="0 0 200 150" width="100%" height="100%">
        <rect x="0" y="0" width="200" height="150" fill="var(--surface-2)" />
        <g transform="translate(40 22)">
          <path d="M 60 8 Q 60 0 70 0 Q 80 0 80 8" fill="none" stroke="var(--ink)" strokeWidth="1.2" />
          <path d="M 30 16 L 110 16 L 100 100 L 40 100 Z" fill="var(--ink)" opacity="0.85" />
          <path d="M 50 16 Q 70 32 90 16" fill="var(--surface-2)" />
        </g>
        <g transform="translate(110 84)">
          <rect width="78" height="46" fill="var(--surface-3)" stroke="var(--ink)" strokeWidth="0.4" />
          <line x1="6" y1="10" x2="60" y2="10" stroke="var(--ink-3)" strokeWidth="0.5" />
          <line x1="6" y1="18" x2="50" y2="18" stroke="var(--ink-3)" strokeWidth="0.5" />
          <line x1="6" y1="26" x2="58" y2="26" stroke="var(--ink-3)" strokeWidth="0.5" />
          <rect x="6" y="34" width="20" height="8" fill="var(--accent)" />
        </g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 200 150" width="100%" height="100%">
      <rect x="0" y="0" width="200" height="150" fill="var(--surface-2)" />
      <g transform="translate(70 16)">
        <path d="M 30 0 L 30 116 M 30 0 L 0 30 L 0 86 L 30 116 L 60 116 L 60 86 L 60 30 Z"
              fill="var(--ink)" opacity="0.85" />
        <path d="M -4 -4 L -4 120 L 64 120 L 64 -4 Z" fill="none" stroke="var(--ink-3)" strokeWidth="0.6" strokeDasharray="2 3" />
      </g>
      <g transform="translate(20 96)" fontFamily="ui-monospace, monospace" fontSize="7" fill="var(--ink-3)" letterSpacing="0.1em">
        <text>FIT</text>
        <text y="14" fill="var(--ink)" fontSize="18" fontWeight="500" fontFamily="var(--display)" letterSpacing="-0.04em">94</text>
      </g>
      <g transform="translate(160 96)" fontFamily="ui-monospace, monospace" fontSize="7" fill="var(--ink-3)" textAnchor="end" letterSpacing="0.1em">
        <text>SIZE</text>
        <text y="14" fill="var(--ink)" fontSize="18" fontWeight="500" fontFamily="var(--display)" letterSpacing="-0.04em" textAnchor="end">M</text>
      </g>
    </svg>
  )
}

export function HowItWorks() {
  const steps = [
    { n: '01', t: 'Build your twin', d: 'Enter four measurements. We generate a private body model — yours alone, never shared with brands or third parties.' },
    { n: '02', t: 'Drop in any garment', d: 'Browse partner catalogs or paste a product link. SureFit reads the spec sheet and renders the drape in real time.' },
    { n: '03', t: 'Read the fit', d: 'Length, ease, stretch, shoulder slope. Get an objective fit score and the size most likely to land — before checkout.' },
  ]
  return (
    <section className="how" id="how">
      <div className="section__head">
        <div className="section__kicker"><span>HOW IT WORKS</span></div>
        <h2 className="section__title">
          <span>Three steps.</span>
          <span className="section__title-italic">No guesswork.</span>
        </h2>
      </div>
      <div className="how__steps">
        {steps.map(s => (
          <div className="how__step" key={s.n}>
            <div className="how__step-num">{s.n}</div>
            <div>
              <h3 className="how__step-title">{s.t}</h3>
              <p className="how__step-desc">{s.d}</p>
            </div>
            <div className="how__step-visual" aria-hidden="true">
              <StepVisual which={s.n} />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
