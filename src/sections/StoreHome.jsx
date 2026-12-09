import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { effectivePrice } from '../lib/products.js'
import ProductThumb from '../components/ProductThumb.jsx'
import { fitScore } from '../lib/fitScore.js'

const HERO_LINES = [
  { label: 'Chest 84 cm', x: '50%', y: '24%', d: 0.15 },
  { label: 'Waist 68 cm', x: '56%', y: '40%', d: 0.3 },
  { label: 'Hip 92 cm', x: '55%', y: '47.5%', d: 0.45 },
]

// Example labels for the demo. Each cuts its sizes differently.
const DEMO_SIZES = ['XS', 'S', 'M', 'L', 'XL']
const DEMO_LABELS = [
  { brand: 'Mowa', cut: 'Runs Small', name: 'Belted Trench', img: '/img/home/trench.jpg', chest: [80, 86, 92, 98, 104], waist: [66, 72, 78, 84, 90], hip: [86, 92, 98, 104, 110] },
  { brand: 'Hanok Atelier', cut: 'True to Size', name: 'Double-Breasted Coat', img: '/img/home/coat.jpg', chest: [84, 90, 96, 102, 108], waist: [70, 76, 82, 88, 94], hip: [90, 96, 102, 108, 114] },
  { brand: 'Baek Studio', cut: 'Runs Large', name: 'Unstructured Blazer', img: '/img/home/blazer.jpg', chest: [88, 94, 100, 106, 112], waist: [74, 80, 86, 92, 98], hip: [94, 100, 106, 112, 118] },
]
const SLIDERS = [
  { key: 'chest', en: 'Chest', ko: '가슴', min: 76, max: 112 },
  { key: 'waist', en: 'Waist', ko: '허리', min: 60, max: 100 },
  { key: 'hip', en: 'Hip', ko: '엉덩이', min: 82, max: 118 },
]

// Same engine as the real fit score (src/lib/fitScore.js). The example charts are garment
// measurements with light ease, so they are scored with the everyday-top ease table.
function bestSize(label, body) {
  const guide = Object.fromEntries(DEMO_SIZES.map((sz, i) => [sz, { chest: String(label.chest[i]), waist: String(label.waist[i]), hip: String(label.hip[i]) }]))
  const r = fitScore({ chest_cm: body.chest, waist_cm: body.waist, hip_cm: body.hip, fit_preference: 'regular' }, guide, 'Shirting', 'woven', 'regular', 'garment')
  return r ? { size: r.recommendedSize, score: r.score } : { size: '–', score: 0 }
}

function Ring({ score, size = 84, r = 38, stroke = 3, live = false, label = 'Fit' }) {
  const c = 2 * Math.PI * r
  return (
    <span className="sf-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-soft)" strokeWidth={stroke} />
        <circle className={live ? 'sf-ring__live' : 'sf-ring__in'} cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke}
          strokeDasharray={`${(score / 100) * c} 999`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="sf-ring__num"><span>{score}</span>{label && <small>{label}</small>}</span>
    </span>
  )
}

function SectionHead({ ko, en, aside }) {
  return (
    <div className="sf-head">
      <div><p lang="ko" className="sf-ko">{ko}</p><h2 className="sf-h2">{en}</h2></div>
      {aside}
    </div>
  )
}

function Hero({ onSignUp, freeSignupsOpen }) {
  return (
    <section className="sf-hero sf-wrap">
      <div className="sf-hero__copy">
        <div>
          <h1 className="sf-h1">Stop Guessing Your Size</h1>
          <p lang="ko" className="sf-hero__ko">사이즈 고민은 이제 그만</p>
          <p className="sf-hero__lede">Save four measurements once. Every piece then shows the size that fits you, checked against its own label's chart.</p>
        </div>
        <div className="sf-actions">
          {freeSignupsOpen ? (
            <>
              <button className="sf-btn sf-btn--ink" onClick={onSignUp}>Build Your Body Twin</button>
              <a className="sf-btn sf-btn--line" href="#try">Try It First</a>
            </>
          ) : (
            <a className="sf-btn sf-btn--ink" href="#try">Try It First</a>
          )}
        </div>
        {!freeSignupsOpen && <p className="sf-hero__note">New sign-ups are paused for now. You can still try the fit engine below.</p>}
      </div>
      <div className="sf-hero__photo">
        <img src="/img/home/hero.jpg" width="800" height="1000" fetchPriority="high" decoding="async" alt="A woman in a cream ribbed sweater and charcoal wide-leg trousers against a burnt orange backdrop" />
        {HERO_LINES.map(l => (
          <span key={l.label}>
            <span aria-hidden="true" className="sf-line" style={{ left: l.x, top: l.y, animationDelay: `${l.d}s` }} />
            <span className="sf-chip" style={{ top: `calc(${l.y} - 13px)`, animationDelay: `${l.d + 0.4}s` }}>{l.label}</span>
          </span>
        ))}
        <div className="sf-hero__badge sf-chip" style={{ animationDelay: '0.8s' }}>
          <Ring score={98} size={58} r={25} />
          <span><small>Ribbed Sweater for You</small><strong>Size S</strong></span>
        </div>
      </div>
      <div className="sf-fitdef">
        <p lang="ko" aria-hidden="true" className="sf-fitdef__glyph">핏</p>
        <div>
          <p className="sf-fitdef__term"><span lang="ko">핏</span> <span>[fit]</span></p>
          <p className="sf-fitdef__body">How a garment sits on your body. We score it out of 100 for every size, on every label.</p>
          <p lang="ko" className="sf-fitdef__ko">옷이 몸에 맞는 정도</p>
        </div>
      </div>
    </section>
  )
}

