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
  'Fit History': <polyline points="2 16 7 10 11 13 18 5" />,
  Orders: <><path d="M4 7h14l-1.2 11H5.2z" /><path d="M8 7V5.5a3 3 0 016 0V7" /></>,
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

  const [pastOrders, setPastOrders] = useState([])
  useEffect(() => {
    if (!user) return
    supabase.from('orders').select('id, product_id, product_name, size, status, fit_feedback, created_at').eq('user_id', user.id)
      .then(({ data }) => setPastOrders(Array.isArray(data) ? data.filter(o => o.status !== 'cancelled') : []))
  }, [user])

  // Fit insights: what past orders say about this body twin
  const insights = useMemo(() => {
    if (!bodyTwin || !pastOrders.length || !products.length) return null
    const rank = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
    let checked = 0, smaller = 0, larger = 0, right = 0
    let suggestion = null
    const catHits = {}
    for (const o of pastOrders) {
      const p = products.find(x => x.id === o.product_id)
      if (!p || !o.size) continue
      const guide = parseGuide(p.size_guide) || extractDefaultGuide(sizeGuideMap[p.owner_id], p.category)
      if (!guide) continue
      const r = fitScore(bodyTwin, guide, p.category, p.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
      if (!r?.recommendedSize) continue
      checked++
      const diff = rank.indexOf(r.recommendedSize) - rank.indexOf(o.size)
      if (diff === 0) { right++; catHits[p.category] = (catHits[p.category] || 0) + 1 }
      else if (diff < 0) smaller++
      else larger++
      if (diff !== 0 && !suggestion) suggestion = { product: p, size: rank[rank.indexOf(o.size) + (diff > 0 ? 1 : -1)] || r.recommendedSize }
    }
    if (!checked) return null
    const bestCat = Object.entries(catHits).sort((a, b) => b[1] - a[1])[0]?.[0]
    const ratings = pastOrders.filter(o => o.fit_feedback)
    return { checked, right, smaller, larger, bestCat, suggestion, rated: ratings.length, ratedUp: ratings.filter(o => o.fit_feedback === 'up').length }
  }, [bodyTwin, pastOrders, products, sizeGuideMap])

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
    if (!cm) return { v: 'Not Set', u: '', empty: true }
    return useCm ? { v: Math.round(cm), u: 'cm' } : { v: Math.round(cm * CM_TO_IN), u: 'in' }
  }

  const strip = [
    { l: 'Catalog', s: bodyTwin && counts.scored ? `${fitCount} fit you` : 'Browse pieces', to: '/catalog' },
    { l: 'Saved', s: savedCount != null ? (isMember ? `${savedCount} saved` : `${savedCount} of 10 saves`) : 'Pieces you saved', to: '/saved' },
    { l: 'Orders', s: 'Track your requests', to: '/orders' },
    isMember ? { l: 'Fit History', s: 'Your past fits', to: '/fit-history' } : { l: 'History', s: 'Recently viewed', to: '/history' },
  ]
  const topFits = products.filter(p => Number.isFinite(fitById[p.id])).map(p => ({ p, f: fitById[p.id] })).sort((a, b) => b.f - a.f).slice(0, 8)
  const pct = (n) => counts.scored ? `${Math.max(2, Math.round((n / counts.scored) * 100))}%` : '0%'

  return (
    <div className="portal">
      <div className="dash">
        <header className="dash__head">
          <div>
            <p className="dash__han" lang="ko">마이 페이지</p>
            <h1 className="dash__greeting">{greeting()}, {displayName || 'there'}</h1>
            <p className="ui-pagehead__sub ui-pagehead__sub--inline">Your fit, saved pieces and orders in one place.</p>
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
          {isMember && (
            <section className="dcard dcard--insight" aria-label="Fit Insights">
              <div className="dcard__kicker"><span className="dcard__ko" lang="ko">핏 인사이트</span>Fit Insights<span className="dcard__kicker-sub">From your past orders, with advanced scoring</span></div>
              {insights ? (
                <>
                  <p className="dins__lead">
                    {insights.right === insights.checked
                      ? <>You usually pick the right size. <b>Keep going with your body twin's picks.</b></>
                      : insights.smaller >= insights.larger
                        ? <>You usually need <b>one size smaller</b> than you order. Scores already account for this.</>
                        : <>You usually need <b>one size larger</b> than you order. Scores already account for this.</>}
                  </p>
                  <dl className="dins__facts">
                    <div><dt>Best Size Picked</dt><dd>{insights.right} of {insights.checked} orders</dd></div>
                    {(insights.smaller > 0 || insights.larger > 0) && <div><dt>Better a Size {insights.smaller >= insights.larger ? 'Down' : 'Up'}</dt><dd>{Math.max(insights.smaller, insights.larger)} of {insights.checked} orders</dd></div>}
                    {insights.bestCat && <div><dt>Fits You Best</dt><dd>{insights.bestCat}</dd></div>}
                    <div><dt>Your Fit Ratings</dt><dd>{insights.rated ? `${insights.ratedUp} of ${insights.rated} fit as scored` : 'None yet'}</dd></div>
                  </dl>
                  <div className="dcard__actions">
                    {insights.suggestion && <Link to={`/product/${insights.suggestion.product.id}?size=${insights.suggestion.size}`} className="dbtn dbtn--solid">Shop Size {insights.suggestion.size}</Link>}
                    <Link to="/fit-history" className="dbtn dbtn--line">Open Fit History</Link>
                  </div>
                </>
              ) : (
                <>
                  <p className="dcard__desc">After your first order, this shows which sizes fit you best and where to size up or down.</p>
                  <div className="dcard__actions"><Link to="/catalog" className="dbtn dbtn--line">Browse the Catalog</Link></div>
                </>
              )}
            </section>
          )}

          {/* Body twin */}
          <section className="dcard dcard--twin" aria-label="Body Twin">
            <div className="dtwin__hd2">
              <span className="dcard__kicker"><span className="dcard__ko" lang="ko">내 치수</span>Body Twin</span>
              <span className="dtwin__tools">
                {bodyTwin && (
                  <button className="dtwin__unit" onClick={toggleUnit} aria-label="Switch Units">
                    <span className={useCm ? 'is-on' : ''}>cm</span><span className={!useCm ? 'is-on' : ''}>in</span>
                  </button>
                )}
                {isMember && <span className="dtwin__count">{Math.max(bodyTwins.length, bodyTwin ? 1 : 0)} of {maxTwins} Twins</span>}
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
                    <div key={k} className="dtwin__spec"><span className="dtwin__spec-k">{k}</span>{m.empty
                      ? <button type="button" className="dtwin__spec-add" onClick={onEditTwin}>Add</button>
                      : <span className="dtwin__spec-v">{m.v}{m.u && <i>{m.u}</i>}</span>}</div>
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
            <div className="dcard__kicker"><span className="dcard__ko" lang="ko">핏 점수</span>Fit Score<span className="dcard__kicker-sub">{bodyTwin ? `Scored for ${bodyTwin.name && bodyTwin.name !== 'Me' ? bodyTwin.name : 'your body twin'}${isMember ? ', advanced scoring' : ''}` : 'Needs a body twin'}</span></div>
            {bodyTwin && counts.scored ? (
              <>
                <div className="dfit__row"><span className="dfit__num">{fitCount}</span><span className="dfit__of">of {counts.scored} catalog pieces fit you now</span></div>
                <div className="dfit__seg" aria-hidden="true">
                  {counts.great > 0 && <i className="is-great" style={{ width: pct(counts.great) }} />}{counts.decent > 0 && <i className="is-decent" style={{ width: pct(counts.decent) }} />}{counts.risky > 0 && <i className="is-risky" style={{ width: pct(counts.risky) }} />}
                </div>
                <div className="dfit__legend">
                  <span><i className="is-great" /><b>{counts.great}</b> Great</span>
                  <span><i className="is-decent" /><b>{counts.decent}</b> Decent</span>
                  <span><i className="is-risky" /><b>{counts.risky}</b> Risky</span>
                </div>
              </>
            ) : (
              <p className="dcard__title">{bodyTwin ? 'Scores appear as labels add size charts.' : 'Add your twin to see what fits.'}</p>
            )}
            <div className="dcard__actions">
              <button className={'dbtn ' + ((isMember && insights?.suggestion) || !bodyTwin ? 'dbtn--line' : 'dbtn--solid')} onClick={() => (bodyTwin ? navigate(counts.scored ? '/catalog?fit=1' : '/catalog') : navigate('/demo'))}>
                {bodyTwin && counts.scored ? `Browse the ${fitCount} That Fit` : bodyTwin ? 'Browse the Catalog' : 'Try the Live Demo'}
              </button>
            </div>
          </section>

          {!isMember && (
            <section className="dcard dcard--plan is-free" aria-label="Free and Member">
              <div className="dcard__kicker"><span className="dcard__ko" lang="ko">멤버십</span>Free and Member</div>
              <p className="dins__lead">Member adds Fit Insights from your past orders, advanced scoring and up to 3 body twins for S$9 a month.</p>
              <table className="dcompare">
                <thead><tr><th><span className="sr-only">Feature</span></th><th>Free</th><th>Member</th></tr></thead>
                <tbody>
                  <tr><th>Saved Pieces</th><td>10</td><td>Unlimited</td></tr>
                  <tr><th>Fit Score</th><td>Basic</td><td>Advanced</td></tr>
                  <tr><th>Body Twins</th><td>1</td><td>3</td></tr>
                  <tr><th>Fit Insights</th><td>No</td><td>Yes</td></tr>
                  <tr><th>Early Access</th><td>No</td><td>Yes</td></tr>
                </tbody>
              </table>
              <div className="dcard__actions">
                <button className="dbtn dbtn--line" onClick={onUpgrade}>See Member Plan</button>
              </div>
            </section>
          )}
        </div>

        <div className="dstudio-bar">
          <div className="dstudio-bar__txt">
            <span className="dstudio-bar__t">Try-On Studio</span>
            <span className="dstudio-bar__badge">Coming Soon</span>
            <span className="dstudio-bar__b">Watch any piece drape on your body twin, with a live fit score.</span>
          </div>
          <Link to="/demo" className="dbtn dbtn--line">Preview the Demo</Link>
        </div>

        {products.length > 0 && (
        <div className="dshelf">
          <div className="dshelf__hd">
            <span className="dshelf__title">{recentlyViewed.length || !topFits.length ? 'Recently Viewed' : 'Best Fits for You'}</span>
            <Link to="/catalog" className="dshelf__more">Browse All</Link>
          </div>
          {recentlyViewed.length > 0 ? (
            <div className="dshelf__scroll">
              {recentlyViewed.map(p => {
                const f = fitById[p.id]
                return (
                  <Link key={p.id} to={`/product/${p.id}`} className="dshelf__item">
                    <ProductThumb product={p} className="dshelf__img" hanClass="dshelf__han">
                      {Number.isFinite(f) && <span className={'dshelf__fit ' + (f >= 85 ? 'is-great' : f >= 68 ? 'is-decent' : 'is-risky')}>{f} {f >= 85 ? 'Great' : f >= 68 ? 'Decent' : 'Risky'}</span>}
                    </ProductThumb>
                    <div className="dshelf__brand">{p.brand}</div>
                    <div className="dshelf__name">{p.name}</div>
                    <div className="dshelf__price">S${effectivePrice(p)}</div>
                  </Link>
                )
              })}
            </div>
          ) : topFits.length > 0 ? (
            <div className="dshelf__scroll">
              {topFits.map(({ p, f }) => (
                <Link key={p.id} to={`/product/${p.id}`} className="dshelf__item">
                  <ProductThumb product={p} className="dshelf__img" hanClass="dshelf__han">
                    <span className={'dshelf__fit ' + (f >= 85 ? 'is-great' : f >= 68 ? 'is-decent' : 'is-risky')}>{f} {f >= 85 ? 'Great' : f >= 68 ? 'Decent' : 'Risky'}</span>
                  </ProductThumb>
                  <div className="dshelf__brand">{p.brand}</div>
                  <div className="dshelf__name">{p.name}</div>
                  <div className="dshelf__price">S${effectivePrice(p)}</div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rd-empty dshelf__empty">
              <div className="rd-empty__title">Nothing Viewed Yet</div>
              <p className="rd-empty__sub">Pieces you open show up here.</p>
              <Link to="/catalog" className="dbtn dbtn--line">Browse the Catalog</Link>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  )
}
