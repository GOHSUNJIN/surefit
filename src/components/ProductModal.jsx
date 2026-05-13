import { useState, useEffect } from 'react'
import { GarmentSilhouette } from './GarmentSilhouette.jsx'

const DESCRIPTIONS = {
  Outerwear: 'A refined outer layer built for transitional weather. Crafted for ease and proportion — substantial enough for occasion, effortless enough for everyday.',
  Knitwear:  'Soft construction with structured ease. Designed to move with the body while holding its shape across seasons.',
  Dresses:   'Clean lines, considered silhouette. Works across dress codes with minimal effort — the kind of piece that earns its place in a tight wardrobe.',
  Shirting:  'Precision-cut shirting with a relaxed finish. The most-reached-for piece in the wardrobe, worn tucked or loose.',
  Denim:     'Selvedge construction, worn-in character. Built to outlast the trend cycle and improve with every wear.',
  Suiting:   'Tailored for modern proportions — slim through the chest, relaxed through the leg. Substantial enough for occasion, easy enough for daily wear.',
}

const SIZES = ['XS', 'S', 'M', 'L', 'XL']

export default function ProductModal({ product, isSaved, onToggleSave, onClose, user, onSignUp }) {
  const [size, setSize] = useState('M')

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

  const desc = DESCRIPTIONS[product.category] || ''

  return (
    <div className="pmodal" role="dialog" aria-modal="true">
      <div className="pmodal__scrim" onClick={onClose} />
      <div className="pmodal__panel">
        <button className="pmodal__close" onClick={onClose} aria-label="Close">×</button>

        <div className="pmodal__visual">
          <GarmentSilhouette type={product.category} />
          {product.new && <span className="cproduct__badge" style={{ top: 20, left: 20, right: 'auto' }}>New</span>}
          <span className="pmodal__han">{product.han}</span>
        </div>

        <div className="pmodal__body">
          <div className="pmodal__kicker">{product.category} · {product.brand}</div>
          <h2 className="pmodal__name">{product.name}</h2>
          <div className="pmodal__price">${product.price}</div>

          <p className="pmodal__desc">{desc}</p>

          <div className="pmodal__section">
            <div className="pmodal__label">Size</div>
            <div className="pmodal__sizes">
              {SIZES.map(s => (
                <button
                  key={s}
                  className={'pmodal__size' + (s === size ? ' is-on' : '')}
                  onClick={() => setSize(s)}
                >{s}</button>
              ))}
            </div>
          </div>

          <div className="pmodal__swatch-row">
            <div className="pmodal__label">Colourway</div>
            <span className="pmodal__swatch" style={{ background: product.swatch }} />
          </div>

          <div className="pmodal__actions">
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

            <button className="btn btn--solid pmodal__tryon" disabled>
              Try on
              <span style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em', opacity: 0.6, marginLeft: 6 }}>· soon</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
