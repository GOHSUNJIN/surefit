import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'

const CATEGORIES = ['All', 'Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
]

const PRODUCTS = [
  { id: 'p01', name: 'Wool Overcoat',        category: 'Outerwear', brand: 'Maison K.',      price: 248, swatch: '#2a2622', han: '아우터', new: true  },
  { id: 'p02', name: 'Double-Breasted Coat', category: 'Outerwear', brand: 'Studio Lore',    price: 312, swatch: '#1f1c19', han: '아우터', new: false },
  { id: 'p03', name: 'Trench Coat',          category: 'Outerwear', brand: 'Atelier No. 3',  price: 295, swatch: '#c8a576', han: '아우터', new: true  },
  { id: 'p04', name: 'Cashmere Crewneck',    category: 'Knitwear',  brand: 'Studio Lore',    price: 168, swatch: '#c8a576', han: '니트',  new: false },
  { id: 'p05', name: 'Ribbed Turtleneck',    category: 'Knitwear',  brand: 'Maison K.',      price: 142, swatch: '#3a342d', han: '니트',  new: false },
  { id: 'p06', name: 'Merino Cardigan',      category: 'Knitwear',  brand: 'Fold & Co.',     price: 188, swatch: '#9c8f6f', han: '니트',  new: true  },
  { id: 'p07', name: 'Slip Dress',           category: 'Dresses',   brand: 'Atelier No. 3',  price: 198, swatch: '#7a1f24', han: '드레스', new: false },
  { id: 'p08', name: 'Linen Midi Dress',     category: 'Dresses',   brand: 'Fold & Co.',     price: 224, swatch: '#9c8f6f', han: '드레스', new: true  },
  { id: 'p09', name: 'Wrap Dress',           category: 'Dresses',   brand: 'Studio Lore',    price: 176, swatch: '#5e171b', han: '드레스', new: false },
  { id: 'p10', name: 'Oxford Shirt',         category: 'Shirting',  brand: 'Fold & Co.',     price: 128, swatch: '#f0ead8', han: '셔츠',  new: false },
  { id: 'p11', name: 'Poplin Band Collar',   category: 'Shirting',  brand: 'Maison K.',      price: 112, swatch: '#e8e0cc', han: '셔츠',  new: true  },
  { id: 'p12', name: 'Linen Oversize Shirt', category: 'Shirting',  brand: 'Atelier No. 3',  price: 148, swatch: '#5b6a55', han: '셔츠',  new: false },
  { id: 'p13', name: 'Selvedge Jacket',      category: 'Denim',     brand: 'Studio Lore',    price: 188, swatch: '#5a7493', han: '데님',  new: false },
  { id: 'p14', name: 'Denim Trousers',       category: 'Denim',     brand: 'Fold & Co.',     price: 154, swatch: '#3d5a6e', han: '데님',  new: true  },
  { id: 'p15', name: 'Raw Hem Skirt',        category: 'Denim',     brand: 'Maison K.',      price: 132, swatch: '#1a1814', han: '데님',  new: false },
  { id: 'p16', name: 'Tailored Suit',        category: 'Suiting',   brand: 'Atelier No. 3',  price: 428, swatch: '#3d3128', han: '수트',  new: false },
  { id: 'p17', name: 'Single-Breasted Blazer', category: 'Suiting', brand: 'Studio Lore',   price: 268, swatch: '#251c15', han: '수트',  new: true  },
  { id: 'p18', name: 'Pleated Trousers',     category: 'Suiting',   brand: 'Fold & Co.',     price: 198, swatch: '#4a3e35', han: '수트',  new: false },
]

