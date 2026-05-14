import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { GarmentSilhouette } from './GarmentSilhouette.jsx'

const FALLBACK_SIZES = ['XS', 'S', 'M', 'L', 'XL']

export default function ProductModal({ product, isSaved, onToggleSave, onClose, user, plan, onSignUp, onEdit, onAddToCart }) {
  const [size, setSize] = useState('M')
  const [activeIdx, setActiveIdx] = useState(0)
  const [sizeError, setSizeError] = useState(false)

  useEffect(() => { setActiveIdx(0); setSizeError(false) }, [product?.id])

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

  const desc = product.description || ''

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

  return (
    <div className="pmodal" role="dialog" aria-modal="true">
      <div className="pmodal__scrim" onClick={onClose} />
      <div className="pmodal__panel">
        <button className="pmodal__close" onClick={onClose} aria-label="Close">×</button>

        <div className="pmodal__visual" style={colorVariants.length > 1 ? { '--cat-tone': activeTone } : {}}>
          {activeImage
            ? <img src={activeImage} alt={product.name} className="pmodal__img" />
            : <GarmentSilhouette type={product.category} />
          }
          {product.new && <span className="cproduct__badge" style={{ top: 20, left: 20, right: 'auto' }}>New</span>}
          <span className="pmodal__han">{product.han}</span>
        </div>

        <div className="pmodal__body">
          <div className="pmodal__kicker">{product.category} · {product.brand}</div>
          <h2 className="pmodal__name">{product.name}</h2>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
            <div className="pmodal__price">S${product.price}</div>
            <Link to={`/product/${product.id}`} onClick={onClose} className="pmodal__fullpage-btn">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 2h4v4M14 2l-7 7M6 4H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1v-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Full page
            </Link>
          </div>

          <p className="pmodal__desc">{desc}</p>

          <div className="pmodal__section">
            <div className="pmodal__label" style={{ color: sizeError ? 'var(--accent)' : undefined }}>
              Size{sizeError ? ' — please select' : ''}
            </div>
            <div className="pmodal__sizes">
              {sizes.map(s => (
                <button
                  key={s}
                  className={'pmodal__size' + (s === size ? ' is-on' : '')}
                  onClick={() => { setSize(s); setSizeError(false) }}
                >{s}</button>
              ))}
            </div>
          </div>

          {colorVariants.length > 0 && (
            <div className="pmodal__swatch-row">
              <div className="pmodal__label">Colourway</div>
              <div className="pmodal__swatches">
                {colorVariants.map((v, i) => (
                  <button
                    key={v.color}
                    type="button"
                    className={'pmodal__swatch' + (i === activeIdx ? ' is-on' : '')}
                    style={{ background: v.color }}
                    title={v.color}
                    onClick={() => setActiveIdx(i)}
                    aria-label={`Colour ${v.color}`}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="pmodal__actions">
            {onEdit && (
              <button className="pmodal__edit-btn" onClick={() => { onClose(); onEdit(product) }}>
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                </svg>
                Edit
              </button>
            )}
            {plan !== 'admin' && plan !== 'business' && (
              <button
                className={'pmodal__save-btn' + (isSaved ? ' is-saved' : '')}
                onClick={() => user ? onToggleSave?.(product.id, product) : onSignUp?.()}
              >
                <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                    stroke="currentColor" strokeWidth="1.3"
                    fill={isSaved ? 'currentColor' : 'none'}/>
                </svg>
                {isSaved ? 'Saved' : 'Save'}
              </button>
            )}

            {plan !== 'admin' && plan !== 'business' && onAddToCart && (
              <button className="btn btn--solid pmodal__cart-btn" onClick={handleAddToCart}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 4h10l-1.5 7H4.5L3 4z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
                  <circle cx="6" cy="13" r="1" fill="currentColor"/>
                  <circle cx="10.5" cy="13" r="1" fill="currentColor"/>
                  <path d="M1.5 2h1.5l2 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
                Add to cart
              </button>
            )}
            <button className="btn btn--ghost" style={{ width: '100%', marginTop: 2 }} disabled>
              Try on
              <span style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em', opacity: 0.5, marginLeft: 6 }}>· soon</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
