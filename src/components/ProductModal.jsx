import { useState, useEffect, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { GarmentSilhouette } from './GarmentSilhouette.jsx'
import { supabase } from '../lib/supabase.js'
import { useScrollLock } from '../lib/useScrollLock.js'
import { fitScore, scoreColor, labelColor } from '../lib/fitScore.js'
import { parseGuide } from '../lib/parseGuide.js'

const FALLBACK_SIZES = ['XS', 'S', 'M', 'L', 'XL']

const PATH_LABEL = { '/': 'Home', '/catalog': 'Products', '/saved': 'Saved', '/history': 'History' }

function fmtGuide(val) {
  if (val === null || val === undefined || val === '') return '—'
  const s = String(val).trim()
  if (/[–\-]/.test(s) && /\d/.test(s)) return s.replace('-', '–')
  const n = parseFloat(s)
  return isNaN(n) ? s : String(n)
}

export default function ProductModal({ product, isSaved, onToggleSave, onClose, user, plan, onSignUp, onEdit, onAddToCart, bodyTwin, sizeGuideMap }) {
  const location = useLocation()
  const fromLabel = PATH_LABEL[location.pathname]
    || (location.pathname.startsWith('/brand/') ? 'Brand' : 'Products')
  const [size, setSize] = useState(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [sizeError, setSizeError] = useState(false)
  const [notifiedSizes, setNotifiedSizes] = useState(new Set())
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [showSizeGuide, setShowSizeGuide] = useState(false)

  const fitResult = useMemo(() => {
    if (!bodyTwin || !product) return null
    const guide = parseGuide(product.size_guide) || parseGuide(sizeGuideMap?.[product.owner_id])
    if (!guide) return null
    const pSizes = product.variants?.length
      ? [...new Set(product.variants.flatMap(v => v.sizes || []))]
      : (product.sizes || [])
    const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
    if (!Object.keys(fg).length) return null
    return fitScore(bodyTwin, fg, product.category, product.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
  }, [bodyTwin, product, sizeGuideMap])

  useEffect(() => { setActiveIdx(0); setSize(fitResult?.recommendedSize ?? null); setSizeError(false); setShowBreakdown(false); setShowSizeGuide(false) }, [product?.id])

  useEffect(() => {
    if (!product || !user) { setNotifiedSizes(new Set()); return }
    supabase.from('stock_notifications').select('size').eq('user_id', user.id).eq('product_id', product.id)
      .then(({ data }) => setNotifiedSizes(new Set((data || []).map(r => r.size))))
  }, [product?.id, user])

  useScrollLock(!!product)

  useEffect(() => {
    if (!product) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [product, onClose])

  if (!product) return null

  const colorVariants = product.variants?.length
    ? product.variants
    : (product.swatches?.length
      ? product.swatches.map(c => ({ color: c, image_url: '' }))
      : (product.swatch ? [{ color: product.swatch, image_url: '' }] : []))

  const activeVariant = colorVariants[activeIdx]
  const activeTone = activeVariant?.color || product.swatch || '#d6d3cd'
  const activeImage = activeVariant?.image_url || product.garment_image_url || null
  const rawSizes = activeVariant?.sizes?.length ? activeVariant.sizes : (product.sizes?.length ? product.sizes : FALLBACK_SIZES)
  const sizes = [...rawSizes].sort((a, b) => FALLBACK_SIZES.indexOf(a) - FALLBACK_SIZES.indexOf(b))
  const hasImageVariants = colorVariants.length > 1 && colorVariants.some(v => v.image_url)
  const noColours = !product.variants?.length && !product.swatches?.length

  const getSizeStock = (s) => {
    if (activeVariant?.size_stock && Object.keys(activeVariant.size_stock).length > 0) {
      const qty = activeVariant.size_stock[s]
      return qty === undefined ? null : qty
    }
    if (product.size_stock && Object.keys(product.size_stock).length > 0) {
      const qty = product.size_stock[s]
      return qty === undefined ? null : qty
    }
    return null
  }

  const isSizeOos = (s) => noColours || getSizeStock(s) === 0

  const handleNotifyOos = (s) => {
    if (!user) return
    setNotifiedSizes(prev => new Set([...prev, s]))
    supabase.from('stock_notifications').upsert(
      { user_id: user.id, product_id: product.id, size: s },
      { onConflict: 'user_id,product_id,size' }
    ).then(() => {})
  }

  const handleCancelNotify = (s) => {
    setNotifiedSizes(prev => { const next = new Set(prev); next.delete(s); return next })
    supabase.from('stock_notifications')
      .delete().eq('user_id', user.id).eq('product_id', product.id).eq('size', s)
      .then(() => {})
  }

  const handleAddToCart = () => {
    if (!user) { onSignUp?.(); return }
    if (!size) { setSizeError(true); return }
    if (isSizeOos(size)) return
    setSizeError(false)
    onAddToCart?.(product, size, activeVariant?.color || null)
    onClose()
  }

  const isShopPlan = plan !== 'admin' && plan !== 'master' && plan !== 'business'

  const stockQty = size ? getSizeStock(size) : null
  const showStockNudge = isShopPlan && size && stockQty !== null && stockQty >= 0 && stockQty <= 5

  const sizeGuide = (() => {
    const g = parseGuide(product.size_guide) || parseGuide(sizeGuideMap?.[product.owner_id])
    if (!g) return null
    const keys = Object.keys(g).filter(s => {
      const row = g[s]
      return row && typeof row === 'object' && [row.chest, row.waist, row.hip].some(v => String(v ?? '').trim())
    })
    return keys.length ? g : null
  })()

  return (
    <div className="pmodal" role="dialog" aria-modal="true">
      <div className="pmodal__scrim" onClick={onClose} />
      <div className="pmodal__panel">

        {/* Visual column */}
        <div className="pmodal__visual" style={{ '--cat-tone': activeTone }}>
          {activeImage
            ? <img src={activeImage} alt={product.name} className="pmodal__img" />
            : <GarmentSilhouette type={product.category} />
          }
          <span className="pmodal__han">{product.han}</span>

          {hasImageVariants && (
            <div className="pmodal__visual-swatches">
              {colorVariants.map((v, i) => (
                <button
                  key={v.color} type="button"
                  className={'pmodal__vswatch' + (i === activeIdx ? ' is-on' : '')}
                  style={{ background: v.color }}
                  onClick={() => setActiveIdx(i)}
                  aria-label={v.color}
                />
              ))}
            </div>
          )}
        </div>

        {/* Body column */}
        <div className="pmodal__body">
          <div className="pmodal__top-row">
            <span className="pmodal__kicker">
              {product.category} ·{' '}
              {product.owner_id
                ? <Link to={`/brand/${product.owner_id}`} onClick={onClose} className="pmodal__brand-link">{product.brand}</Link>
                : product.brand
              }
            </span>
            <div className="pmodal__top-actions">
              <Link to={`/product/${product.id}`} state={{ from: fromLabel, backTo: location.pathname }} onClick={onClose} className="pmodal__fullpage-btn">
                Full page ↗
              </Link>
              <button className="pmodal__close" onClick={onClose} aria-label="Close">×</button>
            </div>
          </div>

          {(product.featured || product.is_new || (product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()))) && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {product.featured && <span className="pmodal__badge pmodal__badge--featured" style={{ position: 'static' }}>★ Featured</span>}
              {product.is_new && <span className="pmodal__badge pmodal__badge--new" style={{ position: 'static' }}>New</span>}
              {product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date()) && (
                <span className="pmodal__badge" style={{ position: 'static', background: '#dc2626', color: '#fff' }}>Sale</span>
              )}
            </div>
          )}
          <h2 className="pmodal__name">{product.name}</h2>
          {(() => {
            const onSale = product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date())
            return onSale ? (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <div className="pmodal__price" style={{ color: '#dc2626' }}>S${product.sale_price}</div>
                <div className="pmodal__price" style={{ fontSize: 13, color: 'var(--ink-3)', textDecoration: 'line-through', fontWeight: 400 }}>S${product.price}</div>
              </div>
            ) : (
              <div className="pmodal__price">S${product.price}</div>
            )
          })()}

          {fitResult && (
            <>
              <div className="pmodal__fit-row">
                <span className={`pmodal__fit-score pmodal__fit-score--${scoreColor(fitResult.score)}`}>{fitResult.score}</span>
                <span className="pmodal__fit-label">Fits {fitResult.recommendedSize}</span>
                {fitResult.breakdown && (
                  <button className="pmodal__fit-breakdown-toggle" onClick={() => setShowBreakdown(v => !v)}>
                    {showBreakdown ? 'Hide ↑' : 'Details ↓'}
                  </button>
                )}
              </div>
              <div className={`pmodal__fit-breakdown${showBreakdown && fitResult.breakdown ? ' is-open' : ''}`}>
                {['chest', 'waist', 'hip'].map(m => {
                  const row = fitResult.breakdown?.[m]
                  if (!row) return null
                  return (
                    <div key={m} className="pmodal__fit-breakdown-row">
                      <span className="pmodal__fit-breakdown-lbl">{m.charAt(0).toUpperCase() + m.slice(1)}</span>
                      <span className="pmodal__fit-breakdown-ease">{row.ease >= 0 ? '+' : ''}{row.ease} cm</span>
                      <span className={`pmodal__fit-breakdown-tag pmodal__fit-breakdown-tag--${labelColor(row.label)}`}>{row.label}</span>
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {product.description && (
            <p className="pmodal__desc">{product.description}</p>
          )}

          {/* Colourway — always shown when colours exist */}
          {colorVariants.length > 0 && (
            <div className="pmodal__section">
              <div className="pmodal__row-head">
                <span className="pmodal__label">Colourway</span>
              </div>
              <div className="pmodal__swatches">
                {colorVariants.map((v, i) => (
                  <button key={v.color} type="button"
                    className={'pmodal__swatch' + (i === activeIdx ? ' is-on' : '')}
                    style={{ background: v.color }}
                    onClick={() => setActiveIdx(i)}
                    aria-label={v.color}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Size */}
          <div className="pmodal__section">
            <div className="pmodal__row-head">
              <span className="pmodal__label" style={{ color: sizeError ? 'var(--accent)' : undefined }}>
                {sizeError ? 'Select a size' : (size ? `Size — ${size}` : 'Size')}
              </span>
            </div>
            <div className="pmodal__sizes">
              {sizes.map(s => {
                const oos = isSizeOos(s)
                return (
                  <div key={s} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <button
                      className={'pmodal__size' + (s === size ? ' is-on' : '') + (sizeError && !oos ? ' size-shake' : '') + (oos ? ' is-oos' : '')}
                      onClick={() => { if (!oos) { setSize(s); setSizeError(false) } }}
                      disabled={oos}
                      title={oos ? 'Out of stock' : undefined}
                    >{s}</button>
                    {oos && user && isShopPlan && (
                      <button
                        className={'pp-notify-btn' + (notifiedSizes.has(s) ? ' is-notified' : '')}
                        onClick={() => notifiedSizes.has(s) ? handleCancelNotify(s) : handleNotifyOos(s)}
                        title={notifiedSizes.has(s) ? 'Cancel alert' : 'Alert me when back in stock'}
                      >
                        {notifiedSizes.has(s) ? (
                          <>
                            <svg width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M2 6l3 3 5-5"/></svg>
                            Alerted
                            <svg width="7" height="7" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" style={{ marginLeft: 3, opacity: 0.6 }}><path d="M2 2l6 6M8 2l-6 6"/></svg>
                          </>
                        ) : (
                          <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 1a4 4 0 014 4c0 4 1.5 5 1.5 5H1.5S3 9 3 5a4 4 0 014-4z"/><path d="M5.5 10a1.5 1.5 0 003 0"/></svg>
                        )}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Low stock nudge */}
          {showStockNudge && (
            <div className="pp-stock-nudge" style={{ marginTop: -8, marginBottom: 8 }}>
              {stockQty === 0
                ? `Size ${size} is out of stock`
                : `Only ${stockQty} left in size ${size} — order soon`}
            </div>
          )}

          {/* Size guide */}
          {sizeGuide && (
            <div className="pmodal__guide-wrap">
              <button className="pmodal__guide-toggle" onClick={() => setShowSizeGuide(v => !v)}>
                Size guide
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true"
                  style={{ transform: showSizeGuide ? 'rotate(180deg)' : 'none', transition: 'transform 180ms' }}>
                  <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
              {showSizeGuide && (
                <div className="pmodal__guide-table-wrap">
                  <table className="pmodal__guide-table">
                    <thead>
                      <tr>
                        <th>Size</th><th>Chest (cm)</th><th>Waist (cm)</th><th>Hip (cm)</th>
                        {fitResult && <th>Fit</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(sizeGuide)
                        .filter(s => {
                          const row = sizeGuide[s]
                          return row && typeof row === 'object' && [row.chest, row.waist, row.hip].some(v => String(v ?? '').trim())
                        })
                        .sort((a, b) => {
                          const ai = FALLBACK_SIZES.indexOf(a), bi = FALLBACK_SIZES.indexOf(b)
                          if (ai >= 0 && bi >= 0) return ai - bi
                          if (ai >= 0) return -1
                          if (bi >= 0) return 1
                          return a.localeCompare(b)
                        })
                        .map(s => {
                          const sizeScore = fitResult?.allSizes?.[s]
                          return (
                            <tr key={s} className={s === size ? 'is-active' : ''}>
                              <td><strong>{s}</strong></td>
                              <td>{fmtGuide(sizeGuide[s].chest)}</td>
                              <td>{fmtGuide(sizeGuide[s].waist)}</td>
                              <td>{fmtGuide(sizeGuide[s].hip)}</td>
                              {fitResult && (
                                <td className={sizeScore ? `pp-size-fit pp-size-fit--${scoreColor(sizeScore.overall)}` : ''}>
                                  {sizeScore ? sizeScore.overall : '—'}
                                </td>
                              )}
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                  <div style={{ marginTop: 8, fontSize: 11, color: 'var(--ink-3)', fontFamily: 'var(--mono)' }}>
                    Measurements in cm. When between sizes, size up.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="pmodal__actions">
            <div className="pmodal__action-row">
              {onEdit && (
                <button className="pmodal__edit-btn" onClick={() => { onClose(); onEdit(product) }}>
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                  </svg>
                  Edit
                </button>
              )}
              {isShopPlan && (
                <button
                  className={'pmodal__save-btn' + (isSaved ? ' is-saved' : '')}
                  onClick={() => user ? onToggleSave?.(product.id, product) : onSignUp?.()}
                  aria-label={isSaved ? 'Saved' : 'Save'}
                  title={isSaved ? 'Saved' : 'Save'}
                >
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                      stroke="currentColor" strokeWidth="1.3"
                      fill={isSaved ? 'currentColor' : 'none'}/>
                  </svg>
                </button>
              )}
              {isShopPlan && onAddToCart && (
                <button
                  className="btn btn--solid pmodal__cart-btn"
                  onClick={handleAddToCart}
                  disabled={noColours || (size && isSizeOos(size))}
                  style={noColours || (size && isSizeOos(size)) ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                >
                  {noColours || (size && isSizeOos(size)) ? 'Out of stock' : 'Add to cart'}
                </button>
              )}
              {onEdit && (
                <button className="pmodal__tryon-btn pmodal__tryon-btn--inline" disabled>
                  <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path d="M9 3C6.5 3 4.5 5 4.5 7.5c0 3.5 4.5 8 4.5 8s4.5-4.5 4.5-8C13.5 5 11.5 3 9 3z" stroke="currentColor" strokeWidth="1.2"/>
                    <circle cx="9" cy="7.5" r="1.5" fill="currentColor"/>
                  </svg>
                  Try on
                  <span className="pmodal__soon">· soon</span>
                </button>
              )}
            </div>

            {!onEdit && (
              <button className="pmodal__tryon-btn" disabled>
                <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M9 3C6.5 3 4.5 5 4.5 7.5c0 3.5 4.5 8 4.5 8s4.5-4.5 4.5-8C13.5 5 11.5 3 9 3z" stroke="currentColor" strokeWidth="1.2"/>
                  <circle cx="9" cy="7.5" r="1.5" fill="currentColor"/>
                </svg>
                Try on
                <span className="pmodal__soon">· soon</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
