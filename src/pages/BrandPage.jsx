import { useState, useEffect, useMemo } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { TONE_MAP } from '../lib/products.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
]

function ProductSkeleton() {
  return (
    <div className="cproduct cproduct--skeleton" aria-hidden="true">
      <div className="cproduct__visual skeleton-block" />
      <div className="cproduct__meta">
        <div className="skeleton-line" style={{ width: '38%', marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: '72%', marginBottom: 8 }} />
        <div className="skeleton-line" style={{ width: '28%' }} />
      </div>
    </div>
  )
}

function Stars({ rating, size = 'sm' }) {
  const sz = size === 'sm' ? 13 : 16
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <svg key={n} width={sz} height={sz} viewBox="0 0 16 16" aria-hidden="true" style={{ flexShrink: 0 }}>
          <path d="M8 1l1.8 3.6 4 .6-2.9 2.8.7 4L8 10l-3.6 2 .7-4L2.2 5.2l4-.6z"
            fill={n <= rating ? 'var(--accent, #c8a96e)' : 'none'}
            stroke={n <= rating ? 'var(--accent, #c8a96e)' : 'var(--hairline)'}
            strokeWidth="1"
          />
        </svg>
      ))}
    </div>
  )
}

export default function BrandPage({ user, plan, savedItems = [], onToggleSave, onSignUp, onAddToCart }) {
  const { brandId } = useParams()
  const [brand, setBrand] = useState(null)
  const [products, setProducts] = useState([])
  const [avgRating, setAvgRating] = useState(null)
  const [reviewCount, setReviewCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState('All')
  const [sort, setSort] = useState('featured')
  const [selected, setSelected] = useState(null)
  const [shareCopied, setShareCopied] = useState(false)

  useEffect(() => {
    setLoading(true)
    setBrand(null)
    setProducts([])
    setAvgRating(null)
    setReviewCount(0)
    setActiveCategory('All')
    setSort('featured')
    Promise.all([
      supabase.from('profiles').select('display_name, avatar_url, brand_bio, brand_cover_url').eq('user_id', brandId).maybeSingle(),
      supabase.from('products').select('*').eq('owner_id', brandId).eq('published', true).order('id'),
    ]).then(async ([{ data: profile }, { data: prods }]) => {
      const list = prods || []
      setBrand(profile || (list[0] ? { display_name: list[0].brand } : null))

      setProducts(list)
      if (list.length > 0) {
        const ids = list.map(p => p.id)
        const { data: reviews } = await supabase.from('reviews').select('rating').in('product_id', ids)
        if (reviews?.length) {
          setReviewCount(reviews.length)
          setAvgRating((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
        }
      }
      setLoading(false)
    })
  }, [brandId])

  const categories = useMemo(() => {
    const cats = [...new Set(products.map(p => p.category))].sort()
    return cats.length > 1 ? ['All', ...cats] : cats
  }, [products])

  const filtered = useMemo(() => {
    let list = activeCategory === 'All' ? products : products.filter(p => p.category === activeCategory)
    if (sort === 'price-asc')  list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'newest')     list = [...list].sort((a, b) => (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0))
    return list
  }, [products, activeCategory, sort])

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2000)
    })
  }

  const brandName = brand?.display_name || '—'
  const initial = brandName[0]?.toUpperCase()
  const isOwner = user?.id === brandId
  const navigate = useNavigate()

  return (
    <div className="brand-page">

      {/* Owner bar */}
      {isOwner && !loading && (
        <div className="brand-page__owner-bar">
          <span className="brand-page__owner-label">Your brand page</span>
          <div className="brand-page__owner-actions">
            <Link to="/profile" className="brand-page__owner-btn">Edit profile</Link>
            <Link to="/products" className="brand-page__owner-btn brand-page__owner-btn--primary">+ Add product</Link>
          </div>
        </div>
      )}

      {/* Cover image — full bleed */}
      {!loading && brand?.brand_cover_url && (
        <div className="brand-page__cover">
          <img src={brand.brand_cover_url} alt="" className="brand-page__cover-img" />
        </div>
      )}
      {!loading && !brand?.brand_cover_url && (
        <div className="brand-page__cover brand-page__cover--empty" />
      )}

      <div className="brand-page__inner">

        <div className="brand-page__crumb">
          <Link to="/catalog" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Catalog
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>{loading ? '…' : brandName}</span>
        </div>

        <div className="brand-page__head">
          <div className="section__kicker" style={{ marginBottom: 24 }}>
            <span>BRAND PROFILE</span>
          </div>

          <div className="brand-page__hero">
            <div className="brand-page__hero-left">
              <div className="brand-page__identity">
                {brand?.avatar_url
                  ? <img src={brand.avatar_url} alt="" className="brand-page__logo" />
                  : <div className="brand-page__logo brand-page__logo--init">{initial}</div>
                }
                <h1 className="brand-page__name">
                  {loading ? <span style={{ opacity: 0.2 }}>———</span> : brandName}
                </h1>
              </div>

              {brand?.brand_bio && (
                <p className="brand-page__bio">{brand.brand_bio}</p>
              )}

              {!loading && products.length > 0 && (
                <div className="brand-page__stats">
                  <span className="brand-page__stat-num">{products.length}</span>
                  <span className="brand-page__stat-label">{products.length === 1 ? 'piece' : 'pieces'}</span>
                  {avgRating && (
                    <span className="brand-page__stat-rating">
                      <Stars rating={Math.round(avgRating)} size="sm" />
                      <span className="brand-page__stat-rating-val">{avgRating}</span>
                      <span className="brand-page__stat-rating-count">({reviewCount})</span>
                    </span>
                  )}
                  {categories.filter(c => c !== 'All').map(c => (
                    <span key={c} className="brand-page__stat-cat">{c}</span>
                  ))}
                </div>
              )}
            </div>

            {!loading && products.length > 0 && products[0]?.garment_image_url && (
              <div className="brand-page__hero-right">
                <img src={products[0].garment_image_url} alt="" className="brand-page__featured" />
              </div>
            )}
          </div>
        </div>

        {/* Toolbar */}
        <div className="brand-page__toolbar">
          <div className="catalog-page__filters">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={'catalog-page__filter' + (cat === activeCategory ? ' is-on' : '')}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="brand-page__toolbar-right">
            <div className="catalog-page__sort-wrap">
              <span className="catalog-page__sort-label">Sort</span>
              <select
                className="catalog-page__sort"
                value={sort}
                onChange={e => setSort(e.target.value)}
              >
                {SORT_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <button className="brand-page__share" onClick={handleShare}>
              {shareCopied ? (
                <span>Copied</span>
              ) : (
                <>
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M10 2h4v4M14 2l-7 7M6 4H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1v-3"
                      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>

        {!loading && (
          <div className="catalog-page__count">
            {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
            {activeCategory !== 'All' && <span> in {activeCategory}</span>}
          </div>
        )}

        {loading ? (
          <div className="catalog-page__grid">
            {Array.from({ length: 6 }).map((_, i) => <ProductSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="catalog-page__empty">
            <div className="catalog-page__empty-title">No pieces yet</div>
            <div className="catalog-page__empty-sub">Nothing in this category.</div>
            {activeCategory !== 'All' && (
              <button className="btn btn--ghost" onClick={() => setActiveCategory('All')}>Show all</button>
            )}
          </div>
        ) : (
          <div className="catalog-page__grid">
            {filtered.map(product => {
              const tone = TONE_MAP[product.category] || '#2a2622'
              const isSaved = savedItems.includes(product.id)
              return (
                <div key={product.id} className="cproduct">
                  <div
                    className="cproduct__visual"
                    style={{ '--cat-tone': tone }}
                    onClick={() => user ? setSelected(product) : onSignUp?.()}
                  >
                    <div className="cproduct__visual-inner" />
                    {product.garment_image_url
                      ? <img src={product.garment_image_url} alt={product.name} className="cproduct__img" />
                      : <GarmentSilhouette type={product.category} />
                    }
                    <span className="cproduct__han">{product.han}</span>
                    {product.is_new && <span className="cproduct__badge">New</span>}
                    {isOwner && (
                      <button
                        className="cproduct__edit"
                        onClick={e => { e.stopPropagation(); navigate(`/products?edit=${product.id}`) }}
                        aria-label="Edit product"
                      >
                        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    )}
                    {!isOwner && plan !== 'admin' && plan !== 'business' && (
                      <button
                        className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                        onClick={e => { e.stopPropagation(); user ? onToggleSave?.(product.id, product) : onSignUp?.() }}
                        aria-label={isSaved ? 'Remove from saved' : 'Save'}
                      >
                        <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                          <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                            stroke="currentColor" strokeWidth="1.3"
                            fill={isSaved ? 'currentColor' : 'none'}
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                  <div className="cproduct__meta">
                    <div className="cproduct__brand">{product.brand}</div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                      <div className="cproduct__name" onClick={() => user ? setSelected(product) : onSignUp?.()}>
                        {product.name}
                      </div>
                      {user
                        ? <Link to={`/product/${product.id}`} style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', whiteSpace: 'nowrap', flexShrink: 0 }} title="View full page">↗</Link>
                        : <button onClick={onSignUp} style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', whiteSpace: 'nowrap', flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }} title="Sign up to view">↗</button>
                      }
                    </div>
                    <div className="cproduct__footer">
                      <span className="cproduct__price">S${product.price}</span>
                      {product.swatches?.length > 1
                        ? (
                          <div className="cproduct__swatches">
                            {product.swatches.slice(0, 5).map(c => (
                              <span key={c} className="cproduct__swatch-dot" style={{ background: c }} title={c} />
                            ))}
                            {product.swatches.length > 5 && (
                              <span className="cproduct__swatch-more">+{product.swatches.length - 5}</span>
                            )}
                          </div>
                        )
                        : <span className="cproduct__cat">{product.category}</span>
                      }
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <ProductModal
        product={selected}
        isSaved={savedItems.includes(selected?.id)}
        onToggleSave={onToggleSave}
        onClose={() => setSelected(null)}
        user={user}
        plan={plan}
        onSignUp={onSignUp}
        onAddToCart={onAddToCart}
      />
    </div>
  )
}
