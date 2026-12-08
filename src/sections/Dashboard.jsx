import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useProducts } from '../lib/useProducts.js'
import { fitScore } from '../lib/fitScore.js'
import { parseGuide, extractDefaultGuide } from '../lib/parseGuide.js'
import { CM_TO_IN } from '../lib/units.js'
import { STORAGE_KEYS, storageGet, storageSet } from '../lib/storage.js'
import { effectivePrice } from '../lib/products.js'
import ProductThumb from '../components/ProductThumb.jsx'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

const STRIP_ICONS = {
  Catalog: <><rect x="3" y="3" width="7" height="7" /><rect x="12" y="3" width="7" height="7" /><rect x="3" y="12" width="7" height="7" /><rect x="12" y="12" width="7" height="7" /></>,
  Saved: <path d="M11 18L3.5 10.5a5 5 0 017-7.1 5 5 0 017 7.1L11 18z" />,
  History: <><circle cx="11" cy="11" r="8" /><path d="M11 7v4l3 2" /></>,
  Plans: <path d="M11 3l2.4 5.2 5.6.8-4 4 .9 5.7L11 16l-4.9 2.7.9-5.7-4-4 5.6-.8z" />,
}
const LOCK = <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="2" y="5" width="8" height="6" rx="1" /><path d="M4 5V3.5a2 2 0 014 0V5" /></svg>

