import { useState, useMemo, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide } from '../lib/parseGuide.js'

const DEFAULT_DELIVERY_FEE = 4.99
const imgSrc = (url, w = 480) => url?.includes('/storage/v1/') ? `${url}?width=${w}&quality=80` : url

function getItemAvailStock(item, liveStockMap = {}) {
  const prod = liveStockMap[item.product.id] || item.product
  if (item.color && prod.variants?.length) {
    const v = prod.variants.find(vv => vv.color === item.color)
    // variant found — use its size_stock only; never fall through to product-level
    if (!v) return null
    if (v.size_stock && Object.keys(v.size_stock).length > 0) {
      const qty = v.size_stock[item.size]
      return qty === undefined ? null : qty
    }
    return null // variant exists but no tracked stock = unlimited
  }
  // No variants — use product-level stock
  if (prod.size_stock && Object.keys(prod.size_stock || {}).length > 0) {
    const qty = prod.size_stock[item.size]
    return qty === undefined ? null : qty
  }
  if (prod.stock_qty !== null && prod.stock_qty !== undefined) return prod.stock_qty
  return null
}

function SwipeItem({ children, onRemove }) {
  const [dx, setDx] = useState(0)
  const startX = useRef(null)
  const onTouchStart = e => { startX.current = e.touches[0].clientX }
  const onTouchMove = e => {
    if (startX.current === null) return
    const delta = e.touches[0].clientX - startX.current
    if (delta < 0) setDx(Math.max(delta, -80))
  }
  const onTouchEnd = () => {
    if (dx <= -60) { onRemove(); setDx(0) }
    else setDx(0)
    startX.current = null
  }
  return (
    <div className="swipe-wrap">
      <div className="swipe-hint" style={{ opacity: Math.min(1, -dx / 50) }}>
        <svg width="16" height="16" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 19 6"/><path d="M19 6l-1 14H4L3 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h2a1 1 0 011 1v2"/>
        </svg>
      </div>
      <div
        className="swipe-item"
        style={{ transform: `translateX(${dx}px)`, transition: dx === 0 ? 'transform 0.22s ease' : 'none' }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {children}
      </div>
    </div>
  )
}

export default function CartDrawer({ open, items, onClose, onRemove, onUpdateQty, onCheckout, user, onShowToast, bodyTwin, plan, cartExpiresAt, userHasAddress, onNeedAddress, addressVersion = 0 }) {
  const [placing, setPlacing] = useState(false)
  const [success, setSuccess] = useState(false)
  // Checkout is two steps: the bag, then Review Order. Nothing is placed from the bag.
  const [reviewing, setReviewing] = useState(false)
  const [address, setAddress] = useState(null)
  const [liveStockMap, setLiveStockMap] = useState({})
  const [discountCode, setDiscountCode] = useState('')
  const [discountInput, setDiscountInput] = useState('')
  const [discountAmt, setDiscountAmt] = useState(0)
  const [discountMsg, setDiscountMsg] = useState(null)
  const [discountError, setDiscountError] = useState(null)
  const [applyingCode, setApplyingCode] = useState(false)
  const [discountScope, setDiscountScope] = useState('global')
  const [discountOwner, setDiscountOwner] = useState(null)
  const [previouslyUsedCode, setPreviouslyUsedCode] = useState(false)

  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!open) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [open])

  const [sellerFees, setSellerFees] = useState({})
  const [breakdownOpen, setBreakdownOpen] = useState(true)

  const effectivePrice = (p) => p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date()) ? p.sale_price : p.price

  const formatMs = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000))
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  }

  const isFreeMember = plan !== 'business' && plan !== 'admin' && plan !== 'master'
  const timerRemaining = isFreeMember && cartExpiresAt ? Math.max(0, cartExpiresAt - now) : 0
  const timerPct = Math.min(100, (timerRemaining / (20 * 60 * 1000)) * 100)
  const timerUrgent = timerRemaining > 0 && timerRemaining < 2 * 60 * 1000
  const timerWarn = timerRemaining > 0 && timerRemaining < 5 * 60 * 1000 && !timerUrgent

  const subtotal = items.reduce((s, i) => s + effectivePrice(i.product) * i.qty, 0)
  const isFreeMemberUser = user && plan !== 'business' && plan !== 'admin' && plan !== 'master'
  const hasOverstock = items.some(i => {
    const a = getItemAvailStock(i, liveStockMap)
    const adj = a !== null && isFreeMemberUser ? Math.max(0, a) + i.qty : a
    return adj !== null && i.qty > adj
  })
  const hasDiscount = discountAmt > 0
  const applicableSubtotal = discountScope === 'global'
    ? subtotal
    : items.filter(i => i.product.owner_id === discountOwner).reduce((s, i) => s + effectivePrice(i.product) * i.qty, 0)

  // Group items by seller
  const sellerGroups = useMemo(() => {
    const map = {}
    for (const item of items) {
      const key = item.product.owner_id || '__unknown__'
      if (!map[key]) map[key] = { ownerId: key, brand: item.product.brand || 'Seller', items: [] }
      map[key].items.push(item)
    }
    return Object.values(map)
  }, [items])

  // Fetch per-seller delivery fees
  useEffect(() => {
    const ids = sellerGroups.map(g => g.ownerId).filter(id => id !== '__unknown__')
    if (!ids.length) return
    supabase.from('profiles').select('user_id, delivery_fee').in('user_id', ids)
      .then(({ data }) => {
        const map = {}
        for (const p of data || []) map[p.user_id] = p.delivery_fee ?? DEFAULT_DELIVERY_FEE
        setSellerFees(map)
      })
  }, [sellerGroups])

  // Fetch live stock whenever cart opens so qty limits reflect current inventory
  useEffect(() => {
    if (!open || items.length === 0) return
    const ids = [...new Set(items.map(i => i.product.id))]
    supabase.from('products').select('id, stock_qty, size_stock, variants').in('id', ids)
      .then(({ data }) => {
        if (!data) return
        setLiveStockMap(Object.fromEntries(data.map(p => [p.id, p])))
      })
  }, [open, items])

  const getFee = (ownerId) => ownerId !== '__unknown__'
    ? (sellerFees[ownerId] ?? DEFAULT_DELIVERY_FEE)
    : DEFAULT_DELIVERY_FEE

  const deliveryTotal = sellerGroups.reduce((s, g) => s + getFee(g.ownerId), 0)
  const total = Math.max(0, subtotal - discountAmt) + deliveryTotal
  const count = items.reduce((s, i) => s + i.qty, 0)

  function handleClose() {
    onClose()
    setSuccess(false)
    setReviewing(false)
  }

  // Load the delivery address when the review step opens, and again after it is edited.
  useEffect(() => {
    if (!reviewing || !user?.id) return
    let alive = true
    supabase.from('profiles').select('full_name, phone, address_line1, address_line2, postal_code')
      .eq('user_id', user.id).maybeSingle()
      .then(({ data }) => { if (alive) setAddress(data?.address_line1 ? data : null) })
    return () => { alive = false }
  }, [reviewing, user?.id, userHasAddress, addressVersion])

  // Leave the review step if the bag empties under it
  useEffect(() => { if (!items.length) setReviewing(false) }, [items.length])

  async function handleApplyCode() {
    if (!discountInput.trim()) return
    setApplyingCode(true)
    setDiscountError(null)
    setDiscountMsg(null)
    setPreviouslyUsedCode(false)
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
        const upperCode = discountInput.trim().toUpperCase()
        setDiscountCode(upperCode)
        setDiscountScope(json.scope || 'global')
        setDiscountOwner(json.applicableOwnerId || null)
        const dc = json.code
        setDiscountMsg(dc?.discount_type === 'percent' ? `${dc.discount_value}% off` : dc ? `S$${dc.discount_value} off` : 'Discount applied')
        if (user?.id) {
          try {
            const used = JSON.parse(localStorage.getItem(`sf_used_codes_${user.id}`) || '[]')
            if (used.includes(upperCode)) setPreviouslyUsedCode(true)
          } catch {}
        }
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
    setDiscountScope('global')
    setDiscountOwner(null)
  }

  async function handlePlaceOrder() {
    if (!onCheckout || placing) return
    setPlacing(true)
    try {
      const { ok, error, groupId } = await onCheckout(discountCode || null)
      if (ok) {
        if (discountCode && user?.id) {
          try {
            const key = `sf_used_codes_${user.id}`
            const used = JSON.parse(localStorage.getItem(key) || '[]')
            if (!used.includes(discountCode)) {
              localStorage.setItem(key, JSON.stringify([...used, discountCode].slice(-50)))
            }
          } catch {}
        }
        setSuccess(groupId || true)
        setReviewing(false)
      } else {
        onShowToast?.(error || 'Something went wrong. Please try again.')
      }
    } catch {
      onShowToast?.('Something went wrong. Please try again.')
    } finally {
      setPlacing(false)
    }
  }

  return (
    <>
      {open && <div className="cart-scrim" onClick={handleClose} />}
      <div className={'cart-drawer' + (open ? ' is-open' : '')} aria-label="Shopping cart">

        <div className="cart-drawer__head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {reviewing && !success && (
              <button className="rd-review__back" onClick={() => setReviewing(false)} aria-label="Back to bag">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>
              </button>
            )}
            <div className="cart-drawer__title">{success ? 'Order Placed' : reviewing ? 'Review Order' : 'Bag'}<span className="cart-drawer__han" lang="ko">{success ? '주문 완료' : reviewing ? '주문 확인' : '장바구니'}</span></div>
            {!success && hasDiscount && (
              <span className="cart-head-saving">−S${discountAmt.toFixed(2)}</span>
            )}
          </div>
          {!success && count > 0 && (
            <div className="cart-drawer__subtitle">{count} {count === 1 ? 'item' : 'items'}</div>
          )}
          <button className="cart-drawer__close" onClick={handleClose} aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
        </div>

        {/* ── Cart timer ── */}
        {isFreeMember && cartExpiresAt && items.length > 0 && !success && (
          <div className={`cart-timer${timerUrgent ? ' is-urgent' : timerWarn ? ' is-warn' : ''}`}>
            <div className="cart-timer__bar-track">
              <div className="cart-timer__bar-fill" style={{ width: `${timerPct}%` }} />
            </div>
            <div className="cart-timer__row">
              <span className="cart-timer__label">Your sizes are reserved for</span>
              <span className="cart-timer__count">{formatMs(timerRemaining)}</span>
            </div>
            <div className="cart-timer__hint">Nobody else can buy them in that time. After that, items move to Saved.</div>
          </div>
        )}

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
              <h3>Order Placed</h3>
              {typeof success === 'string' && (
                <p className="cart-order-ref">#{success.slice(-8).toUpperCase()}</p>
              )}
              <p>A confirmation email is on its way. We'll keep you posted as your order progresses.</p>
            </div>
            <Link to="/orders" onClick={handleClose} className="btn btn--solid cart-drawer__empty-cta" style={{ textDecoration: 'none' }}>
              View Order
            </Link>
            <button onClick={handleClose} className="btn btn--ghost" style={{ marginTop: 8, width: '100%' }}>Back to Browsing</button>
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
              <h3>Your Bag Is Empty</h3>
              <p>Add pieces from the catalog and they wait here for checkout.</p>
            </div>
            <Link to="/catalog" onClick={handleClose} className="btn btn--solid cart-drawer__empty-cta">
              Browse the Catalog
            </Link>
          </div>
        )}

        {/* ── Review Order ── */}
        {!success && reviewing && items.length > 0 && (
          <div className="rd-review">
            <div className="rd-review__body">
              <section className="rd-review__sec">
                <h3 className="rd-review__h">Items</h3>
                <ul className="rd-review__items">
                  {items.map(item => (
                    <li key={`${item.product.id}-${item.size}-${item.color}`} className="rd-review__item">
                      <div className="rd-review__item-main">
                        <span className="rd-review__item-name">{item.product.name}</span>
                        <span className="rd-review__item-meta">
                          <span>Size {item.size}</span>
                          {item.color && <span><span className="rd-review__dot" style={{ background: item.color }} aria-hidden="true" />Colour</span>}
                          <span>Qty {item.qty}</span>
                        </span>
                      </div>
                      <span className="rd-review__item-price">S${(effectivePrice(item.product) * item.qty).toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rd-review__sec">
                <div className="rd-review__row-h">
                  <h3 className="rd-review__h">Deliver To</h3>
                  {address && <button className="rd-review__link" onClick={onNeedAddress}>Edit</button>}
                </div>
                {address ? (
                  <address className="rd-review__addr">
                    {address.full_name && <strong>{address.full_name}</strong>}
                    <span>{address.address_line1}{address.address_line2 ? `, ${address.address_line2}` : ''}</span>
                    <span>Singapore {address.postal_code}</span>
                    {address.phone && <span>{address.phone}</span>}
                  </address>
                ) : (
                  <div className="rd-review__missing">
                    <p>Add where we should send this order.</p>
                    <button className="btn btn--solid rd-review__add" onClick={onNeedAddress}>Add Address</button>
                  </div>
                )}
              </section>

              <section className="rd-review__sec">
                <h3 className="rd-review__h">Payment</h3>
                <p className="rd-review__note">Nothing is charged in the app. Each seller confirms your order and arranges payment with you before it ships.</p>
              </section>

              <section className="rd-review__sec">
                <h3 className="rd-review__h">Total</h3>
                <div className="rd-review__sum">
                  <div><span>Subtotal</span><span>S${subtotal.toFixed(2)}</span></div>
                  {hasDiscount && <div className="is-discount"><span>{discountCode}</span><span>−S${discountAmt.toFixed(2)}</span></div>}
                  {sellerGroups.map((g, i) => (
                    <div key={i}><span>Delivery from {g.brand}</span><span>S${getFee(g.ownerId).toFixed(2)}</span></div>
                  ))}
                  <div className="rd-review__total"><span>Total</span><span>S${total.toFixed(2)}</span></div>
                </div>
                <p className="rd-review__note">You can cancel for free while the order is pending. <Link to="/refund-policy" onClick={handleClose}>Read the refund policy</Link></p>
              </section>
            </div>

            <div className="rd-review__foot">
              <button
                className="btn btn--solid cart-checkout-btn"
                onClick={handlePlaceOrder}
                disabled={placing || hasOverstock || !address}
              >
                {placing ? 'Placing Order…' : !address ? 'Add an Address to Continue' : (
                  <span className="cart-checkout-btn__in"><span>Place Order</span><span>S${total.toFixed(2)}</span></span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── Items ── */}
        {!success && !reviewing && items.length > 0 && (
          <>
            <div className="cart-drawer__items">
              {items.map((item) => {
                const itemSaleActive = item.product.sale_price && (!item.product.sale_ends_at || new Date(item.product.sale_ends_at) > new Date())
                const lineOriginal = effectivePrice(item.product) * item.qty
                const isApplicable = hasDiscount && (discountScope === 'global' || item.product.owner_id === discountOwner)
                const lineDiscount = isApplicable && applicableSubtotal > 0 ? (discountAmt * lineOriginal / applicableSubtotal) : 0
                const lineFinal = lineOriginal - lineDiscount
                const rawAvail = getItemAvailStock(item, liveStockMap)
                // Free/member users soft-reserve stock on add, so DB shows post-reservation qty.
                // Add back their held qty to get the true available pool for this user.
                const isFreeMember = user && plan !== 'business' && plan !== 'admin' && plan !== 'master'
                const avail = rawAvail !== null && isFreeMember ? Math.max(0, rawAvail) + item.qty : rawAvail
                const atMax = avail !== null && item.qty >= avail
                const overStock = avail !== null && item.qty > avail
                const color = item.color ?? null
                const cartGuide = parseGuide(item.product.size_guide)
                const cartResult = bodyTwin && cartGuide ? fitScore(bodyTwin, cartGuide, item.product.category, item.product.fabric_type || 'woven', bodyTwin.fit_preference || 'regular') : null
                const cartSizeScore = cartResult?.allSizes?.[item.size]
                return (
                  <SwipeItem key={`${item.product.id}-${item.size}-${item.color || ''}`} onRemove={() => onRemove(item.product.id, item.size, color)}>
                  <div className={'cart-item' + (isApplicable ? ' has-discount' : '') + (overStock ? ' has-stock-warn' : '')}>
                    <div className="cart-item__img">
                      {item.product.garment_image_url
                        ? <img src={imgSrc(item.product.garment_image_url, 200)} alt={item.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <div style={{ width: '100%', height: '100%', background: 'var(--hairline)' }} />
                      }
                    </div>
                    <div className="cart-item__info">
                      <div className="cart-item__brand">{item.product.brand}</div>
                      <div className="cart-item__name">{item.product.name}</div>
                      <div className="cart-item__meta">
                        {item.color && <span className="cart-item__color-dot" style={{ background: item.color }} title={item.color} />}
                        <span className="cart-item__size">{item.size}</span>
                        {cartSizeScore && (
                          <span className={`cart-fit-badge cart-fit-badge--${scoreColor(cartSizeScore.overall)}`} title="Fit score for your body twin">
                            {cartSizeScore.overall}
                          </span>
                        )}
                        <span className="cart-item__price-wrap">
                          {itemSaleActive && (
                            <span className="cart-item__price-original">S${(item.product.price * item.qty).toFixed(2)}</span>
                          )}
                          {isApplicable && (
                            <span className="cart-item__price-original">S${lineOriginal.toFixed(2)}</span>
                          )}
                          <span className={'cart-item__price' + (isApplicable ? ' is-discounted' : '') + (itemSaleActive && !isApplicable ? ' is-discounted' : '')}>
                            S${isApplicable ? lineFinal.toFixed(2) : lineOriginal.toFixed(2)}
                          </span>
                        </span>
                      </div>
                      <div className="cart-item__qty-row">
                        <div className="cart-item__qty">
                          <button onClick={() => onUpdateQty(item.product.id, item.size, color, item.qty - 1)} aria-label="Decrease">−</button>
                          <span>{item.qty}</span>
                          <button onClick={() => onUpdateQty(item.product.id, item.size, color, item.qty + 1)} aria-label="Increase" disabled={atMax}>+</button>
                        </div>
                        <button className="cart-item__remove" onClick={() => onRemove(item.product.id, item.size, color)} aria-label="Remove item">
                          Remove
                        </button>
                      </div>
                      {overStock && (
                        <div className="cart-item__stock-warn">Only {avail} in stock. Lower the quantity.</div>
                      )}
                      {!overStock && avail !== null && avail <= 3 && avail > 0 && (
                        <div className="cart-item__stock-low">Only {avail} left</div>
                      )}
                      {(() => {
                        if (!cartSizeScore || !cartResult) return null
                        const rec = cartResult.recommendedSize
                        const recScore = rec ? cartResult.allSizes?.[rec]?.overall : null
                        const better = rec && rec !== item.size && recScore != null && recScore - cartSizeScore.overall >= 10
                        if (better) return (
                          <div className="cart-fit-warn">
                            Size {item.size} scores {cartSizeScore.overall} for you. <Link to={`/product/${item.product.id}`} onClick={onClose} className="cart-fit-warn__link">Switch to {rec} ({recScore})</Link>
                          </div>
                        )
                        if (cartSizeScore.overall < 68) return <div className="cart-fit-warn">Fit score {cartSizeScore.overall}. Try a different size.</div>
                        return null
                      })()}
                    </div>
                  </div>
                  </SwipeItem>
                )
              })}
            </div>

            <div className="cart-drawer__footer">

              {/* ── Discount code input / applied state ── */}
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
                <div className="cart-code-applied">
                  <div className="cart-code-applied__left">
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2"/>
                      <path d="M5 8l2.5 2.5L11 5.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div>
                      <div className="cart-code-applied__code">{discountCode}</div>
                      <div className="cart-code-applied__desc">
                        {discountMsg} applied{discountScope === 'business' ? ' to selected items' : ''}
                      </div>
                    </div>
                  </div>
                  <button className="cart-code-applied__rm" onClick={handleRemoveCode} aria-label="Remove code">Remove</button>
                </div>
              )}
              {discountError && (
                <p className="cart-discount__err">{discountError}</p>
              )}
              {previouslyUsedCode && !discountError && (
                <p className="cart-discount__warn">You've used this code before. It may be one-time use only.</p>
              )}

              {/* ── Price breakdown ── */}
              <div className={'cart-receipt' + (hasDiscount ? ' has-discount' : '')}>

                {/* Collapsible rows */}
                {breakdownOpen && (
                  <>
                    <div className="cart-receipt__row">
                      <span className="cart-receipt__lbl">Subtotal</span>
                      <span className="cart-receipt__val">S${subtotal.toFixed(2)}</span>
                    </div>

                    {hasDiscount && (
                      <div className="cart-receipt__row cart-receipt__row--discount">
                        <span className="cart-receipt__lbl">
                          <svg width="10" height="10" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ marginRight: 5 }}>
                            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2"/>
                            <path d="M5 8l2.5 2.5L11 5.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          {discountCode}
                        </span>
                        <span className="cart-receipt__val cart-receipt__val--green">−S${discountAmt.toFixed(2)}</span>
                      </div>
                    )}

                    {sellerGroups.map((g, idx) => (
                      <div key={idx} className="cart-receipt__row cart-receipt__row--delivery">
                        <span className="cart-receipt__lbl">
                          <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginRight: 5, flexShrink: 0 }}>
                            <path d="M1 4h10v7H1zM11 6l3 1.5V11h-3zM3.5 13a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM12.5 13a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
                          </svg>
                          Delivery from {g.brand}
                        </span>
                        <span className="cart-receipt__val">S${getFee(g.ownerId).toFixed(2)}</span>
                      </div>
                    ))}
                  </>
                )}

                {/* Total row — always visible, click to toggle breakdown */}
                <button className="cart-receipt__total-row" onClick={() => setBreakdownOpen(o => !o)}>
                  <span className="cart-receipt__total-lbl">
                    Total
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" style={{ marginLeft: 6, transition: 'transform 0.18s', transform: breakdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <path d="M2 3.5l3 3 3-3"/>
                    </svg>
                  </span>
                  <div className="cart-receipt__total-val-wrap">
                    <span className={'cart-receipt__total-val' + (hasDiscount ? ' is-green' : '')}>
                      S${total.toFixed(2)}
                    </span>
                  </div>
                </button>

                {hasDiscount && breakdownOpen && (
                  <div className="cart-receipt__savings-pill">
                    <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                    </svg>
                    You save S${discountAmt.toFixed(2)}
                  </div>
                )}
              </div>

              {user ? (
                <button
                  className={'btn btn--solid cart-checkout-btn' + (hasDiscount ? ' is-saving' : '')}
                  onClick={() => setReviewing(true)}
                  disabled={hasOverstock}
                >
                  {hasOverstock ? 'Lower Quantities to Continue' : (
                    <span className="cart-checkout-btn__in"><span>Review Order</span><span>S${total.toFixed(2)}</span></span>
                  )}
                </button>
              ) : (
                <button className="btn btn--solid cart-checkout-btn" disabled>
                  Sign In to Check Out
                </button>
              )}
              <button onClick={handleClose} className="btn btn--ghost cart-continue" style={{ width: '100%', marginTop: 10, padding: '12px' }}>
                Continue Shopping
              </button>
            </div>
          </>
        )}

      </div>
    </>
  )
}
