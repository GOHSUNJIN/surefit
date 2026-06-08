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

  const mono = { fontFamily: 'var(--mono)' }

  return (
    <div>
      {/* Tab bar + refresh */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, borderBottom: '1px solid var(--hairline)' }}>
        <div style={{ display: 'flex' }}>
          {[['open', 'Open', openCount], ['dismissed', 'Dismissed', null]].map(([v, l, count]) => (
            <button key={v} onClick={() => setTab(v)} style={{
              ...mono, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
              padding: '8px 18px', background: 'none', border: 'none', cursor: 'pointer',
              color: tab === v ? 'var(--ink)' : 'var(--ink-3)',
              borderBottom: tab === v ? '2px solid var(--ink)' : '2px solid transparent',
              marginBottom: -1, display: 'flex', alignItems: 'center', gap: 6,
            }}>
              {l}
              {count > 0 && <span style={{ ...mono, fontSize: 9, background: '#b45309', color: '#fff', borderRadius: 8, padding: '1px 5px' }}>{count}</span>}
            </button>
          ))}
        </div>
        <button
          onClick={fetchFlags} disabled={loading}
          style={{ ...mono, fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '5px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: loading ? 'default' : 'pointer', color: 'var(--ink-3)', marginBottom: 1 }}
        >
          {loading ? '…' : 'Refresh'}
        </button>
      </div>

      {/* Search + sort */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search product, brand, reporter, reason…"
          style={{ flex: 1, ...mono, fontSize: 11, padding: '7px 10px', border: '1px solid var(--hairline)', background: 'var(--surface)', color: 'var(--ink)', outline: 'none' }}
        />
        {search && (
          <button onClick={() => setSearch('')} style={{ ...mono, fontSize: 10, padding: '7px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', color: 'var(--ink-3)' }}>
            × Clear
          </button>
        )}
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          style={{ ...mono, fontSize: 11, padding: '7px 10px', border: '1px solid var(--hairline)', background: 'var(--surface)', color: 'var(--ink)', cursor: 'pointer' }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center', ...mono, fontSize: 12, color: 'var(--ink-3)' }}>Loading…</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '80px 0', textAlign: 'center', ...mono, fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
          {search ? `No ${tab} flags matching "${search}"` : `No ${tab} flags`}
        </div>
      ) : (
        <>
          {/* Result count */}
          <div style={{ ...mono, fontSize: 10, color: 'var(--ink-3)', marginBottom: 12, letterSpacing: '0.04em' }}>
            {filtered.length} {filtered.length === 1 ? 'flag' : 'flags'}
            {totalPages > 1 && ` · page ${page} of ${totalPages}`}
          </div>

          {/* Flag list */}
          <div>
            {paginated.map(f => {
              const prod = f.products
              const profile = f.profile
              const reporterName = profile?.display_name || profile?.full_name || 'Unknown user'
              return (
                <div key={f.id} style={{ display: 'flex', gap: 16, padding: '16px 0', borderBottom: '1px solid var(--hairline)', alignItems: 'flex-start' }}>
                  {prod?.garment_image_url ? (
                    <img src={prod.garment_image_url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--hairline)' }} />
                  ) : (
                    <div style={{ width: 48, height: 48, flexShrink: 0, background: 'var(--surface-2)', border: '1px solid var(--hairline)' }} />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
                      {prod ? (
                        <Link to={`/product/${prod.id}`} style={{ fontWeight: 500, fontSize: 14, color: 'var(--ink)', textDecoration: 'none', borderBottom: '1px solid var(--hairline)' }}>
                          {prod.name}
                        </Link>
                      ) : <span style={{ fontSize: 14, color: 'var(--ink-3)' }}>Deleted product</span>}
                      {prod?.brand && <span style={{ ...mono, fontSize: 10, color: 'var(--ink-3)' }}>{prod.brand}</span>}
                    </div>
                    {f.reason && (
                      <div style={{ fontSize: 13, color: 'var(--ink-2)', marginBottom: 6, lineHeight: 1.5 }}>"{f.reason}"</div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {profile?.avatar_url ? (
                        <img src={profile.avatar_url} alt="" style={{ width: 16, height: 16, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                      ) : (
                        <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--surface-2)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 600, flexShrink: 0, color: 'var(--ink-3)' }}>
                          {reporterName[0]?.toUpperCase()}
                        </div>
                      )}
                      <span style={{ ...mono, fontSize: 10, color: 'var(--ink-3)' }}>{reporterName} · {timeAgo(f.created_at)}</span>
                    </div>
                  </div>
                  <div style={{ flexShrink: 0 }}>
                    {f.status === 'open' ? (
                      <button onClick={() => handleDismiss(f.id)} disabled={updating === f.id}
                        style={{ ...mono, fontSize: 10, padding: '5px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', color: 'var(--ink-3)' }}>
                        {updating === f.id ? '…' : 'Dismiss'}
                      </button>
                    ) : (
                      <button onClick={() => handleReopen(f.id)} disabled={updating === f.id}
                        style={{ ...mono, fontSize: 10, padding: '5px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', color: 'var(--ink-3)' }}>
                        {updating === f.id ? '…' : 'Reopen'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, paddingTop: 24 }}>
              <button onClick={() => setPage(1)} disabled={page === 1}
                style={{ ...mono, fontSize: 10, padding: '5px 10px', border: '1px solid var(--hairline)', background: 'none', cursor: page === 1 ? 'default' : 'pointer', color: page === 1 ? 'var(--ink-3)' : 'var(--ink)', opacity: page === 1 ? 0.4 : 1 }}>
                «
              </button>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                style={{ ...mono, fontSize: 10, padding: '5px 10px', border: '1px solid var(--hairline)', background: 'none', cursor: page === 1 ? 'default' : 'pointer', color: page === 1 ? 'var(--ink-3)' : 'var(--ink)', opacity: page === 1 ? 0.4 : 1 }}>
                ‹ Prev
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                .reduce((acc, p, i, arr) => {
                  if (i > 0 && p - arr[i - 1] > 1) acc.push('…')
                  acc.push(p)
                  return acc
                }, [])
                .map((p, i) => p === '…' ? (
                  <span key={`ellipsis-${i}`} style={{ ...mono, fontSize: 10, color: 'var(--ink-3)', padding: '0 4px' }}>…</span>
                ) : (
                  <button key={p} onClick={() => setPage(p)}
                    style={{ ...mono, fontSize: 10, padding: '5px 10px', border: '1px solid', cursor: 'pointer', borderColor: p === page ? 'var(--ink)' : 'var(--hairline)', background: p === page ? 'var(--ink)' : 'none', color: p === page ? 'var(--surface)' : 'var(--ink)' }}>
                    {p}
                  </button>
                ))
              }
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                style={{ ...mono, fontSize: 10, padding: '5px 10px', border: '1px solid var(--hairline)', background: 'none', cursor: page === totalPages ? 'default' : 'pointer', color: page === totalPages ? 'var(--ink-3)' : 'var(--ink)', opacity: page === totalPages ? 0.4 : 1 }}>
                Next ›
              </button>
              <button onClick={() => setPage(totalPages)} disabled={page === totalPages}
                style={{ ...mono, fontSize: 10, padding: '5px 10px', border: '1px solid var(--hairline)', background: 'none', cursor: page === totalPages ? 'default' : 'pointer', color: page === totalPages ? 'var(--ink-3)' : 'var(--ink)', opacity: page === totalPages ? 0.4 : 1 }}>
                »
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
