import { Link } from 'react-router-dom'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'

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

export default function HistoryPage({ historyItems = [], onAddToCart, onToggleSave, savedItems = [] }) {
  const groups = groupByDate(historyItems)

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
            <p className="catalog-page__sub">
              {historyItems.length} {historyItems.length === 1 ? 'item' : 'items'} in your history.
            </p>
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
                      <div className="cproduct__visual" style={{ '--cat-tone': tone }}>
                        <div className="cproduct__visual-inner" />
                        <GarmentSilhouette type={item.category} />
                        <span className="cproduct__han">{item.han}</span>
                        <button
                          className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                          onClick={() => onToggleSave?.(item.id)}
                          aria-label={isSaved ? 'Remove from saved' : 'Save'}
                        >
                          <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                            <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                              stroke="currentColor" strokeWidth="1.3"
                              fill={isSaved ? 'currentColor' : 'none'}/>
                          </svg>
                        </button>
                      </div>
                      <div className="cproduct__meta">
                        <div className="cproduct__brand">{item.brand}</div>
                        <div className="cproduct__name">{item.name}</div>
                        <div className="cproduct__footer">
                          <span className="cproduct__price">${item.price}</span>
                          <button className="cproduct__add" onClick={() => onAddToCart?.(item)}>
                            Add to cart <span className="btn__arrow">→</span>
                          </button>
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
    </div>
  )
}
