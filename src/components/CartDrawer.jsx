import { Link } from 'react-router-dom'

export default function CartDrawer({ open, items, onClose, onRemove, onUpdateQty }) {
  const total = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const count = items.reduce((s, i) => s + i.qty, 0)

  return (
    <>
      {open && <div className="cart-scrim" onClick={onClose} />}
      <div className={'cart-drawer' + (open ? ' is-open' : '')} aria-label="Shopping cart">
        <div className="cart-drawer__head">
          <div className="cart-drawer__title">
            Cart
            {count > 0 && <span className="cart-drawer__count">{count}</span>}
          </div>
          <button className="cart-drawer__close" onClick={onClose} aria-label="Close">×</button>
        </div>

        {items.length === 0 ? (
          <div className="cart-drawer__empty">
            <div className="cart-drawer__empty-icon">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <path d="M14 18c0-5.523 4.477-10 10-10s10 4.477 10 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                <path d="M8 18h32l-3.5 20H11.5L8 18z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                <path d="M20 28h8M24 24v8" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
              </svg>
            </div>
            <div className="cart-drawer__empty-text">
              <h3>Your bag is empty</h3>
              <p>Save items you love and they'll appear here ready to checkout.</p>
            </div>
            <Link to="/catalog" onClick={onClose} className="btn btn--solid cart-drawer__empty-cta">
              Browse catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-drawer__items">
              {items.map((item) => (
                <div key={`${item.product.id}-${item.size}`} className="cart-item">
                  <div className="cart-item__img">
                    {item.product.garment_image_url
                      ? <img src={item.product.garment_image_url} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <div style={{ width: '100%', height: '100%', background: 'var(--hairline)' }} />
                    }
                  </div>
                  <div className="cart-item__info">
                    <div className="cart-item__brand">{item.product.brand}</div>
                    <div className="cart-item__name">{item.product.name}</div>
                    <div className="cart-item__meta">
                      <span className="cart-item__size">{item.size}</span>
                      <span className="cart-item__price">S${item.product.price * item.qty}</span>
                    </div>
                    <div className="cart-item__qty-row">
                      <div className="cart-item__qty">
                        <button onClick={() => onUpdateQty(item.product.id, item.size, item.qty - 1)} aria-label="Decrease">−</button>
                        <span>{item.qty}</span>
                        <button onClick={() => onUpdateQty(item.product.id, item.size, item.qty + 1)} aria-label="Increase">+</button>
                      </div>
                      <button className="cart-item__remove" onClick={() => onRemove(item.product.id, item.size)} aria-label="Remove item">
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-drawer__footer">
              <div className="cart-drawer__subtotal">
                <span style={{ color: 'var(--ink-3)', fontSize: 12, fontFamily: 'var(--mono)', letterSpacing: '0.08em' }}>SUBTOTAL</span>
                <span style={{ fontWeight: 500, fontSize: 18 }}>S${total}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '0 0 16px', lineHeight: 1.6 }}>
                Shipping and taxes calculated at checkout.
              </p>
              <button className="btn btn--solid" style={{ width: '100%', padding: '14px', fontSize: 14 }} disabled>
                Proceed to checkout
                <span style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em', opacity: 0.5, marginLeft: 8 }}>· soon</span>
              </button>
              <button
                onClick={onClose}
                className="btn btn--ghost"
                style={{ width: '100%', marginTop: 10, padding: '12px' }}
              >
                Continue shopping
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
