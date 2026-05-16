import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function CartDrawer({ open, items, onClose, onRemove, onUpdateQty, onCheckout, user }) {
  const [placing, setPlacing] = useState(false)
  const [success, setSuccess] = useState(false)
  const [checkoutError, setCheckoutError] = useState(null)
  const [discountCode, setDiscountCode] = useState('')
  const [discountInput, setDiscountInput] = useState('')
  const [discountAmt, setDiscountAmt] = useState(0)
  const [discountMsg, setDiscountMsg] = useState(null)
  const [discountError, setDiscountError] = useState(null)
  const [applyingCode, setApplyingCode] = useState(false)

  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0)
  const total = Math.max(0, subtotal - discountAmt)
  const count = items.reduce((s, i) => s + i.qty, 0)

  function handleClose() {
    onClose()
    setSuccess(false)
    setCheckoutError(null)
  }

  async function handleApplyCode() {
    if (!discountInput.trim()) return
    setApplyingCode(true)
    setDiscountError(null)
    setDiscountMsg(null)
    try {
      const res = await fetch('/api/discount-codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'validate', code: discountInput.trim(), items }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        setDiscountError(json.error || 'Invalid code')
        setDiscountAmt(0)
        setDiscountCode('')
      } else {
        setDiscountAmt(json.discountAmt)
        setDiscountCode(discountInput.trim().toUpperCase())
        const dc = json.code
        setDiscountMsg(dc.discount_type === 'percent' ? `${dc.discount_value}% off applied` : `S$${dc.discount_value} off applied`)
      }
    } catch {
      setDiscountError('Could not apply code')
    } finally {
      setApplyingCode(false)
    }
  }

  function handleRemoveCode() {
    setDiscountCode('')
    setDiscountInput('')
    setDiscountAmt(0)
    setDiscountMsg(null)
    setDiscountError(null)
  }

  async function handlePlaceOrder() {
    if (!onCheckout || placing) return
    setPlacing(true)
    setCheckoutError(null)
    try {
      const ok = await onCheckout(discountCode || null)
      if (ok) {
        setSuccess(true)
      } else {
        setCheckoutError('Something went wrong. Please try again.')
      }
    } catch {
      setCheckoutError('Something went wrong. Please try again.')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <>
      {open && <div className="cart-scrim" onClick={handleClose} />}
      <div className={'cart-drawer' + (open ? ' is-open' : '')} aria-label="Shopping cart">

        <div className="cart-drawer__head">
          <div>
            <div className="cart-drawer__title">
              {success ? 'Order placed' : 'Cart'}
            </div>
            {!success && count > 0 && (
              <div className="cart-drawer__subtitle">{count} {count === 1 ? 'item' : 'items'}</div>
            )}
          </div>
          <button className="cart-drawer__close" onClick={handleClose} aria-label="Close">×</button>
        </div>

        {/* ── Success ── */}
        {success && (
          <div className="cart-drawer__empty">
            <div className="cart-drawer__empty-icon" style={{ color: 'var(--accent)' }}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M15 24l6 6 12-12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="cart-drawer__empty-text">
              <h3>You're all set</h3>
              <p>A confirmation email is on its way. We'll keep you posted as your order progresses.</p>
            </div>
            <button onClick={handleClose} className="btn btn--solid cart-drawer__empty-cta">
              Done
            </button>
          </div>
        )}

        {/* ── Empty ── */}
        {!success && items.length === 0 && (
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

        {/* ── Items ── */}
        {!success && items.length > 0 && (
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
              {/* Discount code */}
              {!discountCode ? (
                <div className="cart-discount">
                  <input
                    className="cart-discount__input"
                    placeholder="Discount code"
                    value={discountInput}
                    onChange={e => { setDiscountInput(e.target.value); setDiscountError(null) }}
                    onKeyDown={e => e.key === 'Enter' && handleApplyCode()}
                  />
                  <button className="cart-discount__btn" onClick={handleApplyCode} disabled={applyingCode || !discountInput.trim()}>
                    {applyingCode ? '…' : 'Apply'}
                  </button>
                </div>
              ) : (
                <div className="cart-discount cart-discount--applied">
                  <span className="cart-discount__tag">{discountCode} — {discountMsg}</span>
                  <button className="cart-discount__rm" onClick={handleRemoveCode} aria-label="Remove code">×</button>
                </div>
              )}
              {discountError && <p style={{ fontSize: 11, color: '#b83232', margin: '4px 0 0', fontFamily: 'var(--mono)' }}>{discountError}</p>}

              <div className="cart-drawer__subtotal" style={{ marginTop: 14 }}>
                {discountAmt > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', marginBottom: 6 }}>
                    <span>SUBTOTAL</span><span>S${subtotal.toFixed(2)}</span>
                  </div>
                )}
                {discountAmt > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#2a7a4b', fontFamily: 'var(--mono)', marginBottom: 6 }}>
                    <span>DISCOUNT</span><span>−S${discountAmt.toFixed(2)}</span>
                  </div>
                )}
                <span style={{ color: 'var(--ink-3)', fontSize: 12, fontFamily: 'var(--mono)', letterSpacing: '0.08em' }}>TOTAL</span>
                <span style={{ fontWeight: 600, fontSize: 17 }}>S${total.toFixed(2)}</span>
              </div>
              {checkoutError && (
                <p style={{ fontSize: 12, color: '#b83232', margin: '0 0 12px', lineHeight: 1.6 }}>{checkoutError}</p>
              )}
              {user ? (
                <button
                  className="btn btn--solid"
                  style={{ width: '100%', padding: '14px', fontSize: 14 }}
                  onClick={handlePlaceOrder}
                  disabled={placing}
                >
                  {placing ? 'Placing order…' : <span>Place order <span className="btn__arrow">→</span></span>}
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

      </div>
    </>
  )
}
