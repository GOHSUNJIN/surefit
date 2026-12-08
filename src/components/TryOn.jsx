import { useState, useMemo } from 'react'
import { fitScore } from '../lib/fitScore.js'

const GARMENTS = [
  { id: 'g01', name: 'Wool Overcoat',  cat: 'OUTERWEAR', price: 248, type: 'coat',
    colors: [{ hex: '#2a2622', name: 'Onyx' }, { hex: '#c4b49a', name: 'Stone' }, { hex: '#4a3428', name: 'Cognac' }] },
  { id: 'g02', name: 'Cashmere Knit',  cat: 'KNITWEAR',  price: 168, type: 'top',
    colors: [{ hex: '#c8a576', name: 'Camel' }, { hex: '#3a342d', name: 'Espresso' }, { hex: '#e8ddd0', name: 'Cream' }] },
  { id: 'g03', name: 'Slip Dress',     cat: 'DRESSES',   price: 198, type: 'dress',
    colors: [{ hex: '#7a1f24', name: 'Bordeaux' }, { hex: '#e0d8c8', name: 'Ivory' }, { hex: '#1a1410', name: 'Noir' }] },
  { id: 'g04', name: 'Linen Shirt',    cat: 'SHIRTING',  price: 128, type: 'top',
    colors: [{ hex: '#ede6d4', name: 'Natural' }, { hex: '#5b6a55', name: 'Sage' }, { hex: '#d4c0a0', name: 'Sand' }] },
  { id: 'g05', name: 'Denim Jacket',   cat: 'OUTERWEAR', price: 188, type: 'jacket',
    colors: [{ hex: '#3a5470', name: 'Mid wash' }, { hex: '#1a2430', name: 'Dark wash' }, { hex: '#7a8a9a', name: 'Light wash' }] },
  { id: 'g06', name: 'Tailored Suit',  cat: 'SUITING',   price: 428, type: 'suit',
    colors: [{ hex: '#2c2420', name: 'Charcoal' }, { hex: '#5a4a3a', name: 'Taupe' }, { hex: '#3c4434', name: 'Forest' }] },
]

const SIZES = ['XS', 'S', 'M', 'L', 'XL']

const FIT_SCORES = {
  g01: { XS: 74, S: 84, M: 94, L: 88, XL: 80 },
  g02: { XS: 78, S: 88, M: 92, L: 84, XL: 76 },
  g03: { XS: 80, S: 93, M: 87, L: 78, XL: 69 },
  g04: { XS: 72, S: 83, M: 91, L: 88, XL: 81 },
  g05: { XS: 76, S: 85, M: 90, L: 88, XL: 82 },
  g06: { XS: 73, S: 83, M: 93, L: 87, XL: 79 },
}

const REC_SIZE = { g01: 'M', g02: 'M', g03: 'S', g04: 'M', g05: 'M', g06: 'M' }

const EASE = {
  g01: { XS:{c:'−1.2"',w:'−1.6"',h:'ease'  }, S:{c:'+0.4"',w:'+0.6"',h:'ease'  }, M:{c:'+1.4"',w:'+1.8"',h:'ease'  }, L:{c:'+2.2"',w:'+2.6"',h:'ease'  }, XL:{c:'+3.0"',w:'+3.4"',h:'ease'  } },
  g02: { XS:{c:'−0.8"',w:'−1.0"',h:'—'    }, S:{c:'+0.3"',w:'+0.5"',h:'—'    }, M:{c:'+0.9"',w:'+1.1"',h:'—'    }, L:{c:'+1.6"',w:'+1.8"',h:'—'    }, XL:{c:'+2.3"',w:'+2.5"',h:'—'    } },
  g03: { XS:{c:'0.0"', w:'+0.2"',h:'+0.2"' }, S:{c:'+0.6"',w:'+0.8"',h:'+0.8"' }, M:{c:'+1.2"',w:'+1.4"',h:'+1.4"' }, L:{c:'+1.9"',w:'+2.1"',h:'+2.0"' }, XL:{c:'+2.6"',w:'+2.8"',h:'+2.7"' } },
  g04: { XS:{c:'−0.6"',w:'—',    h:'—'    }, S:{c:'+0.4"',w:'—',    h:'—'    }, M:{c:'+1.0"',w:'—',    h:'—'    }, L:{c:'+1.8"',w:'—',    h:'—'    }, XL:{c:'+2.4"',w:'—',    h:'—'    } },
  g05: { XS:{c:'−0.4"',w:'—',    h:'—'    }, S:{c:'+0.6"',w:'—',    h:'—'    }, M:{c:'+1.2"',w:'—',    h:'—'    }, L:{c:'+1.9"',w:'—',    h:'—'    }, XL:{c:'+2.5"',w:'—',    h:'—'    } },
  g06: { XS:{c:'−0.8"',w:'−0.6"',h:'—'    }, S:{c:'+0.2"',w:'+0.4"',h:'—'    }, M:{c:'+0.8"',w:'+1.0"',h:'—'    }, L:{c:'+1.5"',w:'+1.7"',h:'—'    }, XL:{c:'+2.2"',w:'+2.4"',h:'—'    } },
}

