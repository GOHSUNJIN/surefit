import { RD_TONE, HAN_MAP } from '../lib/products.js'

// Product image, or the redesign's tone + Hangul placeholder when there's no photo.
export default function ProductThumb({ product, className = '', hanClass = 'pcard__han', children }) {
  const img = product?.garment_image_url || product?.variants?.find(v => v.images?.length)?.images?.[0]
  const tone = RD_TONE[product?.category] || '#3a3530'
  return (
    <div className={className} style={{ background: tone }}>
      {img
        ? <img src={img} alt={product?.name || ''} loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        : <>
            <div className="pcard__layer" />
            <div className={hanClass} aria-hidden="true">{HAN_MAP[product?.category] || '옷'}</div>
          </>}
      {children}
    </div>
  )
}
