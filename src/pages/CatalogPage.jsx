import { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMetaTags } from '../lib/useMetaTags.js'
import { TONE_MAP } from '../lib/products.js'
import { useProducts } from '../lib/useProducts.js'
import { supabase } from '../lib/supabase.js'
import { isSimilarColor } from '../lib/colors.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'
import ProductSkeleton from '../components/ProductSkeleton.jsx'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide, extractDefaultGuide } from '../lib/parseGuide.js'

const imgSrc = (url, w = 600) => url?.includes('/storage/v1/') ? `${url}?width=${w}&quality=80` : url
const SCORE_LABEL = { good: 'Great fit', ok: 'Decent fit', poor: 'May not fit' }

const CATEGORIES = ['All', 'Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'One Size', 'Free Size']

function productHasSize(p, size) {
  if (!size) return true
  if (p.variants?.length) {
    return p.variants.some(v => {
      if (!(v.sizes || []).includes(size)) return false
      if (!v.size_stock || !Object.keys(v.size_stock).length) return true
      return (v.size_stock[size] ?? 1) > 0
    })
  }
  if (!(p.sizes || []).includes(size)) return false
  if (!p.size_stock || !Object.keys(p.size_stock).length) return true
  return (p.size_stock[size] ?? 1) > 0
}

const SORT_OPTIONS = [
  { value: 'featured',   label: 'Featured' },
  { value: 'price-asc',  label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest',     label: 'Newest' },
]

const PRICE_RANGES = [
  { key: 'all',    label: 'Any price',   min: 0,   max: Infinity },
  { key: 'u50',    label: 'Under S$50',  min: 0,   max: 49.99 },
  { key: '50-100', label: 'S$50–100',    min: 50,  max: 100 },
  { key: '100-200',label: 'S$100–200',   min: 100, max: 200 },
  { key: '200p',   label: 'S$200+',      min: 200, max: Infinity },
]

const canEdit = (plan, product, user) =>
  plan === 'admin' || plan === 'master' || (plan === 'business' && product.owner_id === user?.id)

function productHasAnyStock(p) {
  if (p.variants?.length) {
    return p.variants.some(v => {
      if (!v.size_stock || !Object.keys(v.size_stock).length) return true
      return Object.values(v.size_stock).some(qty => typeof qty === 'number' && qty > 0)
    })
  }
  if (!p.size_stock || !Object.keys(p.size_stock).length) return true
  return Object.values(p.size_stock).some(qty => typeof qty === 'number' && qty > 0)
}

function getLowestStock(product) {
  if (product.variants?.length) {
    let lowest = Infinity
    for (const v of product.variants) {
      if (!v.size_stock) continue
      for (const qty of Object.values(v.size_stock)) {
        if (typeof qty === 'number' && qty > 0 && qty < lowest) lowest = qty
      }
    }
    return lowest < Infinity ? lowest : null
  }
  if (product.size_stock && Object.keys(product.size_stock).length) {
    const stocks = Object.values(product.size_stock).filter(v => typeof v === 'number' && v > 0)
    return stocks.length ? Math.min(...stocks) : null
  }
  return null
}


export default function CatalogPage({ onSignUp, savedItems = [], onToggleSave, user, plan, onAddToCart, onAddToHistory, bodyTwin, onSetupTwin }) {
  const { products, loading, sizeGuideMap } = useProducts()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchRef = useRef(null)
  const suggestRef = useRef(null)
  const colorPickRef = useRef(null)

  useMetaTags({ title: 'Catalog', description: 'Browse hundreds of curated garments from independent labels and major houses. Filter by category, price, and more.' })
  const [search, setSearch] = useState(() => searchParams.get('q') || '')
  const [activeCategory, setActiveCategory] = useState(() => {
    const c = searchParams.get('category')
    return c && CATEGORIES.includes(c) ? c : 'All'
  })
  const [sort, setSort] = useState(() => {
    const s = searchParams.get('sort')
    return SORT_OPTIONS.find(o => o.value === s) ? s : 'featured'
  })
  const [priceFilter, setPriceFilter] = useState(() => {
    const p = searchParams.get('price')
    return PRICE_RANGES.find(r => r.key === p) ? p : 'all'
  })
  const [sizeFilter, setSizeFilter] = useState(new Set())
  const [colorFilter, setColorFilter] = useState(null)
  const [myListings, setMyListings] = useState(false)
  const [featuredFilter, setFeaturedFilter] = useState(false)
  const [saleFilter, setSaleFilter] = useState(false)
  const [fitFilter, setFitFilter] = useState(() => searchParams.get('fit') === '1')
  const [selected, setSelected] = useState(null)
  const [visibleCount, setVisibleCount] = useState(24)
  const [saveCounts, setSaveCounts] = useState({})
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [brandAvatars, setBrandAvatars] = useState({})
  const [recentlyViewed, setRecentlyViewed] = useState([])
  const [rvClosed, setRvClosed] = useState(() => {
    try {
      const ts = localStorage.getItem(`sf_rv_closed_${user?.id || 'guest'}`)
      if (!ts) return false
      return Date.now() - Number(ts) < 10 * 60 * 1000
    } catch { return false }
  })
  const [inStockFilter, setInStockFilter] = useState(false)
  const [brandFilter, setBrandFilter] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [nudgeDismissed, setNudgeDismissed] = useState(() => {
    try { return localStorage.getItem(`sf_nudge_twin_${user?.id || 'guest'}`) === '1' } catch { return false }
  })

  const handleEdit = (product) => navigate(`/products?edit=${product.id}`)

  useEffect(() => { setVisibleCount(24) }, [search, activeCategory, sort, priceFilter, sizeFilter, colorFilter, featuredFilter, fitFilter, inStockFilter, brandFilter])

  useEffect(() => {
    if (!products.length) return
    try {
      const rvKey = user?.id ? `sf_recently_viewed_${user.id}` : 'sf_recently_viewed'
      const ids = JSON.parse(localStorage.getItem(rvKey) || '[]')
      setRecentlyViewed(ids.map(id => products.find(p => p.id === id)).filter(Boolean).slice(0, 8))
    } catch {}
  }, [products])

  const availableBrands = useMemo(() => {
    const set = new Set()
    products.forEach(p => { if (p.brand) set.add(p.brand) })
    return [...set].sort()
  }, [products])

  const availableSizes = useMemo(() => {
    const set = new Set()
    products.forEach(p => {
      ;(p.sizes || []).forEach(s => set.add(s))
      p.variants?.forEach(v => (v.sizes || []).forEach(s => set.add(s)))
    })
    return SIZE_ORDER.filter(s => set.has(s))
  }, [products])

  useEffect(() => {
    if (!products.length) return
    supabase.from('saved_items').select('product_id').in('product_id', products.map(p => p.id))
      .then(({ data }) => {
        const counts = {}
        data?.forEach(r => { counts[r.product_id] = (counts[r.product_id] || 0) + 1 })
        setSaveCounts(counts)
      })
    const ownerIds = [...new Set(products.map(p => p.owner_id).filter(Boolean))]
    if (ownerIds.length) {
      supabase.from('profiles').select('user_id, avatar_url').in('user_id', ownerIds)
        .then(({ data }) => {
          const map = {}
          data?.forEach(p => { if (p.avatar_url) map[p.user_id] = p.avatar_url })
          setBrandAvatars(map)
        })
    }
  }, [products])

  useEffect(() => {
    const params = {}
    if (search) params.q = search
    if (activeCategory !== 'All') params.category = activeCategory
    if (sort !== 'featured') params.sort = sort
    if (priceFilter !== 'all') params.price = priceFilter
    if (fitFilter) params.fit = '1'
    setSearchParams(params, { replace: true })
  }, [search, activeCategory, sort, priceFilter, fitFilter])

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e) => {
      if (!searchRef.current?.contains(e.target) && !suggestRef.current?.contains(e.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const suggestions = useMemo(() => {
    if (!search.trim() || search.length < 2) return []
    const q = search.toLowerCase()
    const names = products
      .filter(p => p.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map(p => ({ type: 'product', label: p.name, id: p.id, brand: p.brand, image: p.garment_image_url }))
    const brandMap = {}
    products.forEach(p => { if (p.brand.toLowerCase().includes(q)) brandMap[p.brand] = p.owner_id })
    const brands = Object.keys(brandMap).slice(0, 2).map(b => ({ type: 'brand', label: b, owner_id: brandMap[b] }))
    return [...names, ...brands].slice(0, 6)
  }, [products, search])

  const toggleSize = (s) => setSizeFilter(prev => {
    const next = new Set(prev); next.has(s) ? next.delete(s) : next.add(s); return next
  })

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

  const filtered = useMemo(() => {
    let list = products
    if (activeCategory !== 'All') list = list.filter(p => p.category === activeCategory)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      )
    }
    if (priceFilter !== 'all') {
      const range = PRICE_RANGES.find(r => r.key === priceFilter)
      if (range) list = list.filter(p => p.price >= range.min && p.price <= range.max)
    }
    if (sizeFilter.size > 0) list = list.filter(p => [...sizeFilter].some(s => productHasSize(p, s)))
    if (colorFilter) list = list.filter(p => {
      const pColors = [...(p.swatches || []), p.swatch].filter(Boolean)
      return pColors.some(c => isSimilarColor(c, colorFilter))
    })

    if (inStockFilter) list = list.filter(p => productHasAnyStock(p))
    if (brandFilter) list = list.filter(p => p.brand === brandFilter)
    if (plan === 'business' && myListings) list = list.filter(p => p.owner_id === user?.id)
    if (featuredFilter) list = list.filter(p => p.featured)
    if (saleFilter) list = list.filter(p => p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date()))
    if (fitFilter && bodyTwin) {
      list = list.filter(p => {
        const guide = parseGuide(p.size_guide) || extractDefaultGuide(sizeGuideMap[p.owner_id], p.category)
        if (!guide) return false
        const pSizes = p.variants?.length ? [...new Set(p.variants.flatMap(v => v.sizes || []))] : (p.sizes || [])
        const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
        if (!Object.keys(fg).length) return false
        const result = fitScore(bodyTwin, fg, p.category, p.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
        return result && result.score >= 60
      })
    }
    if (sort === 'featured')   list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    if (sort === 'price-asc')  list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'newest')     list = [...list].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    if (sort === 'fit-score')  list = [...list].sort((a, b) => (fitScoreMap[b.id]?.score ?? -1) - (fitScoreMap[a.id]?.score ?? -1))
    return list
  }, [products, search, activeCategory, sort, priceFilter, plan, myListings, featuredFilter, saleFilter, fitFilter, sizeFilter, colorFilter, inStockFilter, brandFilter, user, bodyTwin, sizeGuideMap, fitScoreMap])

  const clearAll = () => {
    setSearch(''); setActiveCategory('All'); setPriceFilter('all')
    setSizeFilter(new Set()); setColorFilter(null); setFeaturedFilter(false); setFitFilter(false)
    setInStockFilter(false); setBrandFilter('')
  }

  const activeFilterCount =
    (activeCategory !== 'All' ? 1 : 0) +
    (priceFilter !== 'all' ? 1 : 0) +
    sizeFilter.size + (colorFilter ? 1 : 0) +
    (featuredFilter ? 1 : 0) + (saleFilter ? 1 : 0) + (fitFilter ? 1 : 0) +
    (inStockFilter ? 1 : 0) + (brandFilter ? 1 : 0)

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
          <span>Catalog</span>
        </div>
        <div className="catalog-page__title-row">
          <div>
            <div className="section__kicker"><span>CATALOG · SS/26</span></div>
            <h1 className="catalog-page__title">Twelve hundred<br/><em>pieces.</em></h1>
          </div>
          <p className="catalog-page__sub">
            Curated from independent labels and major houses.<br/>New drops every Thursday.
          </p>
        </div>
      </div>

      <div className="catalog-page__toolbar">
        {/* Mobile-only: filter toggle + inline sort */}
        <div className="catalog-page__mobile-bar">
          <button
            className="catalog-page__filter-toggle"
            onClick={() => setFiltersOpen(v => !v)}
            aria-expanded={filtersOpen}
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Filters
            {activeFilterCount > 0 && (
              <span className="catalog-page__filter-badge">{activeFilterCount}</span>
            )}
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true"
              style={{ transform: filtersOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
              <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </button>
          <select
            className="catalog-page__sort"
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            {SORT_OPTIONS.filter(o => o.value !== 'fit-score' || bodyTwin).map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* Row 1: search + categories + sort */}
        <div className="catalog-page__toolbar-main">
          <div className="catalog-page__search-wrap" style={{ position: 'relative' }}>
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="catalog-page__search-icon">
              <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input
              ref={searchRef}
              className="catalog-page__search"
              type="search"
              placeholder="Search garments, brands…"
              value={search}
              onChange={e => { setSearch(e.target.value); setShowSuggestions(true) }}
              onFocus={() => search.length >= 2 && setShowSuggestions(true)}
              autoComplete="off"
            />
            {search && (
              <button className="catalog-page__search-clear" onClick={() => { setSearch(''); setShowSuggestions(false) }} aria-label="Clear search">×</button>
            )}
            {showSuggestions && suggestions.length > 0 && (
              <div ref={suggestRef} className="catalog-page__suggestions">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    className="catalog-page__suggestion"
                    onMouseDown={e => {
                      e.preventDefault()
                      if (s.type === 'product') {
                        navigate(`/product/${s.id}`, { state: { from: 'Products', backTo: '/catalog' } })
                      } else {
                        setSearch(s.label)
                      }
                      setShowSuggestions(false)
                    }}
                  >
                    {s.type === 'product' ? (
                      <>
                        {s.image
                          ? <img src={imgSrc(s.image, 40)} alt="" className="catalog-page__suggestion-img" />
                          : <div className="catalog-page__suggestion-img catalog-page__suggestion-img--empty" />
                        }
                        <span className="catalog-page__suggestion-name">{s.label}</span>
                        <span className="catalog-page__suggestion-brand">{s.brand}</span>
                      </>
                    ) : (
                      <>
                        {brandAvatars[s.owner_id]
                          ? <img src={imgSrc(brandAvatars[s.owner_id], 40)} alt="" className="catalog-page__suggestion-img" />
                          : <div className="catalog-page__suggestion-img catalog-page__suggestion-brand-ico">
                              <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="8" cy="5" r="3"/><path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/></svg>
                            </div>
                        }
                        <span className="catalog-page__suggestion-name">{s.label}</span>
                        <span className="catalog-page__suggestion-brand">Brand</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={`catalog-page__filters${!filtersOpen ? ' mobile-hidden' : ''}`}>
            <button
              onClick={() => setFeaturedFilter(v => !v)}
              className={'catalog-page__filter catalog-page__filter--featured' + (featuredFilter ? ' is-on' : '')}
            >
              ★ Featured
            </button>
            <button
              onClick={() => setSaleFilter(v => !v)}
              className={'catalog-page__filter catalog-page__filter--sale' + (saleFilter ? ' is-on' : '')}
            >
              % On Sale
            </button>
            <button
              onClick={() => setInStockFilter(v => !v)}
              className={'catalog-page__filter' + (inStockFilter ? ' is-on' : '')}
            >
              In stock
            </button>
            {bodyTwin && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
              <button
                onClick={() => {
                  const next = !fitFilter
                  setFitFilter(next)
                  if (next && sort !== 'fit-score') setSort('fit-score')
                }}
                className={'catalog-page__filter catalog-page__filter--fit' + (fitFilter ? ' is-on' : '')}
              >
                ✦ Fits me
              </button>
            )}
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={'catalog-page__filter' + (cat === activeCategory ? ' is-on' : '')}
              >
                {cat}
              </button>
            ))}
            {plan === 'business' && (
              <button
                onClick={() => setMyListings(v => !v)}
                className={'catalog-page__filter catalog-page__filter--mine' + (myListings ? ' is-on' : '')}
              >
                My listings
              </button>
            )}
          </div>

          <div className="catalog-page__sort-wrap">
            <span className="catalog-page__sort-label">Sort</span>
            <select
              className="catalog-page__sort"
              value={sort}
              onChange={e => setSort(e.target.value)}
            >
              {SORT_OPTIONS.filter(o => o.value !== 'fit-score' || bodyTwin).map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: brand + price + sizes + colors + count */}
        <div className={`catalog-page__toolbar-sub${!filtersOpen ? ' mobile-hidden' : ''}`}>
          {availableBrands.length > 0 && (
            <div className="catalog-page__filters catalog-page__filters--brand">
              <span className="catalog-page__filter-label">Brand</span>
              <select
                className="catalog-page__sort"
                value={brandFilter}
                onChange={e => setBrandFilter(e.target.value)}
              >
                <option value="">All brands</option>
                {availableBrands.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
          )}
          <div className="catalog-page__filters catalog-page__filters--price">
            {PRICE_RANGES.map(r => (
              <button
                key={r.key}
                onClick={() => setPriceFilter(r.key)}
                className={'catalog-page__filter' + (r.key === priceFilter ? ' is-on' : '')}
              >
                {r.label}
              </button>
            ))}
          </div>
          {availableSizes.length > 0 && (
            <div className="catalog-page__filters catalog-page__filters--sizes">
              <span className="catalog-page__filter-label">Size</span>
              {availableSizes.map(s => (
                <button
                  key={s}
                  onClick={() => toggleSize(s)}
                  className={'catalog-page__filter catalog-page__filter--size' + (sizeFilter.has(s) ? ' is-on' : '')}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="catalog-page__filters catalog-page__filters--colors">
            <span className="catalog-page__filter-label">Colour</span>
            <button
              className={'catalog-color-pick' + (colorFilter ? ' is-on' : '')}
              style={colorFilter ? { background: colorFilter } : {}}
              onClick={() => colorPickRef.current?.click()}
              title={colorFilter ? `Colour: ${colorFilter}` : 'Filter by colour'}
              aria-label="Filter by colour"
            />
            <input
              ref={colorPickRef}
              type="color"
              value={colorFilter || '#888888'}
              onChange={e => setColorFilter(e.target.value)}
              tabIndex={-1}
              style={{ position: 'absolute', width: 0, height: 0, opacity: 0, pointerEvents: 'none' }}
            />
            {colorFilter && (
              <button className="catalog-page__filter catalog-page__filter--clear" onClick={() => setColorFilter(null)}>
                Clear
              </button>
            )}
          </div>
          {!loading && (
            <div className="catalog-page__count">
              {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
              {activeCategory !== 'All' && <span> in {activeCategory}</span>}
              {search && <span> · "{search}"</span>}
              {sizeFilter.size > 0 && <span> · {[...sizeFilter].join(', ')}</span>}
              {colorFilter && <span> · <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: colorFilter, verticalAlign: 'middle', marginRight: 2 }} />Colour</span>}
              {featuredFilter && <span> · Featured only</span>}
            </div>
          )}
          {bodyTwin && !loading && (
            <div className="catalog-score-legend">
              <span className="catalog-score-legend__item catalog-score-legend__item--good">85+ Great</span>
              <span className="catalog-score-legend__sep">·</span>
              <span className="catalog-score-legend__item catalog-score-legend__item--ok">68+ Good</span>
              <span className="catalog-score-legend__sep">·</span>
              <span className="catalog-score-legend__item catalog-score-legend__item--poor">&lt;68 Poor</span>
            </div>
          )}
        </div>
      </div>

      {user && !bodyTwin && !nudgeDismissed && plan !== 'business' && plan !== 'admin' && plan !== 'master' && (
        <div className="catalog-twin-nudge">
          <span>Set up your body twin to see fit scores on every piece.</span>
          {onSetupTwin && <button className="catalog-twin-nudge__cta" onClick={onSetupTwin}>Set up twin →</button>}
          <button className="catalog-twin-nudge__dismiss" onClick={() => {
            setNudgeDismissed(true)
            try { localStorage.setItem(`sf_nudge_twin_${user?.id || 'guest'}`, '1') } catch {}
          }} aria-label="Dismiss">×</button>
        </div>
      )}

      {!loading && recentlyViewed.length > 0 && !rvClosed && (plan === 'free' || plan === 'member') && (
        <div className="catalog-recently-viewed">
          <div className="catalog-recently-viewed__header">
            <div className="catalog-recently-viewed__title">Recently viewed</div>
            <button className="catalog-recently-viewed__close" onClick={() => {
              setRvClosed(true)
              try { localStorage.setItem(`sf_rv_closed_${user?.id || 'guest'}`, String(Date.now())) } catch {}
            }} aria-label="Hide recently viewed">×</button>
          </div>
          <div className="catalog-recently-viewed__scroll">
            {recentlyViewed.map(p => (
              <Link key={p.id} to={`/product/${p.id}`} className="catalog-recently-viewed__item">
                {p.garment_image_url
                  ? <img src={imgSrc(p.garment_image_url, 120)} alt={p.name} className="catalog-recently-viewed__img" />
                  : <div className="catalog-recently-viewed__img catalog-recently-viewed__img--empty" />
                }
                <div className="catalog-recently-viewed__name">{p.name}</div>
                <div className="catalog-recently-viewed__price">S${(p.sale_price && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date()) ? p.sale_price : p.price).toFixed(2)}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="catalog-page__grid">
          {Array.from({ length: 12 }).map((_, i) => <ProductSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="catalog-page__empty">
          <div className="catalog-page__empty-icon">
            <svg width="28" height="28" viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <circle cx="21" cy="21" r="15" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M33 33l10 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M15 15l12 12M27 15L15 27" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="catalog-page__empty-title">
            {fitFilter && !search ? 'Nothing fits your twin' : search ? <>Nothing for <em>"{search}"</em></> : `No ${activeCategory !== 'All' ? activeCategory.toLowerCase() + ' ' : ''}pieces found`}
          </div>
          <div className="catalog-page__empty-sub">
            {fitFilter && !search ? 'Items scoring below 60 are hidden. Try a different category, or turn off the fit filter.' : search ? 'Try different keywords or remove a filter below.' : 'Try a different category or price range.'}
          </div>
          {(search || activeCategory !== 'All' || priceFilter !== 'all' || sizeFilter.size > 0 || colorFilter || featuredFilter || fitFilter || inStockFilter || brandFilter) && (
            <div className="catalog-page__empty-chips">
              {search && (
                <button className="catalog-page__empty-chip" onClick={() => setSearch('')}>
                  "{search}" ×
                </button>
              )}
              {activeCategory !== 'All' && (
                <button className="catalog-page__empty-chip" onClick={() => setActiveCategory('All')}>
                  {activeCategory} ×
                </button>
              )}
              {priceFilter !== 'all' && (
                <button className="catalog-page__empty-chip" onClick={() => setPriceFilter('all')}>
                  {PRICE_RANGES.find(r => r.key === priceFilter)?.label} ×
                </button>
              )}
              {[...sizeFilter].map(s => (
                <button key={s} className="catalog-page__empty-chip" onClick={() => toggleSize(s)}>
                  Size {s} ×
                </button>
              ))}
              {colorFilter && (
                  <button className="catalog-page__empty-chip" onClick={() => setColorFilter(null)}>
                    <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: colorFilter, verticalAlign: 'middle', marginRight: 4 }} />
                    Colour ×
                  </button>
              )}
              {featuredFilter && (
                <button className="catalog-page__empty-chip" onClick={() => setFeaturedFilter(false)}>
                  Featured only ×
                </button>
              )}
              {fitFilter && (
                <button className="catalog-page__empty-chip" onClick={() => setFitFilter(false)}>
                  Fits me ×
                </button>
              )}
              {inStockFilter && (
                <button className="catalog-page__empty-chip" onClick={() => setInStockFilter(false)}>
                  In stock only ×
                </button>
              )}
              {brandFilter && (
                <button className="catalog-page__empty-chip" onClick={() => setBrandFilter('')}>
                  {brandFilter} ×
                </button>
              )}
            </div>
          )}
          <button className="btn btn--ghost catalog-page__empty-cta" onClick={clearAll}>
            Clear all filters
          </button>
        </div>
      ) : (
        <>
        <div className="catalog-page__grid">
          {filtered.slice(0, visibleCount).map(product => {
            const tone = TONE_MAP[product.category] || '#2a2622'
            const isSaved = savedItems.includes(product.id)
            const saveCount = saveCounts[product.id] || 0
            const isBizView = plan === 'admin' || plan === 'master' || plan === 'business'
            const isOos = !isBizView && (product.stock_qty === 0 || (!product.variants?.length && !product.swatches?.length))
            const lowestStock = !isBizView ? getLowestStock(product) : null
            const isOnSale = product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date())
            return (
              <div key={product.id} className={'cproduct' + (isOos ? ' is-oos' : '')}>
                <div className="cproduct__visual" style={{ '--cat-tone': tone }} onClick={() => navigate(`/product/${product.id}`, { state: { from: 'Products', backTo: '/catalog' } })}>
                  <div className="cproduct__visual-inner" />
                  {product.garment_image_url
                    ? <img src={imgSrc(product.garment_image_url, 480)} alt={product.name} className="cproduct__img" loading="lazy" />
                    : <GarmentSilhouette type={product.category} />
                  }
                  {isOos && <div className="cproduct__oos-overlay"><span className="cproduct__oos-label">Out of stock</span></div>}
                  <span className="cproduct__han">{product.han}</span>
                  {product.featured && <span className="cproduct__featured-badge">Featured</span>}
                  {fitScoreMap[product.id] != null && (
                    <span
                      className={`cproduct__fit-overlay cproduct__fit-overlay--${scoreColor(fitScoreMap[product.id].score)}`}
                      title={`${SCORE_LABEL[scoreColor(fitScoreMap[product.id].score)]} · Size ${fitScoreMap[product.id].size}`}
                    >
                      {fitScoreMap[product.id].score} · {fitScoreMap[product.id].size}
                    </span>
                  )}
                  {canEdit(plan, product, user) && (
                    <button
                      className="cproduct__edit"
                      onClick={e => { e.stopPropagation(); handleEdit(product) }}
                      aria-label="Edit product"
                    >
                      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  )}
                  {plan !== 'admin' && plan !== 'master' && plan !== 'business' && (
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
                  <button
                    className="cproduct__quickview"
                    onClick={e => { e.stopPropagation(); setSelected(product); if (user) onAddToHistory?.(product) }}
                  >
                    Quick view
                  </button>
                </div>
                <div className="cproduct__meta" style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${product.id}`, { state: { from: 'Products', backTo: '/catalog' } })}>
                  {(product.is_new || isOnSale) && (
                    <div className="cproduct__tags">
                      {product.is_new && <span className="cproduct__tag cproduct__tag--new">New</span>}
                      {isOnSale && <span className="cproduct__tag cproduct__tag--sale">Sale</span>}
                    </div>
                  )}
                  {product.owner_id
                    ? <Link to={`/brand/${product.owner_id}`} state={{ from: 'catalog' }} className="cproduct__brand cproduct__brand--link" onClick={e => e.stopPropagation()}>{product.brand}</Link>
                    : <div className="cproduct__brand">{product.brand}</div>
                  }
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <div className="cproduct__name">{product.name}</div>
                    {canEdit(plan, product, user) && (
                      <button
                        onClick={e => { e.stopPropagation(); handleEdit(product) }}
                        style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', whiteSpace: 'nowrap', flexShrink: 0, background: 'none', border: 'none', cursor: 'pointer', padding: 0, letterSpacing: '0.04em' }}
                        title="Edit product"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                  <div className="cproduct__footer">
                    <div>
                      {isOnSale ? (
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                          <span className="cproduct__price cproduct__price--sale">S${product.sale_price}</span>
                          <span className="cproduct__price--orig">S${product.price}</span>
                        </div>
                      ) : (
                        <span className="cproduct__price">S${product.price}</span>
                      )}
                      {lowestStock !== null && lowestStock <= 3 && (
                        <div className="cproduct__stock-nudge">Only {lowestStock} left</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {saveCount > 0 && (
                        <span className="cproduct__save-count">♥ {saveCount}</span>
                      )}
                      {product.swatches?.length > 0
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
              </div>
            )
          })}
        </div>
        {filtered.length > visibleCount && (
          <div className="catalog-page__loadmore">
            <button className="btn btn--ghost catalog-page__loadmore-btn" onClick={() => setVisibleCount(v => v + 24)}>
              Load more <span style={{ color: 'var(--ink-3)', marginLeft: 6, fontFamily: 'var(--mono)', fontSize: 10 }}>({filtered.length - visibleCount} remaining)</span>
            </button>
          </div>
        )}
        </>
      )}

      <ProductModal
        product={selected}
        isSaved={savedItems.includes(selected?.id)}
        onToggleSave={onToggleSave}
        onClose={() => setSelected(null)}
        user={user}
        plan={plan}
        onSignUp={onSignUp}
        onEdit={selected && canEdit(plan, selected, user) ? handleEdit : null}
        onAddToCart={onAddToCart}
        bodyTwin={bodyTwin}
        sizeGuideMap={sizeGuideMap}
      />
    </div>
  )
}
