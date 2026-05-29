import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { hasFilledGuide, parseGuide, extractDefaultGuide } from '../lib/parseGuide.js'
import { fitScore, scoreColor } from '../lib/fitScore.js'

const SCORE_LABEL = { good: 'Great fit', ok: 'Decent fit', poor: 'May not fit' }

export function FeaturedProducts({ onAddToCart, savedItems = [], onSave, user, bodyTwin }) {
  const [products, setProducts] = useState([])
  const [sizeGuideMap, setSizeGuideMap] = useState({})
  const navigate = useNavigate()

  useEffect(() => {
    supabase.from('products').select('*').eq('featured', true).eq('published', true).limit(12)
      .then(async ({ data, error }) => {
        if (!error && data?.length) {
          const withColour = data.filter(p => p.variants?.length > 0 || p.swatches?.length > 0)
          const ownerIds = [...new Set(withColour.map(p => p.owner_id).filter(Boolean))]
          const { data: profiles } = await supabase.from('profiles')
            .select('user_id, default_size_guide')
            .in('user_id', ownerIds)
          const guideMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p.default_size_guide]))
          const live = withColour
            .filter(p => hasFilledGuide(p.size_guide) || hasFilledGuide(extractDefaultGuide(guideMap[p.owner_id], p.category)))
            .slice(0, 6)
          setProducts(live)
          setSizeGuideMap(guideMap)
        }
      })
  }, [])

  const fitScoreMap = useMemo(() => {
    if (!bodyTwin) return {}
    const map = {}
    for (const p of products) {
      const guide = parseGuide(p.size_guide) || extractDefaultGuide(sizeGuideMap[p.owner_id], p.category)
      if (!guide) continue
      const pSizes = p.variants?.length ? [...new Set(p.variants.flatMap(v => v.sizes || []))] : (p.sizes || [])
      const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
      if (!Object.keys(fg).length) continue
      const result = fitScore(bodyTwin, fg, p.category, p.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
      if (result) map[p.id] = { score: result.score, size: result.recommendedSize }
    }
    return map
  }, [bodyTwin, products, sizeGuideMap])

  if (products.length === 0) return null

  return (
    <section className="section featured-section" id="featured">
      <div className="featured-section__head">
        <div className="featured-section__eyebrow"><span>Featured</span></div>
        <div className="featured-section__titlerow">
          <h2 className="featured-section__title">The <em>Edit.</em></h2>
          <Link to="/catalog?sort=featured" className="featured-section__all-link">All featured →</Link>
        </div>
      </div>
      <div className="featured-grid">
        {products.map((p, i) => {
          const onSale = p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date())
          const score = fitScoreMap[p.id]
          return (
            <div
              key={p.id}
              className={'featured-card' + (i === 0 ? ' featured-card--hero' : '')}
              onClick={() => navigate(`/product/${p.id}`, { state: { from: 'Home', backTo: '/' } })}
            >
              <div className="featured-card__img">
                {p.garment_image_url
                  ? <img src={p.garment_image_url} alt={p.name} />
                  : <div className="featured-card__img-empty" />
                }
                <div className="featured-card__overlay">
                  <div className="featured-card__overlay-brand">{p.brand}</div>
                  <div className="featured-card__overlay-name">{p.name}</div>
                  <div className="featured-card__overlay-price">
                    {onSale ? (
                      <>
                        <span className="featured-card__overlay-sale">S${p.sale_price}</span>
                        <span className="featured-card__overlay-orig">S${p.price}</span>
                      </>
                    ) : `S$${p.price}`}
                  </div>
                </div>
                {onSale && <span className="featured-card__pill featured-card__pill--sale">SALE</span>}
                {p.is_new && !onSale && <span className="featured-card__pill featured-card__pill--new">NEW</span>}
                {score != null && (
                  <span
                    className={`cproduct__fit-overlay cproduct__fit-overlay--${scoreColor(score.score)}`}
                    title={`${SCORE_LABEL[scoreColor(score.score)]} · Size ${score.size}`}
                  >
                    {score.score} · {score.size}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
