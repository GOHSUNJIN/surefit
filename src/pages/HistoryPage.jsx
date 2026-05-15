import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'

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

export default function HistoryPage({ historyItems = [], onToggleSave, savedItems = [], onClearHistory, user, plan }) {
  const groups = groupByDate(historyItems)
  const [selected, setSelected] = useState(null)
  const navigate = useNavigate()

  return (
    <div className="catalog-page">
      <div className="catalog-page__head">
        <div className="catalog-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>History</span>
        </div>
        <div className="catalog-page__title-row">
          <div>
            <div className="section__kicker"><span>BROWSE HISTORY</span></div>
            <h1 className="catalog-page__title">Recently<br/><em>added.</em></h1>
          </div>
          {historyItems.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
              <p className="catalog-page__sub" style={{ textAlign: 'right', margin: 0 }}>
                {historyItems.length} {historyItems.length === 1 ? 'item' : 'items'} in your history.
              </p>
              <button
                onClick={onClearHistory}
                style={{
                  fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: 'var(--ink-3)', background: 'none', border: '1px solid var(--hairline)',
                  padding: '7px 14px', cursor: 'pointer', transition: 'all 150ms',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--ink-3)'; e.currentTarget.style.color = 'var(--ink)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--hairline)'; e.currentTarget.style.color = 'var(--ink-3)' }}
              >Clear history</button>
            </div>
          )}
        </div>
      </div>

      {historyItems.length === 0 ? (
        <div className="catalog-page__empty">
          <div style={{ marginBottom: 24 }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <circle cx="20" cy="20" r="16" stroke="var(--hairline)" strokeWidth="1.5"/>
              <path d="M20 12v9l6 4" stroke="var(--hairline)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="catalog-page__empty-title">No history yet</div>
          <div className="catalog-page__empty-sub">Items you add to cart will appear here.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse catalog <span className="btn__arrow">→</span>
          </Link>
        </div>
      ) : (
        <div className="history-page">
          {groups.map(([date, items]) => (
            <div key={date} className="history-group">
              <div className="history-group__date">{date}</div>
              <div className="catalog-page__grid">
                {items.map((item, i) => {
                  const tone = TONE_MAP[item.category] || '#2a2622'
                  const isSaved = savedItems.includes(item.id)
                  return (
                    <div key={item.id + '-' + i} className="cproduct">
                      <div
                        className="cproduct__visual"
                        style={{ '--cat-tone': tone }}
                        onClick={() => navigate(`/product/${item.id}`)}
                      >
                        <div className="cproduct__visual-inner" />
                        {item.garment_image_url
                          ? <img src={item.garment_image_url} alt={item.name} className="cproduct__img" />
                          : <GarmentSilhouette type={item.category} />
                        }
                        <span className="cproduct__han">{item.han}</span>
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
                      <div className="cproduct__meta" style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${item.id}`)}>
                        {item.owner_id
                          ? <Link to={`/brand/${item.owner_id}`} className="cproduct__brand cproduct__brand--link" onClick={e => e.stopPropagation()}>{item.brand}</Link>
                          : <div className="cproduct__brand">{item.brand}</div>
                        }
                        <div className="cproduct__name">{item.name}</div>
                        <div className="cproduct__footer">
                          <span className="cproduct__price">S${item.price}</span>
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
      )}

      <ProductModal
        product={selected}
        isSaved={savedItems.includes(selected?.id)}
        onToggleSave={onToggleSave}
        onClose={() => setSelected(null)}
        user={user}
      />
    </div>
  )
}
