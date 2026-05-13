import { Link } from 'react-router-dom'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'

export default function CartPage({ cartItems = [], onRemove, onClearCart, onCheckout }) {
  const subtotal = cartItems.reduce((sum, p) => sum + p.price, 0)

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
          <span>Cart</span>
        </div>
        <div className="catalog-page__title-row">
          <div>
            <div className="section__kicker"><span>YOUR CART</span></div>
            <h1 className="catalog-page__title">
              {cartItems.length === 0 ? <>Your cart is <em>empty.</em></> : <>{cartItems.length} {cartItems.length === 1 ? 'piece' : 'pieces'}<br/><em>selected.</em></>}
            </h1>
          </div>
        </div>
      </div>

      {cartItems.length === 0 ? (
        <div className="catalog-page__empty">
          <div style={{ marginBottom: 24 }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <rect x="6" y="14" width="28" height="22" rx="1" stroke="var(--hairline)" strokeWidth="1.5"/>
              <path d="M14 14v-3a6 6 0 0112 0v3" stroke="var(--hairline)" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="catalog-page__empty-title">Your cart is empty</div>
          <div className="catalog-page__empty-sub">Add items from the catalog to get started.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse catalog <span className="btn__arrow">→</span>
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cartItems.map(product => {
              const tone = TONE_MAP[product.category] || '#2a2622'
              return (
                <div key={product.id} className="cart-item">
                  <div className="cart-item__thumb" style={{ '--cat-tone': tone }}>
                    <div className="cproduct__visual-inner" />
                    <GarmentSilhouette type={product.category} />
                  </div>
                  <div className="cart-item__meta">
                    <div className="cproduct__brand">{product.brand}</div>
                    <div className="cart-item__name">{product.name}</div>
                    <div className="cart-item__cat">{product.category}</div>
                  </div>
                  <div className="cart-item__right">
                    <div className="cart-item__price">${product.price}</div>
                    <button
                      className="cart-item__remove"
                      onClick={() => onRemove?.(product.id)}
                      aria-label="Remove"
                    >Remove</button>
                  </div>
                </div>
              )
            })}

            <div className="cart-actions">
              <button
                onClick={onClearCart}
                style={{
                  fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: 'var(--ink-3)', background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                  transition: 'color 150ms',
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--ink)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-3)'}
              >Clear cart</button>
            </div>
          </div>

          <div className="cart-summary">
            <div className="cart-summary__title">Order summary</div>

            <div className="cart-summary__lines">
              {cartItems.map(p => (
                <div key={p.id} className="cart-summary__line">
                  <span>{p.name}</span>
                  <span>${p.price}</span>
                </div>
              ))}
            </div>

            <div className="cart-summary__divider" />

            <div className="cart-summary__total">
              <span>Subtotal</span>
              <span>${subtotal}</span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 20, lineHeight: 1.5 }}>
              Shipping and taxes calculated at checkout.
            </div>

            <button
              className="btn btn--solid btn--full btn--lg"
              onClick={onCheckout}
            >
              Proceed to checkout
              <span className="btn__arrow">→</span>
            </button>

            <Link to="/catalog" style={{
              display: 'block', textAlign: 'center', marginTop: 16,
              fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase',
              color: 'var(--ink-3)', textDecoration: 'none', transition: 'color 150ms',
            }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--ink)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-3)'}
            >← Continue shopping</Link>
          </div>
        </div>
      )}
    </div>
  )
}
