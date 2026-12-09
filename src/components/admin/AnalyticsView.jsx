import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { Stat, Panel, BarList, Tabs, StatusBadge } from '../ui/index.jsx'

const TOP_N_OPTIONS = [5, 10, 20, 50]
const RANGES = [{ key: '7d', label: '7 Days', days: 7 }, { key: '30d', label: '30 Days', days: 30 }, { key: 'all', label: 'All Time', days: null }]
const titleCase = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '')

// Platform analytics: sales, returns and fit first, then catalogue and users.
export default function AnalyticsView({ header = null } = {}) {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState('30d')
  const [sortBy, setSortBy] = useState('revenue')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('all')
  const [topN, setTopN] = useState(10)

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const auth = { headers: { Authorization: `Bearer ${session?.access_token}` } }
      const [{ data: products }, { data: saved }, { data: subs }, ordersJson, returnsJson] = await Promise.all([
        supabase.from('products').select('id, name, brand, category, view_count, published, garment_image_url, han'),
        supabase.from('saved_items').select('product_id'),
        supabase.from('subscriptions').select('plan'),
        fetch('/api/orders', auth).then(r => r.json()).catch(() => ({ orders: [] })),
        fetch('/api/orders?type=returns', auth).then(r => r.json()).catch(() => ({ returnRequests: [] })),
      ])
      const saveCounts = {}
      saved?.forEach(r => { saveCounts[r.product_id] = (saveCounts[r.product_id] || 0) + 1 })
      const planCounts = {}
      subs?.forEach(s => { planCounts[s.plan] = (planCounts[s.plan] || 0) + 1 })
      setData({
        products: (products || []).map(p => ({ ...p, saves: saveCounts[p.id] || 0 })),
        planCounts,
        orders: ordersJson.orders || [],
        returns: returnsJson.returnRequests || [],
      })
      setLoading(false)
    }
    load()
  }, [])

  const view = useMemo(() => {
    if (!data) return null
    const days = RANGES.find(r => r.key === range)?.days
    const cutoff = days ? Date.now() - days * 864e5 : 0
    const inRange = (d) => !cutoff || (d && new Date(d).getTime() >= cutoff)
    const orders = data.orders.filter(o => o.status !== 'cancelled' && inRange(o.created_at))
    const groups = new Set(orders.map(o => o.group_id || o.id)).size
    const returns = data.returns.filter(r => inRange(r.created_at)).length
    const delivered = new Set(orders.filter(o => o.status === 'delivered').map(o => o.group_id || o.id)).size
    const fb = orders.filter(o => o.fit_feedback)
    const byProduct = {}
    for (const o of orders) {
      if (!o.product_id) continue
      const b = byProduct[o.product_id] || (byProduct[o.product_id] = { orders: 0, revenue: 0 })
      b.orders++; b.revenue += parseFloat(o.total_price || 0)
    }
    const byBrand = {}
    for (const o of orders) {
      const k = o.product_brand || 'Unknown'
      byBrand[k] = (byBrand[k] || 0) + parseFloat(o.total_price || 0)
    }
    return {
      gmv: orders.reduce((t, o) => t + parseFloat(o.total_price || 0), 0),
      groups,
      units: orders.reduce((t, o) => t + (o.quantity || 1), 0),
      returnRate: delivered ? Math.round((returns / delivered) * 100) : null,
      delivered,
      returns,
      trueToSize: fb.length ? Math.round((fb.filter(o => o.fit_feedback === 'up').length / fb.length) * 100) : null,
      fitRatings: fb.length,
      byProduct,
      brands: Object.entries(byBrand).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value })),
    }
  }, [data, range])

  if (loading || !view) return <p className="ui-barlist__empty" style={{ padding: '40px 0' }}>Loading analytics…</p>

  const { products, planCounts } = data
  const categories = ['All', ...[...new Set(products.map(p => p.category).filter(Boolean))].sort()]
  const catCounts = {}
  products.forEach(p => { if (p.category) catCounts[p.category] = (catCounts[p.category] || 0) + 1 })

  const ranked = products
    .map(p => ({ ...p, orders: view.byProduct[p.id]?.orders || 0, revenue: view.byProduct[p.id]?.revenue || 0 }))
    .filter(p => categoryFilter === 'All' || p.category === categoryFilter)
    .filter(p => statusFilter === 'all' || (statusFilter === 'live' ? p.published !== false : p.published === false))
    .sort((a, b) => (sortBy === 'views' ? (b.view_count || 0) - (a.view_count || 0) : sortBy === 'saves' ? b.saves - a.saves : sortBy === 'orders' ? b.orders - a.orders : b.revenue - a.revenue))
    .slice(0, topN)
  const allZero = ranked.every(p => !(p.view_count || 0) && !p.saves && !p.orders)
  const rangeLabel = RANGES.find(r => r.key === range)?.label

  return (
    <div className="admin-analytics biz-analytics">
      <div className="portal__content-header">
        {header}
        <Tabs label="Date range" value={range} onChange={setRange} items={RANGES.map(r => ({ key: r.key, label: r.label }))} />
      </div>

      <div className="ui-stats" style={{ marginBottom: 16 }}>
        <Stat label="Sales" value={`S$${view.gmv.toFixed(0)}`} sub={rangeLabel} />
        <Stat label="Orders" value={view.groups} sub={`${view.units} unit${view.units !== 1 ? 's' : ''}`} />
        <Stat label="Return Rate" value={view.delivered >= 5 ? `${view.returnRate}%` : '–'} sub={view.delivered >= 5 ? `${view.returns} of ${view.delivered} delivered orders` : `Shows after 5 deliveries, ${view.delivered} so far`} tone={view.delivered >= 5 && view.returnRate > 20 ? 'accent' : undefined} />
        <Stat label="True to Size" value={view.trueToSize == null ? '–' : `${view.trueToSize}%`} sub={view.fitRatings ? `From ${view.fitRatings} fit rating${view.fitRatings !== 1 ? 's' : ''}` : 'No fit ratings yet'} tone={view.trueToSize != null && view.trueToSize < 70 ? 'accent' : undefined} />
      </div>

      <div className="ui-panels" style={{ marginBottom: 16 }}>
        <Panel title="Sales by Label" ko="브랜드별 매출">
          <BarList rows={view.brands} format={v => `S$${v.toFixed(0)}`} empty="Sales by label show here after the first orders." />
        </Panel>
        <Panel title="Customers by Plan" ko="플랜별 회원">
          <BarList scale="total" rows={['free', 'member', 'business'].map(p => ({ label: p === 'business' ? 'Seller' : titleCase(p), value: planCounts[p] || 0 }))} format={v => `${v}`} />
          <p className="admin-panel__note">Staff accounts: {(planCounts.admin || 0) + (planCounts.master || 0)}, not counted above.</p>
        </Panel>
        <Panel title="Products by Category" ko="카테고리별 상품">
          <BarList rows={Object.entries(catCounts).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }))} empty="No products yet." />
        </Panel>
        <Panel title="Engagement" ko="관심도">
          <BarList rows={[
            { label: 'Views', value: products.reduce((s, p) => s + (p.view_count || 0), 0) },
            { label: 'Saves', value: products.reduce((s, p) => s + p.saves, 0) },
          ]} format={v => v.toLocaleString()} empty="Views and saves show here once shoppers browse." />
        </Panel>
      </div>

      <Panel title="Top Products" ko="상품 순위" action={
        <div className="biz-analytics__filters">
          <label className="biz-analytics__select"><span className="sr-only">Sort by</span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="revenue">Most Revenue</option><option value="orders">Most Orders</option><option value="views">Most Views</option><option value="saves">Most Saves</option>
            </select>
          </label>
          <label className="biz-analytics__select"><span className="sr-only">Category</span>
            <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
            </select>
          </label>
          <label className="biz-analytics__select"><span className="sr-only">Status</span>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option><option value="live">Live</option><option value="draft">Draft</option>
            </select>
          </label>
          <label className="biz-analytics__select"><span className="sr-only">Show</span>
            <select value={topN} onChange={e => setTopN(Number(e.target.value))}>
              {TOP_N_OPTIONS.map(n => <option key={n} value={n}>Top {n}</option>)}
            </select>
          </label>
        </div>
      }>
        {ranked.length === 0 ? (
          <p className="ui-barlist__empty">No products match these filters.</p>
        ) : allZero ? (
          <p className="ui-barlist__empty">No views, saves or orders in this range yet. The ranking appears once shoppers start browsing.</p>
        ) : (
          <div className="ptable-wrap">
            <table className="ptable ptable--cards ptable--adm-an">
              <thead><tr><th>Product</th><th>Label</th><th className="ptable__num">Views</th><th className="ptable__num">Saves</th><th className="ptable__num">Orders</th><th className="ptable__num">Revenue</th><th>Status</th></tr></thead>
              <tbody>
                {ranked.map(p => (
                  <tr key={p.id}>
                    <td>
                      <button type="button" className="ptable__prod" onClick={() => navigate(`/product/${p.id}`, { state: { from: 'analytics', backTo: '/analytics' } })}>
                        <span className="ptable__thumb">{p.garment_image_url ? <img src={p.garment_image_url} alt="" loading="lazy" /> : <span lang="ko">{p.han || p.category?.[0]}</span>}</span>
                        <span className="ptable__name"><span>{p.name}</span><small>{p.category}</small></span>
                      </button>
                    </td>
                    <td>{p.brand}</td>
                    <td className="ptable__num">{(p.view_count || 0).toLocaleString()}</td>
                    <td className="ptable__num">{p.saves}</td>
                    <td className="ptable__num">{p.orders || 0}</td>
                    <td className="ptable__num">S${(p.revenue || 0).toFixed(0)}</td>
                    <td><StatusBadge status={p.published !== false ? 'live' : 'draft'}>{p.published !== false ? 'Live' : 'Draft'}</StatusBadge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
