import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TONE_MAP } from '../lib/products.js'
import { useProducts } from '../lib/useProducts.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'

export default function SavedPage({ savedItems = [], onToggleSave, user, plan }) {
  const { products } = useProducts()
  const saved = products.filter(p => savedItems.includes(p.id))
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
          <span>Saved</span>
        </div>
        <div className="catalog-page__title-row">
          <div>
            <div className="section__kicker"><span>SAVED PIECES</span></div>
            <h1 className="catalog-page__title">Your <em>saved</em><br/>items.</h1>
          </div>
          {saved.length > 0 && (
            <p className="catalog-page__sub">
              {saved.length} {saved.length === 1 ? 'piece' : 'pieces'} saved.<br />
              <Link to="/catalog" style={{ color: 'var(--ink-3)', borderBottom: '1px solid var(--hairline)' }}>Browse catalog →</Link>
            </p>
          )}
        </div>
      </div>

      {saved.length === 0 ? (
        <div className="catalog-page__empty">
          <div style={{ marginBottom: 24 }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path d="M20 34L5 19a9 9 0 0112.7-12.7A9 9 0 0135 19L20 34z"
                stroke="var(--hairline)" strokeWidth="1.5" fill="none"/>
            </svg>
          </div>
          <div className="catalog-page__empty-title">Nothing saved yet</div>
          <div className="catalog-page__empty-sub">Heart items in the catalog to save them here.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse catalog <span className="btn__arrow">→</span>
          </Link>
        </div>
      ) : (
        <div className="catalog-page__grid">
          {saved.map(product => {
            const tone = TONE_MAP[product.category] || '#2a2622'
            const isSaved = savedItems.includes(product.id)
            return (
              <div key={product.id} className="cproduct">
                <div
                  className="cproduct__visual"
                  style={{ '--cat-tone': tone }}
                  onClick={() => navigate(`/product/${product.id}`)}
                >
                  <div className="cproduct__visual-inner" />
                  {product.garment_image_url
                    ? <img src={product.garment_image_url} alt={product.name} className="cproduct__img" />
                    : <GarmentSilhouette type={product.category} />
                  }
                  <span className="cproduct__han">{product.han}</span>
                  {product.new && <span className="cproduct__badge">New</span>}
                  {plan !== 'admin' && plan !== 'master' && plan !== 'business' && (
                    <button
                      className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                      onClick={e => { e.stopPropagation(); onToggleSave?.(product.id) }}
                      aria-label="Remove from saved"
                    >
                      <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                        <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                          stroke="currentColor" strokeWidth="1.3" fill="currentColor"/>
                      </svg>
                    </button>
                  )}
                  <button
                    className="cproduct__quickview"
                    onClick={e => { e.stopPropagation(); setSelected(product) }}
                  >
                    Quick view
                  </button>
                </div>
                <div className="cproduct__meta" style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${product.id}`)}>
                  {product.owner_id
                    ? <Link to={`/brand/${product.owner_id}`} className="cproduct__brand cproduct__brand--link" onClick={e => e.stopPropagation()}>{product.brand}</Link>
                    : <div className="cproduct__brand">{product.brand}</div>
                  }
                  <div className="cproduct__name">{product.name}</div>
                  <div className="cproduct__footer">
                    <span className="cproduct__price">S${product.price}</span>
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