function GarmentSilhouette({ type }) {
  const f = 'rgba(255,255,255,0.15)'
  const s = 'rgba(255,255,255,0.5)'
  const sw = 1.2
  const d = { fill: 'none', stroke: 'rgba(255,255,255,0.3)', strokeWidth: '0.8' }
  const svgProps = {
    viewBox: '0 0 200 250', width: '100%', height: '100%',
    preserveAspectRatio: 'xMidYMax meet',
    style: { position: 'absolute', inset: 0 },
    'aria-hidden': 'true',
  }
  if (type === 'Outerwear') return (
    <svg {...svgProps}>
      <path d="M55 50 Q100 32 145 50 L158 230 L42 230 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M55 50 L20 145 L40 148 L58 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M145 50 L180 145 L160 148 L142 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 60 L62 105 L100 88 Z" {...d}/>
      <path d="M100 60 L138 105 L100 88 Z" {...d}/>
      <line x1="100" y1="92" x2="100" y2="215" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" strokeDasharray="3 5"/>
      {[118,148,178].map(y=><circle key={y} cx="100" cy={y} r="2" fill="rgba(255,255,255,0.4)"/>)}
    </svg>
  )
  if (type === 'Knitwear') return (
    <svg {...svgProps}>
      <path d="M42 65 Q100 42 158 65 L164 215 L36 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M42 65 L12 158 L34 162 L44 82 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M158 65 L188 158 L166 162 L156 82 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M72 55 Q100 38 128 55 Q100 50 72 55 Z" fill="rgba(0,0,0,0.25)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.8"/>
      {[204,211,218].map(y=><line key={y} x1="38" y1={y} x2="162" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8"/>)}
    </svg>
  )
  if (type === 'Dresses') return (
    <svg {...svgProps}>
      <rect x="72" y="18" width="14" height="52" rx="3" fill={f} stroke={s} strokeWidth={sw}/>
      <rect x="114" y="18" width="14" height="52" rx="3" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M58 70 L142 70 L146 118 L54 118 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M54 118 L22 238 L178 238 L146 118 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <line x1="54" y1="118" x2="146" y2="118" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7"/>
    </svg>
  )
  if (type === 'Shirting') return (
    <svg {...svgProps}>
      <path d="M48 55 Q100 38 152 55 L156 215 L44 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M48 55 L16 148 L36 152 L50 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M152 55 L184 148 L164 152 L150 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 48 L64 82 L100 68 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <path d="M100 48 L136 82 L100 68 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      {[82,108,134,160,186].map(y=><circle key={y} cx="100" cy={y} r="2.2" fill="rgba(255,255,255,0.4)"/>)}
      <rect x="56" y="84" width="22" height="18" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6"/>
    </svg>
  )
  if (type === 'Denim') return (
    <svg {...svgProps}>
      <rect x="32" y="28" width="136" height="26" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M32 54 L28 238 L94 238 L100 54 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M168 54 L172 238 L106 238 L100 54 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M38 62 L62 82 L86 62" {...d}/>
      <path d="M162 62 L138 82 L114 62" {...d}/>
      <line x1="100" y1="54" x2="100" y2="135" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" strokeDasharray="3 4"/>
      <circle cx="100" cy="43" r="2.5" fill="rgba(255,255,255,0.4)"/>
    </svg>
  )
  if (type === 'Suiting') return (
    <svg {...svgProps}>
      <path d="M44 48 Q100 30 156 48 L160 215 L40 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M44 48 L10 50 L8 190 L38 194 L46 68 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M156 48 L190 50 L192 190 L162 194 L154 68 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 58 L50 115 L100 92 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <path d="M100 58 L150 115 L100 92 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <circle cx="100" cy="128" r="4" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9"/>
      <rect x="108" y="74" width="24" height="16" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6"/>
      <path d="M110 74 L120 67 L130 74" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6"/>
    </svg>
  )
  return null
}

const TONE_MAP = {
  Outerwear: '#2a2622',
  Knitwear:  '#a98c5e',
  Dresses:   '#7a1f24',
  Shirting:  '#9c8f6f',
  Denim:     '#5a7493',
  Suiting:   '#3d3128',
}

export default function CatalogPage({ onSignUp, onAddToCart, savedItems = [], onToggleSave, user }) {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [sort, setSort] = useState('featured')

  const filtered = useMemo(() => {
    let list = PRODUCTS
    if (activeCategory !== 'All') list = list.filter(p => p.category === activeCategory)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      )
    }
    if (sort === 'price-asc')  list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'newest')     list = [...list].sort((a, b) => b.new - a.new)
    return list
  }, [search, activeCategory, sort])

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
        <div className="catalog-page__search-wrap">
          <svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true" className="catalog-page__search-icon">
            <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input
            className="catalog-page__search"
            type="search"
            placeholder="Search garments, brands…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button className="catalog-page__search-clear" onClick={() => setSearch('')} aria-label="Clear search">×</button>
          )}
        </div>

        <div className="catalog-page__filters">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={'catalog-page__filter' + (cat === activeCategory ? ' is-on' : '')}
            >
              {cat}
            </button>
          ))}
        </div>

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
      </div>

      <div className="catalog-page__count">
        {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
        {activeCategory !== 'All' && <span> in {activeCategory}</span>}
        {search && <span> matching "{search}"</span>}
      </div>

      {filtered.length === 0 ? (
        <div className="catalog-page__empty">
          <div className="catalog-page__empty-title">No results</div>
          <div className="catalog-page__empty-sub">Try a different search or category.</div>
          <button className="btn btn--ghost" onClick={() => { setSearch(''); setActiveCategory('All') }}>Clear filters</button>
        </div>
      ) : (
        <div className="catalog-page__grid">
          {filtered.map(product => {
            const tone = TONE_MAP[product.category] || '#2a2622'
            const isSaved = savedItems.includes(product.id)
            return (
              <div key={product.id} className="cproduct">
                <div className="cproduct__visual" style={{ '--cat-tone': tone }}>
                  <div className="cproduct__visual-inner" />
                  <GarmentSilhouette type={product.category} />
                  <span className="cproduct__han">{product.han}</span>
                  {product.new && <span className="cproduct__badge">New</span>}
                  <button
                    className={'cproduct__save' + (isSaved ? ' is-saved' : '')}
                    onClick={() => onToggleSave?.(product.id)}
                    aria-label={isSaved ? 'Remove from saved' : 'Save'}
                  >
                    <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                      <path d="M9 15L2.5 8.5a4 4 0 015.5-5.8A4 4 0 0115.5 8.5L9 15z"
                        stroke="currentColor" strokeWidth="1.3"
                        fill={isSaved ? 'currentColor' : 'none'}
                      />
                    </svg>
                  </button>
                </div>
                <div className="cproduct__meta">
                  <div className="cproduct__brand">{product.brand}</div>
                  <div className="cproduct__name">{product.name}</div>
                  <div className="cproduct__footer">
                    <span className="cproduct__price">${product.price}</span>
                    <button
                      className="cproduct__add"
                      onClick={() => user ? onAddToCart?.(product) : onSignUp?.()}
                    >
                      {user ? 'Add to cart' : 'Sign up to try'}
                      <span className="btn__arrow">→</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
