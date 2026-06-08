import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase, logActivity } from '../../lib/supabase.js'

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

const STATUS_STYLE = {
  open:      { color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  dismissed: { color: 'var(--ink-3)', bg: 'var(--surface-2)', border: 'var(--hairline)' },
}

export default function ProductFlagsView() {
  const [flags, setFlags] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('open')
  const [updating, setUpdating] = useState(null)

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

  const handleDismiss = async (id) => {
    setUpdating(id)
    const flag = flags.find(f => f.id === id)
    await supabase.from('product_flags').update({ status: 'dismissed' }).eq('id', id).then(() => {})
    logActivity('admin.product_flag.dismissed', 'product', flag?.products?.id, flag?.products?.name, { reason: flag?.reason })
    setFlags(prev => prev.map(f => f.id === id ? { ...f, status: 'dismissed' } : f))
    setUpdating(null)
  }

  const handleReopen = async (id) => {
    setUpdating(id)
    const flag = flags.find(f => f.id === id)
    await supabase.from('product_flags').update({ status: 'open' }).eq('id', id).then(() => {})
    logActivity('admin.product_flag.reopened', 'product', flag?.products?.id, flag?.products?.name)
    setFlags(prev => prev.map(f => f.id === id ? { ...f, status: 'open' } : f))
    setUpdating(null)
  }

  const filtered = flags.filter(f => f.status === tab)
  const openCount = flags.filter(f => f.status === 'open').length

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, borderBottom: '1px solid var(--hairline)' }}>
        <div style={{ display: 'flex', gap: 0 }}>
        {[['open', 'Open', openCount], ['dismissed', 'Dismissed', null]].map(([v, l, count]) => (
          <button key={v} onClick={() => setTab(v)} style={{
            fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
            padding: '8px 18px', background: 'none', border: 'none', cursor: 'pointer',
            color: tab === v ? 'var(--ink)' : 'var(--ink-3)',
            borderBottom: tab === v ? '2px solid var(--ink)' : '2px solid transparent',
            marginBottom: -1, display: 'flex', alignItems: 'center', gap: 6,
          }}>
            {l}
            {count > 0 && <span style={{ fontFamily: 'var(--mono)', fontSize: 9, background: '#b45309', color: '#fff', borderRadius: 8, padding: '1px 5px' }}>{count}</span>}
          </button>
        ))}
        </div>
        <button
          onClick={fetchFlags}
          disabled={loading}
          style={{ fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '5px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: loading ? 'default' : 'pointer', color: 'var(--ink-3)', marginBottom: 1 }}
        >
          {loading ? '…' : 'Refresh'}
        </button>
      </div>

      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>Loading…</div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '80px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
          {tab === 'open' ? 'No open flags' : 'No dismissed flags'}
        </div>
      ) : (
        <div>
          {filtered.map(f => {
            const prod = f.products
            const profile = f.profile
            const reporterName = profile?.display_name || profile?.full_name || 'Unknown user'
            return (
              <div key={f.id} style={{ display: 'flex', gap: 16, padding: '16px 0', borderBottom: '1px solid var(--hairline)', alignItems: 'flex-start' }}>
                {prod?.garment_image_url && (
                  <img src={prod.garment_image_url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--hairline)' }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
                    {prod ? (
                      <Link to={`/product/${prod.id}`} style={{ fontWeight: 500, fontSize: 14, color: 'var(--ink)', textDecoration: 'none', borderBottom: '1px solid var(--hairline)' }}>
                        {prod.name}
                      </Link>
                    ) : <span style={{ fontSize: 14, color: 'var(--ink-3)' }}>Deleted product</span>}
                    {prod?.brand && <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>{prod.brand}</span>}
                  </div>
                  {f.reason && (
                    <div style={{ fontSize: 13, color: 'var(--ink-2)', marginBottom: 6, lineHeight: 1.5 }}>"{f.reason}"</div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="" style={{ width: 16, height: 16, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--surface-2)', border: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 600, flexShrink: 0, color: 'var(--ink-3)' }}>
                        {reporterName[0]?.toUpperCase()}
                      </div>
                    )}
                    <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>{reporterName} · {timeAgo(f.created_at)}</span>
                  </div>
                </div>
                <div style={{ flexShrink: 0 }}>
                  {f.status === 'open' ? (
                    <button
                      onClick={() => handleDismiss(f.id)}
                      disabled={updating === f.id}
                      style={{ fontFamily: 'var(--mono)', fontSize: 10, padding: '5px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', color: 'var(--ink-3)' }}
                    >
                      {updating === f.id ? '…' : 'Dismiss'}
                    </button>
                  ) : (
                    <button
                      onClick={() => handleReopen(f.id)}
                      disabled={updating === f.id}
                      style={{ fontFamily: 'var(--mono)', fontSize: 10, padding: '5px 12px', border: '1px solid var(--hairline)', background: 'none', cursor: 'pointer', color: 'var(--ink-3)' }}
                    >
                      {updating === f.id ? '…' : 'Reopen'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
