import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function CartDrawer({ open, items, onClose, onRemove, onUpdateQty, onCheckout, user }) {
  const [step, setStep] = useState('cart') // 'cart' | 'review' | 'placing' | 'success'
  const [checkoutError, setCheckoutError] = useState(null)

  const total = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const count = items.reduce((s, i) => s + i.qty, 0)

  // If items are removed while in review, go back to cart
  useEffect(() => {
    if (items.length === 0 && step === 'review') setStep('cart')
  }, [items.length]) // eslint-disable-line

  function handleClose() {
    onClose()
    setStep('cart')
    setCheckoutError(null)
  }

  async function handlePlaceOrder() {
    if (!onCheckout) return
    setStep('placing')
    setCheckoutError(null)
    try {
      const ok = await onCheckout()
      if (ok) {
        setStep('success')
      } else {
        setCheckoutError('Something went wrong. Please try again.')
        setStep('review')
      }
    } catch {
      setCheckoutError('Something went wrong. Please try again.')
      setStep('review')
    }
  }

  return (
    <>
      {open && <div className="cart-scrim" onClick={handleClose} />}
      <div className={'cart-drawer' + (open ? ' is-open' : '')} aria-label="Shopping cart">

        <div className="cart-drawer__head">
          <div className="cart-drawer__title">
            {step === 'review' ? 'Review order' : step === 'success' ? 'Order placed' : 'Cart'}
            {step === 'cart' && count > 0 && <span className="cart-drawer__count">{count}</span>}
          </div>
          <button className="cart-drawer__close" onClick={handleClose} aria-label="Close">×</button>
        </div>

        {/* ── Success ── */}
        {step === 'success' && (
          <div className="cart-drawer__empty">
            <div className="cart-drawer__empty-icon" style={{ color: 'var(--accent)' }}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M15 24l6 6 12-12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="cart-drawer__empty-text">
              <h3>Order placed!</h3>
              <p>You'll receive a confirmation email shortly. We'll notify you as your order progresses.</p>
            </div>
            <button onClick={handleClose} className="btn btn--solid cart-drawer__empty-cta">
              Done
            </button>
          </div>
        )}

        {/* ── Placing ── */}
        {step === 'placing' && (
          <div className="cart-drawer__empty">
            <div className="cart-drawer__empty-icon" style={{ opacity: 0.4 }}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.3" strokeDasharray="8 4"/>
              </svg>
            </div>
            <div className="cart-drawer__empty-text">
              <h3>Placing order…</h3>
              <p>Please wait a moment.</p>
            </div>
          </div>
        )}

        {/* ── Empty cart ── */}
        {step === 'cart' && items.length === 0 && (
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
            <Link to="/catalog" onClick={handleClose} className="btn btn--solid cart-drawer__empty-cta">
              Browse catalog
            </Link>
          </div>
        )}

        {/* ── Cart items ── */}
        {step === 'cart' && items.length > 0 && (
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
                      <span className="cart-item__price">S${(item.product.price * item.qty).toFixed(2)}</span>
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
                <span style={{ fontWeight: 500, fontSize: 18 }}>S${total.toFixed(2)}</span>
              </div>
              <p style={{ fontSize: 12, color: 'var(--ink-3)', margin: '0 0 16px', lineHeight: 1.6 }}>
                Shipping and taxes calculated at checkout.
              </p>
              {user ? (
                <button className="btn btn--solid" style={{ width: '100%', padding: '14px', fontSize: 14 }} onClick={() => setStep('review')}>
                  Proceed to checkout <span className="btn__arrow">→</span>
                </button>
              ) : (
                <button className="btn btn--solid" style={{ width: '100%', padding: '14px', fontSize: 14 }} disabled>
                  Sign in to checkout
                </button>
              )}
              <button onClick={handleClose} className="btn btn--ghost" style={{ width: '100%', marginTop: 10, padding: '12px' }}>
                Continue shopping
              </button>
            </div>
          </>
        )}

        {/* ── Review step ── */}
        {step === 'review' && items.length > 0 && (
          <>
            <div className="cart-drawer__items">
              {items.map((item) => (
                <div key={`${item.product.id}-${item.size}`} className="cart-item cart-item--review">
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
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>×{item.qty}</span>
                      <span className="cart-item__price">S${(item.product.price * item.qty).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-drawer__footer">
              <div className="cart-drawer__subtotal">
                <span style={{ color: 'var(--ink-3)', fontSize: 12, fontFamily: 'var(--mono)', letterSpacing: '0.08em' }}>TOTAL</span>
                <span style={{ fontWeight: 500, fontSize: 18 }}>S${total.toFixed(2)}</span>
              </div>
              {checkoutError && (
                <p style={{ fontSize: 12, color: '#b83232', margin: '0 0 12px', lineHeight: 1.6 }}>{checkoutError}</p>
              )}
              <button className="btn btn--solid" style={{ width: '100%', padding: '14px', fontSize: 14 }} onClick={handlePlaceOrder}>
                Place order <span className="btn__arrow">→</span>
              </button>
              <button
                onClick={() => { setCheckoutError(null); setStep('cart') }}
                className="btn btn--ghost"
                style={{ width: '100%', marginTop: 10, padding: '12px' }}
              >
                Back to cart
              </button>
            </div>
          </>
        )}

      </div>
    </>
  )
}