const DEMO_SIZE_GUIDES = {
  g01: { XS:{chest:'92-96', waist:'82-86', hip:'94-98'}, S:{chest:'96-100',waist:'86-90',hip:'98-102'}, M:{chest:'104-108',waist:'94-98',hip:'106-110'}, L:{chest:'112-116',waist:'102-106',hip:'114-118'}, XL:{chest:'120-124',waist:'110-114',hip:'122-126'} },
  g02: { XS:{chest:'86-90', waist:'74-78', hip:'88-92'}, S:{chest:'90-94', waist:'78-82',hip:'92-96'}, M:{chest:'96-100', waist:'84-88',hip:'98-102'}, L:{chest:'104-108',waist:'92-96', hip:'106-110'}, XL:{chest:'112-116',waist:'100-104',hip:'114-118'} },
  g03: { XS:{chest:'80-84', waist:'64-68', hip:'86-90'}, S:{chest:'84-88', waist:'68-72',hip:'90-94'}, M:{chest:'90-94',  waist:'74-78',hip:'96-100'}, L:{chest:'96-100', waist:'80-84', hip:'102-106'}, XL:{chest:'104-108',waist:'88-92', hip:'110-114'} },
  g04: { XS:{chest:'88-92', waist:'80-84', hip:'88-92'}, S:{chest:'92-96', waist:'84-88',hip:'92-96'}, M:{chest:'98-102', waist:'90-94',hip:'98-102'}, L:{chest:'106-110',waist:'98-102',hip:'106-110'}, XL:{chest:'114-118',waist:'106-110',hip:'114-118'} },
  g05: { XS:{chest:'90-94', waist:'84-88', hip:'92-96'}, S:{chest:'94-98', waist:'88-92',hip:'96-100'}, M:{chest:'100-104',waist:'94-98',hip:'102-106'}, L:{chest:'108-112',waist:'102-106',hip:'110-114'}, XL:{chest:'116-120',waist:'110-114',hip:'118-122'} },
  g06: { XS:{chest:'88-92', waist:'76-80', hip:'90-94'}, S:{chest:'92-96', waist:'80-84',hip:'94-98'}, M:{chest:'98-102', waist:'86-90',hip:'100-104'}, L:{chest:'106-110',waist:'94-98', hip:'108-112'}, XL:{chest:'114-118',waist:'102-106',hip:'116-120'} },
}
const DEMO_CATS = { g01:'Outerwear', g02:'Knitwear', g03:'Dresses', g04:'Shirting', g05:'Outerwear', g06:'Suiting' }
const DEMO_FABRICS = { g01:'woven', g02:'knit', g03:'woven', g04:'woven', g05:'woven', g06:'woven' }

function formatTwinLabel(twin) {
  const totalIn = Math.round((twin.height_cm || 170) / 2.54)
  const ft = Math.floor(totalIn / 12)
  const inches = totalIn % 12
  const c = Math.round((twin.chest_cm || 88) / 2.54)
  const w = Math.round((twin.waist_cm || 70) / 2.54)
  const h = Math.round((twin.hip_cm || 94) / 2.54)
  return `${ft}'${inches}" · ${c}C · ${w}W · ${h}H`
}

function getVerdict(score, sel, rec) {
  if (sel === rec) return score >= 90 ? 'Fits as expected · perfect for your twin' : 'Best available fit for your twin'
  const si = SIZES.indexOf(sel), ri = SIZES.indexOf(rec)
  return si < ri ? `Running small · size up to ${rec} for the ideal fit` : `Running large · size down to ${rec} for the ideal fit`
}

function scoreColor(s) {
  return s >= 88 ? '#6e9e6e' : s >= 78 ? 'var(--accent)' : '#9e6060'
}

