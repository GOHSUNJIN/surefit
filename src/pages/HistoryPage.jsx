import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'
import { useProducts } from '../lib/useProducts.js'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide, extractDefaultGuide } from '../lib/parseGuide.js'

function groupByDate(items) {
  const groups = {}
  items.forEach(item => {
    const d = new Date(item.addedAt)
    const key = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    if (!groups[key]) groups[key] = []
    groups[key].push(item)
  })
  return Object.entries(groups)
}

const SCORE_LABEL = { good: 'Great fit', ok: 'Decent fit', poor: 'May not fit' }

export default function HistoryPage({ historyItems = [], onToggleSave, savedItems = [], onClearHistory, onRemoveHistory, user, plan, bodyTwin }) {
  usePageTitle('History')
  const [selected, setSelected] = useState(null)
  const [fitFilter, setFitFilter] = useState(false)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 24
  const navigate = useNavigate()
  const { sizeGuideMap } = useProducts()

  const fitScoreMap = useMemo(() => {
    if (!bodyTwin) return {}
    const map = {}
    const seen = new Set()
    for (const item of historyItems) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      const guide = parseGuide(item.size_guide) || extractDefaultGuide(sizeGuideMap[item.owner_id], item.category)
      if (!guide) continue
      const pSizes = item.variants?.length ? [...new Set(item.variants.flatMap(v => v.sizes || []))] : (item.sizes || [])
      const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
      if (!Object.keys(fg).length) continue
      const result = fitScore(bodyTwin, fg, item.category, item.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
      if (result) map[item.id] = { score: result.score, size: result.recommendedSize }
    }
    return map
  }, [bodyTwin, historyItems, sizeGuideMap])

  const filteredItems = useMemo(() => {
    if (!fitFilter || !bodyTwin) return historyItems
    return historyItems.filter(item => (fitScoreMap[item.id]?.score ?? 0) >= 60)
  }, [historyItems, fitFilter, bodyTwin, fitScoreMap])

  useEffect(() => setPage(1), [fitFilter])

  const pageCount = Math.ceil(filteredItems.length / PAGE_SIZE)
  const pagedItems = filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const groups = groupByDate(pagedItems)

  return (
    <div className="history-page">
      <div className="history-page__head">
        <div className="history-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>History</span>
        </div>

        <div className="history-page__hero">
          <div>
            <div className="section__kicker" style={{ marginBottom: 18 }}><span>BROWSE HISTORY</span></div>
            <h1 className="history-page__title">Recently<br/><em>viewed.</em></h1>
          </div>
          {historyItems.length > 0 && (
            <div className="history-page__hero-right">
              <div className="history-page__big-num">{historyItems.length}</div>
              <div className="history-page__num-label">{historyItems.length === 1 ? 'item' : 'items'} in history</div>
              <button className="history-page__clear-btn" onClick={onClearHistory}>Clear history</button>
            </div>
          )}
        </div>
      </div>

      {historyItems.length === 0 ? (
        <div className="saved-page__empty">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="28" stroke="var(--hairline)" strokeWidth="1"/>
            <circle cx="32" cy="32" r="16" stroke="var(--ink-3)" strokeWidth="1.5"/>
            <path d="M32 20v13l8 5" stroke="var(--ink-3)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 32a18 18 0 013-10" stroke="var(--hairline)" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          <div className="saved-page__empty-title">No history yet</div>
          <div className="saved-page__empty-sub">Items you view will appear here.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse catalog <span className="btn__arrow">→</span>
          </Link>
        </div>
      ) : (
        <>
          {bodyTwin && (
            <div className="saved-page__toolbar">
              <div className="saved-page__filters">
                <button
                  onClick={() => setFitFilter(v => !v)}
                  className={'catalog-page__filter catalog-page__filter--fit' + (fitFilter ? ' is-on' : '')}
                >✦ Fits me</button>
              </div>
              <div className="saved-page__filter-count">
                {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
              </div>
            </div>
          )}
          {groups.length === 0 ? (
            <div className="saved-page__empty" style={{ paddingTop: 40 }}>
              <div className="saved-page__empty-title">Nothing fits your twin</div>
              <div className="saved-page__empty-sub">Try adjusting your fit preference or browse more.</div>
              <button className="btn btn--ghost" onClick={() => setFitFilter(false)} style={{ fontSize: 13 }}>Show all history</button>
            </div>
          ) : (
          <>
          <div className="history-page__groups">
            {groups.map(([date, items]) => (
            <div key={date} className="history-group">
              <div className="history-group__date">
                <span className="history-group__date-label">{date}</span>
                <span className="history-group__date-count">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
              </div>
              <div className="catalog-page__grid">
                {items.map((item, i) => {
                  const tone = TONE_MAP[item.category] || '#2a2622'
                  const isSaved = savedItems.includes(item.id)
                  return (
                    <div key={item.id + '-' + i} className="cproduct">
                      <div
                        className="cproduct__visual"
                        style={{ '--cat-tone': tone }}
                        onClick={() => navigate(`/product/${item.id}`, { state: { from: 'History', backTo: '/history' } })}
                      >
                        <button
                          className="history-item__remove"
                          onClick={e => { e.stopPropagation(); onRemoveHistory?.(item.id) }}
                          aria-label="Remove from history"
                        >×</button>
                        <div className="cproduct__visual-inner" />
                        {item.garment_image_url
                          ? <img src={item.garment_image_url} alt={item.name} className="cproduct__img" loading="lazy" />
                          : <GarmentSilhouette type={item.category} />
                        }
                        <span className="cproduct__han">{item.han}</span>
                        {item.featured && <span className="cproduct__featured-badge">Featured</span>}
                        {fitScoreMap[item.id] != null && (
                          <span
                            className={`cproduct__fit-overlay cproduct__fit-overlay--${scoreColor(fitScoreMap[item.id].score)}`}
                            title={`${SCORE_LABEL[scoreColor(fitScoreMap[item.id].score)]} · Size ${fitScoreMap[item.id].size}`}
                          >
                            {fitScoreMap[item.id].score} · {fitScoreMap[item.id].size}
                          </span>
                        )}
                        {plan !== 'admin' && plan !== 'master' && plan !== 'business' && (
                          <button
                            className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                            onClick={e => { e.stopPropagation(); onToggleSave?.(item.id, item) }}
                            aria-label={isSaved ? 'Remove from saved' : 'Save'}
                          >
                            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                              <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                                stroke="currentColor" strokeWidth="1.3"
                                fill={isSaved ? 'currentColor' : 'none'}/>
                            </svg>
                          </button>
                        )}
                        <button
                          className="cproduct__quickview"
                          onClick={e => { e.stopPropagation(); setSelected(item) }}
                        >
                          Quick view
                        </button>
                      </div>
                      <div className="cproduct__meta" style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${item.id}`, { state: { from: 'History', backTo: '/history' } })}>
                        {(item.is_new || (item.sale_price && (!item.sale_ends_at || new Date(item.sale_ends_at) > new Date()))) && (
                          <div className="cproduct__tags">
                            {item.is_new && <span className="cproduct__tag cproduct__tag--new">New</span>}
                            {item.sale_price && (!item.sale_ends_at || new Date(item.sale_ends_at) > new Date()) && <span className="cproduct__tag cproduct__tag--sale">Sale</span>}
                          </div>
                        )}
                        {item.owner_id
                          ? <Link to={`/brand/${item.owner_id}`} className="cproduct__brand cproduct__brand--link" onClick={e => e.stopPropagation()}>{item.brand}</Link>
                          : <div className="cproduct__brand">{item.brand}</div>
                        }
                        <div className="cproduct__name">{item.name}</div>
                        <div className="cproduct__footer">
                          {item.sale_price && (!item.sale_ends_at || new Date(item.sale_ends_at) > new Date()) ? (
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                              <span className="cproduct__price cproduct__price--sale">S${item.sale_price}</span>
                              <span className="cproduct__price--orig">S${item.price}</span>
                            </div>
                          ) : (
                            <span className="cproduct__price">S${item.price}</span>
                          )}
                          {item.swatches?.length > 0
                            ? (
                              <div className="cproduct__swatches">
                                {item.swatches.slice(0, 5).map(c => (
                                  <span key={c} className="cproduct__swatch-dot" style={{ background: c }} title={c} />
                                ))}
                                {item.swatches.length > 5 && (
                                  <span className="cproduct__swatch-more">+{item.swatches.length - 5}</span>
                                )}
                              </div>
                            )
                            : <span className="cproduct__cat">{item.category}</span>
                          }
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
          </div>
          {pageCount > 1 && (
            <div className="pagination">
              <button className="pagination__btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
              <span className="pagination__info">{page} / {pageCount} · {filteredItems.length} items</span>
              <button className="pagination__btn" onClick={() => setPage(p => Math.min(pageCount, p + 1))} disabled={page === pageCount}>Next →</button>
            </div>
          )}
          </>
          )}
        </>
      )}

      <ProductModal
        product={selected}
        isSaved={savedItems.includes(selected?.id)}
        onToggleSave={onToggleSave}
        onClose={() => setSelected(null)}
        user={user}
        plan={plan}
        bodyTwin={bodyTwin}
        sizeGuideMap={sizeGuideMap}
      />
    </div>
  )
}
