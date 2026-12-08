import { useState, useEffect, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase, logActivity } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide } from '../lib/parseGuide.js'

const RETURN_REASON_TYPES = [
  { value: 'wrong_size',      label: 'Wrong size' },
  { value: 'defective',       label: 'Defective or damaged' },
  { value: 'changed_mind',    label: 'Changed my mind' },
  { value: 'not_as_described', label: 'Not as described' },
  { value: 'other',           label: 'Other' },
]

function ReturnRequestModal({ group, user, onClose, onSubmitted }) {
  const [reasonType, setReasonType] = useState('')
  const [reasonText, setReasonText] = useState('')
  const [images, setImages] = useState([])
  const [previews, setPreviews] = useState([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const fileRef = useRef(null)

  const addFiles = (e) => {
    const files = Array.from(e.target.files)
    const toAdd = files.slice(0, 3 - images.length)
    setImages(prev => [...prev, ...toAdd])
    setPreviews(prev => [...prev, ...toAdd.map(f => URL.createObjectURL(f))])
    e.target.value = ''
  }

  const removeImage = (i) => {
    URL.revokeObjectURL(previews[i])
    setImages(prev => prev.filter((_, idx) => idx !== i))
    setPreviews(prev => prev.filter((_, idx) => idx !== i))
  }

  const handleSubmit = async () => {
    if (!reasonType) { setError('Please select a reason.'); return }
    if (reasonText.trim().length < 10) { setError('Please describe the issue (at least 10 characters).'); return }
    setUploading(true); setError(null)
    try {
      const imageUrls = []
      for (const file of images) {
        const ext = file.name.split('.').pop().toLowerCase()
        const path = `returns/${user.id}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
        const { error: upErr } = await supabase.storage.from('return-images').upload(path, file, { contentType: file.type })
        if (upErr) throw new Error('Image upload failed: ' + upErr.message)
        const { data: { publicUrl } } = supabase.storage.from('return-images').getPublicUrl(path)
        imageUrls.push(publicUrl)
      }
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ groupId: group.groupId, reasonType, reasonText: reasonText.trim(), imageUrls }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Failed to submit')
      onSubmitted(json.returnRequest)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="return-modal-overlay" onClick={e => e.target === e.currentTarget && !uploading && onClose()}>
      <div className="return-modal">
        <div className="return-modal__hd">
          <div className="return-modal__title">Request a Return<span className="return-modal__han" lang="ko">반품 신청</span></div>
          <button className="return-modal__x" onClick={onClose} disabled={uploading} aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
        </div>
        <div className="return-modal__ref">
          Order #{group.groupId.slice(-8).toUpperCase()}, {group.orders.length} {group.orders.length === 1 ? 'item' : 'items'}
        </div>

        <div className="return-modal__field">
          <label className="return-modal__label">Reason</label>
          <select className="return-modal__select" value={reasonType} onChange={e => setReasonType(e.target.value)}>
            <option value="">Select a reason…</option>
            {RETURN_REASON_TYPES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>

        <div className="return-modal__field">
          <label className="return-modal__label">What Happened</label>
          <textarea
            className="return-modal__textarea"
            placeholder="Describe the issue in detail…"
            value={reasonText}
            onChange={e => setReasonText(e.target.value)}
            maxLength={500}
            rows={4}
          />
          <div className="return-modal__char-count">{reasonText.length}/500</div>
        </div>

        <div className="return-modal__field">
          <label className="return-modal__label">Photos <span className="return-modal__opt">(optional, up to 3)</span></label>
          <div className="return-modal__imgs">
            {previews.map((src, i) => (
              <div key={i} className="return-modal__img-thumb">
                <img src={src} alt="" />
                <button className="return-modal__img-rm" onClick={() => removeImage(i)} aria-label="Remove">×</button>
              </div>
            ))}
            {images.length < 3 && (
              <button className="return-modal__img-add" onClick={() => fileRef.current?.click()} type="button">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M12 5v14M5 12h14" strokeLinecap="round"/></svg>
                <span>Add Photo</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={addFiles} />
        </div>

        {error && <div className="return-modal__error">{error}</div>}

        <div className="return-modal__actions">
          <button className="return-modal__btn-cancel" onClick={onClose} disabled={uploading}>Cancel</button>
          <button
            className="return-modal__btn-submit"
            onClick={handleSubmit}
            disabled={uploading || !reasonType || reasonText.trim().length < 10}
          >
            {uploading ? 'Sending…' : 'Send Request'}
          </button>
        </div>
      </div>
    </div>
  )
}

// Seoul minimal: one orange for progress, quiet tones for end states
const STEP_COLORS = {
  pending:   '#A3501F',
  confirmed: '#A3501F',
  shipped:   '#A3501F',
  delivered: 'var(--ink)',
}

const STATUS_LABEL = {
  pending:   { label: 'Pending',   color: STEP_COLORS.pending },
  confirmed: { label: 'Confirmed', color: STEP_COLORS.confirmed },
  shipped:   { label: 'Shipped',   color: STEP_COLORS.shipped },
  delivered: { label: 'Delivered', color: STEP_COLORS.delivered },
  returned:  { label: 'Returned',  color: '#8A8275' },
  cancelled: { label: 'Cancelled', color: '#A23A2A' },
}

const STATUS_COLOR = {
  pending:   STEP_COLORS.pending,
  confirmed: STEP_COLORS.confirmed,
  shipped:   STEP_COLORS.shipped,
  delivered: STEP_COLORS.delivered,
  returned:  '#8A8275',
  cancelled: '#A23A2A',
}
const STATUS_TEXT = {
  pending: 'Pending', confirmed: 'Confirmed',
  shipped: 'Shipped', delivered: 'Delivered',
  returned: 'Returned', cancelled: 'Cancelled',
}

function ReceiptModal({ group, onClose, bodyTwin, productGuideMap }) {
  const { groupId, orders, delivery_fee, created_at, status } = group
  const ref     = groupId.slice(-8).toUpperCase()
  const fullRef = groupId.replace(/-/g, '').toUpperCase()
  const date    = new Date(created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })
  const time    = new Date(created_at).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })
  const sColor  = STATUS_COLOR[status] || '#999'
  const sText   = STATUS_TEXT[status]  || status

  const merchandiseTotal = orders.reduce((s, o) => s + Number(o.total_price), 0)
  const totalDiscount    = orders.reduce((s, o) => s + Number(o.line_discount || 0), 0)
  const unitSubtotal     = orders.every(o => o.unit_price != null)
    ? orders.reduce((s, o) => s + Number(o.unit_price) * Number(o.quantity || 1), 0)
    : null
  const grandTotal = merchandiseTotal + delivery_fee
  const brands = [...new Set(orders.map(o => o.product_brand).filter(Boolean))]
  const brandsLabel = brands.length > 2 ? `${brands.slice(0, 2).join(', ')} & more` : brands.join(', ') || 'None'
  const itemCount = orders.reduce((s, o) => s + Number(o.quantity || 1), 0)

  const handlePrint = () => {
    const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const itemRowsHtml = orders.map(o => `
      <div class="item">
        <div class="item-img">${o.product_image_url ? `<img src="${esc(o.product_image_url)}" alt="">` : ''}</div>
        <div class="item-info">
          ${o.product_brand ? `<div class="item-brand">${esc(o.product_brand)}</div>` : ''}
          <div class="item-name">${esc(o.product_name)}</div>
          <div class="item-attrs">
            ${o.size ? `<span class="attr">Size ${esc(o.size)}</span>` : ''}
            ${o.quantity > 1 ? `<span class="attr">Qty ${esc(String(o.quantity))}</span>` : ''}
            ${o.category ? `<span class="attr">${esc(o.category)}</span>` : ''}
          </div>
        </div>
        <div class="item-price">S$${Number(o.total_price).toFixed(2)}</div>
      </div>`).join('')

    const w = window.open('', '_blank')
    w.document.write(`<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8"><title>Order Summary, SureFit #${ref}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#f2efe8;min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:48px 16px 80px}
  .card{background:#fff;width:460px;max-width:100%;box-shadow:0 8px 40px rgba(0,0,0,0.12)}
  .hd{padding:32px 32px 24px;border-bottom:1px solid #e8e3d8}
  .hd-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
  .brand{display:flex;align-items:center;gap:9px;font-size:24px;font-weight:500;letter-spacing:-0.02em;color:#1a1815;font-family:'Helvetica Neue',Arial,sans-serif}
  .status-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border:1px solid currentColor;border-radius:2px;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;font-family:monospace}
  .status-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex-shrink:0}
  .hd-meta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px 16px}
  .meta-item{display:flex;flex-direction:column;gap:3px}
  .meta-lbl{font-size:9px;letter-spacing:0.12em;text-transform:uppercase;color:#b0a89e;font-family:monospace}
  .meta-val{font-size:13px;color:#1a1815}
  .meta-val.mono{font-family:monospace;font-size:11px;letter-spacing:0.04em;word-break:break-all}
  .items{border-bottom:1px solid #e8e3d8}
  .item{display:flex;align-items:flex-start;gap:14px;padding:16px 32px;border-bottom:1px solid #f0ece4}
  .item:last-child{border-bottom:none}
  .item-img{width:52px;height:64px;background:#f0ede8;flex-shrink:0;overflow:hidden}
  .item-img img{width:100%;height:100%;object-fit:cover;display:block}
  .item-info{flex:1;min-width:0}
  .item-brand{font-size:9px;letter-spacing:0.1em;text-transform:uppercase;color:#9a9088;font-family:monospace;margin-bottom:3px}
  .item-name{font-size:14px;font-weight:500;color:#1a1815;line-height:1.3;margin-bottom:6px}
  .item-attrs{display:flex;flex-wrap:wrap;gap:5px}
  .attr{font-size:9px;font-family:monospace;letter-spacing:0.06em;padding:2px 7px;border:1px solid #e8e3d8;color:#6a6358}
  .item-price{font-size:13px;font-weight:500;color:#1a1815;flex-shrink:0;padding-top:2px}
  .pricing{padding:20px 32px 4px;border-bottom:1px solid #e8e3d8}
  .pr{display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid #f0ece4}
  .pr-lbl{font-size:13px;color:#5a5550}
  .pr-val{font-size:13px;color:#1a1815}
  .pr.disc .pr-lbl,.pr.disc .pr-val{color:#33663D}
  .pr-total{display:flex;justify-content:space-between;align-items:baseline;padding:16px 0 4px;border-top:2px solid #1a1815;margin-top:8px}
  .pr-total-lbl{font-size:11px;letter-spacing:0.1em;text-transform:uppercase;font-family:monospace;color:#1a1815}
  .pr-total-val{font-size:32px;font-weight:200;letter-spacing:-0.03em;color:#1a1815}
  .pr-gst{font-family:monospace;font-size:9px;letter-spacing:0.08em;text-transform:uppercase;color:#b0a89e;padding:10px 0 20px}
  .ft{padding:20px 32px;display:flex;justify-content:space-between;align-items:center;background:#faf9f6;border-top:1px solid #e8e3d8}
  .ft-brand{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500;letter-spacing:-0.01em;color:#1a1815;font-family:'Helvetica Neue',Arial,sans-serif;margin-bottom:3px}
  .ft-url{font-family:monospace;font-size:9px;letter-spacing:0.06em;color:#b0a89e}
  .ft-right{font-family:monospace;font-size:9px;letter-spacing:0.08em;text-transform:uppercase;color:#b0a89e;text-align:right;line-height:1.6}
  @media print{body{background:#fff;padding:0;display:block}.card{box-shadow:none;width:100%;max-width:none}}
</style></head><body>
<div class="card">
  <div class="hd">
    <div class="hd-top">
      <div class="brand">
        <svg width="22" height="22" viewBox="0 0 22 22" style="flex-shrink:0">
          <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" stroke-width="1.2"/>
          <circle cx="11" cy="11" r="3" fill="currentColor"/>
        </svg>
        SureFit
      </div>
      <div class="status-chip" style="color:${sColor};border-color:${sColor}"><span class="status-dot"></span>${sText}</div>
    </div>
    <div class="hd-meta">
      <div class="meta-item"><span class="meta-lbl">Ref</span><span class="meta-val mono">#${ref}</span></div>
      <div class="meta-item"><span class="meta-lbl">Date</span><span class="meta-val">${date}</span></div>
      <div class="meta-item"><span class="meta-lbl">Time</span><span class="meta-val">${time}</span></div>
      <div class="meta-item"><span class="meta-lbl">Items</span><span class="meta-val">${itemCount}</span></div>
      <div class="meta-item"><span class="meta-lbl">Brands</span><span class="meta-val">${brandsLabel}</span></div>
      <div class="meta-item"><span class="meta-lbl">Order ID</span><span class="meta-val mono">${fullRef}</span></div>
    </div>
  </div>
  <div class="items">${itemRowsHtml}</div>
  <div class="pricing">
    ${unitSubtotal != null && totalDiscount > 0 ? `<div class="pr"><span class="pr-lbl">Subtotal</span><span class="pr-val">S$${unitSubtotal.toFixed(2)}</span></div>` : ''}
    ${totalDiscount > 0 ? `<div class="pr disc"><span class="pr-lbl">Discount applied</span><span class="pr-val">−S$${totalDiscount.toFixed(2)}</span></div>` : ''}
    ${unitSubtotal == null || totalDiscount === 0 ? `<div class="pr"><span class="pr-lbl">Merchandise</span><span class="pr-val">S$${merchandiseTotal.toFixed(2)}</span></div>` : ''}
    <div class="pr"><span class="pr-lbl">Delivery</span><span class="pr-val">S$${delivery_fee.toFixed(2)}</span></div>
    <div class="pr-total">
      <span class="pr-total-lbl">Order total</span>
      <span class="pr-total-val">S$${grandTotal.toFixed(2)}</span>
    </div>
    <div class="pr-gst">Inclusive of 9% GST where applicable</div>
  </div>
  <div class="ft">
    <div>
      <div class="ft-brand">
        <svg width="13" height="13" viewBox="0 0 22 22" style="flex-shrink:0">
          <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" stroke-width="1.5"/>
          <circle cx="11" cy="11" r="3" fill="currentColor"/>
        </svg>
        SureFit
      </div>
      <div class="ft-url">surefit-nine.vercel.app</div>
    </div>
    <div class="ft-right">Thank you for<br>your order</div>
  </div>
</div>
<script>window.print();window.close()<\/script>
</body></html>`)
    w.document.close()
  }

  return (
    <div className="receipt-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="receipt-card">

        {/* Header */}
        <div className="receipt-card__hd">
          <div className="receipt-card__hd-top">
            <div className="receipt-card__brand">
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
                <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2"/>
                <circle cx="11" cy="11" r="3" fill="currentColor"/>
              </svg>
              SureFit
            </div>
            <button className="receipt-card__x" onClick={onClose} aria-label="Close"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>
          </div>
          <div className="receipt-card__status-row">
            <span className="receipt-card__status-chip" style={{ color: sColor }}>
              <span className="receipt-card__status-dot" style={{ background: sColor }} />{sText}
            </span>
          </div>
          <div className="receipt-card__meta">
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Ref</span>
              <span className="receipt-card__meta-val receipt-card__meta-val--mono">#{ref}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Date</span>
              <span className="receipt-card__meta-val">{date}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Time</span>
              <span className="receipt-card__meta-val">{time}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Items</span>
              <span className="receipt-card__meta-val">{itemCount}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Brands</span>
              <span className="receipt-card__meta-val">{brandsLabel}</span>
            </div>
            <div className="receipt-card__meta-item">
              <span className="receipt-card__meta-lbl">Order ID</span>
              <span className="receipt-card__meta-val receipt-card__meta-val--mono receipt-card__meta-val--break">{fullRef}</span>
            </div>
          </div>
        </div>

        {/* Items list */}
        <div className="receipt-card__items">
          {orders.map(order => (
            <div key={order.id} className="receipt-card__item">
              <Link to={`/product/${order.product_id}`} onClick={onClose} className="receipt-card__item-img-link">
                <div className="receipt-card__item-img">
                  {order.product_image_url
                    ? <img src={order.product_image_url} alt={order.product_name} />
                    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/></svg>
                  }
                </div>
              </Link>
              <div className="receipt-card__item-info">
                {order.product_brand && <div className="receipt-card__item-brand">{order.product_brand}</div>}
                <Link to={`/product/${order.product_id}`} onClick={onClose} className="receipt-card__item-name receipt-card__item-name--link">{order.product_name}</Link>
                <div className="receipt-card__item-attrs">
                  {order.size     && <span className="receipt-card__attr">Size {order.size}</span>}
                  {order.color    && <span className="receipt-card__attr" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: order.color, border: '1px solid #e8e3d8', flexShrink: 0 }} />{order.color}</span>}
                  {order.quantity > 1 && <span className="receipt-card__attr">Qty {order.quantity}</span>}
                  {order.category && <span className="receipt-card__attr">{order.category}</span>}
                  {(() => {
                    if (!bodyTwin || !order.size || !order.product_id) return null
                    const prod = productGuideMap[order.product_id]
                    const guide = parseGuide(prod?.size_guide)
                    if (!guide || !guide[order.size]) return null
                    const result = fitScore(bodyTwin, guide, prod.category, prod.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
                    const sizeScore = result?.allSizes?.[order.size]
                    if (!sizeScore) return null
                    return <span className={`cart-fit-badge cart-fit-badge--${scoreColor(sizeScore.overall)}`} title="Fit score for your body twin">{sizeScore.overall}</span>
                  })()}
                </div>
              </div>
              <div className="receipt-card__item-price">S${Number(order.total_price).toFixed(2)}</div>
            </div>
          ))}
        </div>

        {/* Pricing */}
        <div className="receipt-card__pricing">
          {unitSubtotal != null && totalDiscount > 0 && (
            <div className="receipt-card__price-row">
              <span>Subtotal</span><span>S${unitSubtotal.toFixed(2)}</span>
            </div>
          )}
          {totalDiscount > 0 && (
            <div className="receipt-card__price-row receipt-card__price-row--discount">
              <span>Discount Applied</span><span>−S${totalDiscount.toFixed(2)}</span>
            </div>
          )}
          {(unitSubtotal == null || totalDiscount === 0) && (
            <div className="receipt-card__price-row">
              <span>Merchandise</span><span>S${merchandiseTotal.toFixed(2)}</span>
            </div>
          )}
          <div className="receipt-card__price-row">
            <span>Delivery</span><span>S${delivery_fee.toFixed(2)}</span>
          </div>
          <div className="receipt-card__total">
            <span>Order Total</span>
            <span>S${grandTotal.toFixed(2)}</span>
          </div>
          <div className="receipt-card__gst">Inclusive of 9% GST where applicable</div>
        </div>

        {/* Footer */}
        <div className="receipt-card__ft">
          <div className="receipt-card__ft-left">
            <div className="receipt-card__ft-brand">
              <svg width="13" height="13" viewBox="0 0 22 22" aria-hidden="true">
                <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="11" cy="11" r="3" fill="currentColor"/>
              </svg>
              SureFit
            </div>
            <div className="receipt-card__ft-url">surefit-nine.vercel.app</div>
          </div>
          <div className="receipt-card__ft-actions">
            <button className="receipt-card__print" onClick={handlePrint}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6V2h8v4M4 11H2V6h12v5h-2M4 9h8v5H4z"/></svg>
              Print
            </button>
            <button className="receipt-card__close" onClick={onClose}>Close</button>
          </div>
        </div>

      </div>
    </div>
  )
}

const TIMELINE_STEPS = ['pending', 'confirmed', 'shipped', 'delivered']
const STEP_TEXT = { pending: 'Placed', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered' }

function OrderTimeline({ status }) {
  if (status === 'cancelled') return null
  const displayStatus = status === 'returned' ? 'delivered' : status
  const currentIdx = TIMELINE_STEPS.indexOf(displayStatus)
  return (
    <div className="order-timeline">
      {TIMELINE_STEPS.map((s, i) => {
        const isDone = i <= currentIdx
        return (
          <div key={s} className="order-timeline__step">
            <div
              className={'order-timeline__dot' + (isDone ? ' is-done' : '')}
              style={isDone ? { background: STEP_COLORS[status], borderColor: STEP_COLORS[status] } : undefined}
              title={STEP_TEXT[s]}
            />
            <span className={'order-timeline__lbl' + (isDone ? ' is-done' : '')}>{STEP_TEXT[s]}</span>
            {i < TIMELINE_STEPS.length - 1 && (
              <div
                className={'order-timeline__line' + (i < currentIdx ? ' is-done' : '')}
                style={i < currentIdx ? { background: STEP_COLORS[status] } : undefined}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

function FitFeedbackPanel({ onSubmit, onClose }) {
  return (
    <div className="fit-fb-inline">
      <span className="fit-fb-inline__q">How'd it fit?</span>
      <button className="fit-fb-inline__btn fit-fb-inline__btn--up" onClick={() => onSubmit('up')}>
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2v10M3 7l5-5 5 5"/></svg>
        Fits Well
      </button>
      <button className="fit-fb-inline__btn fit-fb-inline__btn--down" onClick={() => onSubmit('down')}>
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 14V4M3 9l5 5 5-5"/></svg>
        Doesn't Fit
      </button>
      <button className="fit-fb-inline__x" onClick={onClose} aria-label="Cancel">×</button>
    </div>
  )
}

export default function OrdersPage({ user, onAddToCart, bodyTwin }) {
  usePageTitle('Orders')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('active')
  const [search, setSearch] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [confirmCancel, setConfirmCancel] = useState(null)
  const [cancelling, setCancelling] = useState(false)
  const [returnModal, setReturnModal] = useState(null)
  const [returnRequests, setReturnRequests] = useState({})
  const [productGuideMap, setProductGuideMap] = useState({})
  const [fitFeedback, setFitFeedback] = useState({})
  const [feedbackOpen, setFeedbackOpen] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10
  const [copiedRef, setCopiedRef] = useState(null)

  useEffect(() => {
    if (!user) return
    supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const list = data || []
        setOrders(list)
        setLoading(false)
        const fb = {}
        for (const o of list) {
          if (o.fit_feedback) fb[o.id] = { rating: o.fit_feedback, note: o.fit_note || '' }
        }
        setFitFeedback(fb)
        const ids = [...new Set(list.map(o => o.product_id).filter(Boolean))]
        if (!ids.length) return
        supabase.from('products').select('id, size_guide, category, fabric_type').in('id', ids)
          .then(({ data: prods }) => {
            const map = {}
            for (const p of prods || []) map[p.id] = p
            setProductGuideMap(map)
          })
      })
    supabase.from('return_requests').select('*').eq('user_id', user.id)
      .then(({ data }) => {
        const map = {}
        for (const rr of data || []) map[rr.group_id] = rr
        setReturnRequests(map)
      })
  }, [user])

  const submitFitFeedback = async (orderId, rating, note = '') => {
    setFitFeedback(prev => ({ ...prev, [orderId]: { rating, note } }))
    await supabase.from('orders').update({ fit_feedback: rating, fit_note: note }).eq('id', orderId).eq('user_id', user.id)
    logActivity('user.order.fit_feedback_submitted', 'order', orderId, null, { rating, has_note: !!note })
  }

  // Group flat orders into order groups (by group_id; fallback to id for old records)
  const orderGroups = useMemo(() => {
    const map = {}
    for (const order of orders) {
      const key = order.group_id || order.id
      if (!map[key]) {
        map[key] = {
          groupId: key,
          orders: [],
          created_at: order.created_at,
          status: order.status,
          delivery_fee: Number(order.delivery_fee || 0),
          tracking_url: order.tracking_url || null,
        }
      }
      map[key].orders.push(order)
    }
    return Object.values(map).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  }, [orders])

  const handleCancelOrder = async (groupId) => {
    setCancelling(true)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
      body: JSON.stringify({ groupId, status: 'cancelled' }),
    })
    if (res.ok) setOrders(prev => prev.map(o => (o.group_id || o.id) === groupId ? { ...o, status: 'cancelled' } : o))
    setCancelling(false)
    setConfirmCancel(null)
  }

  const handleReturnSubmitted = (returnRequest) => {
    setReturnRequests(prev => ({ ...prev, [returnRequest.group_id]: returnRequest }))
    setReturnModal(null)
  }

  const handleReorder = (group) => {
    for (const order of group.orders) {
      const product = {
        id: order.product_id,
        name: order.product_name,
        brand: order.product_brand,
        garment_image_url: order.product_image_url,
        category: order.category,
        owner_id: order.owner_id,
        price: Number(order.unit_price || order.total_price),
        swatch: order.color || null,
      }
      onAddToCart?.(product, order.size, order.color, order.quantity || 1)
    }
  }

  const active   = useMemo(() => orderGroups.filter(g => !['cancelled', 'returned'].includes(g.status)), [orderGroups])
  const archived = useMemo(() => orderGroups.filter(g => ['cancelled', 'returned'].includes(g.status)), [orderGroups])

  const filtered = useMemo(() => {
    let base = tab === 'archived' ? archived : active
    if (statusFilter !== 'all') base = base.filter(g => g.status === statusFilter)
    if (!search.trim()) return base
    const q = search.toLowerCase()
    return base.filter(g =>
      g.groupId.slice(-8).toLowerCase().includes(q) ||
      g.orders.some(o =>
        o.product_name?.toLowerCase().includes(q) ||
        o.product_brand?.toLowerCase().includes(q)
      )
    )
  }, [tab, active, archived, search, statusFilter])

  useEffect(() => setPage(1), [tab, statusFilter, search])

  const copyRef = (groupId, ref) => {
    navigator.clipboard.writeText(ref).catch(() => {})
    setCopiedRef(groupId)
    setTimeout(() => setCopiedRef(null), 1800)
  }

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="orders-page">
      <div className="orders-page__head">
        <div className="orders-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Orders</span>
        </div>

        <div className="orders-page__hero">
          <div>
            <p className="orders-page__han" lang="ko">주문 내역</p>
            <h1 className="orders-page__title">My Orders</h1>
          </div>
          {!loading && orderGroups.length > 0 && (
            <div className="orders-page__hero-right">
              <div className="orders-page__big-num">{active.filter(g => g.status !== 'delivered').length}</div>
              <div className="orders-page__num-label">{active.filter(g => g.status !== 'delivered').length === 1 ? 'Order in Progress' : 'Orders in Progress'}</div>
            </div>
          )}
        </div>
      </div>

      {/* Toolbar */}
      {!loading && orderGroups.length > 0 && (
        <div className="orders-page__toolbar">
          <div className="orders-page__toolbar-top">
            <div className="orders-page__tabs">
              <button
                className={'orders-page__tab' + (tab === 'active' ? ' is-active' : '')}
                onClick={() => { setTab('active'); setSearch(''); setStatusFilter('all'); setFiltersOpen(false) }}
              >
                Active
                {active.length > 0 && <span className="orders-page__tab-count">{active.length}</span>}
              </button>
              <button
                className={'orders-page__tab' + (tab === 'archived' ? ' is-active' : '')}
                onClick={() => { setTab('archived'); setSearch(''); setStatusFilter('all'); setFiltersOpen(false) }}
              >
                Archived
                {archived.length > 0 && <span className="orders-page__tab-count">{archived.length}</span>}
              </button>
            </div>
            {tab === 'active' && active.length > 0 && (
              <button
                className={'orders-page__filter-toggle' + (filtersOpen ? ' is-open' : '') + (statusFilter !== 'all' ? ' has-active' : '')}
                onClick={() => setFiltersOpen(v => !v)}
                aria-expanded={filtersOpen}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                Filter
                {statusFilter !== 'all' && <span className="orders-page__filter-toggle-dot" />}
              </button>
            )}
          </div>

          {tab === 'active' && active.length > 0 && (
            <div className={'orders-page__collapsible' + (filtersOpen ? ' is-open' : '')}>
              <div className="orders-page__status-filters">
                {['all', 'pending', 'confirmed', 'shipped', 'delivered'].map(s => {
                  const count = s === 'all' ? null : active.filter(g => g.status === s).length
                  if (count === 0) return null
                  return (
                    <button
                      key={s}
                      className={'orders-page__status-chip' + (statusFilter === s ? ' is-active' : '')}
                      onClick={() => setStatusFilter(s)}
                    >
                      {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                      {count > 0 && <span className="orders-page__tab-count">{count}</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="orders-page__search-wrap">
            <svg width="13" height="13" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="orders-page__search-icon">
              <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input
              className="orders-page__search"
              type="search"
              placeholder="Search orders"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className="catalog-page__search-clear" onClick={() => setSearch('')} aria-label="Clear">×</button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="orders-page__loading">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="order-row order-row--skeleton">
              <div className="skeleton-block" style={{ width: 60, height: 74, flexShrink: 0 }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="skeleton-line" style={{ width: '30%' }} />
                <div className="skeleton-line" style={{ width: '45%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : orderGroups.length === 0 ? (
        <div className="saved-page__empty">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="28" stroke="var(--hairline)" strokeWidth="1"/>
            <path d="M20 26c0-6.627 5.373-12 12-12s12 5.373 12 12" stroke="var(--ink-3)" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M14 26h36l-4 26H18L14 26z" stroke="var(--ink-3)" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M27 36h10M32 32v8" stroke="var(--hairline)" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          <div className="saved-page__empty-title">No Orders Yet</div>
          <div className="saved-page__empty-sub">Find a piece that scores well on your body twin and it shows up here once you order.</div>
          <Link to="/catalog" className="btn btn--solid" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
            Browse the Catalog
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        <div className="saved-page__empty" style={{ paddingTop: 48 }}>
          <div className="saved-page__empty-title">
            {search ? `No Results for "${search}"` : tab === 'archived' ? 'No Archived Orders' : 'No Active Orders'}
          </div>
          <div className="saved-page__empty-sub">
            {search ? 'Try a different search term.' : tab === 'archived' ? 'Cancelled orders will appear here.' : 'All orders are archived.'}
          </div>
          {search && <button className="btn btn--ghost" onClick={() => setSearch('')}>Clear Search</button>}
        </div>
      ) : (
        <div className="orders-page__list">
          {paginated.map(group => {
            const statusMeta = STATUS_LABEL[group.status] || STATUS_LABEL.pending
            const ref = group.groupId.slice(-8).toUpperCase()
            const merchandiseTotal = group.orders.reduce((s, o) => s + Number(o.total_price), 0)
            const grandTotal = merchandiseTotal + group.delivery_fee
            const brands = [...new Set(group.orders.map(o => o.product_brand).filter(Boolean))]
            const brandsLabel = brands.length > 2 ? `${brands.slice(0, 2).join(', ')} +${brands.length - 2}` : brands.join(', ')
            const itemCount = group.orders.reduce((s, o) => s + Number(o.quantity || 1), 0)
            const firstImg = group.orders.find(o => o.product_image_url)?.product_image_url
            return (
              <div key={group.groupId} className={'order-card' + (group.status === 'cancelled' ? ' order-card--archived' : '')}>
                <div className="order-card__header">
                  <button className="order-card__ref order-card__ref--copy" onClick={() => copyRef(group.groupId, ref)} title="Copy order number">
                    {copiedRef === group.groupId ? 'Copied' : `#${ref}`}
                  </button>
                  <span className="order-card__status-badge" style={{ color: statusMeta.color }}>
                    <span className="order-card__status-dot" style={{ background: statusMeta.color }} />
                    {statusMeta.label}
                  </span>
                  <span className="order-card__date">
                    {new Date(group.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <div className="order-card__body">
                  <div className="order-card__imgs">
                    {firstImg
                      ? <img src={firstImg} alt="" className="order-card__img" />
                      : <div className="order-card__img-ph">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                            <rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M9 21V9"/>
                          </svg>
                        </div>
                    }
                    {group.orders.length > 1 && (
                      <div className="order-card__img-more">+{group.orders.length - 1}</div>
                    )}
                  </div>
                  <div className="order-card__info">
                    {brandsLabel && <div className="order-card__brands">{brandsLabel}</div>}
                    <div className="order-card__products">
                      {group.orders.map(o => (
                        <Link key={o.id} to={`/product/${o.product_id}`} className="order-card__product-link">
                          {o.product_name}
                          {o.size && <span className="order-card__product-size">Size {o.size}</span>}
                        </Link>
                      ))}
                    </div>
                    <div className="order-card__item-count">{itemCount} {itemCount === 1 ? 'item' : 'items'}</div>
                  </div>
                </div>
                <div className="order-card__timeline-wrap">
                  <OrderTimeline status={group.status} />
                  {group.status === 'shipped' && group.tracking_url && (
                    <a href={group.tracking_url} target="_blank" rel="noreferrer" className="order-card__tracking-link">
                      Track Shipment
                    </a>
                  )}
                </div>
                <div className="order-card__footer">
                  <span className="order-card__price">S${grandTotal.toFixed(2)}</span>
                  <div className="order-card__actions">
                    <button className="order-card__btn" onClick={() => setReceipt(group)}>Order Summary</button>
                    {group.status === 'pending' && (
                      confirmCancel === group.groupId ? (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            className="order-card__btn order-card__btn--danger order-card__btn--filled"
                            onClick={() => handleCancelOrder(group.groupId)}
                            disabled={cancelling}
                          >{cancelling ? 'Cancelling…' : 'Yes, Cancel'}</button>
                          <button className="order-card__btn" onClick={() => setConfirmCancel(null)}>Keep Order</button>
                        </div>
                      ) : (
                        <button className="order-card__btn order-card__btn--danger" onClick={() => setConfirmCancel(group.groupId)}>
                          Cancel Order
                        </button>
                      )
                    )}
                    {['delivered', 'returned', 'cancelled'].includes(group.status) && onAddToCart && (
                      <button className="order-card__btn order-card__btn--filled" onClick={() => handleReorder(group)}>
                        Reorder
                      </button>
                    )}
                  </div>
                </div>
                {group.status === 'delivered' && (() => {
                  const rr = returnRequests[group.groupId]
                  if (rr) {
                    const RR_STATUS = {
                      pending:  { label: 'Return under review', color: '#A3501F' },
                      approved: { label: 'Return approved', color: 'var(--ink)' },
                      rejected: { label: 'Return declined', color: '#A23A2A' },
                    }
                    const s = RR_STATUS[rr.status] || RR_STATUS.pending
                    return (
                      <div className="order-card__return-section">
                        <span className="order-card__return-status" style={{ color: s.color }}>{s.label}</span>
                        {rr.business_response && (
                          <div className="order-card__return-response">{rr.business_response}</div>
                        )}
                      </div>
                    )
                  }
                  return (
                    <div className="order-card__return-section">
                      <button className="order-card__btn order-card__btn--danger" onClick={() => setReturnModal(group.groupId)}>
                        Request a Return
                      </button>
                    </div>
                  )
                })()}
                {group.status === 'delivered' && group.orders.map(o => {
                  const fb = fitFeedback[o.id]
                  const isOpen = feedbackOpen === o.id
                  return (
                    <div key={o.id} className="order-card__fit-section">
                      {fb && !isOpen ? (
                        <div className="order-row__fit-fb-done">
                          <span style={{ color: fb.rating === 'up' ? 'var(--ink)' : '#A23A2A' }}>
                            {fb.rating === 'up' ? 'You said it fits well' : "You said it doesn't fit"}
                          </span>
                          <button
                            className="order-row__fit-fb-edit"
                            onClick={() => setFeedbackOpen(o.id)}
                            title="Edit fit feedback"
                          >Edit</button>
                        </div>
                      ) : isOpen ? (
                        <FitFeedbackPanel
                          onSubmit={(rating) => { submitFitFeedback(o.id, rating); setFeedbackOpen(null) }}
                          onClose={() => setFeedbackOpen(null)}
                        />
                      ) : (
                        <button className="order-row__fit-fb-btn" onClick={() => setFeedbackOpen(o.id)}>
                          Rate the Fit of {o.product_name}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
      {pageCount > 1 && (
        <div className="pagination">
          <button className="pagination__btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
          <span className="pagination__info">Page {page} of {pageCount}, {filtered.length} orders</span>
          <button className="pagination__btn" onClick={() => setPage(p => Math.min(pageCount, p + 1))} disabled={page === pageCount}>Next</button>
        </div>
      )}
      {receipt && <ReceiptModal group={receipt} onClose={() => setReceipt(null)} bodyTwin={bodyTwin} productGuideMap={productGuideMap} />}
      {returnModal && (() => {
        const group = orderGroups.find(g => g.groupId === returnModal)
        return group
          ? <ReturnRequestModal group={group} user={user} onClose={() => setReturnModal(null)} onSubmitted={handleReturnSubmitted} />
          : null
      })()}
    </div>
  )
}
