import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { GarmentSilhouette } from './GarmentSilhouette.jsx'

const FALLBACK_SIZES = ['XS', 'S', 'M', 'L', 'XL']

export default function ProductModal({ product, isSaved, onToggleSave, onClose, user, plan, onSignUp, onEdit, onAddToCart }) {
  const [size, setSize] = useState(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [sizeError, setSizeError] = useState(false)

  useEffect(() => { setActiveIdx(0); setSize(null); setSizeError(false) }, [product?.id])

  useEffect(() => {
    if (!product) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [product])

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
  const activeTone = activeVariant?.color || product.swatch || '#2a2622'
  const activeImage = activeVariant?.image_url || (colorVariants.length === 0 ? product.garment_image_url : null)
  const sizes = activeVariant?.sizes?.length ? activeVariant.sizes : (product.sizes?.length ? product.sizes : FALLBACK_SIZES)

  const handleAddToCart = () => {
    if (!size) { setSizeError(true); return }
    setSizeError(false)
    onAddToCart?.(product, size)
    onClose()
  }

  const isShopPlan = plan !== 'admin' && plan !== 'business'

  return (
    <div className="pmodal" role="dialog" aria-modal="true">
      <div className="pmodal__scrim" onClick={onClose} />
      <div className="pmodal__panel">
        <button className="pmodal__close" onClick={onClose} aria-label="Close">×</button>

        {/* Visual */}
        <div className="pmodal__visual" style={{ '--cat-tone': activeTone }}>
          {activeImage
            ? <img src={activeImage} alt={product.name} className="pmodal__img" />
            : <GarmentSilhouette type={product.category} />
          }
          {product.new && <span className="cproduct__badge" style={{ top: 20, left: 20, right: 'auto' }}>New</span>}
          <span className="pmodal__han">{product.han}</span>

          {/* Colour dots overlay at bottom */}
          {colorVariants.length > 1 && (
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

        {/* Body */}
        <div className="pmodal__body">
          {/* Top row: kicker + link */}
          <div className="pmodal__top-row">
            <span className="pmodal__kicker">{product.category} · {product.brand}</span>
            <Link to={`/product/${product.id}`} onClick={onClose} className="pmodal__fullpage-link">
              Full page ↗
            </Link>
          </div>

          <h2 className="pmodal__name">{product.name}</h2>
          <div className="pmodal__price">S${product.price}</div>

          {product.description && (
            <p className="pmodal__desc">{product.description}</p>
          )}

          {/* Size */}
          <div className="pmodal__section">
            <div className="pmodal__row-head">
              <span className="pmodal__label" style={{ color: sizeError ? 'var(--accent)' : undefined }}>
                {sizeError ? 'Select a size' : (size ? `Size — ${size}` : 'Size')}
              </span>
            </div>
            <div className="pmodal__sizes">
              {sizes.map(s => (
                <button key={s}
                  className={'pmodal__size' + (s === size ? ' is-on' : '') + (sizeError ? ' size-shake' : '')}
                  onClick={() => { setSize(s); setSizeError(false) }}
                >{s}</button>
              ))}
            </div>
          </div>

          {/* Colour picker (if no image variants — text-only swatches) */}
          {colorVariants.length > 0 && colorVariants.length <= 1 && (
            <div className="pmodal__section">
              <div className="pmodal__label">Colourway</div>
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

          {/* Actions */}
          <div className="pmodal__actions">
            {/* Row 1: Save + Add to cart (or Edit for owners) */}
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
                >
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                      stroke="currentColor" strokeWidth="1.3"
                      fill={isSaved ? 'currentColor' : 'none'}/>
                  </svg>
                  {isSaved ? 'Saved' : 'Save'}
                </button>
              )}
              {isShopPlan && onAddToCart && (
                <button className="btn btn--solid pmodal__cart-btn" onClick={handleAddToCart}>
                  Add to cart
                </button>
              )}
            </div>

            {/* Row 2: Try on */}
            <button className="pmodal__tryon-btn" disabled>
              <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M9 3C6.5 3 4.5 5 4.5 7.5c0 3.5 4.5 8 4.5 8s4.5-4.5 4.5-8C13.5 5 11.5 3 9 3z" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="9" cy="7.5" r="1.5" fill="currentColor"/>
              </svg>
              Try on
              <span className="pmodal__soon">· soon</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