// Scores every product with a size guide against the active twin and
// returns { best score per product, great/decent/risky counts }.
function useFitSummary(bodyTwin, products, sizeGuideMap) {
  return useMemo(() => {
    const byId = {}
    const counts = { great: 0, decent: 0, risky: 0, scored: 0 }
    if (!bodyTwin) return { byId, counts }
    for (const p of products) {
      const guide = parseGuide(p.size_guide) || extractDefaultGuide(sizeGuideMap[p.owner_id], p.category)
      if (!guide) continue
      const pSizes = p.variants?.length ? [...new Set(p.variants.flatMap(v => v.sizes || []))] : (p.sizes || [])
      const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
      if (!Object.keys(fg).length) continue
      const r = fitScore(bodyTwin, fg, p.category, p.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
      if (!r) continue
      byId[p.id] = r.score
      counts.scored++
      if (r.score >= 85) counts.great++
      else if (r.score >= 68) counts.decent++
      else counts.risky++
    }
    return { byId, counts }
  }, [bodyTwin, products, sizeGuideMap])
}

export function Dashboard({ user, plan, onUpgrade, onEditTwin, bodyTwin, bodyTwins = [], onSwitchTwin, displayName, onUpdateTwin }) {
  const navigate = useNavigate()
  const isMember = plan === 'member' || plan === 'admin' || plan === 'master'
  const [useCm, setUseCm] = useState(() => storageGet(STORAGE_KEYS.unit(user?.id)) !== 'imperial')
  const { products, sizeGuideMap } = useProducts()
  const { byId: fitById, counts } = useFitSummary(bodyTwin, products, sizeGuideMap)
  const fitCount = counts.great + counts.decent

  const [savedCount, setSavedCount] = useState(null)
  useEffect(() => {
    if (!user) return
    supabase.from('saved_items').select('product_id', { count: 'exact', head: true }).eq('user_id', user.id)
      .then(({ count }) => setSavedCount(count ?? null))
  }, [user])

  const [recentlyViewed, setRecentlyViewed] = useState([])
  useEffect(() => {
    if (!products.length) return
    let ids = []
    try { ids = JSON.parse(storageGet(STORAGE_KEYS.recentlyViewed(user?.id), '[]')) } catch { ids = [] }
    setRecentlyViewed(ids.map(id => products.find(p => p.id === id)).filter(Boolean).slice(0, 8))
  }, [products, user?.id])

  const isTwinIncomplete = bodyTwin && (!bodyTwin.chest_cm || !bodyTwin.waist_cm || !bodyTwin.hip_cm || !bodyTwin.height_cm)
  const maxTwins = isMember ? 3 : 1

  const handlePrefChange = (pref) => {
    if (!bodyTwin || pref === bodyTwin.fit_preference) return
    onUpdateTwin?.({ fit_preference: pref })
    supabase.from('body_twins').update({ fit_preference: pref }).eq('id', bodyTwin.id).then(() => {})
  }
  const toggleUnit = (e) => {
    e.stopPropagation()
    setUseCm(v => {
      storageSet(STORAGE_KEYS.unit(user?.id), v ? 'imperial' : 'metric')
      return !v
    })
  }
  const len = (cm) => {
    if (!cm) return { v: '–', u: '' }
    return useCm ? { v: Math.round(cm), u: 'cm' } : { v: Math.round(cm * CM_TO_IN), u: 'in' }
  }

  const strip = [
    { l: 'Catalog', s: bodyTwin && counts.scored ? `${fitCount} fit you` : 'Browse pieces', to: '/catalog' },
    { l: 'Saved', s: savedCount != null ? `${savedCount} piece${savedCount === 1 ? '' : 's'}` : 'Pieces you saved', to: '/saved' },
    { l: 'History', s: 'Recently viewed', to: '/history' },
    { l: 'Plans', s: isMember ? 'Your plan' : 'Upgrade', to: '/plans', hi: !isMember },
  ]
  const pct = (n) => counts.scored ? `${Math.max(2, Math.round((n / counts.scored) * 100))}%` : '0%'

  return (
    <div className="portal">
      <div className="dash">
        <p className="dash__han" lang="ko">마이 페이지</p>
        <h1 className="dash__greeting">{greeting()}, {displayName || 'there'}</h1>

        {!isMember && (
          <div className="dash__nudge">
            <span>Member adds unlimited saves, an advanced fit score and early access to new drops.</span>
            <button className="btn-solid" style={{ flex: 'none', padding: '12px 20px', borderRadius: 8 }} onClick={onUpgrade}>See Member Plan</button>
          </div>
        )}

        <nav className="dash__strip" aria-label="Shortcuts">
          {strip.map(i => (
            <Link key={i.l} to={i.to} className={'dstrip' + (i.hi ? ' hi' : '')}>
              <span className="dstrip__icon"><svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">{STRIP_ICONS[i.l]}</svg></span>
              <span className="dstrip__txt"><span className="dstrip__label">{i.l}</span><span className="dstrip__sub">{i.s}</span></span>
            </Link>
          ))}
        </nav>

        <div className="dash__cards">
          {/* Try-on Studio */}
          <div className="dcard dcard--studio">
            <div className="dcard__kicker">Try-On Studio</div>
            <div className="dstudio">
              <div className="dstudio__title">See It on You</div>
              <p className="dstudio__sub">Drop any garment and watch it drape on your body twin, with a live fit score.</p>
              <div className="dstudio__prog">
                <div className="dstudio__prog-row"><span>Coming Soon</span></div>
              </div>
              <Link to="/demo" className="dstudio__cta">Preview the Demo</Link>
            </div>
          </div>

          {/* Body twin */}
          <div className="dcard dcard--light">
            <div className="dtwin__hd2">
              <span className="dcard__kicker">Body Twin</span>
              <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {bodyTwin && (
                  <button className="dtwin__unit" onClick={toggleUnit} aria-label="Switch Units">
                    <span className={useCm ? 'is-on' : ''}>cm</span>/<span className={!useCm ? 'is-on' : ''}>in</span>
                  </button>
                )}
                <span className="dtwin__count">{Math.max(bodyTwins.length, bodyTwin ? 1 : 0)} of {maxTwins}</span>
              </span>
            </div>
            {bodyTwin ? (
              <>
                <div className="dtwin__tabs">
                  {(bodyTwins.length ? bodyTwins : [bodyTwin]).slice(0, maxTwins).map((t, i) => (
                    <button key={t.id} className={'dtwin__tab' + (t.id === bodyTwin.id ? ' is-on' : '')}
                      onClick={e => { e.stopPropagation(); if (t.id !== bodyTwin.id) onSwitchTwin?.(t) }}>
                      {t.name || `Twin ${i + 1}`}
                    </button>
                  ))}
                  {!isMember && (
                    <button className="dtwin__tab dtwin__tab--lock" title="Members get 3 body twins" onClick={e => { e.stopPropagation(); onUpgrade?.() }}>+ {LOCK}</button>
                  )}
                </div>
                <div className="dtwin__specs">
                  {[
                    ['Height', len(bodyTwin.height_cm)], ['Chest', len(bodyTwin.chest_cm)],
                    ['Waist', len(bodyTwin.waist_cm)], ['Hip', len(bodyTwin.hip_cm)],
                    ['Shoe', bodyTwin.shoe_size_eu ? { v: bodyTwin.shoe_size_eu, u: 'EU' } : { v: '–', u: '' }],
                    ['Inseam', len(bodyTwin.inseam_cm)],
                  ].map(([k, m]) => (
                    <div key={k} className="dtwin__spec"><span className="dtwin__spec-k">{k}</span><span className="dtwin__spec-v">{m.v}{m.u && <i>{m.u}</i>}</span></div>
                  ))}
                </div>
                <div className="dtwin__prefrow">
                  <span className="dtwin__rowlbl">Fit</span>
                  <div className="dtwin__pref">
                    {['relaxed', 'regular', 'fitted'].map(p => (
                      <button key={p} className={bodyTwin.fit_preference === p ? 'is-on' : ''} onClick={e => { e.stopPropagation(); handlePrefChange(p) }}>{p[0].toUpperCase() + p.slice(1)}</button>
                    ))}
                  </div>
                </div>
                {isTwinIncomplete && <div className="dtwin__warn">Some measurements are missing. Tap to finish your twin.</div>}
                <button type="button" className="dcard__foot dcard__foot--accent dcard__foot--btn" style={{ marginTop: 'auto', paddingTop: 16 }} onClick={onEditTwin}>Edit Twin</button>
              </>
            ) : (
              <>
                <div className="dcard__title" style={{ marginTop: 14 }}>Your Measurements, Always Ready</div>
                <p className="dcard__desc">Set up your body twin once and get a fit score on every piece.</p>
                <button type="button" className="dcard__foot dcard__foot--accent dcard__foot--btn" style={{ marginTop: 'auto', paddingTop: 16 }} onClick={onEditTwin}>Set Up Twin</button>
              </>
            )}
          </div>

          {/* Fit score */}
          <div className="dcard dcard--fit">
            <div className="dcard__kicker">Fit Score{bodyTwin ? <span className="dcard__kicker-sub">Scored for {bodyTwin.name && bodyTwin.name !== 'Me' ? bodyTwin.name : 'your body twin'}</span> : null}</div>
            <div className="dcard__body">
              {bodyTwin && counts.scored ? (
                <>
                  <div className="dfit__row"><span className="dfit__num">{fitCount}</span><span className="dfit__of">of {counts.scored} pieces<br />fit you right now</span></div>
                  <div className="dfit__seg" aria-hidden="true">
                    <i style={{ width: pct(counts.great) }} /><i style={{ width: pct(counts.decent), opacity: 0.55 }} /><i style={{ width: pct(counts.risky), opacity: 0.22 }} />
                  </div>
                  <div className="dfit__legend">
                    <span><i /><b>{counts.great}</b> Great</span>
                    <span><i style={{ opacity: 0.55 }} /><b>{counts.decent}</b> Decent</span>
                    <span><i style={{ opacity: 0.22 }} /><b>{counts.risky}</b> Risky</span>
                  </div>
                </>
              ) : (
                <div className="dcard__title">{bodyTwin ? 'Scores appear as brands add size guides.' : 'Add your twin to see what fits.'}</div>
              )}
            </div>
            <button className="dcard__foot dfit__cta" onClick={() => (bodyTwin ? navigate('/catalog?fit=1') : onEditTwin?.())}>
              {bodyTwin && counts.scored ? `Browse the ${fitCount} That Fit` : bodyTwin ? 'Browse the Catalog' : 'Set Up Twin'}
            </button>
          </div>
        </div>

        <div className="dshelf">
          <div className="dshelf__hd">
            <span className="dshelf__title">Recently Viewed</span>
            <Link to="/catalog" className="dshelf__more">Browse All</Link>
          </div>
          {recentlyViewed.length > 0 ? (
            <div className="dshelf__scroll">
              {recentlyViewed.map(p => {
                const f = fitById[p.id]
                const fc = f >= 85 ? '#5a9c6e' : f >= 68 ? '#c4a05a' : '#c4635a'
                return (
                  <Link key={p.id} to={`/product/${p.id}`} className="dshelf__item">
                    <ProductThumb product={p} className="dshelf__img" hanClass="dshelf__han">
                      {Number.isFinite(f) && <span className="dshelf__fit" style={{ '--fc': fc }}>{f}</span>}
                    </ProductThumb>
                    <div className="dshelf__brand">{p.brand}</div>
                    <div className="dshelf__name">{p.name}</div>
                    <div className="dshelf__price">S${effectivePrice(p)}</div>
                  </Link>
                )
              })}
            </div>
          ) : (
            <div className="rd-empty dshelf__empty">
              <div className="rd-empty__title">Nothing Viewed Yet</div>
              <p className="rd-empty__sub">Pieces you open show up here.</p>
              <Link to="/catalog" className="btn-ghost">Browse the Catalog</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
