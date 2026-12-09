import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide } from '../lib/parseGuide.js'

// ─── Constants ───────────────────────────────────────────────────────────────

const FIT_FILTERS = [
  { key: 'all',   label: 'All' },
  { key: 'good',  label: 'Great' },
  { key: 'fair',  label: 'Decent' },
  { key: 'poor',  label: 'Risky' },
  { key: 'none',  label: 'No Score' },
]

const SCORE_LABELS = {
  good: 'Great fit',
  ok:   'Decent fit',
  poor: 'Risky fit',
}

const SCORE_COLORS = {
  good: 'var(--ink)',
  ok:   'var(--ink-2)',
  poor: 'var(--accent-text)',
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreBucket(score) {
  if (score == null) return 'none'
  if (score >= 85)   return 'good'
  if (score >= 68)   return 'fair'
  return 'poor'
}

function scoreColorHex(score) {
  if (score == null) return 'var(--ink-3)'
  if (score >= 85)   return SCORE_COLORS.good
  if (score >= 68)   return SCORE_COLORS.ok
  return SCORE_COLORS.poor
}

function scoreLabelText(score) {
  if (score == null) return null
  if (score >= 85)   return 'Great fit'
  if (score >= 68)   return 'Decent fit'
  return 'Risky fit'
}

function computeItemScore(order, productGuideMap, bodyTwin) {
  if (!bodyTwin || !order.size || !order.product_id) return null
  const prod  = productGuideMap[order.product_id]
  if (!prod) return null
  const guide = parseGuide(prod.size_guide)
  if (!guide || !guide[order.size]) return null
  const result = fitScore(bodyTwin, guide, prod.category, prod.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
  return result?.allSizes?.[order.size]?.overall ?? null
}

function buildVerdict(score, order, productGuideMap, bodyTwin) {
  if (!bodyTwin || !order.size || !order.product_id) return null
  const prod = productGuideMap[order.product_id]
  if (!prod) return null
  const guide = parseGuide(prod.size_guide)
  if (!guide || !guide[order.size]) return null
  const result = fitScore(bodyTwin, guide, prod.category, prod.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
  // Point to a better size rather than repeating the best size's verdict.
  if (!result?.recommendedSize || result.recommendedSize === order.size) return null
  const next = stepToward(order.size, result.recommendedSize)
  return `size ${next} would fit better`
}

const SIZE_STEPS = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
// Point one size towards the best fit, never jump two
function stepToward(from, to) {
  const a = SIZE_STEPS.indexOf(from), b = SIZE_STEPS.indexOf(to)
  if (a === -1 || b === -1 || a === b) return to
  return SIZE_STEPS[a + (b > a ? 1 : -1)]
}

function betterSize(order, productGuideMap, bodyTwin) {
  if (!bodyTwin || !order.size || !order.product_id) return null
  const prod = productGuideMap[order.product_id]
  const guide = prod && parseGuide(prod.size_guide)
  if (!guide || !guide[order.size]) return null
  const result = fitScore(bodyTwin, guide, prod.category, prod.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
  return result?.recommendedSize && result.recommendedSize !== order.size ? stepToward(order.size, result.recommendedSize) : null
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function FitScoreBadge({ score }) {
  if (score == null) {
    return (
      <span className="fit-history__badge fit-history__badge--none">–</span>
    )
  }
  const tone = score >= 85 ? 'good' : score >= 68 ? 'ok' : 'poor'
  const word = tone === 'good' ? 'Great' : tone === 'ok' ? 'Decent' : 'Risky'
  return (
    <span className={`fit-history__badge fit-history__badge--${tone}`} aria-label={`Fit score ${score}, ${word.toLowerCase()} fit`}>
      {score}<small>{word}</small>
    </span>
  )
}

function FeedbackIcon({ feedback }) {
  if (feedback === 'up') {
    return (
      <span className="fit-history__feedback fit-history__feedback--up" title="You said it fits as scored">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M10 14H4.5A1.5 1.5 0 013 12.5V8a1.5 1.5 0 011.5-1.5H6L8 2l.5.5c.5.5.5 1.5.5 2.5v1.5H13a1 1 0 011 1l-1 5a1 1 0 01-1 .5H10z"
            stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
        </svg>
        Fits as Scored
      </span>
    )
  }
  if (feedback === 'down') {
    return (
      <span className="fit-history__feedback fit-history__feedback--down" title="You said it didn't fit">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M6 2H11.5A1.5 1.5 0 0113 3.5V8a1.5 1.5 0 01-1.5 1.5H10L8 14l-.5-.5C7 13 7 12 7 11V9.5H3a1 1 0 01-1-1l1-5a1 1 0 011-.5H6z"
            stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="none"/>
        </svg>
        Didn't Fit
      </span>
    )
  }
  return null
}

function SkeletonRows() {
  return (
    <div className="fit-history__list">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="fit-history__row fit-history__row--skeleton">
          <div className="skeleton-block" style={{ width: 52, height: 64, flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="skeleton-line" style={{ width: '55%' }} />
            <div className="skeleton-line" style={{ width: '35%' }} />
          </div>
          <div className="skeleton-block" style={{ width: 38, height: 24, borderRadius: 3 }} />
        </div>
      ))}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function FitHistoryPage({ user, bodyTwin }) {
  usePageTitle('Fit History')

  const [orders, setOrders]           = useState([])
  const [productGuideMap, setProductGuideMap] = useState({})
  const [loading, setLoading]         = useState(true)
  const [fitFilter, setFitFilter]     = useState('all')
  const [catFilter, setCatFilter]     = useState('all')

  // ── Fetch orders + products ──────────────────────────────────────────────
  useEffect(() => {
    if (!user) return
    supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(data || [])
        setLoading(false)
        const ids = [...new Set((data || []).map(o => o.product_id).filter(Boolean))]
        if (!ids.length) return
        supabase
          .from('products')
          .select('id, size_guide, category, fabric_type')
          .in('id', ids)
          .then(({ data: prods }) => {
            const map = {}
            for (const p of prods || []) map[p.id] = p
            setProductGuideMap(map)
          })
      })
  }, [user])

  // ── Group by group_id (fallback to id), newest first ────────────────────
  const orderGroups = useMemo(() => {
    const map = {}
    for (const order of orders) {
      const key = order.group_id || order.id
      if (!map[key]) {
        map[key] = { groupId: key, orders: [], created_at: order.created_at }
      }
      map[key].orders.push(order)
    }
    return Object.values(map).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }, [orders])

  // ── Compute fit scores per line item ─────────────────────────────────────
  const scoreMap = useMemo(() => {
    if (!bodyTwin || !Object.keys(productGuideMap).length) return {}
    const map = {}
    for (const order of orders) {
      if (order.product_id && order.size) {
        map[order.id] = computeItemScore(order, productGuideMap, bodyTwin)
      }
    }
    return map
  }, [orders, productGuideMap, bodyTwin])

  // ── Derive available categories ───────────────────────────────────────────
  const categories = useMemo(() => {
    const cats = new Set()
    for (const o of orders) {
      const cat = productGuideMap[o.product_id]?.category || o.category
      if (cat) cats.add(cat)
    }
    return ['all', ...Array.from(cats).sort()]
  }, [orders, productGuideMap])

  // ── Summary stats ─────────────────────────────────────────────────────────
  const { totalOrders, goodFitPct, greatCount } = useMemo(() => {
    const total = orderGroups.length
    if (!total) return { totalOrders: 0, goodFitPct: 0, greatCount: 0 }
    const scoredOrders = orderGroups.filter(g => {
      const scores = g.orders.map(o => scoreMap[o.id]).filter(s => s != null)
      return scores.length > 0 && scores.some(s => s >= 85)
    })
    return { totalOrders: total, goodFitPct: Math.round((scoredOrders.length / total) * 100), greatCount: scoredOrders.length }
  }, [orderGroups, scoreMap])

  // ── Filtered groups ───────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return orderGroups.filter(group => {
      // Category filter: check if any item in the group matches
      if (catFilter !== 'all') {
        const hasCat = group.orders.some(o => {
          const cat = productGuideMap[o.product_id]?.category || o.category
          return cat === catFilter
        })
        if (!hasCat) return false
      }

      // Fit filter
      if (fitFilter === 'all') return true
      if (fitFilter === 'none') {
        return group.orders.every(o => scoreMap[o.id] == null)
      }
      return group.orders.some(o => {
        const s = scoreMap[o.id]
        if (fitFilter === 'good') return s != null && s >= 85
        if (fitFilter === 'fair') return s != null && s >= 68 && s < 85
        if (fitFilter === 'poor') return s != null && s < 68
        return true
      })
    })
  }, [orderGroups, fitFilter, catFilter, scoreMap, productGuideMap])

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="fit-history-page">

      {/* Header */}
      <div className="fit-history__header">
        <div className="fit-history__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Fit History</span>
        </div>

        <div className="fit-history__hero">
          <div>
            <p className="page-han" lang="ko">핏 기록</p>
            <h1 className="fit-history__title">Fit History</h1>
            <p className="ui-pagehead__sub ui-pagehead__sub--inline">How each piece you ordered fitted, and the size to pick next time.</p>
          </div>
          {!loading && totalOrders > 0 && (
            <div className="fit-history__hero-right">
              <div className="fit-history__big-num">{totalOrders}</div>
              <div className="fit-history__num-label">{totalOrders === 1 ? 'Order' : 'Orders'}</div>
            </div>
          )}
        </div>
      </div>

      {/* Stats bar */}
      {!loading && totalOrders > 0 && (
        <div className="fit-history__stats">
          <span className="fit-history__stats-text">
            <strong>{totalOrders}</strong> {totalOrders === 1 ? 'order' : 'orders'}
          </span>
          {bodyTwin && (
            <>
              <span className="fit-history__stats-sep">·</span>
              <span className="fit-history__stats-text">
                <strong>{greatCount} of {totalOrders}</strong> Great
              </span>
            </>
          )}
          {!bodyTwin && (
            <>
              <span className="fit-history__stats-sep">·</span>
              <span className="fit-history__stats-hint">
                <Link to="/account">Set up your body twin</Link> to see fit scores
              </span>
            </>
          )}
        </div>
      )}

      {/* Filters */}
      {!loading && totalOrders > 0 && (
        <div className="fit-history__filters">
          {/* Fit filter chips */}
          <div className="fit-history__filter-group">
            <span className="fit-history__filter-label">Fit</span>
            {FIT_FILTERS.map(f => (
              <button
                key={f.key}
                className={'fit-history__chip' + (fitFilter === f.key ? ' is-active' : '')}
                onClick={() => setFitFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Category filter */}
          {categories.length > 2 && (
            <div className="fit-history__filter-group">
              <span className="fit-history__filter-label">Category</span>
              {categories.map(cat => (
                <button
                  key={cat}
                  className={'fit-history__chip' + (catFilter === cat ? ' is-active' : '')}
                  onClick={() => setCatFilter(cat)}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Body */}
      {loading ? (
        <SkeletonRows />
      ) : totalOrders === 0 ? (
        <div className="saved-page__empty">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M14 20c0-5.523 4.477-10 10-10s10 4.477 10 10"
              stroke="var(--ink-3)" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M8 20h32l-3.5 22H11.5L8 20z"
              stroke="var(--ink-3)" strokeWidth="1.5" strokeLinejoin="round"/>
          </svg>
          <div className="saved-page__empty-title">No Orders Yet</div>
          <div className="saved-page__empty-sub">
            Once you place an order, your fit scores will appear here.
          </div>
          <Link to="/catalog" className="btn btn--solid"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse Catalog
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="saved-page__empty" style={{ paddingTop: 48 }}>
          <div className="saved-page__empty-title">No Orders Match</div>
          <div className="saved-page__empty-sub">Try a different fit or category filter.</div>
          <button
            className="btn btn--ghost"
            onClick={() => { setFitFilter('all'); setCatFilter('all') }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="fit-history__list">
          {filtered.map(group => (
            <div key={group.groupId} className="fit-history__group">
              {/* Group date header */}
              <div className="fit-history__group-date">
                <span className="fit-history__group-ref">#{group.groupId.slice(-8).toUpperCase()}</span>
                <span className="fit-history__group-time">
                  {new Date(group.created_at).toLocaleDateString('en-SG', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  })}
                </span>
              </div>

              {/* Line items */}
              {group.orders.map(order => {
                const itemScore   = scoreMap[order.id] ?? null
                const bucket      = itemScore != null ? scoreColor(itemScore) : null
                const verdict     = buildVerdict(order, order, productGuideMap, bodyTwin)
                const verdictText = scoreLabelText(itemScore)
                const prod        = productGuideMap[order.product_id]
                const category    = prod?.category || order.category

                return (
                  <div key={order.id} className="fit-history__row">
                    {/* Thumbnail */}
                    <div className="fit-history__thumb">
                      {order.product_image_url
                        ? <img src={order.product_image_url} alt={order.product_name} className="fit-history__thumb-img" />
                        : <div className="fit-history__thumb-placeholder">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                              stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                              <rect x="3" y="3" width="18" height="18" rx="1"/>
                              <path d="M3 9h18M9 21V9"/>
                            </svg>
                          </div>
                      }
                    </div>

                    {/* Info */}
                    <div className="fit-history__info">
                      <div className="fit-history__product-name">
                        <Link to={`/product/${order.product_id}`} className="fit-history__product-link">
                          {order.product_name}
                        </Link>
                      </div>
                      <div className="fit-history__attrs">
                        {order.size && (
                          <span className="fit-history__attr">Size {order.size}</span>
                        )}
                        {order.color && !/^#|^rgb/i.test(order.color) && (
                          <span className="fit-history__attr" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <span style={{
                              width: 10, height: 10, borderRadius: 0,
                              background: order.color, border: '1px solid var(--hairline)', flexShrink: 0,
                            }} />
                            {/^#|^rgb/i.test(order.color) ? <span className="sr-only">Colour</span> : order.color}
                          </span>
                        )}
                        {category && (
                          <span className="fit-history__attr fit-history__attr--cat">{category}</span>
                        )}
                      </div>
                      {/* Verdict text */}
                      {bodyTwin && verdictText && (
                        <div className="fit-history__verdict" style={{ color: scoreColorHex(itemScore) }}>
                          {verdictText}
                          {bucket === 'ok' || bucket === 'poor'
                            ? buildVerdict(order, order, productGuideMap, bodyTwin)
                              ? `, ${buildVerdict(order, order, productGuideMap, bodyTwin)}`
                              : null
                            : null
                          }
                        </div>
                      )}
                      {bodyTwin && (bucket === 'ok' || bucket === 'poor') && betterSize(order, productGuideMap, bodyTwin) && (
                        <Link to={`/product/${order.product_id}?size=${betterSize(order, productGuideMap, bodyTwin)}`} className="fit-history__shop">
                          Shop Size {betterSize(order, productGuideMap, bodyTwin)}
                        </Link>
                      )}
                    </div>

                    {/* Score + feedback */}
                    <div className="fit-history__right">
                      {bodyTwin && <FitScoreBadge score={itemScore} />}
                      {order.fit_feedback && (
                        <FeedbackIcon feedback={order.fit_feedback} />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
