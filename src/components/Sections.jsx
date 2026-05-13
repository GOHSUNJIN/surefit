import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import TryOn from './TryOn.jsx'

function Brand({ small }) {
  return (
    <span className={small ? 'footer__brand-mark' : 'nav__brand'} style={{ display: 'inline-flex' }}>
      <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
        <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="11" cy="11" r="3" fill="currentColor" />
      </svg>
      <span>SureFit</span>
      <span className={small ? 'footer__brand-han' : 'nav__brand-han'}>슈어핏</span>
    </span>
  )
}

export function Nav({ onSignIn, onSignUp, user, onSignOut, onEditTwin, plan, displayName, cartCount = 0, onCartOpen }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const close = (e) => {
      if (!e.target.closest('.nav__user')) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  return (
    <nav className={'nav' + (scrolled ? ' is-scrolled' : '')}>
      <a href="#top" className="nav__brand">
        <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
          <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="11" cy="11" r="3" fill="currentColor" />
        </svg>
        <span>SureFit</span>
      </a>
      {user ? (
        <div className="nav__links">
          <Link to="/catalog">Catalog</Link>
          <a href="#saved">Saved</a>
          <a href="#history">History</a>
          <button
            onClick={onCartOpen}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 'inherit', color: 'inherit', fontFamily: 'inherit', background: 'none', border: 'none', cursor: 'pointer', padding: 0, position: 'relative' }}
          >
            Cart
            {cartCount > 0 && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                minWidth: 18, height: 18, padding: '0 5px',
                background: 'var(--accent)', color: 'var(--surface)',
                fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.04em',
                borderRadius: 0,
              }}>{cartCount}</span>
            )}
          </button>
        </div>
      ) : (
        <div className="nav__links">
          <a href="#how">How it works</a>
          <a href="#catalog">Catalog</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </div>
      )}
      <div className="nav__auth">
        {user ? (
          <div className="nav__user" style={{ position: 'relative' }}>
            <button
              onClick={() => setMenuOpen(v => !v)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '6px 12px 6px 6px',
                border: '1px solid var(--hairline)',
                background: menuOpen ? 'var(--surface-2)' : 'var(--surface)',
                cursor: 'pointer',
                transition: 'background 160ms',
              }}
            >
              <span style={{
                width: 34, height: 34,
                borderRadius: '50%',
                background: 'var(--ink)',
                color: 'var(--surface)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 15, fontWeight: 600, flexShrink: 0,
              }}>
                {displayName?.[0]?.toUpperCase()}
              </span>
              <span style={{ fontSize: 17, fontWeight: 500 }}>{displayName}</span>
              <span style={{
                fontSize: 10, fontFamily: 'var(--mono)', letterSpacing: '0.1em',
                textTransform: 'uppercase', padding: '2px 7px',
                background: plan === 'member' ? 'var(--accent)' : 'var(--surface-2)',
                color: plan === 'member' ? 'var(--surface)' : 'var(--ink-3)',
              }}>{plan === 'member' ? 'Member' : 'Free'}</span>
              <span style={{ fontSize: 11, opacity: 0.4 }}>▾</span>
            </button>
            {menuOpen && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                background: 'var(--surface)',
                border: '1px solid var(--hairline)',
                boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                minWidth: 220,
                zIndex: 100,
              }}>
                <div style={{
                  padding: '14px 18px 12px',
                  fontFamily: 'var(--mono)', fontSize: 14,
                  color: 'var(--ink-3)', borderBottom: '1px solid var(--hairline)',
                }}>
                  {user.email}
                </div>
                <button
                  onClick={() => { setMenuOpen(false); onEditTwin?.() }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    width: '100%', textAlign: 'left',
                    padding: '16px 18px', fontSize: 15,
                    borderBottom: '1px solid var(--hairline)',
                    color: 'var(--ink)',
                    transition: 'background 120ms',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <span style={{ fontSize: 20 }}>⟳</span>
                  <div>
                    <div style={{ fontWeight: 500 }}>Edit body twin</div>
                    <div style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 2 }}>Update your measurements</div>
                  </div>
                </button>
                <button
                  onClick={() => { setMenuOpen(false); onSignOut() }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    width: '100%', textAlign: 'left',
                    padding: '16px 18px', fontSize: 15,
                    color: 'var(--ink-2)',
                    transition: 'background 120ms',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <span style={{ fontSize: 20 }}>→</span>
                  <div>
                    <div>Sign out</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <button className="btn btn--ghost" onClick={onSignIn}>Sign in</button>
            <button className="btn btn--solid" onClick={onSignUp}>
              Get started
              <span className="btn__arrow">→</span>
            </button>
          </>
        )}
      </div>
    </nav>
  )
}

