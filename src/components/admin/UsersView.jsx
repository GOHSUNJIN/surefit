import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { PLANS } from '../../lib/planUtils.js'
import { PLAN_COLORS } from '../../constants/plans.js'
import PlanBadge from './PlanBadge.jsx'
import CreateUserModal from './CreateUserModal.jsx'
import { IcoPlus } from '../Icons.jsx'

export default function UsersView({ adminUser, adminPlan, onLog }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(null)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [copiedEmail, setCopiedEmail] = useState(null)
  const [page, setPage] = useState(1)
  const isMaster = adminPlan === 'master'
  const PAGE_SIZE = 25

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      const res = await fetch('/api/admin-users', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) { setError(json.error || 'Could not load users. Refresh to try again.'); setLoading(false); return }
      setUsers(Array.isArray(json.users) ? json.users : [])
      setLoading(false)
    }
    load()
  }, [])

  const handlePlanChange = async (userId, plan) => {
    setSaving(userId)
    const target = users.find(u => u.id === userId)
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    const res = await fetch('/api/admin-users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId, plan }),
    })
    setSaving(null)
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      setError(json.error || 'Failed to update plan.')
      return
    }
    setUsers(u => u.map(x => x.id === userId ? { ...x, plan } : x))
    onLog?.('Plan changed', `${target?.email || userId}: ${target?.plan || '?'} to ${plan}`)
  }

  const handleDelete = async (userId) => {
    const target = users.find(u => u.id === userId)
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    const res = await fetch('/api/admin-users', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId }),
    })
    if (res.ok) {
      setUsers(u => u.filter(x => x.id !== userId))
      setConfirmDelete(null)
      onLog?.('User deleted', target?.email || userId)
    } else {
      const json = await res.json().catch(() => ({}))
      setError(json.error || 'Failed to delete user.')
      setConfirmDelete(null)
    }
  }

  function timeAgo(dateStr) {
    if (!dateStr) return null
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  }

  const sortedUsers = [...users].sort((a, b) => {
    if (a.id === adminUser?.id) return -1
    if (b.id === adminUser?.id) return 1
    return 0
  })
  const filtered = sortedUsers.filter(u => {
    const matchSearch = !search.trim() ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.display_name?.toLowerCase().includes(search.toLowerCase())
    const matchPlan = planFilter === 'all' || u.plan === planFilter
    return matchSearch && matchPlan
  })
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => { setPage(1) }, [search, planFilter])

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
      Loading users…
    </div>
  )

  if (error) return (
    <div style={{ padding: '40px 0', color: 'red', fontSize: 13 }}>{error}</div>
  )

  return (
    <div>
      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={u => { setUsers(prev => [u, ...prev]); onLog?.('User created', `${u.email || u.id} (${u.plan || 'free'})`) }}
          adminPlan={adminPlan}
        />
      )}
      <div className="users-toolbar">
        <input
          className="biz-form__input"
          type="search"
          placeholder="Search name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 260 }}
        />
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {['all', ...PLANS].map(p => {
            const s = PLAN_COLORS[p] || { bg: 'var(--surface-2)', color: 'var(--ink-3)' }
            const active = planFilter === p
            return (
              <button
                key={p}
                onClick={() => setPlanFilter(p)}
                style={{
                  fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase',
                  padding: '4px 10px', border: '1px solid',
                  borderColor: active ? 'transparent' : 'var(--hairline)',
                  background: active ? s.bg : 'transparent',
                  color: active ? s.color : 'var(--ink-3)',
                  cursor: 'pointer', transition: 'all 120ms',
                }}
              >{p ? p[0].toUpperCase() + p.slice(1) : ''}</button>
            )
          })}
        </div>
        <span className="users-count" style={{ whiteSpace: 'nowrap' }}>
          {filtered.length} user{filtered.length !== 1 ? 's' : ''}
        </span>
        <button className="btn btn--solid" onClick={() => setShowCreate(true)}
          style={{ marginLeft: 'auto', fontSize: 12, padding: '7px 16px', display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
          <IcoPlus /> Create User
        </button>
      </div>

      <div className="users-list">
        <div className="users-list__head">
          <span />
          <span>User</span>
          <span>Plan</span>
          <span>Change Plan</span>
          <span>Actions</span>
        </div>

        {paginated.map(u => {
          const isSelf = u.id === adminUser?.id
          const isTargetMaster = u.plan === 'master'
          const isTargetAdmin = u.plan === 'admin'
          const locked = isTargetMaster && !isMaster
          const canDelete = !isSelf && !locked && (!isTargetAdmin || isMaster)
          const pc = PLAN_COLORS[u.plan] || PLAN_COLORS.free
          const initial = (u.display_name || u.email || '?')[0].toUpperCase()
          const creator = u.created_by ? sortedUsers.find(x => x.id === u.created_by) : null
          const creatorLabel = creator
            ? (creator.display_name || creator.email?.split('@')[0] || 'admin')
            : null
          return (
            <div key={u.id} className={'users-row' + (isSelf ? ' users-row--self' : '') + (locked ? ' users-row--locked' : '')}>
              <div>
                <div className="users-avatar" style={u.avatar_url ? { overflow: 'hidden' } : { background: pc.bg, color: pc.color }}>
                  {u.avatar_url
                    ? <img src={u.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : initial
                  }
                </div>
              </div>

              <div>
                <div className="users-name">
                  {u.plan === 'business' && u.display_name
                    ? <Link to={`/brand/${u.id}`} state={{ from: 'users' }} style={{ color: 'inherit', textDecoration: 'none', borderBottom: '1px solid var(--hairline)' }}>{u.display_name}</Link>
                    : (u.display_name || <span style={{ color: 'var(--ink-3)', fontWeight: 400 }}>No name</span>)
                  }
                  {isSelf && <span className="users-self-tag">You</span>}
                </div>
                <button
                  className="users-email users-email--copy"
                  onClick={() => { navigator.clipboard.writeText(u.email).catch(() => {}); setCopiedEmail(u.id); setTimeout(() => setCopiedEmail(null), 1800) }}
                  title="Copy email"
                >{copiedEmail === u.id ? 'Copied' : u.email}</button>
                <div className="users-presence">
                  {(() => {
                    const isOnline = u.last_seen_at && (Date.now() - new Date(u.last_seen_at).getTime()) < 2 * 60 * 1000
                    const ago = timeAgo(u.last_seen_at)
                    return (
                      <>
                        <span className={'users-presence__dot' + (isOnline ? ' is-online' : '')} />
                        <span className="users-presence__label">
                          {isOnline ? 'Online' : ago ? `Last seen ${ago}` : 'Never seen'}
                        </span>
                      </>
                    )
                  })()}
                </div>
                {creatorLabel && (
                  <div style={{ fontSize: 10, color: 'var(--ink-3)', fontFamily: 'var(--mono)', marginTop: 2, letterSpacing: '0.04em' }}>
                    created by {creatorLabel}
                  </div>
                )}
              </div>

              <div><PlanBadge plan={u.plan} /></div>

              <div>
                {isTargetMaster ? (
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>–</span>
                ) : (
                  <div className="plan-select-wrap">
                    <select
                      className="plan-select"
                      aria-label={`Plan for ${u.display_name || u.email}`}
                      value={u.plan}
                      onChange={e => handlePlanChange(u.id, e.target.value)}
                      disabled={saving === u.id || isSelf}
                      style={{ '--plan-bg': 'var(--surface)', '--plan-color': 'var(--ink)', opacity: isSelf ? 0.4 : 1 }}
                    >
                      {PLANS.filter(p => p !== 'master').map(p => <option key={p} value={p}>{p ? p[0].toUpperCase() + p.slice(1) : ''}</option>)}
                    </select>
                    {saving === u.id
                      ? <span className="plan-select__spinner">…</span>
                      : <svg className="plan-select__arrow" width="8" height="8" viewBox="0 0 10 6" fill="none" aria-hidden="true"><path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    }
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                {canDelete && (
                  confirmDelete === u.id ? (
                    <>
                      <button className="biz-btn-delete is-confirm" onClick={() => handleDelete(u.id)} style={{ fontSize: 11, padding: '5px 10px', whiteSpace: 'nowrap' }}>Confirm?</button>
                      <button className="biz-btn-cancel" onClick={() => setConfirmDelete(null)}>×</button>
                    </>
                  ) : (
                    <button className="biz-btn-delete" onClick={() => setConfirmDelete(u.id)} style={{ fontSize: 11, padding: '5px 10px', whiteSpace: 'nowrap' }}>Delete</button>
                  )
                )}
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div style={{ padding: '48px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>
            No Users Found
          </div>
        )}
      </div>

      {pageCount > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 28 }}>
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '6px 14px', border: '1px solid var(--hairline)', background: 'none', cursor: page === 1 ? 'default' : 'pointer', color: page === 1 ? 'var(--ink-3)' : 'var(--ink)', opacity: page === 1 ? 0.4 : 1 }}
          >Previous</button>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>
            {page} / {pageCount}, {filtered.length} users
          </span>
          <button
            onClick={() => setPage(p => Math.min(pageCount, p + 1))}
            disabled={page === pageCount}
            style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '6px 14px', border: '1px solid var(--hairline)', background: 'none', cursor: page === pageCount ? 'default' : 'pointer', color: page === pageCount ? 'var(--ink-3)' : 'var(--ink)', opacity: page === pageCount ? 0.4 : 1 }}
          >Next</button>
        </div>
      )}
    </div>
  )
}
