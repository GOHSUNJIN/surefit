import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'

const FALLBACK_SIZE_GUIDE = {
  XS: { chest: '78–83', waist: '60–65', hip: '84–89' },
  S:  { chest: '84–89', waist: '66–71', hip: '90–95' },
  M:  { chest: '90–95', waist: '72–77', hip: '96–101' },
  L:  { chest: '96–101', waist: '78–83', hip: '102–107' },
  XL: { chest: '102–107', waist: '84–89', hip: '108–113' },
}

function Stars({ rating, interactive, onRate }) {
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <span
          key={n}
          onClick={() => interactive && onRate?.(n)}
          style={{
            fontSize: interactive ? 22 : 14,
            color: n <= rating ? 'var(--accent)' : 'var(--hairline)',
            cursor: interactive ? 'pointer' : 'default',
            lineHeight: 1,
          }}
        >★</span>
      ))}
    </div>
  )
}

function ReviewForm({ productId, user, onSubmitted }) {
  const [rating, setRating] = useState(0)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!rating) return
    setLoading(true); setError(null)
    const { error: err } = await supabase.from('reviews').upsert(
      { product_id: productId, user_id: user.id, rating, body: body.trim() || null },
      { onConflict: 'product_id,user_id' }
    )
    setLoading(false)
    if (err) { setError(err.message); return }
    onSubmitted()
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 480 }}>
      <div>
        <div style={{ fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--ink-3)', marginBottom: 8, letterSpacing: '0.08em' }}>YOUR RATING</div>
        <Stars rating={rating} interactive onRate={setRating} />
      </div>
      <textarea
        className="biz-form__input biz-form__textarea"
        placeholder="Share your thoughts on fit, quality, or styling…"
        value={body}
        onChange={e => setBody(e.target.value)}
        rows={3}
        style={{ resize: 'vertical' }}
      />
      {error && <div style={{ fontSize: 12, color: 'red' }}>{error}</div>}
      <button type="submit" className="btn btn--solid" disabled={loading || !rating} style={{ alignSelf: 'flex-start' }}>
        {loading ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  )
}

function RecommendationCard({ product, onClick }) {
  const tone = TONE_MAP[product.category] || '#2a2622'
  return (
    <div className="cproduct" style={{ cursor: 'pointer' }} onClick={onClick}>
      <div className="cproduct__visual" style={{ '--cat-tone': tone }}>
        <div className="cproduct__visual-inner" />
        {product.garment_image_url
          ? <img src={product.garment_image_url} alt={product.name} className="cproduct__img" />
          : <GarmentSilhouette type={product.category} />
        }
        <span className="cproduct__han">{product.han}</span>
        {product.is_new && <span className="cproduct__badge">New</span>}
      </div>
      <div className="cproduct__meta">
        <div className="cproduct__brand">{product.brand}</div>
        <div className="cproduct__name">{product.name}</div>
        <div className="cproduct__footer">
          <span className="cproduct__price">S${product.price}</span>
          <span className="cproduct__cat">{product.category}</span>
        </div>
      </div>
    </div>
  )
}