export function Hero({ onSignUp }) {
  return (
    <section className="hero" id="top">
      <div className="hero__top-meta">
        <span>SS / 26</span>
        <span className="hero__top-meta-dot" />
        <span>VIRTUAL TRY-ON</span>
      </div>

      <div className="hero__inner">
        <div className="hero__copy">
          <div className="hero__eyebrow">
            <span>NEW · REAL-TIME FIT AI</span>
          </div>
          <h1 className="hero__title">
            <span>See the fit</span>
            <span className="hero__title-italic">before</span>
            <span>you buy it.</span>
          </h1>
          <p className="hero__lede">
            SureFit puts any garment on a model that matches your body — in seconds.
            Returns drop. Confidence climbs. Closet, sorted.
          </p>
          <div className="hero__cta">
            <button className="btn btn--solid btn--lg" onClick={onSignUp}>
              Try it free
              <span className="btn__arrow">→</span>
            </button>
            <a href="#how" className="btn btn--link btn--lg">
              How it works
            </a>
          </div>
          <div className="hero__metrics">
            <div>
              <div className="hero__metric-num">2.4M</div>
              <div className="hero__metric-lbl">Try-ons rendered</div>
            </div>
            <div>
              <div className="hero__metric-num">−38%</div>
              <div className="hero__metric-lbl">Avg. return rate</div>
            </div>
            <div>
              <div className="hero__metric-num">120+</div>
              <div className="hero__metric-lbl">Partner labels</div>
            </div>
          </div>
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

export function HowItWorks() {
  const steps = [
    { n: '01', t: 'Build your twin', d: 'Snap two photos or enter four measurements. We generate a private body model — yours, never shared.' },
    { n: '02', t: 'Drop in any garment', d: 'Browse partner catalogs or paste a product link. SureFit reads the spec sheet and renders the drape in real time.' },
    { n: '03', t: 'Read the fit', d: 'Length, ease, stretch, shoulder slope. Get an objective fit score and the size most likely to land — before checkout.' },
  ]
  return (
    <section className="how" id="how">
      <div className="section__head">
        <div className="section__kicker">
          <span>HOW IT WORKS</span>
        </div>
        <h2 className="section__title">
          <span>Three steps.</span>
          <span className="section__title-italic">No guesswork.</span>
        </h2>
      </div>
      <div className="how__grid">
        {steps.map(s => (
          <div className="how__card" key={s.n}>
            <div className="how__num">{s.n}</div>
            <div className="how__visual" aria-hidden="true">
              <StepVisual which={s.n} />
            </div>
            <h3 className="how__title">{s.t}</h3>
            <p className="how__desc">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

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

function GarmentSilhouette({ type }) {
  const f = 'rgba(255,255,255,0.15)'
  const s = 'rgba(255,255,255,0.5)'
  const sw = 1.2
  const d = { fill: 'none', stroke: 'rgba(255,255,255,0.3)', strokeWidth: '0.8' }
  const svgProps = {
    viewBox: '0 0 200 250', width: '100%', height: '100%',
    preserveAspectRatio: 'xMidYMax meet',
    style: { position: 'absolute', inset: 0 },
    'aria-hidden': 'true',
  }
  if (type === 'Outerwear') return (
    <svg {...svgProps}>
      <path d="M55 50 Q100 32 145 50 L158 230 L42 230 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M55 50 L20 145 L40 148 L58 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M145 50 L180 145 L160 148 L142 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 60 L62 105 L100 88 Z" {...d}/>
      <path d="M100 60 L138 105 L100 88 Z" {...d}/>
      <line x1="100" y1="92" x2="100" y2="215" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" strokeDasharray="3 5"/>
      {[118,148,178].map(y=><circle key={y} cx="100" cy={y} r="2" fill="rgba(255,255,255,0.4)"/>)}
    </svg>
  )
  if (type === 'Knitwear') return (
    <svg {...svgProps}>
      <path d="M42 65 Q100 42 158 65 L164 215 L36 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M42 65 L12 158 L34 162 L44 82 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M158 65 L188 158 L166 162 L156 82 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M72 55 Q100 38 128 55 Q100 50 72 55 Z" fill="rgba(0,0,0,0.25)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.8"/>
      {[204,211,218].map(y=><line key={y} x1="38" y1={y} x2="162" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8"/>)}
    </svg>
  )
  if (type === 'Dresses') return (
    <svg {...svgProps}>
      <rect x="72" y="18" width="14" height="52" rx="3" fill={f} stroke={s} strokeWidth={sw}/>
      <rect x="114" y="18" width="14" height="52" rx="3" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M58 70 L142 70 L146 118 L54 118 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M54 118 L22 238 L178 238 L146 118 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <line x1="54" y1="118" x2="146" y2="118" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7"/>
    </svg>
  )
  if (type === 'Shirting') return (
    <svg {...svgProps}>
      <path d="M48 55 Q100 38 152 55 L156 215 L44 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M48 55 L16 148 L36 152 L50 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M152 55 L184 148 L164 152 L150 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 48 L64 82 L100 68 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <path d="M100 48 L136 82 L100 68 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      {[82,108,134,160,186].map(y=><circle key={y} cx="100" cy={y} r="2.2" fill="rgba(255,255,255,0.4)"/>)}
      <rect x="56" y="84" width="22" height="18" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6"/>
    </svg>
  )
  if (type === 'Denim') return (
    <svg {...svgProps}>
      <rect x="32" y="28" width="136" height="26" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M32 54 L28 238 L94 238 L100 54 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M168 54 L172 238 L106 238 L100 54 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M38 62 L62 82 L86 62" {...d}/>
      <path d="M162 62 L138 82 L114 62" {...d}/>
      <line x1="100" y1="54" x2="100" y2="135" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" strokeDasharray="3 4"/>
      <circle cx="100" cy="43" r="2.5" fill="rgba(255,255,255,0.4)"/>
    </svg>
  )
  if (type === 'Suiting') return (
    <svg {...svgProps}>
      <path d="M44 48 Q100 30 156 48 L160 215 L40 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M44 48 L10 50 L8 190 L38 194 L46 68 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M156 48 L190 50 L192 190 L162 194 L154 68 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 58 L50 115 L100 92 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <path d="M100 58 L150 115 L100 92 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <circle cx="100" cy="128" r="4" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9"/>
      <rect x="108" y="74" width="24" height="16" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6"/>
      <path d="M110 74 L120 67 L130 74" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6"/>
    </svg>
  )
  return null
}

export function Catalog() {
  const cats = [
    { n: '01', name: 'Outerwear', count: 312, tone: '#2a2622', han: '아우터' },
    { n: '02', name: 'Knitwear',  count: 248, tone: '#a98c5e', han: '니트'  },
    { n: '03', name: 'Dresses',   count: 196, tone: '#7a1f24', han: '드레스' },
    { n: '04', name: 'Shirting',  count: 274, tone: '#9c8f6f', han: '셔츠'  },
    { n: '05', name: 'Denim',     count: 182, tone: '#5a7493', han: '데님'  },
    { n: '06', name: 'Suiting',   count: 141, tone: '#3d3128', han: '수트'  },
  ]
  return (
    <section className="cat" id="catalog">
      <div className="section__head section__head--split">
        <div>
          <div className="section__kicker">
            <span>CATALOG</span>
          </div>
          <h2 className="section__title">
            <span>Twelve hundred pieces.</span>
            <span className="section__title-italic">All on you.</span>
          </h2>
        </div>
        <p className="section__sub">
          Curated from independent labels and major houses. New drops every Thursday.
        </p>
      </div>
      <div className="cat__grid">
        {cats.map(c => (
          <a className="cat__card" key={c.n} href="#" style={{ '--cat-tone': c.tone }}>
            <div className="cat__num">{c.n}</div>
            <div className="cat__visual">
              <div className="cat__visual-inner" />
              <GarmentSilhouette type={c.name} />
              <span className="cat__han">{c.han}</span>
              <span className="cat__placeholder">model · {c.name.toLowerCase()}</span>
            </div>
            <div className="cat__meta">
              <span className="cat__name">{c.name}</span>
              <span className="cat__count">{c.count} styles →</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}

export function Quote() {
  return (
    <section className="quote">
      <div className="quote__inner">
        <div className="quote__mark">"</div>
        <blockquote className="quote__text">
          The first try-on tool that didn't lie to me. I sized down once, and the
          coat arrived cut exactly the way the preview said it would.
        </blockquote>
        <div className="quote__by">
          <div className="quote__avatar" />
          <div>
            <div className="quote__name">Iris Mehta</div>
            <div className="quote__role">EDITOR · FOLIO QUARTERLY · MEMBER '24</div>
          </div>
        </div>
      </div>
      <div className="quote__stats">
        <div className="quote__stat">
          <div className="quote__stat-num">94<span>%</span></div>
          <div className="quote__stat-lbl">Would not buy without it</div>
        </div>
        <div className="quote__stat">
          <div className="quote__stat-num">4.9<span>/5</span></div>
          <div className="quote__stat-lbl">App Store · 18,400 reviews</div>
        </div>
        <div className="quote__stat">
          <div className="quote__stat-num">12s</div>
          <div className="quote__stat-lbl">Average render time</div>
        </div>
      </div>
    </section>
  )
}

export function Pricing({ onSignUp, onUpgrade, plan, user }) {
  const tiers = [
    {
      name: 'Free',
      price: '$0', cadence: 'forever',
      blurb: 'For the curious closet.',
      feats: ['10 try-ons / month', '1 body twin', 'Public catalog access', 'Standard fit score'],
      cta: 'Create free account',
      highlight: false,
    },
    {
      name: 'Member',
      price: '$9', cadence: '/ month',
      blurb: 'For the serial swiper.',
      feats: ['Unlimited try-ons', '3 body twins', 'Paste-any-link import', 'Detailed fit map + alterations', 'Early access to drops'],
      cta: 'Start 14-day trial',
      highlight: true,
    },
    {
      name: 'Studio',
      price: 'Talk', cadence: 'to us',
      blurb: 'For brands and stylists.',
      feats: ['Bulk catalog ingestion', 'White-label widget', 'Returns analytics', 'Dedicated success lead'],
      cta: 'Book a call',
      highlight: false,
      href: 'https://calendly.com/gohsunjin/30min',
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
          <span className="section__title-italic">Pick yours.</span>
        </h2>
      </div>
      <div className="pricing__grid">
        {tiers.map(t => (
          <div key={t.name} className={'pricing__card' + (t.highlight ? ' pricing__card--hi' : '')}>
            {t.highlight && <div className="pricing__flag">Most picked</div>}
            <div className="pricing__name">{t.name}</div>
            <div className="pricing__price">
              <span className="pricing__price-num">{t.price}</span>
              <span className="pricing__price-cad">{t.cadence}</span>
            </div>
            <div className="pricing__blurb">{t.blurb}</div>
            <ul className="pricing__feats">
              {t.feats.map(f => (
                <li key={f}>
                  <span className="pricing__check">✓</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            {(() => {
              const isCurrent = user && (
                (t.name === 'Free' && plan === 'free') ||
                (t.name === 'Member' && plan === 'member')
              )
              if (t.href) return (
                <a
                  href={t.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={'btn btn--outline btn--full'}
                >
                  {t.cta}
                  <span className="btn__arrow">→</span>
                </a>
              )
              return (
                <button
                  className={'btn ' + (t.highlight ? 'btn--solid' : 'btn--outline') + ' btn--full'}
                  onClick={isCurrent ? undefined : (t.highlight ? onUpgrade : onSignUp)}
                  disabled={isCurrent}
                  style={isCurrent ? { opacity: 0.6, cursor: 'default' } : {}}
                >
                  {isCurrent ? 'Current plan ✓' : t.cta}
                  {!isCurrent && <span className="btn__arrow">→</span>}
                </button>
              )
            })()}
          </div>
        ))}
      </div>
    </section>
  )
}

export function FAQ() {
  const items = [
    { q: 'Do my photos leave my device?', a: "No. Your body twin is built locally and stored encrypted under your account. We never share photos with brands, and you can wipe your twin at any time from settings." },
    { q: 'How accurate is the fit score?', a: "Across our 50,000-garment dataset, SureFit predicts the size you'll keep with 92% accuracy. We benchmark against actual return data from partner labels and recalibrate weekly." },
    { q: 'Which retailers are supported?', a: "120+ partner labels render natively, and any product page with structured size data can be imported via paste-link. Members get a Chrome extension that detects supported pages automatically." },
    { q: 'What about non-binary and plus sizes?', a: "Body twins are built from your measurements, not assumptions. We support sizes XS–6X across every category, and the fit map adapts garment ease accordingly." },
    { q: 'Can I cancel anytime?', a: "Yes — Member is monthly, no contract. Studio plans are quarterly with a 30-day exit clause." },
  ]
  const [open, setOpen] = useState(0)
  return (
    <section className="faq" id="faq">
      <div className="section__head">
        <div className="section__kicker">
          <span>FAQ</span>
        </div>
        <h2 className="section__title">
          <span>Asked &amp;</span>
          <span className="section__title-italic">answered.</span>
        </h2>
      </div>
      <div className="faq__list">
        {items.map((it, i) => (
          <div className={'faq__item' + (open === i ? ' is-open' : '')} key={i}>
            <button className="faq__q" onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="faq__q-num">Q.{String(i + 1).padStart(2, '0')}</span>
              <span className="faq__q-text">{it.q}</span>
              <span className="faq__q-icon" aria-hidden="true">{open === i ? '−' : '+'}</span>
            </button>
            <div className="faq__a">
              <p>{it.a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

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
        <button className="btn btn--solid btn--lg" onClick={onSignUp}>
          Create your twin
          <span className="btn__arrow">→</span>
        </button>
        <div className="cta__fine">NO CARD · WIPE YOUR DATA ANYTIME</div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <div className="footer__brand-mark">
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="11" cy="11" r="3" fill="currentColor" />
            </svg>
            <span>SureFit</span>
          </div>
          <p>Fit-aware shopping for the next decade of online fashion.</p>
          <div className="footer__locale">
            EN · USD · NEW YORK
          </div>
        </div>
        <div className="footer__cols">
          <div>
            <div className="footer__col-h">PRODUCT</div>
            <a href="#">Try-on widget</a>
            <a href="#">Body twin</a>
            <a href="#">Fit score</a>
            <a href="#">Browser extension</a>
          </div>
          <div>
            <div className="footer__col-h">COMPANY</div>
            <a href="#">About</a>
            <a href="#">Press</a>
            <a href="#">Careers</a>
            <a href="#">Studio (for brands)</a>
          </div>
          <div>
            <div className="footer__col-h">RESOURCES</div>
            <a href="#">Help center</a>
            <a href="#">Sizing guide</a>
            <a href="#">Privacy &amp; data</a>
            <a href="#">Terms</a>
          </div>
        </div>
      </div>
      <div className="footer__bottom">
        <span>© SUREFIT LABS, INC.</span>
        <span className="footer__bottom-mark">— MADE WITH CARE</span>
      </div>
    </footer>
  )
}

const CM_TO_IN = 0.393701

function formatHeight(cm) {
  const totalInches = cm * CM_TO_IN
  const ft = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches % 12)
  return `${ft}'${inches}"`
}

export function Dashboard({ user, plan, onUpgrade, onEditTwin, bodyTwin, onOpenAccount, displayName }) {
  return (
    <section style={{ padding: '140px 48px 80px', maxWidth: 1480, margin: '0 auto' }}>

      {/* Welcome row */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 64, flexWrap: 'wrap', gap: 24 }}>
        <div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 13, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 12 }}>
            — Welcome back
          </div>
          <h1 style={{ fontFamily: 'var(--display)', fontWeight: 200, fontSize: 'clamp(48px, 6vw, 96px)', letterSpacing: '-0.04em', lineHeight: 1, margin: 0 }}>
            {displayName}<span style={{ fontWeight: 500 }}>.</span>
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button
            onClick={onOpenAccount}
            style={{
              padding: '12px 20px',
              border: '1px solid var(--hairline)',
              fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase',
              color: 'var(--ink-2)', background: 'transparent', cursor: 'pointer', transition: 'background 160ms',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            Account settings
          </button>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 16,
            padding: '16px 24px',
            border: '1px solid var(--hairline)',
            background: 'var(--surface-2)',
          }}>
            <div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)' }}>Current plan</div>
              <div style={{ fontSize: 20, fontWeight: 500, marginTop: 4, textTransform: 'capitalize' }}>{plan}</div>
            </div>
            {plan === 'free' && (
              <button className="btn btn--solid" onClick={onUpgrade}>
                Upgrade →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 2, marginBottom: 2 }}>
        <div style={{ background: 'var(--ink)', color: 'var(--surface)', padding: '36px 32px' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', opacity: 0.5, marginBottom: 16 }}>Try-on</div>
          <div style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 200, letterSpacing: '-0.02em', marginBottom: 24, lineHeight: 1.2 }}>
            Drop a garment.<br />See the fit.
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
            {plan === 'free' ? '10 try-ons / month' : 'Unlimited'}
          </div>
        </div>

        <div
          onClick={onEditTwin}
          style={{ background: 'var(--surface-2)', padding: '36px 32px', cursor: 'pointer', transition: 'background 160ms' }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--line)'}
          onMouseLeave={e => e.currentTarget.style.background = 'var(--surface-2)'}
        >
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 16 }}>Body twin</div>
          {bodyTwin ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 24px', marginBottom: 24 }}>
              {[
                { label: 'Height', value: formatHeight(bodyTwin.height_cm) },
                { label: 'Chest', value: `${Math.round(bodyTwin.chest_cm * CM_TO_IN)}"` },
                { label: 'Waist', value: `${Math.round(bodyTwin.waist_cm * CM_TO_IN)}"` },
                { label: 'Hip', value: `${Math.round(bodyTwin.hip_cm * CM_TO_IN)}"` },
              ].map(m => (
                <div key={m.label}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 4 }}>{m.label}</div>
                  <div style={{ fontFamily: 'var(--display)', fontSize: 22, fontWeight: 200, letterSpacing: '-0.02em' }}>{m.value}</div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 200, letterSpacing: '-0.02em', marginBottom: 24, lineHeight: 1.2 }}>
              Your measurements.<br />Always ready.
            </div>
          )}
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--accent)', letterSpacing: '0.08em' }}>
            {bodyTwin ? 'Edit twin →' : 'Set up twin →'}
          </div>
        </div>

        <div style={{ background: 'var(--surface-2)', padding: '36px 32px' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 16 }}>Fit score</div>
          <div style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 200, letterSpacing: '-0.02em', marginBottom: 24, lineHeight: 1.2 }}>
            Know before<br />you buy.
          </div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>92% accuracy</div>
        </div>
      </div>

      {/* Try-on history */}
      <div id="history" style={{ marginTop: 2, background: 'var(--surface-2)', padding: '36px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 28 }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)' }}>Try-on history</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>0 this month</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{ aspectRatio: '4/5', background: 'var(--surface-3)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg viewBox="0 0 60 75" width="50%" opacity="0.15" aria-hidden="true">
                <path d="M15 14 Q30 8 45 14 L48 68 L12 68 Z" fill="var(--ink)"/>
                <path d="M15 14 L4 42 L12 43 L16 22 Z" fill="var(--ink)"/>
                <path d="M45 14 L56 42 L48 43 L44 22 Z" fill="var(--ink)"/>
              </svg>
            </div>
          ))}
          <div style={{ aspectRatio: '4/5', border: '1px dashed var(--line)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', textAlign: 'center', lineHeight: 1.6 }}>Try your first garment</div>
          </div>
        </div>
      </div>

      {/* Saved items */}
      <div id="saved" style={{ marginTop: 2, marginBottom: 80, background: 'var(--surface-2)', padding: '36px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 28 }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)' }}>Saved items</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>0 saved</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ aspectRatio: '4/5', background: 'var(--surface-3)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg viewBox="0 0 60 75" width="50%" opacity="0.15" aria-hidden="true">
                <path d="M15 14 Q30 8 45 14 L48 68 L12 68 Z" fill="var(--ink)"/>
                <path d="M15 14 L4 42 L12 43 L16 22 Z" fill="var(--ink)"/>
                <path d="M45 14 L56 42 L48 43 L44 22 Z" fill="var(--ink)"/>
              </svg>
            </div>
          ))}
          <div style={{ aspectRatio: '4/5', border: '1px dashed var(--line)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)', textAlign: 'center', lineHeight: 1.6 }}>Browse the catalog</div>
          </div>
        </div>
      </div>

    </section>
  )
}