function Demo() {
  const [body, setBody] = useState({ chest: 88, waist: 72, hip: 94 })
  const fits = DEMO_LABELS.map(l => ({ ...l, ...bestSize(l, body) }))
  const distinct = new Set(fits.map(f => f.size)).size
  return (
    <section id="try" className="sf-wrap sf-section">
      <SectionHead ko="직접 해보기" en="One Body, Three Labels" aside={<p className="sf-aside">Every label cuts its sizes differently. Move the sliders and watch each one change.</p>} />
      <div className="sf-demo">
        <div className="sf-demo__controls">
          {SLIDERS.map(s => {
            const pct = ((body[s.key] - s.min) / (s.max - s.min)) * 100
            return (
              <div key={s.key}>
                <label htmlFor={`sf-${s.key}`} className="sf-demo__label">
                  <span>{s.en} <span lang="ko">{s.ko}</span></span>
                  <span className="sf-demo__val">{body[s.key]}<small> cm</small></span>
                </label>
                <div className="sf-range">
                  <span className="sf-range__track" aria-hidden="true" />
                  <span className="sf-range__fill" aria-hidden="true" style={{ width: `${pct}%` }} />
                  <input id={`sf-${s.key}`} type="range" min={s.min} max={s.max} step="1" value={body[s.key]}
                    onChange={e => setBody(b => ({ ...b, [s.key]: Number(e.target.value) }))} />
                </div>
              </div>
            )
          })}
          <p aria-live="polite" className="sf-demo__verdict">
            {distinct > 1 ? `Same body, ${distinct} different sizes. That is why we check every label.` : 'All three agree for this body. Try a bigger chest.'}
          </p>
        </div>
        <div className="sf-demo__results">
          {fits.map(f => (
            <div key={f.brand} className="sf-demo__row">
              <img src={f.img} width="800" height="1000" loading="lazy" decoding="async" alt="" />
              <div><p className="sf-brand">{f.brand}</p><p className="sf-demo__name">{f.name}</p><p className="sf-demo__cut">{f.cut}</p></div>
              <div className="sf-demo__size"><small>Your size</small><span>{f.size}</span></div>
              <Ring score={f.score} live />
            </div>
          ))}
          <p className="sf-demo__note">Example labels and charts, to show how scoring works.</p>
        </div>
      </div>
    </section>
  )
}

