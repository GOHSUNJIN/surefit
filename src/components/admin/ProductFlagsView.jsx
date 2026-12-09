import { EmptyState, Toolbar, SearchInput, Tabs, List, ListRow, StatusBadge, Pager } from '../ui/index.jsx'
import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase, logActivity } from '../../lib/supabase.js'

const PAGE_SIZE = 10

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function ProductFlagsView() {
  const [flags, setFlags] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('open')
  const [updating, setUpdating] = useState(null)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [page, setPage] = useState(1)

  const fetchFlags = async () => {
    setLoading(true)
    const { data: flagData, error } = await supabase
      .from('product_flags')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) { console.error('[ProductFlags] fetch error:', error); setLoading(false); return }
    const rows = flagData || []

    const productIds = [...new Set(rows.map(f => f.product_id).filter(Boolean))]
    const userIds    = [...new Set(rows.map(f => f.user_id).filter(Boolean))]

    const [productRes, profileRes] = await Promise.all([
      productIds.length
        ? supabase.from('products').select('id, name, brand, garment_image_url').in('id', productIds)
        : { data: [] },
      userIds.length
        ? supabase.from('profiles').select('user_id, display_name, full_name, avatar_url').in('user_id', userIds)
        : { data: [] },
    ])

    const productMap = {}
    ;(productRes.data || []).forEach(p => { productMap[p.id] = p })
    const profileMap = {}
    ;(profileRes.data || []).forEach(p => { profileMap[p.user_id] = p })

    setFlags(rows.map(f => ({
      ...f,
      products: productMap[f.product_id] || null,
      profile:  profileMap[f.user_id]    || null,
    })))
    setLoading(false)
  }

  useEffect(() => {
    fetchFlags()
    const channel = supabase
      .channel('product_flags_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_flags' }, fetchFlags)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [])

  // Reset page on tab/search change
  useEffect(() => { setPage(1) }, [tab, search, sortBy])

  const handleDismiss = async (id) => {
    setUpdating(id)
    const flag = flags.find(f => f.id === id)
    await supabase.from('product_flags').update({ status: 'dismissed' }).eq('id', id)
    logActivity('admin.product_flag.dismissed', 'product', flag?.products?.id, flag?.products?.name, { reason: flag?.reason })
    setFlags(prev => prev.map(f => f.id === id ? { ...f, status: 'dismissed' } : f))
    setUpdating(null)
  }

  const handleReopen = async (id) => {
    setUpdating(id)
    const flag = flags.find(f => f.id === id)
    await supabase.from('product_flags').update({ status: 'open' }).eq('id', id)
    logActivity('admin.product_flag.reopened', 'product', flag?.products?.id, flag?.products?.name)
    setFlags(prev => prev.map(f => f.id === id ? { ...f, status: 'open' } : f))
    setUpdating(null)
  }

  const openCount = flags.filter(f => f.status === 'open').length

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = flags.filter(f => {
      if (f.status !== tab) return false
      if (!q) return true
      const name = (f.products?.name || '').toLowerCase()
      const brand = (f.products?.brand || '').toLowerCase()
      const reason = (f.reason || '').toLowerCase()
      const reporter = (f.profile?.display_name || f.profile?.full_name || '').toLowerCase()
      return name.includes(q) || brand.includes(q) || reason.includes(q) || reporter.includes(q)
    })
    if (sortBy === 'oldest') list = [...list].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    return list
  }, [flags, tab, search, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)


  return (
    <div>
      <Tabs label="Flag status" value={tab} onChange={setTab}
        items={[{ key: 'open', label: 'Open', count: openCount || null }, { key: 'dismissed', label: 'Dismissed' }]} />

      <Toolbar>
        <SearchInput value={search} onChange={setSearch} placeholder="Search flags" label="Search product, brand, reporter or reason" />
        <label className="biz-analytics__select"><span className="sr-only">Sort</span>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </label>
        <button type="button" className="ui-link ui-toolbar__end" onClick={fetchFlags} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
      </Toolbar>

      {loading ? (
        <p className="ui-loading">Loading flags…</p>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 19V3M5 4h11l-2.5 4L16 12H5" /></svg>}
          title={search ? 'No Matching Flags' : tab === 'open' ? 'No Open Flags' : 'No Dismissed Flags'}
          body={search ? `Nothing matches "${search}".` : tab === 'open' ? 'Listings shoppers report as wrong show up here.' : 'Flags you dismiss are kept here.'}
          action={search ? <button className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => setSearch('')}>Clear Search</button> : null} />
      ) : (
        <>
          <p className="ui-pagebar__count ui-count">{filtered.length} {filtered.length === 1 ? 'flag' : 'flags'}</p>
          <List label="Flagged listings">
            {paginated.map(f => {
              const prod = f.products
              const profile = f.profile
              const reporterName = profile?.display_name || profile?.full_name || 'Unknown user'
              return (
                <ListRow key={f.id} muted={f.status !== 'open'}
                  media={prod?.garment_image_url ? <img src={prod.garment_image_url} alt="" /> : <span aria-hidden="true">{(prod?.name || '?')[0]}</span>}
                  eyebrow={prod?.brand || 'Listing removed'}
                  title={prod ? <Link to={`/product/${prod.id}`} className="ui-row__titlelink">{prod.name}</Link> : 'Deleted Product'}
                  body={f.reason ? `“${f.reason}”` : 'No reason given.'}
                  meta={`Reported by ${reporterName}, ${timeAgo(f.created_at)}`}
                  aside={<StatusBadge status={f.status === 'open' ? 'open' : 'off'}>{f.status === 'open' ? 'Open' : 'Dismissed'}</StatusBadge>}
                  actions={f.status === 'open'
                    ? <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => handleDismiss(f.id)} disabled={updating === f.id}>{updating === f.id ? 'Saving…' : 'Dismiss'}</button>
                    : <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => handleReopen(f.id)} disabled={updating === f.id}>{updating === f.id ? 'Saving…' : 'Reopen'}</button>} />
              )
            })}
          </List>
          <Pager page={page} pages={totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
