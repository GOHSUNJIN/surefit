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
          <div className="tryon__slot" style={{ position: 'relative' }}>
            <svg viewBox="0 0 200 360" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" style={{ display: 'block' }}>
              <rect width="200" height="360" fill="var(--surface-2)" />
              <ellipse cx="100" cy="60" rx="28" ry="32" fill="var(--ink)" opacity="0.15" />
              <path d="M 60 100 Q 60 92 68 90 L 132 90 Q 140 92 140 100 L 148 300 L 52 300 Z" fill="var(--ink)" opacity="0.12" />
              <path d="M 68 90 L 52 140 L 30 130" stroke="var(--ink)" strokeWidth="1.5" fill="none" opacity="0.12" />
              <path d="M 132 90 L 148 140 L 170 130" stroke="var(--ink)" strokeWidth="1.5" fill="none" opacity="0.12" />
              <path d="M 76 300 L 68 360 L 92 360" stroke="var(--ink)" strokeWidth="1.5" fill="none" opacity="0.12" />
              <path d="M 124 300 L 132 360 L 108 360" stroke="var(--ink)" strokeWidth="1.5" fill="none" opacity="0.12" />
            </svg>
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: 12,
              background: 'linear-gradient(to top, color-mix(in srgb, var(--surface) 80%, transparent), transparent 60%)',
              padding: '0 24px 32px',
            }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-3)', textAlign: 'center' }}>
                See this on you
              </div>
              <button
                className="btn btn--solid"
                onClick={onSignUp}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Create free account
                <span className="btn__arrow">→</span>
              </button>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
                10 try-ons free · no card needed
              </div>
            </div>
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
    </div>
  )
}
