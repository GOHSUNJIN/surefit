import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { PLANS } from '../../lib/planUtils.js'
import { PLAN_COLORS } from '../../constants/plans.js'

const ANALYTICS_CATEGORIES = ['All', 'Outerwear', 'Knitwear', 'Dresses', 'Shirting', 'Denim', 'Suiting']
const TOP_N_OPTIONS = [5, 10, 20, 50]

export default function AnalyticsView() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState('views')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('all')
  const [topN, setTopN] = useState(10)

  useEffect(() => {
    Promise.all([
      supabase.from('products').select('id, name, brand, category, view_count, published'),
      supabase.from('saved_items').select('product_id'),
      supabase.from('subscriptions').select('plan'),
    ]).then(([{ data: products }, { data: saved }, { data: subs }]) => {
      const saveCounts = {}
      saved?.forEach(r => { saveCounts[r.product_id] = (saveCounts[r.product_id] || 0) + 1 })

      const planCounts = {}
      subs?.forEach(s => { planCounts[s.plan] = (planCounts[s.plan] || 0) + 1 })

      const catCounts = {}
      products?.forEach(p => { catCounts[p.category] = (catCounts[p.category] || 0) + 1 })

      const enriched = (products || []).map(p => ({ ...p, saves: saveCounts[p.id] || 0 }))

      setData({
        products: enriched,
        planCounts,
        catCounts,
        totalViews: enriched.reduce((s, p) => s + (p.view_count || 0), 0),
        totalSaves: enriched.reduce((s, p) => s + p.saves, 0),
      })
      setLoading(false)
    })
  }, [])

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading analytics…
    </div>
  )

  const { products, planCounts, catCounts, totalViews, totalSaves } = data
  const totalUsers = Object.values(planCounts).reduce((s, n) => s + n, 0)

  const filteredProducts = products
    .filter(p => categoryFilter === 'All' || p.category === categoryFilter)
    .filter(p => statusFilter === 'all' || (statusFilter === 'live' ? p.published !== false : p.published === false))
    .sort((a, b) => sortBy === 'views'
      ? (b.view_count || 0) - (a.view_count || 0)
      : b.saves - a.saves
    )
    .slice(0, topN)

  const filterChipStyle = (active) => ({
    fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
    padding: '4px 10px', border: '1px solid', cursor: 'pointer', transition: 'all 120ms',
    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
    background: active ? 'var(--ink)' : 'transparent',
    color: active ? 'var(--surface)' : 'var(--ink-3)',
  })

  return (
    <div>
      {/* Summary stats */}
      <div className="portal__stats" style={{ margin: '0 0 40px' }}>
        {[
          { label: 'Total Products', value: products.length },
          { label: 'Total Views',    value: totalViews.toLocaleString() },
          { label: 'Total Saves',    value: totalSaves },
          { label: 'Total Users',    value: totalUsers },
        ].map(({ label, value }) => (
          <div key={label} className="portal__stat">
            <div className="portal__stat__num">{value}</div>
            <div className="portal__stat__label">{label}</div>
          </div>
        ))}
      </div>

      {/* Product table filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        {/* Sort by */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Sort</span>
          {[{ v: 'views', l: 'Views' }, { v: 'saves', l: 'Saves' }].map(({ v, l }) => (
            <button key={v} onClick={() => setSortBy(v)} className={'ui-chip ui-chip--sm' + ((sortBy === v) ? ' is-on' : '')} aria-pressed={sortBy === v}>{l}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--hairline)' }} />

        {/* Category */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Category</span>
          {ANALYTICS_CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategoryFilter(c)} className={'ui-chip ui-chip--sm' + ((categoryFilter === c) ? ' is-on' : '')} aria-pressed={categoryFilter === c}>{c}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--hairline)' }} />

        {/* Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Status</span>
          {[{ v: 'all', l: 'All' }, { v: 'live', l: 'Live' }, { v: 'draft', l: 'Draft' }].map(({ v, l }) => (
            <button key={v} onClick={() => setStatusFilter(v)} className={'ui-chip ui-chip--sm' + ((statusFilter === v) ? ' is-on' : '')} aria-pressed={statusFilter === v}>{l}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: 'var(--hairline)' }} />

        {/* Top N */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Show</span>
          {TOP_N_OPTIONS.map(n => (
            <button key={n} onClick={() => setTopN(n)} className={'ui-chip ui-chip--sm' + ((topN === n) ? ' is-on' : '')} aria-pressed={topN === n}>Top {n}</button>
          ))}
        </div>
      </div>

      {/* Product count summary */}
      <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', marginBottom: 12, letterSpacing: '0.04em' }}>
        Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
        {categoryFilter !== 'All' && ` in ${categoryFilter}`}
        {statusFilter !== 'all' && `, ${statusFilter}`}
        {', '}ranked by {sortBy}
      </div>

      {/* Top products table */}
      <div className="biz-table-wrap" style={{ marginBottom: 40 }}>
        <table className="biz-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Product</th>
              <th>Brand</th>
              <th>Category</th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => setSortBy('views')}>
                Views {sortBy === 'views' && '↓'}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => setSortBy('saves')}>
                Saves {sortBy === 'saves' && '↓'}
              </th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '32px 0', color: 'var(--ink-3)' }}>No products match the current filters.</td></tr>
            ) : filteredProducts.map((p, i) => (
              <tr key={p.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/product/${p.id}`, { state: { from: 'analytics', backTo: '/admin?view=analytics' } })}>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', width: 32 }}>{i + 1}</td>
                <td style={{ fontWeight: 500, fontSize: 13 }}>{p.name}</td>
                <td style={{ fontSize: 12, color: 'var(--ink-2)' }}>{p.brand}</td>
                <td><span className="biz-badge">{p.category}</span></td>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: sortBy === 'views' ? 600 : 400 }}>
                  {(p.view_count || 0).toLocaleString()}
                </td>
                <td style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: sortBy === 'saves' ? 600 : 400 }}>
                  {p.saves}
                </td>
                <td>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: p.published !== false ? 'var(--accent)' : 'var(--ink-3)' }}>
                    {p.published !== false ? 'Live' : 'Draft'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Plan distribution + Category breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'start' }}>
        <div>
          <div className="portal__section-title">User Plan Distribution</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {PLANS.map(p => {
              const count = planCounts[p] || 0
              const pct = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0
              const s = PLAN_COLORS[p] || PLAN_COLORS.free
              return (
                <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.12em',
                    textTransform: 'uppercase', width: 60, flexShrink: 0,
                    background: s.bg, color: s.color, textAlign: 'center', padding: '3px 0',
                  }}>{p[0].toUpperCase() + p.slice(1)}</span>
                  <div style={{ flex: 1, height: 6, background: 'var(--hairline)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent)', borderRadius: 0, minWidth: count > 0 ? 4 : 0 }} />
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-2)', width: 28, textAlign: 'right' }}>{count}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', width: 32, textAlign: 'right' }}>{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>

        <div>
          <div className="portal__section-title">Products by Category</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(catCounts).sort((a, b) => b[1] - a[1]).map(([cat, count]) => {
              const pct = products.length > 0 ? Math.round((count / products.length) * 100) : 0
              return (
                <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    fontFamily: 'var(--mono)', fontSize: 9, letterSpacing: '0.1em',
                    textTransform: 'uppercase', color: 'var(--ink-3)', width: 76, flexShrink: 0,
                  }}>{cat}</span>
                  <div style={{ flex: 1, height: 6, background: 'var(--hairline)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: 'var(--ink-2)', borderRadius: 3, minWidth: count > 0 ? 4 : 0 }} />
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-2)', width: 28, textAlign: 'right' }}>{count}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', width: 32, textAlign: 'right' }}>{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