export default function ProductPage({ user, plan, savedItems = [], onToggleSave, onSignUp }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeIdx, setActiveIdx] = useState(0)
  const [size, setSize] = useState(null)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [reviews, setReviews] = useState([])
  const [reviewProfiles, setReviewProfiles] = useState({})
  const [reviewsLoading, setReviewsLoading] = useState(true)
  const [recs, setRecs] = useState([])
  const [showReviewForm, setShowReviewForm] = useState(false)
  const [sizeGuide, setSizeGuide] = useState(FALLBACK_SIZE_GUIDE)

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('*').eq('id', id).single(),
      supabase.from('settings').select('size_guide').eq('id', 1).single(),
    ]).then(([{ data: prod }, { data: settings }]) => {
      setProduct(prod || null)
      setLoading(false)
      if (prod?.size_guide) {
        setSizeGuide(prod.size_guide)
      } else if (settings?.size_guide) {
        setSizeGuide(settings.size_guide)
      }
    })
  }, [id])

  useEffect(() => {
    if (!product) return
    setReviewsLoading(true)
    supabase.from('reviews').select('*').eq('product_id', id).order('created_at', { ascending: false })
      .then(async ({ data }) => {
        setReviews(data || [])
        if (data?.length) {
          const ids = [...new Set(data.map(r => r.user_id))]
          const { data: profiles } = await supabase.from('profiles').select('user_id, display_name').in('user_id', ids)
          setReviewProfiles(Object.fromEntries((profiles || []).map(p => [p.user_id, p.display_name])))
        }
        setReviewsLoading(false)
      })
    supabase.from('products').select('*').eq('category', product.category).neq('id', id).limit(4)
      .then(({ data }) => setRecs(data || []))
  }, [product])

  if (loading) return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading…
    </div>
  )

  if (!product) return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <div style={{ fontSize: 14, color: 'var(--ink-3)' }}>Product not found.</div>
      <Link to="/catalog" className="btn btn--ghost">← Back to catalog</Link>
    </div>
  )

  const colorVariants = product.variants?.length
    ? product.variants
    : (product.swatches?.length ? product.swatches.map(c => ({ color: c, image_url: '' })) : (product.swatch ? [{ color: product.swatch, image_url: '' }] : []))

  const activeVariant = colorVariants[activeIdx]
  const activeTone = activeVariant?.color || product.swatch || '#2a2622'
  const activeImage = activeVariant?.image_url || (colorVariants.length === 0 ? product.garment_image_url : null)
  const sizes = activeVariant?.sizes?.length ? activeVariant.sizes : (product.sizes?.length ? product.sizes : ['XS', 'S', 'M', 'L', 'XL'])
  const isSaved = savedItems.includes(product.id)

  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null
  const myReview = user ? reviews.find(r => r.user_id === user.id) : null
  const canReview = user && plan !== 'business' && plan !== 'admin'

  return (
    <div className="product-page">
      {/* Breadcrumb */}
      <div className="product-page__breadcrumb">
        <Link to="/catalog" className="catalog-page__back">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          Catalog
        </Link>
        <span className="catalog-page__sep">/</span>
        <span style={{ color: 'var(--ink-3)' }}>{product.name}</span>
      </div>

      {/* Hero */}
      <div className="product-page__hero">
        <div className="product-page__visual" style={{ '--cat-tone': activeTone }}>
          {activeImage
            ? <img src={activeImage} alt={product.name} className="product-page__img" />
            : <GarmentSilhouette type={product.category} />
          }
          {product.is_new && <span className="cproduct__badge" style={{ top: 20, left: 20, right: 'auto' }}>New</span>}
          {product.han && <span className="product-page__han">{product.han}</span>}
        </div>

        <div className="product-page__info">
          <div className="product-page__kicker">{product.category} · {product.brand}</div>
          <h1 className="product-page__name">{product.name}</h1>
          <div className="product-page__price">S${product.price}</div>

          {avgRating && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
              <Stars rating={Math.round(avgRating)} />
              <span style={{ fontSize: 13, color: 'var(--ink-3)' }}>{avgRating} · {reviews.length} review{reviews.length !== 1 ? 's' : ''}</span>
            </div>
          )}

          {product.description && (
            <p className="product-page__desc">{product.description}</p>
          )}

          {colorVariants.length > 0 && (
            <div className="product-page__section">
              <div className="product-page__label">Colourway</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {colorVariants.map((v, i) => (
                  <button
                    key={v.color} type="button"
                    className={'pmodal__swatch' + (i === activeIdx ? ' is-on' : '')}
                    style={{ background: v.color }}
                    onClick={() => { setActiveIdx(i); setSize(null) }}
                    aria-label={v.color}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="product-page__section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="product-page__label">Size</div>
              <button
                onClick={() => setSizeGuideOpen(v => !v)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--ink-3)', letterSpacing: '0.06em', textDecoration: 'underline' }}
              >Size guide</button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {sizes.map(s => (
                <button key={s} type="button"
                  className={'pmodal__size' + (s === size ? ' is-on' : '')}
                  onClick={() => setSize(s)}
                >{s}</button>
              ))}
            </div>
          </div>

          {sizeGuideOpen && (
            <div className="product-page__size-guide">
              <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-3)', marginBottom: 12 }}>Size guide (cm)</div>
              <table className="product-page__size-table">
                <thead>
                  <tr>
                    <th>Size</th><th>Chest</th><th>Waist</th><th>Hip</th>
                  </tr>
                </thead>
                <tbody>
                  {sizes.filter(s => sizeGuide[s]).map(s => (
                    <tr key={s} style={{ background: s === size ? 'var(--surface-2)' : 'transparent' }}>
                      <td>{s}</td>
                      <td>{sizeGuide[s].chest}</td>
                      <td>{sizeGuide[s].waist}</td>
                      <td>{sizeGuide[s].hip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, marginTop: 28 }}>
            {plan !== 'admin' && plan !== 'business' && (
              <button
                className={'pmodal__save-btn' + (isSaved ? ' is-saved' : '')}
                onClick={() => user ? onToggleSave?.(product.id, product) : onSignUp?.()}
              >
                <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                    stroke="currentColor" strokeWidth="1.3" fill={isSaved ? 'currentColor' : 'none'} />
                </svg>
                {isSaved ? 'Saved' : 'Save'}
              </button>
            )}
            <button className="btn btn--solid" disabled style={{ opacity: 0.5 }}>
              Try on
              <span style={{ fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em', opacity: 0.6, marginLeft: 6 }}>· soon</span>
            </button>
          </div>

          {product.tags?.length > 0 && (
            <div style={{ marginTop: 28, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {product.tags.map(t => (
                <span key={t} className="biz-badge" style={{ fontSize: 10 }}>{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <div className="product-page__reviews">
        <div className="product-page__section-head">
          <div>
            <h2 className="product-page__section-title">Reviews</h2>
            {avgRating && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                <Stars rating={Math.round(avgRating)} />
                <span style={{ fontSize: 14, color: 'var(--ink-3)' }}>{avgRating} average · {reviews.length} review{reviews.length !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
          {canReview && !myReview && !showReviewForm && (
            <button className="btn btn--ghost" onClick={() => setShowReviewForm(true)}>Write a review</button>
          )}
        </div>

        {canReview && showReviewForm && (
          <div className="product-page__review-form-wrap">
            <ReviewForm
              productId={product.id}
              user={user}
              onSubmitted={() => {
                setShowReviewForm(false)
                supabase.from('reviews').select('*').eq('product_id', id).order('created_at', { ascending: false })
                  .then(async ({ data }) => {
                    setReviews(data || [])
                    if (data?.length) {
                      const ids = [...new Set(data.map(r => r.user_id))]
                      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name').in('user_id', ids)
                      setReviewProfiles(Object.fromEntries((profiles || []).map(p => [p.user_id, p.display_name])))
                    }
                  })
              }}
            />
          </div>
        )}

        {!reviewsLoading && reviews.length === 0 && !showReviewForm && (
          <div style={{ padding: '40px 0', color: 'var(--ink-3)', fontSize: 14 }}>
            No reviews yet.{canReview ? ' Be the first.' : ''}
          </div>
        )}

        <div className="product-page__review-list">
          {reviews.map(r => (
            <div key={r.id} className="product-page__review">
              <div className="product-page__review-head">
                <div style={{ fontWeight: 500, fontSize: 14 }}>
                  {reviewProfiles[r.user_id] || 'Anonymous'}
                  {r.user_id === user?.id && <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginLeft: 8 }}>you</span>}
                </div>
                <Stars rating={r.rating} />
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginLeft: 'auto' }}>
                  {new Date(r.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              </div>
              {r.body && <p style={{ fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.65, marginTop: 8 }}>{r.body}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Recommendations */}
      {recs.length > 0 && (
        <div className="product-page__recs">
          <h2 className="product-page__section-title" style={{ marginBottom: 24 }}>More {product.category}</h2>
          <div className="catalog-page__grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
            {recs.map(p => (
              <RecommendationCard key={p.id} product={p} onClick={() => navigate(`/product/${p.id}`)} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