function Ranking({ onSignUp }) {
  const [items, setItems] = useState([])
  const [tab, setTab] = useState('All')
  useEffect(() => {
    supabase.from('products').select('*').neq('published', false).order('created_at', { ascending: false }).limit(24)
      .then(({ data }) => {
        const list = data || []
        const featured = list.filter(p => p.featured)
        setItems([...featured, ...list.filter(p => !p.featured)].slice(0, 12))
      })
  }, [])
  const cats = useMemo(() => ['All', ...Array.from(new Set(items.map(p => p.category).filter(Boolean))).slice(0, 4)], [items])
  const shown = items.filter(p => tab === 'All' || p.category === tab).slice(0, 8)
  return (
    <section className="sf-wrap sf-section sf-section--tight">
      <SectionHead ko={items.length ? '주간 랭킹' : '입점 예정'} en={items.length ? "This Week's Ranking" : 'First Labels Arriving'} aside={items.length > 0 && (
        <div role="tablist" aria-label="Category" className="sf-tabs">
          {cats.map(c => <button key={c} role="tab" aria-selected={c === tab} className={'sf-tab' + (c === tab ? ' is-on' : '')} onClick={() => setTab(c)}>{c}</button>)}
        </div>
      )} />
      {items.length === 0 ? (
        <div className="sf-empty">
          <p lang="ko" className="sf-ko">곧 공개됩니다</p>
          <p className="sf-empty__title">The first labels are listing their pieces</p>
          <p className="sf-empty__body">Build your body twin now and every piece arrives already scored for you.</p>
          <button className="sf-btn sf-btn--line" onClick={onSignUp}>Build Your Body Twin</button>
        </div>
      ) : (
        <div className="sf-rank">
          {shown.map((p, i) => (
            <div key={p.id} className="sf-card">
              <div className="sf-card__media">
                <Link to={`/product/${p.id}`} className="sf-card__img" aria-label={p.name}>
                  <ProductThumb product={p} className="sf-card__thumb" hanClass="sf-card__han" />
                  <span className={'sf-card__rank' + (i < 3 ? ' is-top' : '')}>{i + 1}</span>
                </Link>
                <button className="sf-card__save" aria-label={`Save ${p.name}`} onClick={onSignUp}>
                  <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M10 17s-6.5-4-6.5-8.5A3.5 3.5 0 0110 6a3.5 3.5 0 016.5 2.5C16.5 13 10 17 10 17z" /></svg>
                </button>
              </div>
              <div className="sf-card__meta">
                <p className="sf-brand">{p.brand}</p>
                <Link to={`/product/${p.id}`} className="sf-card__name">{p.name}</Link>
                <p className="sf-card__row"><strong>S${effectivePrice(p)}</strong><span>Fit Score After Sign-Up</span></p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function Steps({ onSignUp, freeSignupsOpen }) {
  const steps = [
    ['01', 'Measure Four Things', '치수 재기', 'Chest, waist, hip and height. We show you where.'],
    ['02', 'We Read Every Chart', '사이즈표 확인', 'Each label is checked against your body.'],
    ['03', 'Buy the Top Score', '최고 점수 선택', 'Every size gets a score out of 100.'],
  ]
  return (
    <section id="how" className="sf-how">
      <div className="sf-how__inner">
        <div className="sf-how__img"><img src="/img/home/man.jpg" width="800" height="1000" loading="lazy" decoding="async" alt="A man in a rust linen overshirt, white tee and cream trousers" /></div>
        <div className="sf-how__copy">
          <div><p lang="ko" className="sf-ko">이용 방법</p><h2 className="sf-h2">Ninety Seconds to Your Size</h2></div>
          <ol className="sf-steps">
            {steps.map(s => (
              <li key={s[0]}>
                <span className="sf-steps__n">{s[0]}</span>
                <p className="sf-steps__t">{s[1]}</p>
                <p lang="ko" className="sf-steps__ko">{s[2]}</p>
                <p className="sf-steps__b">{s[3]}</p>
              </li>
            ))}
          </ol>
          {freeSignupsOpen && <button className="sf-btn sf-btn--accent" onClick={onSignUp}>Start Measuring</button>}
        </div>
      </div>
    </section>
  )
}

function Plans({ onSignUp, freeSignupsOpen }) {
  return (
    <section className="sf-wrap sf-section">
      <SectionHead ko="멤버십" en="Two Ways to Shop" aside={<Link to="/plans" className="sf-link">Compare Plans</Link>} />
      <div className="sf-plans">
        <div className="sf-plan">
          <p className="sf-plan__name">Free</p>
          <p className="sf-plan__price">S$0<small> forever</small></p>
          <p className="sf-plan__blurb">Start exploring fit at no cost.</p>
          {freeSignupsOpen && <button className="sf-btn sf-btn--line" onClick={onSignUp}>Create Free Account</button>}
        </div>
        <div className="sf-plan sf-plan--tint">
          <p className="sf-plan__name">Member</p>
          <p className="sf-plan__price">S$9<small> a month</small></p>
          <p className="sf-plan__blurb">The complete SureFit experience.</p>
          <Link to="/plans" className="sf-btn sf-btn--ink">See Member Plan</Link>
        </div>
      </div>
    </section>
  )
}

function Sell() {
  return (
    <section className="sf-wrap sf-section--tight sf-sellwrap">
      <div className="sf-sell">
        <div><p lang="ko" className="sf-ko">입점 문의</p><p className="sf-sell__t">Selling Clothes? Upload Your Size Chart Once.</p></div>
        <Link to="/plans" className="sf-btn sf-btn--line">Sell on SureFit</Link>
      </div>
    </section>
  )
}

export function StoreHome({ onSignUp, freeSignupsOpen = true }) {
  return (
    <div className="sf">
      <Hero onSignUp={onSignUp} freeSignupsOpen={freeSignupsOpen} />
      <Demo />
      <Ranking onSignUp={onSignUp} />
      <Steps onSignUp={onSignUp} freeSignupsOpen={freeSignupsOpen} />
      <Plans onSignUp={onSignUp} freeSignupsOpen={freeSignupsOpen} />
      <Sell />
    </div>
  )
}

