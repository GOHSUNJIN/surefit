import { useState, useMemo } from 'react'

const GARMENTS = [
  { id: 'g01', name: 'Wool Overcoat',  label: 'Outerwear · 02', price: 248, swatch: ['#2a2622', '#1f1c19'] },
  { id: 'g02', name: 'Cashmere Knit',  label: 'Knitwear · 14',  price: 168, swatch: ['#c8a576', '#3a342d'] },
  { id: 'g03', name: 'Slip Dress',     label: 'Dresses · 08',   price: 198, swatch: ['#7a1f24', '#5e171b'] },
  { id: 'g04', name: 'Linen Shirt',    label: 'Shirting · 21',  price: 128, swatch: ['#f0ead8', '#5b6a55'] },
  { id: 'g05', name: 'Denim Jacket',   label: 'Outerwear · 09', price: 188, swatch: ['#5a7493', '#1a1814'] },
  { id: 'g06', name: 'Tailored Suit',  label: 'Suiting · 03',   price: 428, swatch: ['#3d3128', '#251c15'] },
]

export default function TryOn({ onSignUp }) {
  const [garmentIdx, setGarmentIdx] = useState(0)
  const [size, setSize] = useState('M')
  const [showFit, setShowFit] = useState(true)
  const [angle, setAngle] = useState(0)

  const garment = GARMENTS[garmentIdx]
  const [slotHovered, setSlotHovered] = useState(false)

  const fitScore = useMemo(() => {
    const base = 88 + (garmentIdx * 3) % 10
    const sizeAdj = size === 'M' ? 0 : size === 'S' ? -3 : size === 'L' ? -2 : -6
    return Math.max(72, Math.min(99, base + sizeAdj))
  }, [garmentIdx, size])


  return (
    <div className="tryon">
      <div className="tryon__stage">
        <div
          className="tryon__stage-inner"
          style={{ transform: `perspective(1100px) rotateY(${angle * 8}deg)` }}
        >
          <div
            className="tryon__slot"
            style={{ background: 'var(--surface-2)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0 40px', textAlign: 'center', cursor: 'pointer' }}
            onMouseEnter={() => setSlotHovered(true)}
            onMouseLeave={() => setSlotHovered(false)}
          >
            <div style={{ width: 1, flexShrink: 0, height: 72, background: 'var(--hairline)', marginBottom: 32, transition: 'opacity 400ms', opacity: slotHovered ? 1 : 0.4 }} />

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: slotHovered ? 1 : 0, transform: slotHovered ? 'translateY(0)' : 'translateY(10px)', transition: 'opacity 350ms ease, transform 350ms ease' }}>
              <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true" style={{ marginBottom: 24, opacity: 0.3 }}>
                <circle cx="11" cy="11" r="10" fill="none" stroke="var(--ink)" strokeWidth="1.2" />
                <circle cx="11" cy="11" r="3" fill="var(--ink)" />
              </svg>

              <div style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 16 }}>
                Your fit preview
              </div>

              <div style={{ fontFamily: 'var(--display)', fontSize: 'clamp(28px, 2.6vw, 40px)', fontWeight: 200, color: 'var(--ink)', letterSpacing: '-0.04em', lineHeight: 1.1, marginBottom: 32 }}>
                See the fit<br /><em>before</em> you buy.
              </div>

              <button
                onClick={onSignUp}
                style={{
                  padding: '11px 28px', marginBottom: 16,
                  background: 'var(--ink)',
                  border: '1px solid var(--ink)',
                  color: 'var(--surface)',
                  fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase',
                  cursor: 'pointer', transition: 'opacity 180ms',
                }}
                onMouseEnter={e => e.currentTarget.style.opacity = '0.8'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
              >
                Create free account
              </button>

              <div style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.12em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>
                10 try-ons · no card needed
              </div>
            </div>

            <div style={{ width: 1, flexShrink: 0, height: 72, background: 'var(--hairline)', marginTop: 32, transition: 'opacity 400ms', opacity: slotHovered ? 1 : 0.4 }} />
          </div>

          {showFit && (
            <svg
              className="tryon__fitmap"
              viewBox="0 0 360 540"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M 90 70 Q 100 56 130 56 L 230 56 Q 260 56 270 70 L 290 460 L 70 460 Z"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.2"
                strokeDasharray="4 5"
                opacity="0.7"
              />
              <g fontFamily="var(--mono)" fontSize="9" fill="var(--accent)" opacity="0.8">
                <text x="40" y="100">SHOULDER</text>
                <text x="40" y="240">CHEST</text>
                <text x="40" y="380">HIP</text>
                <text x="298" y="100">+0.4"</text>
                <text x="298" y="240">+1.2"</text>
                <text x="298" y="380">EASE</text>
              </g>
            </svg>
          )}
        </div>

        <div className="tryon__chip tryon__chip--tl">
          <span className="tryon__dot" />
          <span>Live preview</span>
        </div>

        <div className="tryon__card">
          <div className="tryon__card-label">{garment.label}</div>
          <div className="tryon__card-name">{garment.name}</div>
          <div className="tryon__card-row">
            <span className="tryon__price">${garment.price}</span>
            <span className="tryon__fit">
              <span className="tryon__fit-num">{fitScore}</span>
              <span className="tryon__fit-lbl">fit score</span>
            </span>
          </div>
        </div>

        <div className="tryon__angle">
          <button onClick={() => setAngle(-1)} className={angle === -1 ? 'is-on' : ''} aria-label="Left view">◐</button>
          <button onClick={() => setAngle(0)}  className={angle === 0  ? 'is-on' : ''} aria-label="Front view">●</button>
          <button onClick={() => setAngle(1)}  className={angle === 1  ? 'is-on' : ''} aria-label="Right view">◑</button>
        </div>

      </div>

      {/* Mobile-only info row (garment name + fit score) */}
      <div className="tryon__m-info">
        <div>
          <span className="tryon__m-label">{garment.label}</span>
          <span className="tryon__m-name">{garment.name}</span>
        </div>
        <div className="tryon__m-fit">
          <span className="tryon__m-score">{fitScore}</span>
          <span className="tryon__m-score-lbl">fit score</span>
        </div>
      </div>

      <div className="tryon__rail">
        <div className="tryon__rail-row">
          <div className="tryon__rail-label">Garment · {GARMENTS.length} in scene</div>
          <div className="tryon__garments">
            {GARMENTS.map((g, i) => (
              <button
                key={g.id}
                onClick={() => setGarmentIdx(i)}
                className={'tryon__garment' + (i === garmentIdx ? ' is-on' : '')}
              >
                <span className="tryon__garment-swatch">
                  <span style={{ background: g.swatch[0] }} />
                  <span style={{ background: g.swatch[1] }} />
                </span>
                <span className="tryon__garment-meta">
                  <span className="tryon__garment-name">{g.name}</span>
                  <span className="tryon__garment-price">${g.price}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="tryon__rail-row tryon__rail-row--inline">
          <div>
            <div className="tryon__rail-label">Size</div>
            <div className="tryon__sizes">
              {['XS', 'S', 'M', 'L', 'XL'].map(s => (
                <button key={s} onClick={() => setSize(s)} className={'tryon__size' + (s === size ? ' is-on' : '')}>{s}</button>
              ))}
            </div>
          </div>
          <label className="tryon__toggle">
            <input type="checkbox" checked={showFit} onChange={e => setShowFit(e.target.checked)} />
            <span>Show fit map</span>
          </label>
        </div>

        <div className="tryon__rail-row">
          <div className="tryon__measure">
            <div className="tryon__measure-row">
              <span>Body twin</span>
              <span className="tryon__measure-v">5'7" · 28W · 36H</span>
            </div>
            <div className="tryon__measure-row">
              <span>Confidence</span>
              <span className="tryon__measure-v">
                <span className="tryon__bar"><span style={{ width: `${fitScore}%` }} /></span>
                {fitScore}%
              </span>
            </div>
            <div className="tryon__measure-row">
              <span>Recommended</span>
              <span className="tryon__measure-v tryon__measure-v--strong">size {size}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-only CTA block */}
      <div className="tryon__m-cta-block">
        <div className="tryon__m-cta-eyebrow">YOUR FIT PREVIEW</div>
        <div className="tryon__m-cta-heading">
          See the fit<br /><em>before</em> you buy.
        </div>
        <button className="tryon__m-cta" onClick={onSignUp}>
          Create free account <span>→</span>
        </button>
        <div className="tryon__m-cta-fine">10 try-ons · no card needed</div>
      </div>
    </div>
  )
}
