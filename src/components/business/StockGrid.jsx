import { useState } from 'react'
import { ALL_SIZES } from '../ProductForm.jsx'

const byOrder = (sizes) => [...sizes].sort((a, b) => ALL_SIZES.indexOf(a) - ALL_SIZES.indexOf(b))

/* ── Stock grid (per-size counts) ──────────────────────── */
export default function StockGrid({ product, onScalarClick }) {
  const [activeIdx, setActiveIdx] = useState(0)

  // Variants always take priority — checked first so the unlimited path never interferes
  if (product.variants?.length) {
    const v = product.variants[Math.min(activeIdx, product.variants.length - 1)]
    const varSizes = byOrder(v.sizes?.length ? v.sizes : ALL_SIZES)
    const sizeStock = v.size_stock || {}
    return (
      <div className="prod-card__stock-variants">
        <div className="prod-card__swatch-tog-row">
          {product.variants.map((variant, i) => (
            <button
              key={i}
              type="button"
              className={'prod-card__swatch-tog' + (product.variants.length > 1 && i === activeIdx ? ' is-on' : '')}
              style={{ background: variant.color }}
              onClick={product.variants.length > 1 ? e => { e.stopPropagation(); setActiveIdx(i) } : undefined}
              title={variant.color}
            />
          ))}
        </div>
        <div className="prod-card__stock-vrow">
          {varSizes.map(s => {
            const qty = sizeStock[s]
            const tracked = qty !== undefined
            const oos = tracked && qty === 0
            const low = tracked && qty > 0 && qty <= 3
            return (
              <span key={s} className={'prod-card__stock-pill' + (oos ? ' is-oos' : low ? ' is-low' : '')}>
                <span className="prod-card__stock-pill__size">{s}</span>
                <span className="prod-card__stock-pill__qty">{tracked ? qty : '∞'}</span>
              </span>
            )
          })}
        </div>
      </div>
    )
  }

  // Product-level size_stock (no variants, tracked)
  if (product.size_stock && Object.keys(product.size_stock).length > 0) {
    const sizes = ALL_SIZES.filter(s => product.size_stock[s] !== undefined)
    return (
      <div className="prod-card__stock-grid">
        {sizes.map(s => {
          const qty = product.size_stock[s]
          const oos = qty === 0
          const low = qty > 0 && qty <= 3
          return (
            <span key={s} className={'prod-card__stock-pill' + (oos ? ' is-oos' : low ? ' is-low' : '')}>
              <span className="prod-card__stock-pill__size">{s}</span>
              <span className="prod-card__stock-pill__qty">{qty}</span>
            </span>
          )
        })}
      </div>
    )
  }

  // No size tracking — unlimited (null) or scalar stock_qty
  const qty = product.stock_qty
  if (qty === null) {
    const sizes = byOrder(product.sizes?.length ? product.sizes : ALL_SIZES)
    return (
      <div className="prod-card__stock-grid">
        {sizes.map(s => (
          <span key={s} className="prod-card__stock-pill">
            <span className="prod-card__stock-pill__size">{s}</span>
            <span className="prod-card__stock-pill__qty">∞</span>
          </span>
        ))}
      </div>
    )
  }
  const oos = qty === 0
  const low = qty > 0 && qty <= 5
  return (
    <div className="prod-card__stock-grid" onClick={onScalarClick} style={{ cursor: onScalarClick ? 'pointer' : 'default' }}>
      <span className={'prod-card__stock-pill' + (oos ? ' is-oos' : low ? ' is-low' : '')}>
        <span className="prod-card__stock-pill__size">stk</span>
        <span className="prod-card__stock-pill__qty">{qty}</span>
      </span>
    </div>
  )
}
