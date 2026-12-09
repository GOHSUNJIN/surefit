import { useState, useMemo, useEffect } from 'react'

const SCORE_LABEL = { good: 'Great fit', ok: 'Decent fit', poor: 'May not fit' }
import { Link, useNavigate } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'
import { TONE_MAP } from '../lib/products.js'
import { useProducts } from '../lib/useProducts.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide, extractDefaultGuide } from '../lib/parseGuide.js'

function ProductSkeleton() {
  return (
    <div className="cproduct cproduct--skeleton" aria-hidden="true">
      <div className="cproduct__visual skeleton-block" />
      <div className="cproduct__meta">
        <div className="skeleton-line" style={{ width: '38%', marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: '72%', marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: '28%' }} />
      </div>
    </div>
  )
}

export default function SavedPage({ savedItems = [], onToggleSave, user, plan, onAddToHistory, bodyTwin }) {
  usePageTitle('Saved')
  const { products, loading, sizeGuideMap } = useProducts()
  const saved = products.filter(p => savedItems.includes(p.id))
  const [selected, setSelected] = useState(null)
  const [activeCategory, setActiveCategory] = useState('All')
  const [fitFilter, setFitFilter] = useState(false)
  const [sort, setSort] = useState('default')
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 24
  const navigate = useNavigate()

  const categories = useMemo(() => {
    const cats = [...new Set(saved.map(p => p.category).filter(Boolean))].sort()
    return cats.length > 1 ? ['All', ...cats] : cats
  }, [saved])

  const fitScoreMap = useMemo(() => {
    if (!bodyTwin) return {}
    const map = {}
    for (const p of saved) {
      const guide = parseGuide(p.size_guide) || extractDefaultGuide(sizeGuideMap[p.owner_id], p.category)
      if (!guide) continue
      const pSizes = p.variants?.length ? [...new Set(p.variants.flatMap(v => v.sizes || []))] : (p.sizes || [])
      const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
      if (!Object.keys(fg).length) continue
      const result = fitScore(bodyTwin, fg, p.category, p.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
      if (result) map[p.id] = { score: result.score, size: result.recommendedSize }
    }
    return map
  }, [bodyTwin, saved, sizeGuideMap])

  const filtered = useMemo(() => {
    let list = activeCategory === 'All' ? saved : saved.filter(p => p.category === activeCategory)
    if (fitFilter && bodyTwin) list = list.filter(p => (fitScoreMap[p.id]?.score ?? 0) >= 60)
    if (sort === 'fit-score') list = [...list].sort((a, b) => (fitScoreMap[b.id]?.score ?? -1) - (fitScoreMap[a.id]?.score ?? -1))
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    return list
  }, [saved, activeCategory, fitFilter, bodyTwin, fitScoreMap, sort])

  useEffect(() => setPage(1), [activeCategory, fitFilter, sort])

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const savedFitCount = useMemo(() => {
    if (!bodyTwin) return null
    return Object.values(fitScoreMap).filter(v => v.score >= 60).length
  }, [bodyTwin, fitScoreMap])

  if (loading) {
    return (
      <div className="saved-page">
        <div className="saved-page__head">
          <div className="saved-page__breadcrumb">
            <Link to="/" className="catalog-page__back">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              Home
            </Link>
            <span className="catalog-page__sep">/</span>
            <span>Saved</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 32 }}>
            <div className="skeleton-line" style={{ width: 80, height: 10 }} />
            <div className="skeleton-line" style={{ width: 220, height: 44 }} />
          </div>
        </div>
        <div className="catalog-page__grid">
          {Array.from({ length: 8 }).map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div className="saved-page">
      <div className="saved-page__head">
        <div className="saved-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Saved</span>
        </div>

        <div className="saved-page__hero">
          <div>
            <p className="page-han" lang="ko">찜한 상품</p>
            <h1 className="saved-page__title">Saved</h1>
            <p className="ui-pagehead__sub ui-pagehead__sub--inline">Pieces you saved, with their fit scores.</p>
            {plan !== 'member' && plan !== 'admin' && plan !== 'master' && <p className="saved-page__limit">{saved.length} of 10 saved on the Free plan</p>}
          </div>
          {saved.length > 0 && (
            <div className="saved-page__hero-right">
              <div className="saved-page__big-num">{saved.length}</div>
              <div className="saved-page__num-label">{saved.length === 1 ? 'piece' : 'pieces'} saved</div>
              {savedFitCount !== null && (
                <div className="saved-page__fit-count">{savedFitCount} fit you</div>
              )}
              <Link to="/catalog" className="saved-page__browse-link">Browse the Catalog</Link>
            </div>
          )}
        </div>
      </div>

      {saved.length === 0 ? (
        <div className="saved-page__empty">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="28" stroke="var(--hairline)" strokeWidth="1"/>
            <path d="M32 48L13 29a12 12 0 0117-17 3 3 0 001 1 3 3 0 001-1 12 12 0 0117 17L32 48z" stroke="var(--ink-3)" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
            <path d="M22 20c-3 1-5 4-5 7" stroke="var(--ink-4, var(--hairline))" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          <div className="saved-page__empty-title">Nothing Saved Yet</div>
          <div className="saved-page__empty-sub">Tap the heart on any piece to keep it here with its fit score.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse the Catalog
          </Link>
        </div>
      ) : (
        <>
          {(plan === 'free' || plan === 'member') ? (
            bodyTwin && (
              <div className="saved-page__toolbar">
                <div className="saved-page__filters">
                  <button
                    onClick={() => setFitFilter(v => !v)}
                    className={'catalog-page__filter catalog-page__filter--fit' + (fitFilter ? ' is-on' : '')}
                  >✦ Fits me</button>
                </div>
                <div className="saved-page__filter-count">
                  {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
                </div>
              </div>
            )
          ) : (categories.length > 1 || bodyTwin) && (
            <div className="saved-page__toolbar">
              <div className="saved-page__filters">
                {bodyTwin && (
                  <button
                    onClick={() => setFitFilter(v => !v)}
                    className={'catalog-page__filter catalog-page__filter--fit' + (fitFilter ? ' is-on' : '')}
                  >✦ Fits me</button>
                )}
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={'catalog-page__filter' + (cat === activeCategory ? ' is-on' : '')}
                  >{cat}</button>
                ))}
              </div>
              <div className="saved-page__filter-count">
                {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
                {activeCategory !== 'All' && <span> in {activeCategory}</span>}
              </div>
              <select
                className="catalog-page__sort"
                value={sort}
                onChange={e => setSort(e.target.value)}
              >
                <option value="default">Default</option>
                {bodyTwin && <option value="fit-score">Best Fit</option>}
                <option value="price-asc">Price: Low–High</option>
                <option value="price-desc">Price: High–Low</option>
              </select>
            </div>
          )}

          {filtered.length === 0 && fitFilter && (
            <div className="saved-page__fit-empty">
              <div className="saved-page__fit-empty-title">Nothing Fits Your Twin</div>
              <div className="saved-page__fit-empty-sub">Your saved pieces don't match your current body twin measurements.</div>
              <button className="btn btn--ghost" onClick={() => setFitFilter(false)}>Show All Saved</button>
            </div>
          )}

          <div className="catalog-page__grid">
            {paginated.map(product => {
              const tone = TONE_MAP[product.category] || '#2a2622'
              const isSaved = savedItems.includes(product.id)

              return (
                <div key={product.id} className="cproduct">
                  <div
                    className="cproduct__visual"
                    style={{ '--cat-tone': tone }}
                    onClick={() => navigate(`/product/${product.id}`, { state: { from: 'Saved', backTo: '/saved' } })}
                  >
                    <div className="cproduct__visual-inner" />
                    {product.garment_image_url
                      ? <img src={product.garment_image_url} alt={product.name} className="cproduct__img" loading="lazy" />
                      : <GarmentSilhouette type={product.category} />
                    }
                    <span className="cproduct__han">{product.han}</span>
                    {product.featured && <span className="cproduct__featured-badge">Featured</span>}
                    {fitScoreMap[product.id] != null && (
                      <span
                        className={`cproduct__fit-overlay cproduct__fit-overlay--${scoreColor(fitScoreMap[product.id].score)}`}
                        title={`${SCORE_LABEL[scoreColor(fitScoreMap[product.id].score)]}, Size ${fitScoreMap[product.id].size}`}
                      >
                        {fitScoreMap[product.id].score} in {fitScoreMap[product.id].size}
                      </span>
                    )}
                    {plan !== 'admin' && plan !== 'master' && plan !== 'business' && (
                      <button
                        className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                        onClick={e => { e.stopPropagation(); onToggleSave?.(product.id) }}
                        aria-label="Remove from Saved"
                      >
                        <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                          <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                            stroke="currentColor" strokeWidth="1.3" fill="currentColor"/>
                        </svg>
                      </button>
                    )}
                    <button
                      className="cproduct__quickview"
                      onClick={e => { e.stopPropagation(); setSelected(product); onAddToHistory?.(product) }}
                    >
                      Quick View
                    </button>
                  </div>
                  <div className="cproduct__meta" style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${product.id}`, { state: { from: 'Saved', backTo: '/saved' } })}>
                    {(product.is_new || (product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()))) && (
                      <div className="cproduct__tags">
                        {product.is_new && <span className="cproduct__tag cproduct__tag--new">New</span>}
                        {product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()) && <span className="cproduct__tag cproduct__tag--sale">Sale</span>}
                      </div>
                    )}
                    {product.owner_id
                      ? <Link to={`/brand/${product.owner_id}`} className="cproduct__brand cproduct__brand--link" onClick={e => e.stopPropagation()}>{product.brand}</Link>
                      : <div className="cproduct__brand">{product.brand}</div>
                    }
                    <div className="cproduct__name">{product.name}</div>
                    <div className="cproduct__footer">
                      {product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()) ? (
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                          <span className="cproduct__price cproduct__price--sale">S${product.sale_price}</span>
                          <span className="cproduct__price--orig">S${product.price}</span>
                        </div>
                      ) : (
                        <span className="cproduct__price">S${product.price}</span>
                      )}
                      {product.swatches?.length > 0
                        ? (
                          <div className="cproduct__swatches">
                            {product.swatches.slice(0, 5).map(c => (
                              <span key={c} className="cproduct__swatch-dot" style={{ background: c }} title={c} />
                            ))}
                            {product.swatches.length > 5 && (
                              <span className="cproduct__swatch-more">+{product.swatches.length - 5}</span>
                            )}
                          </div>
                        )
                        : <span className="cproduct__cat">{product.category}</span>
                      }
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          {pageCount > 1 && (
            <div className="pagination">
              <button className="pagination__btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
              <span className="pagination__info">{page} / {pageCount}</span>
              <button className="pagination__btn" onClick={() => setPage(p => Math.min(pageCount, p + 1))} disabled={page === pageCount}>Next</button>
            </div>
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