/* ── Garment flat-lay SVGs ── */
function GarmentFlatlay({ type, color, id }) {
  const crease = 'rgba(0,0,0,0.14)'
  const fid = `gf${id}`

  const defs = (
    <defs>
      <filter id={fid} x="-20%" y="-10%" width="140%" height="130%">
        <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#000" floodOpacity="0.45" />
      </filter>
    </defs>
  )

  if (type === 'coat') return (
    <svg viewBox="0 0 200 350" className="tryon2__svg">
      {defs}
      <g filter={`url(#${fid})`}>
        <path d="M 60 48 Q 43 61 31 84 L 22 334 L 178 334 L 169 84 Q 157 61 140 48 Q 120 62 100 62 Q 80 62 60 48 Z" fill={color} />
        <path d="M 31 84 L 4 204 L 22 210 L 44 97 Z" fill={color} />
        <path d="M 169 84 L 196 204 L 178 210 L 156 97 Z" fill={color} />
        <path d="M 80 62 L 90 116 L 100 104 L 110 116 L 120 62" fill="none" stroke={crease} strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="100" y1="104" x2="100" y2="334" stroke={crease} strokeWidth="0.8" strokeDasharray="4 3" />
        <rect x="34" y="218" width="24" height="15" rx="1" fill="none" stroke={crease} strokeWidth="1" />
        <rect x="142" y="218" width="24" height="15" rx="1" fill="none" stroke={crease} strokeWidth="1" />
      </g>
    </svg>
  )

  if (type === 'jacket') return (
    <svg viewBox="0 0 200 290" className="tryon2__svg">
      {defs}
      <g filter={`url(#${fid})`}>
        <path d="M 60 48 Q 43 61 33 82 L 40 256 L 160 256 L 167 82 Q 157 61 140 48 Q 120 62 100 62 Q 80 62 60 48 Z" fill={color} />
        <path d="M 33 82 L 7 193 L 25 199 L 44 94 Z" fill={color} />
        <path d="M 167 82 L 193 193 L 175 199 L 156 94 Z" fill={color} />
        <path d="M 80 62 L 90 112 L 100 102 L 110 112 L 120 62" fill="none" stroke={crease} strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="100" y1="102" x2="100" y2="256" stroke={crease} strokeWidth="0.8" strokeDasharray="4 3" />
        <rect x="62" y="178" width="20" height="12" rx="1" fill="none" stroke={crease} strokeWidth="0.9" />
      </g>
    </svg>
  )

  if (type === 'dress') return (
    <svg viewBox="0 0 200 380" className="tryon2__svg">
      {defs}
      <g filter={`url(#${fid})`}>
        <path d="M 74 50 Q 66 58 63 72 L 57 174 L 143 174 L 137 72 Q 134 58 126 50 Q 113 61 100 61 Q 87 61 74 50 Z" fill={color} />
        <path d="M 57 174 Q 40 250 37 370 L 163 370 Q 160 250 143 174 Z" fill={color} />
        <line x1="57" y1="174" x2="143" y2="174" stroke={crease} strokeWidth="1" />
        <path d="M 82 61 Q 100 72 118 61" fill="none" stroke={crease} strokeWidth="1.2" />
      </g>
    </svg>
  )

  if (type === 'suit') return (
    <svg viewBox="0 0 200 390" className="tryon2__svg">
      {defs}
      <g filter={`url(#${fid})`}>
        <path d="M 50 250 L 42 378 L 94 378 L 100 274 L 106 378 L 158 378 L 150 250 Z" fill={color} opacity="0.82" />
        <line x1="68" y1="250" x2="62" y2="378" stroke={crease} strokeWidth="0.7" strokeDasharray="3 3" />
        <line x1="132" y1="250" x2="138" y2="378" stroke={crease} strokeWidth="0.7" strokeDasharray="3 3" />
        <path d="M 60 48 Q 43 61 33 82 L 40 254 L 160 254 L 167 82 Q 157 61 140 48 Q 120 62 100 62 Q 80 62 60 48 Z" fill={color} />
        <path d="M 33 82 L 7 194 L 25 200 L 44 94 Z" fill={color} />
        <path d="M 167 82 L 193 194 L 175 200 L 156 94 Z" fill={color} />
        <path d="M 80 62 L 90 112 L 100 102 L 110 112 L 120 62" fill="none" stroke={crease} strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="100" y1="102" x2="100" y2="254" stroke={crease} strokeWidth="0.8" strokeDasharray="4 3" />
        <rect x="62" y="180" width="18" height="11" rx="1" fill="none" stroke={crease} strokeWidth="0.8" />
      </g>
    </svg>
  )

  /* top / shirt */
  return (
    <svg viewBox="0 0 200 300" className="tryon2__svg">
      {defs}
      <g filter={`url(#${fid})`}>
        <path d="M 64 50 Q 47 62 37 80 L 42 258 L 158 258 L 163 80 Q 153 62 136 50 Q 118 62 100 62 Q 82 62 64 50 Z" fill={color} />
        <path d="M 37 80 L 9 188 L 27 194 L 48 92 Z" fill={color} />
        <path d="M 163 80 L 191 188 L 173 194 L 152 92 Z" fill={color} />
        <path d="M 84 62 L 93 104 L 100 96 L 107 104 L 116 62" fill="none" stroke={crease} strokeWidth="1.5" strokeLinejoin="round" />
        <line x1="100" y1="96" x2="100" y2="258" stroke={crease} strokeWidth="0.8" strokeDasharray="4 3" />
      </g>
    </svg>
  )
}

