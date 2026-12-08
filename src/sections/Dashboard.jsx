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

export function Dashboard({ user, plan, onUpgrade, onManageTwins, onEditTwin, bodyTwin, bodyTwins = [], onSwitchTwin, displayName, onUpdateTwin }) {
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
    if (!cm) return { v: 'Not Set', u: '' }
    return useCm ? { v: Math.round(cm), u: 'cm' } : { v: Math.round(cm * CM_TO_IN), u: 'in' }
  }

  const strip = [
    { l: 'Catalog', s: bodyTwin && counts.scored ? `${fitCount} fit you` : 'Browse pieces', to: '/catalog' },
    { l: 'Saved', s: savedCount != null ? (isMember ? `${savedCount} saved` : `${savedCount} of 10 saves`) : 'Pieces you saved', to: '/saved' },
    { l: 'History', s: 'Recently viewed', to: '/history' },
    { l: 'Plans', s: isMember ? 'Member' : 'Free plan', to: '/plans' },
  ]
  const pct = (n) => counts.scored ? `${Math.max(2, Math.round((n / counts.scored) * 100))}%` : '0%'

  return (
    <div className="portal">
      <div className="dash">
        <header className="dash__head">
          <div>
            <p className="dash__han" lang="ko">마이 페이지</p>
            <h1 className="dash__greeting">{greeting()}, {displayName || 'there'}</h1>
          </div>
          <Link to="/plans" className={'dash__plan' + (isMember ? ' is-member' : '')}>
            <span className="dash__plan-name">{isMember ? 'Member' : 'Free Plan'}</span>
            <span className="dash__plan-sub">{isMember ? 'S$9 a month' : 'Upgrade anytime'}</span>
          </Link>
        </header>

        <nav className="dash__strip" aria-label="Shortcuts">
          {strip.map(i => (
            <Link key={i.l} to={i.to} className="dstrip">
              <span className="dstrip__icon"><svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">{STRIP_ICONS[i.l]}</svg></span>
              <span className="dstrip__txt"><span className="dstrip__label">{i.l}</span><span className="dstrip__sub">{i.s}</span></span>
            </Link>
          ))}
        </nav>

        <div className="dash__cards">
          {/* Body twin */}
          <section className="dcard dcard--twin" aria-label="Body Twin">
            <div className="dtwin__hd2">
              <span className="dcard__kicker">Body Twin<span className="dcard__kicker-sub" lang="ko">내 치수</span></span>
              <span className="dtwin__tools">
                {bodyTwin && (
                  <button className="dtwin__unit" onClick={toggleUnit} aria-label="Switch Units">
                    <span className={useCm ? 'is-on' : ''}>cm</span><span className={!useCm ? 'is-on' : ''}>in</span>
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
                    <button className="dtwin__tab dtwin__tab--lock" title="Members get 3 body twins" onClick={e => { e.stopPropagation(); onUpgrade?.() }}>{LOCK} More Twins on Member</button>
                  )}
                  {isMember && (bodyTwins.length || 1) < maxTwins && (
                    <button className="dtwin__tab dtwin__tab--lock" onClick={e => { e.stopPropagation(); onManageTwins?.() }}>+ Add Twin</button>
                  )}
                </div>
                <div className="dtwin__specs">
                  {[
                    ['Height', len(bodyTwin.height_cm)], ['Chest', len(bodyTwin.chest_cm)],
                    ['Waist', len(bodyTwin.waist_cm)], ['Hip', len(bodyTwin.hip_cm)],
                    ['Shoulder', len(bodyTwin.shoulder_cm)], ['Inseam', len(bodyTwin.inseam_cm)],
                  ].map(([k, m]) => (
                    <div key={k} className="dtwin__spec"><span className="dtwin__spec-k">{k}</span><span className="dtwin__spec-v">{m.v}{m.u && <i>{m.u}</i>}</span></div>
                  ))}
                </div>
                <div className="dtwin__prefrow">
                  <span className="dtwin__rowlbl">Fit Preference</span>
                  <div className="dtwin__pref" role="group" aria-label="Fit preference">
                    {['relaxed', 'regular', 'fitted'].map(p => (
                      <button key={p} aria-pressed={bodyTwin.fit_preference === p} className={bodyTwin.fit_preference === p ? 'is-on' : ''} onClick={e => { e.stopPropagation(); handlePrefChange(p) }}>{p[0].toUpperCase() + p.slice(1)}</button>
                    ))}
                  </div>
                </div>
                {isTwinIncomplete && <p className="dtwin__warn">Some measurements are missing. Add them for closer scores.</p>}
                <div className="dcard__actions">
                  <button type="button" className="dbtn dbtn--line" onClick={onEditTwin}>Edit Twin</button>
                </div>
              </>
            ) : (
              <>
                <p className="dcard__title">Your Measurements, Always Ready</p>
                <p className="dcard__desc">Save four measurements once and every piece gets a fit score.</p>
                <div className="dcard__actions">
                  <button type="button" className="dbtn dbtn--solid" onClick={onEditTwin}>Set Up Body Twin</button>
                </div>
              </>
            )}
          </section>

          {/* Fit score */}
          <section className="dcard dcard--fit" aria-label="Fit Score">
            <div className="dcard__kicker">Fit Score<span className="dcard__kicker-sub">{bodyTwin ? `Scored for ${bodyTwin.name && bodyTwin.name !== 'Me' ? bodyTwin.name : 'your body twin'}${isMember ? ', advanced scoring' : ''}` : 'Needs a body twin'}</span></div>
            {bodyTwin && counts.scored ? (
              <>
                <div className="dfit__row"><span className="dfit__num">{fitCount}</span><span className="dfit__of">of {counts.scored} catalog pieces fit you now</span></div>
                <div className="dfit__seg" aria-hidden="true">
                  {counts.great > 0 && <i style={{ width: pct(counts.great) }} />}{counts.decent > 0 && <i style={{ width: pct(counts.decent), opacity: 0.55 }} />}{counts.risky > 0 && <i style={{ width: pct(counts.risky), opacity: 0.22 }} />}
                </div>
                <div className="dfit__legend">
                  <span><i /><b>{counts.great}</b> Great</span>
                  <span><i style={{ opacity: 0.55 }} /><b>{counts.decent}</b> Decent</span>
                  <span><i style={{ opacity: 0.22 }} /><b>{counts.risky}</b> Risky</span>
                </div>
              </>
            ) : (
              <p className="dcard__title">{bodyTwin ? 'Scores appear as labels add size charts.' : 'Add your twin to see what fits.'}</p>
            )}
            <div className="dcard__actions">
              <button className="dbtn dbtn--solid" onClick={() => (bodyTwin ? navigate(counts.scored ? '/catalog?fit=1' : '/catalog') : onEditTwin?.())}>
                {bodyTwin && counts.scored ? `Browse the ${fitCount} That Fit` : bodyTwin ? 'Browse the Catalog' : 'Set Up Body Twin'}
              </button>
            </div>
          </section>

          {/* Plan */}
          <section className={'dcard dcard--plan' + (isMember ? '' : ' is-free')} aria-label="Your Plan">
            <div className="dcard__kicker">{isMember ? 'Member Perks' : 'Go Further With Member'}<span className="dcard__kicker-sub" lang="ko">멤버십</span></div>
            <ul className="dplan__list">
              <li><span>Saved Pieces</span><b>{isMember ? 'Unlimited' : 'Up to 10'}</b></li>
              <li><span>Fit Score</span><b>{isMember ? 'Advanced' : 'Basic'}</b></li>
              <li><span>Body Twins</span><b>{isMember ? '3' : '1'}</b></li>
              <li><span>Early Access</span><b>{isMember ? 'Included' : 'Member Only'}</b></li>
            </ul>
            <div className="dcard__actions">
              {isMember
                ? <Link to="/plans" className="dbtn dbtn--line">Manage Plan</Link>
                : <button className="dbtn dbtn--solid" onClick={onUpgrade}>See Member Plan</button>}
            </div>
          </section>
        </div>

        <div className="dstudio-bar">
          <div className="dstudio-bar__txt">
            <span className="dstudio-bar__t">Try-On Studio</span>
            <span className="dstudio-bar__badge">Coming Soon</span>
            <span className="dstudio-bar__b">Watch any piece drape on your body twin, with a live fit score.</span>
          </div>
          <Link to="/demo" className="dbtn dbtn--line">Preview the Demo</Link>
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
                const fc = f >= 85 ? 'var(--accent-btn)' : f >= 68 ? 'var(--accent-text)' : 'var(--ink-3)'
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
              <Link to="/catalog" className="dbtn dbtn--line">Browse the Catalog</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
