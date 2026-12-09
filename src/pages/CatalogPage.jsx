import { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams, useNavigationType } from 'react-router-dom'
import { useMetaTags } from '../lib/useMetaTags.js'
import { TONE_MAP, HAN_MAP } from '../lib/products.js'
import { useProducts } from '../lib/useProducts.js'
import { supabase } from '../lib/supabase.js'
import { isSimilarColor } from '../lib/colors.js'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'
import ProductModal from '../components/ProductModal.jsx'
import ProductSkeleton from '../components/ProductSkeleton.jsx'
import { fitScore, scoreColor } from '../lib/fitScore.js'
import { parseGuide, extractDefaultGuide } from '../lib/parseGuide.js'
import { productHasSize, productHasAnyStock } from '../lib/inventory.js'
import { FitRing } from '../components/ui/index.jsx'

const imgSrc = (url, w = 600) => url?.includes('/storage/v1/') ? `${url}?width=${w}&quality=80` : url
const SCORE_LABEL = { good: 'Great fit', ok: 'Decent fit', poor: 'May not fit' }

const CATEGORIES = ['All', 'Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting', 'Trousers', 'Shorts', 'Shoes']
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'One Size', 'Free Size']

const SORT_OPTIONS = [
  { value: 'featured',   label: 'Featured' },
  { value: 'price-asc',  label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest',     label: 'Newest' },
]

const PRICE_RANGES = [
  { key: 'all',    label: 'Any',        min: 0,   max: Infinity },
  { key: 'u50',    label: '<S$50',      min: 0,   max: 49.99 },
  { key: '50-100', label: 'S$50–100',   min: 50,  max: 100 },
  { key: '100-200',label: 'S$100–200',  min: 100, max: 200 },
  { key: '200p',   label: 'S$200+',     min: 200, max: Infinity },
]

const canEdit = (plan, product, user) =>
  plan === 'admin' || plan === 'master' || (plan === 'business' && product.owner_id === user?.id)

export default function CatalogPage({ onSignUp, savedItems = [], onToggleSave, user, plan, onAddToCart, onAddToHistory, bodyTwin, onSetupTwin }) {
  const { products, loading, sizeGuideMap } = useProducts()
  const navigate = useNavigate()
  const navType = useNavigationType()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchRef = useRef(null)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const suggestRef = useRef(null)
  const dropRef = useRef(null)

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
  const [saleFilter, setSaleFilter] = useState(() => searchParams.get('sale') === '1')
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
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [openDrop, setOpenDrop] = useState(null)
  const [nudgeDismissed, setNudgeDismissed] = useState(() => {
    try { return localStorage.getItem(`sf_nudge_twin_${user?.id || 'guest'}`) === '1' } catch { return false }
  })

  const handleEdit = (product) => navigate(`/products?edit=${product.id}`)

  // Debounced search for filtering/suggestions (avoids recomputing on every keystroke)
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 150)
    return () => clearTimeout(t)
  }, [search])

  // Ctrl/Cmd+K global shortcut focuses search
  useEffect(() => {
    const handler = () => { searchRef.current?.focus(); searchRef.current?.select() }
    window.addEventListener('sf:focus-search', handler)
    return () => window.removeEventListener('sf:focus-search', handler)
  }, [])

  // Back-to-top visibility
  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 400)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Save scroll position on unmount
  useEffect(() => {
    return () => { sessionStorage.setItem('sf_catalog_scroll', String(window.scrollY)) }
  }, [])

  // Restore scroll once products have loaded after a back navigation
  const scrollRestored = useRef(false)
  useEffect(() => {
    if (scrollRestored.current || navType !== 'POP' || loading || !products.length) return
    const saved = sessionStorage.getItem('sf_catalog_scroll')
    if (!saved) return
    scrollRestored.current = true
    requestAnimationFrame(() => window.scrollTo({ top: Number(saved), behavior: 'instant' }))
  }, [navType, loading, products.length])

  useEffect(() => { setVisibleCount(24) }, [search, activeCategory, sort, priceFilter, sizeFilter, colorFilter, featuredFilter, saleFilter, fitFilter, inStockFilter])

  useEffect(() => {
    if (!products.length) return
    try {
      const rvKey = user?.id ? `sf_recently_viewed_${user.id}` : 'sf_recently_viewed'
      const ids = JSON.parse(localStorage.getItem(rvKey) || '[]')
      setRecentlyViewed(ids.map(id => products.find(p => p.id === id)).filter(Boolean).slice(0, 8))
    } catch {}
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
      supabase.from('profiles_public').select('user_id, avatar_url').in('user_id', ownerIds)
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
    if (saleFilter) params.sale = '1'
    setSearchParams(params, { replace: true })
  }, [search, activeCategory, sort, priceFilter, fitFilter, saleFilter])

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

  // Close filter dropdowns on outside click
  useEffect(() => {
    if (!openDrop) return
    const handler = (e) => {
      if (!dropRef.current?.contains(e.target)) setOpenDrop(null)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [openDrop])

  const suggestions = useMemo(() => {
    if (!debouncedSearch.trim() || debouncedSearch.length < 2) return []
    const q = debouncedSearch.toLowerCase()
    const names = products
      .filter(p => p.name.toLowerCase().includes(q))
      .slice(0, 4)
      .map(p => ({ type: 'product', label: p.name, id: p.id, brand: p.brand, image: p.garment_image_url }))
    const brandMap = {}
    products.forEach(p => { if (p.brand.toLowerCase().includes(q)) brandMap[p.brand] = p.owner_id })
    const brands = Object.keys(brandMap).slice(0, 2).map(b => ({ type: 'brand', label: b, owner_id: brandMap[b] }))
    return [...names, ...brands].slice(0, 6)
  }, [products, debouncedSearch])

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
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase()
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
  }, [products, debouncedSearch, activeCategory, sort, priceFilter, plan, myListings, featuredFilter, saleFilter, fitFilter, sizeFilter, colorFilter, inStockFilter, user, bodyTwin, sizeGuideMap, fitScoreMap])

  const clearAll = () => {
    setSearch(''); setActiveCategory('All'); setPriceFilter('all')
    setSizeFilter(new Set()); setColorFilter(null); setFeaturedFilter(false); setFitFilter(false)
    setInStockFilter(false); setSaleFilter(false)
  }

  const activeFilterCount =
    (activeCategory !== 'All' ? 1 : 0) +
    (priceFilter !== 'all' ? 1 : 0) +
    sizeFilter.size + (colorFilter ? 1 : 0) +
    (featuredFilter ? 1 : 0) + (saleFilter ? 1 : 0) + (fitFilter ? 1 : 0) +
    (inStockFilter ? 1 : 0)

  const FIT_TAG = { good: 'Great Fit', ok: 'Decent Fit', poor: 'May Not Fit' }
  const isShopperView = plan !== 'business' && plan !== 'admin' && plan !== 'master'
  const sortOptions = bodyTwin && isShopperView ? [...SORT_OPTIONS, { value: 'fit-score', label: 'Best Fit First' }] : SORT_OPTIONS
  const catCounts = Object.fromEntries(CATEGORIES.map(c => [c, c === 'All' ? products.length : products.filter(p => p.category === c).length]))
  const toggleFits = () => { const next = !fitFilter; setFitFilter(next); if (next && sort !== 'fit-score') setSort('fit-score') }

  // No products listed at all yet: show an opening note, not a failed search.
  const shopEmpty = !loading && products.length === 0
  const isSeller = plan === 'business' || plan === 'admin' || plan === 'master'

  return (
    <div className="catalog-page sfc">
      <div className="sfc__head">
        <div>
          <p lang="ko" className="sf-ko">{bodyTwin ? '내 몸에 맞춘 상품' : '전체 상품'}</p>
          <h1 className="sfc__title">{activeCategory === 'All' ? 'Catalog' : activeCategory}</h1>
          <p className="ui-pagehead__sub">{bodyTwin ? 'Every piece is scored against your body twin.' : 'Pieces from independent Seoul and Singapore labels.'}</p>
        </div>
        {!shopEmpty && <div className="sfc__headside">
          {!loading && <span className="sfc__count">{filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}</span>}
          <label htmlFor="sfc-sort" className="sr-only">Sort</label>
          <select id="sfc-sort" className="sfc__sort" value={sort} onChange={e => setSort(e.target.value)}>
            {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button className="sfc__filters-btn" onClick={() => setFiltersOpen(v => !v)} aria-expanded={filtersOpen}>
            Filters{activeFilterCount > 0 && <span className="sfc__badge">{activeFilterCount}</span>}
          </button>
        </div>}
      </div>

      {shopEmpty ? (
        <div className="sf-empty sfc__opening">
          <p lang="ko" className="sf-ko">곧 공개됩니다</p>
          <h2 className="sf-empty__title">New Labels Are on the Way</h2>
          <p className="sf-empty__body">
            {isSeller
              ? 'Your pieces will be the first shoppers see. Add a product and upload its size chart once.'
              : bodyTwin
                ? 'The first Seoul and Singapore labels are uploading their size charts. Your body twin is ready, so every piece arrives already scored for you.'
                : 'The first Seoul and Singapore labels are uploading their size charts. Build your body twin now and every piece arrives already scored for you.'}
          </p>
          <div className="sfc__opening-actions">
            {isSeller ? (
              <Link to="/products" className="sf-btn sf-btn--ink">Add Your First Product</Link>
            ) : bodyTwin ? (
              <Link to="/demo" className="sf-btn sf-btn--line">Preview the Demo</Link>
            ) : (
              <button className="sf-btn sf-btn--ink" onClick={user ? onSetupTwin : onSignUp}>Build Your Body Twin</button>
            )}
            {!isSeller && <Link to="/plans" className="ui-link">Sell on SureFit</Link>}
          </div>
        </div>
      ) : (
      <div className="sfc__layout">
        <aside className={'sfc__rail' + (filtersOpen ? ' is-open' : '')} aria-label="Filters">
          <div className="catalog-page__search-wrap" style={{ position: 'relative' }}>
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="catalog-page__search-icon">
              <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input
              ref={searchRef}
              className="catalog-page__search"
              type="search"
              placeholder="Search pieces or labels"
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

          {isShopperView && (bodyTwin ? (
            <div className="sfc__twin">
              <p lang="ko" className="sfc__twin-ko">바디 트윈</p>
              <p className="sfc__twin-t">Your Body Twin</p>
              <p className="sfc__twin-m">Chest {bodyTwin.chest_cm}, waist {bodyTwin.waist_cm}, hip {bodyTwin.hip_cm} cm</p>
              {onSetupTwin && <button className="sfc__textbtn" onClick={onSetupTwin}>Edit Measurements</button>}
              <button role="switch" aria-checked={fitFilter} className="sfc__switch" onClick={toggleFits}>
                <span><span className="sfc__switch-t">Only Show What Fits</span><span lang="ko" className="sfc__switch-ko">맞는 사이즈만 보기</span></span>
                <span className={'sfc__knob' + (fitFilter ? ' is-on' : '')} aria-hidden="true"><span /></span>
              </button>
            </div>
          ) : (
            <div className="sfc__twin sfc__twin--cta">
              <p lang="ko" className="sfc__twin-ko">핏 점수</p>
              <p className="sfc__twin-t">See Your Size on Every Piece</p>
              <p className="sfc__twin-m">Add four measurements and each piece shows the size that fits you.</p>
              <button className="sf-btn sf-btn--primary sfc__twin-btn" onClick={user ? onSetupTwin : onSignUp}>{user ? 'Build Your Body Twin' : 'Try It Free'}</button>
            </div>
          ))}

          <div className="sfc__group">
            <p className="sfc__group-t">Category</p>
            {CATEGORIES.filter(cat => cat === 'All' || cat === activeCategory || catCounts[cat] > 0).map(cat => (
              <button key={cat} aria-pressed={cat === activeCategory} className={'sfc__cat' + (cat === activeCategory ? ' is-on' : '')}
                onClick={() => setActiveCategory(cat === activeCategory && cat !== 'All' ? 'All' : cat)}>
                <span>{cat} <span lang="ko" className="sfc__han">{cat === 'All' ? '전체' : HAN_MAP[cat]}</span></span>
                <span className="sfc__n">{catCounts[cat]}</span>
              </button>
            ))}
          </div>

          <div className="sfc__group">
            <p className="sfc__group-t">Size</p>
            <div className="sfc__sizes">
              {SIZE_ORDER.slice(0, 7).map(sz => (
                <button key={sz} aria-pressed={sizeFilter.has(sz)} className={'sfc__size' + (sizeFilter.has(sz) ? ' is-on' : '')} onClick={() => toggleSize(sz)}>{sz}</button>
              ))}
            </div>
          </div>

          <div className="sfc__group">
            <p className="sfc__group-t">Price</p>
            {PRICE_RANGES.map(r => (
              <button key={r.key} aria-pressed={r.key === priceFilter} className={'sfc__opt' + (r.key === priceFilter ? ' is-on' : '')} onClick={() => setPriceFilter(r.key)}>
                <span className="sfc__box" aria-hidden="true" />{r.key === 'all' ? 'Any Price' : r.key === 'u50' ? 'Under S$50' : r.key === '200p' ? 'Over S$200' : r.label.replace('–', ' to S$')}
              </button>
            ))}
          </div>

          <div className="sfc__group">
            <p className="sfc__group-t">Show</p>
            <button aria-pressed={featuredFilter} className={'sfc__opt' + (featuredFilter ? ' is-on' : '')} onClick={() => setFeaturedFilter(v => !v)}><span className="sfc__box" aria-hidden="true" />Featured</button>
            <button aria-pressed={saleFilter} className={'sfc__opt' + (saleFilter ? ' is-on' : '')} onClick={() => setSaleFilter(v => !v)}><span className="sfc__box" aria-hidden="true" />On Sale</button>
            <button aria-pressed={inStockFilter} className={'sfc__opt' + (inStockFilter ? ' is-on' : '')} onClick={() => setInStockFilter(v => !v)}><span className="sfc__box" aria-hidden="true" />In Stock</button>
            {plan === 'business' && <button aria-pressed={myListings} className={'sfc__opt' + (myListings ? ' is-on' : '')} onClick={() => setMyListings(v => !v)}><span className="sfc__box" aria-hidden="true" />My Listings</button>}
          </div>

          <div className="sfc__group">
            <p className="sfc__group-t">Colour</p>
            <div className="sfc__colour">
              <input type="color" aria-label="Pick a colour" value={colorFilter || '#c4652e'} onChange={e => setColorFilter(e.target.value)} />
              {colorFilter ? <button className="sfc__textbtn" onClick={() => setColorFilter(null)}>Clear Colour</button> : <span className="sfc__muted">Any Colour</span>}
            </div>
          </div>

          {activeFilterCount > 0 && <button className="sf-btn sf-btn--outline sfc__clear" onClick={clearAll}>Clear All Filters</button>}
        </aside>

        <section className="sfc__main" aria-label="Products">
      {!loading && recentlyViewed.length > 0 && !rvClosed && (plan === 'free' || plan === 'member') && (
        <div className="catalog-recently-viewed">
          <div className="catalog-recently-viewed__header">
            <div className="catalog-recently-viewed__title">Recently Viewed</div>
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
            {fitFilter && !search ? 'Nothing fits your twin' : search ? `Nothing for "${search}"` : `No ${activeCategory !== 'All' ? activeCategory.toLowerCase() + ' ' : ''}pieces found`}
          </div>
          <div className="catalog-page__empty-sub">
            {fitFilter && !search ? 'Items scoring below 60 are hidden. Try a different category, or turn off the fit filter.' : search ? 'Try different keywords or remove a filter below.' : 'Try a different category or price range.'}
          </div>
          {(search || activeCategory !== 'All' || priceFilter !== 'all' || sizeFilter.size > 0 || colorFilter || featuredFilter || saleFilter || fitFilter || inStockFilter) && (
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
            </div>
          )}
          <button className="btn btn--ghost catalog-page__empty-cta" onClick={clearAll}>
            Clear All Filters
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
            // Low-stock note: the shopper's own size when we know it, otherwise all sizes together
            const stockOf = (sz) => {
              const nums = []
              for (const v of product.variants || []) if (v.size_stock) nums.push(...Object.entries(v.size_stock).filter(([k]) => !sz || k === sz).map(([, q]) => q))
              if (!nums.length && product.size_stock) nums.push(...Object.entries(product.size_stock).filter(([k]) => !sz || k === sz).map(([, q]) => q))
              const valid = nums.filter(q => typeof q === 'number')
              return valid.length ? valid.reduce((a, b) => a + b, 0) : null
            }
            const fitSize = fitScoreMap[product.id]?.size
            const lowCount = isBizView ? null : stockOf(fitSize || null)
            const lowestStock = lowCount !== null && lowCount > 0 ? lowCount : null
            const isOnSale = product.sale_price && (!product.sale_ends_at || new Date(product.sale_ends_at) > new Date())
            return (
              <div key={product.id} className={'cproduct' + (isOos ? ' is-oos' : '')}>
                <div className="cproduct__visual" style={{ '--cat-tone': tone }} onClick={() => navigate(`/product/${product.id}`, { state: { from: 'Products', backTo: '/catalog' } })}>
                  <div className="cproduct__visual-inner" />
                  {product.garment_image_url
                    ? <img src={imgSrc(product.garment_image_url, 480)} alt={product.name} className="cproduct__img" loading="lazy" />
                    : <GarmentSilhouette type={product.category} />
                  }
                  {isOos && <div className="cproduct__oos-overlay"><span className="cproduct__oos-label">Out of Stock</span></div>}
                  <span className="cproduct__han">{product.han}</span>
                  {product.featured && <span className="cproduct__featured-badge">Featured</span>}
                  {fitScoreMap[product.id] != null && (
                    <span
                      className={`cproduct__fit-overlay cproduct__fit-overlay--${scoreColor(fitScoreMap[product.id].score)}`}
                      title={`${SCORE_LABEL[scoreColor(fitScoreMap[product.id].score)]}, size ${fitScoreMap[product.id].size}`}
                    >
                      <FitRing score={fitScoreMap[product.id].score} size={38} />
                      <span className="cproduct__fit-txt"><b>{FIT_TAG[scoreColor(fitScoreMap[product.id].score)]}</b><span>Size {fitScoreMap[product.id].size}</span></span>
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
                    Quick View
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
                        <div className="cproduct__stock-nudge">Only {lowestStock} left{fitSize ? ` in ${fitSize}` : ''}</div>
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
              Load More <span className="sfc__muted">({filtered.length - visibleCount} more)</span>
            </button>
          </div>
        )}
        </>
      )}

        </section>
      </div>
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
      {showBackToTop && (
        <button className="back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 12V4M4 8l4-4 4 4"/></svg>
        </button>
      )}
    </div>
  )
}