/* ── Score ring ── */
function ScoreRing({ score }) {
  const r = 30, circ = 2 * Math.PI * r
  const arc = circ * (score / 100)
  const c = scoreColor(score)
  return (
    <svg width="76" height="76" viewBox="0 0 76 76">
      <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3.5" />
      <circle cx="38" cy="38" r={r} fill="none" stroke={c} strokeWidth="3.5"
        strokeDasharray={`${arc} ${circ - arc}`} strokeLinecap="round"
        transform="rotate(-90 38 38)"
        style={{ transition: 'stroke-dasharray 500ms ease, stroke 400ms ease' }}
      />
      <text x="38" y="44" textAnchor="middle"
        style={{ fontFamily: 'var(--display)', fontSize: '19px', fontWeight: 500, fill: '#f1ece1', letterSpacing: '-0.04em' }}>
        {score}
      </text>
    </svg>
  )
}

/* ── Main component ── */
export default function TryOn({ onSignUp, bodyTwin }) {
  const [gIdx,     setGIdx]     = useState(0)
  const [colorIdx, setColorIdx] = useState(0)
  const [size,     setSize]     = useState('M')

  const liveResults = useMemo(() => {
    if (!bodyTwin) return null
    const results = {}
    for (const g of GARMENTS) {
      const guide = DEMO_SIZE_GUIDES[g.id]
      const result = fitScore(bodyTwin, guide, DEMO_CATS[g.id], DEMO_FABRICS[g.id], bodyTwin.fit_preference || 'regular', 'garment')
      if (result) results[g.id] = result
    }
    return results
  }, [bodyTwin])

  const g        = GARMENTS[gIdx]
  const rec      = liveResults ? (liveResults[g.id]?.recommendedSize || 'M') : REC_SIZE[g.id]
  const score    = liveResults ? (liveResults[g.id]?.allSizes?.[size]?.overall ?? 0) : FIT_SCORES[g.id][size]
  const ease     = EASE[g.id][size]
  const verdict  = getVerdict(score, size, rec)
  const sc       = scoreColor(score)
  const fitLabel = score >= 88 ? 'GREAT FIT' : score >= 78 ? 'GOOD FIT' : 'CHECK SIZE'
  const twinLabel = bodyTwin ? formatTwinLabel(bodyTwin) : "5'7\" · 34C · 27W · 37H"

  const liveBreakdown = liveResults?.[g.id]?.allSizes?.[size]?.breakdown
  const easeRows = liveBreakdown
    ? [
        liveBreakdown.chest ? { label: 'Chest', val: liveBreakdown.chest.label, tight: ['Too tight','Slightly tight'].includes(liveBreakdown.chest.label) } : null,
        liveBreakdown.waist ? { label: 'Waist', val: liveBreakdown.waist.label, tight: ['Too tight','Slightly tight'].includes(liveBreakdown.waist.label) } : null,
        liveBreakdown.hip   ? { label: 'Hip',   val: liveBreakdown.hip.label,   tight: ['Too tight','Slightly tight'].includes(liveBreakdown.hip.label)   } : null,
      ].filter(Boolean)
    : [
        { label: 'Chest', val: ease.c, tight: ease.c?.startsWith('−') },
        { label: 'Waist', val: ease.w, tight: ease.w?.startsWith('−') },
        { label: 'Hip',   val: ease.h, tight: ease.h?.startsWith('−') },
      ].filter(r => r.val !== '—')

  const complements = GARMENTS.filter((_, i) => i !== gIdx).slice(0, 3)

  const switchGarment = (i) => {
    setGIdx(i)
    setColorIdx(0)
    const liveRec = liveResults?.[GARMENTS[i].id]?.recommendedSize
    setSize(liveRec || REC_SIZE[GARMENTS[i].id])
  }

  return (
    <div className="tryon2">

      {/* ── Visual stage ── */}
      <div className="tryon2__stage">
        <div className="tryon2__stage-grid" aria-hidden="true" />

        <div className="tryon2__flatlay">
          <GarmentFlatlay type={g.type} color={g.colors[colorIdx].hex} id={g.id} />
        </div>

        {/* Top badges */}
        <div className="tryon2__stage-top">
          <div className="tryon2__live">
            <span className="tryon2__dot" />
            <span>{bodyTwin ? `LIVE · ${bodyTwin.name || 'Your Twin'}` : 'LIVE DEMO'}</span>
          </div>
          <div className="tryon2__twin-label">{twinLabel}</div>
        </div>

        {/* Score in corner */}
        <div className="tryon2__score-overlay">
          <ScoreRing score={score} />
          <span className="tryon2__score-lbl" style={{ color: sc }}>{fitLabel}</span>
        </div>
      </div>

      {/* ── Control panel ── */}
      <div className="tryon2__panel">

        {/* Product header */}
        <div className="tryon2__prod-head">
          <div>
            <div className="tryon2__prod-cat">{g.cat}</div>
            <div className="tryon2__prod-name">{g.name}</div>
          </div>
          <div className="tryon2__prod-price">${g.price}</div>
        </div>

        {/* ★ Size recommendation — the hero sell */}
        <div className="tryon2__rec-block">
          <div className="tryon2__rec-eyebrow">Recommended size for your twin</div>
          <div className="tryon2__rec-size">{rec}</div>
          <div className="tryon2__rec-verdict">{verdict}</div>
        </div>

        {/* Size selector */}
        <div className="tryon2__section">
          <div className="tryon2__section-label">Try a size · see how the fit changes</div>
          <div className="tryon2__sizes">
            {SIZES.map(s => (
              <button
                key={s}
                className={'tryon2__size' + (s === size ? ' is-on' : '') + (s === rec ? ' is-rec' : '')}
                onClick={() => setSize(s)}
              >
                {s}
                {s === rec && <span className="tryon2__rec-dot" />}
              </button>
            ))}
          </div>
          <div className="tryon2__size-note">· = recommended for your body twin</div>
        </div>

        {/* Fit breakdown */}
        <div className="tryon2__section">
          <div className="tryon2__section-label">Fit breakdown · size {size}</div>
          <div className="tryon2__fit-rows">
            {easeRows.map(r => (
              <div key={r.label} className="tryon2__fit-row">
                <span className="tryon2__fit-zone">{r.label}</span>
                <span className={
                  'tryon2__fit-val' +
                  (r.tight ? ' is-tight' : '') +
                  (r.val === 'Ideal' ? ' is-neutral' : '')
                }>{r.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Colour picker */}
        <div className="tryon2__section">
          <div className="tryon2__section-label">Colour — {g.colors[colorIdx].name}</div>
          <div className="tryon2__colors">
            {g.colors.map((c, i) => (
              <button
                key={i}
                className={'tryon2__color' + (i === colorIdx ? ' is-on' : '')}
                style={{ background: c.hex }}
                onClick={() => setColorIdx(i)}
                aria-label={c.name}
              />
            ))}
          </div>
        </div>

        {/* Complements */}
        <div className="tryon2__section tryon2__section--comps">
          <div className="tryon2__section-label">Complements this piece</div>
          <div className="tryon2__comps">
            {complements.map(cg => {
              const cs = liveResults
                ? (liveResults[cg.id]?.score ?? FIT_SCORES[cg.id][REC_SIZE[cg.id]])
                : FIT_SCORES[cg.id][REC_SIZE[cg.id]]
              return (
                <div key={cg.id} className="tryon2__comp">
                  <div className="tryon2__comp-color" style={{ background: cg.colors[0].hex }} />
                  <div className="tryon2__comp-info">
                    <span className="tryon2__comp-name">{cg.name}</span>
                    <span className="tryon2__comp-score" style={{ color: scoreColor(cs) }}>{cs}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Garment switcher */}
        <div className="tryon2__section">
          <div className="tryon2__section-label">Browse collection</div>
          <div className="tryon2__switcher">
            {GARMENTS.map((sg, i) => (
              <button
                key={sg.id}
                className={'tryon2__switch' + (i === gIdx ? ' is-on' : '')}
                onClick={() => switchGarment(i)}
                title={sg.name}
              >
                <span className="tryon2__switch-swatch" style={{ background: sg.colors[0].hex }} />
                <span className="tryon2__switch-name">{sg.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="tryon2__cta-block">
          <button className="tryon2__cta" onClick={onSignUp}>
            Build your body twin
            <span className="tryon2__cta-arrow">→</span>
          </button>
          <p className="tryon2__cta-fine">10 free try-ons · no card needed · cancel anytime</p>
        </div>

      </div>
    </div>
  )
}
