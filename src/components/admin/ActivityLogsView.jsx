import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../../lib/supabase.js'

// ─── Constants ───────────────────────────────────────────────────────────────

const PAGE_SIZE = 50

const ACTION_LABELS = {
  'admin.user.plan_changed':     'Changed plan',
  'admin.user.created':          'Created user',
  'admin.user.deleted':          'Deleted user',
  'admin.user.impersonated':     'Generated login link',
  'user.account.deleted':        'Deleted own account',
  'business.product.created':    'Created product',
  'business.product.updated':    'Updated product',
  'business.product.deleted':    'Deleted product',
  'business.product.published':  'Published product',
  'business.product.unpublished':'Unpublished product',
}

const PLAN_BADGE_COLORS = {
  admin:    '#7c3aed',
  master:   '#dc2626',
  business: '#1d4ed8',
  member:   '#16a34a',
  free:     '#6b7280',
}

const DATE_RANGE_OPTIONS = [
  { key: '24h',  label: 'Last 24h' },
  { key: '7d',   label: 'Last 7 days' },
  { key: '30d',  label: 'Last 30 days' },
  { key: 'all',  label: 'All time' },
]

const ACTION_TYPE_OPTIONS = [
  { key: 'all',      label: 'All' },
  { key: 'user.',    label: 'User' },
  { key: 'admin.',   label: 'Admin' },
  { key: 'business.', label: 'Business' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr) {
  if (!dateStr) return '—'
  const diff = Date.now() - new Date(dateStr).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60)                   return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60)                   return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24)                   return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30)                   return `${d}d ago`
  const mo = Math.floor(d / 30)
  if (mo < 12)                  return `${mo}mo ago`
  return `${Math.floor(mo / 12)}y ago`
}

function actionLabel(action) {
  return ACTION_LABELS[action] || action
}

function dateRangeFrom(key) {
  const now = new Date()
  if (key === '24h') return new Date(now - 24 * 60 * 60 * 1000).toISOString()
  if (key === '7d')  return new Date(now - 7  * 24 * 60 * 60 * 1000).toISOString()
  if (key === '30d') return new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString()
  return null // all time
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function PlanBadgeInline({ plan }) {
  const color = PLAN_BADGE_COLORS[plan] || PLAN_BADGE_COLORS.free
  return (
    <span
      className="admin-logs__plan-badge"
      style={{
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
        color,
        border: `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
      }}
    >
      {plan || 'free'}
    </span>
  )
}

function MetadataPreview({ metadata }) {
  if (!metadata || typeof metadata !== 'object') return null
  const entries = Object.entries(metadata).slice(0, 3)
  if (!entries.length) return null
  return (
    <span className="admin-logs__meta-preview">
      {entries.map(([k, v]) => (
        <span key={k} className="admin-logs__meta-kv">
          <span className="admin-logs__meta-key">{k}</span>
          <span className="admin-logs__meta-val">{String(v ?? '—').slice(0, 40)}</span>
        </span>
      ))}
      {Object.keys(metadata).length > 3 && (
        <span className="admin-logs__meta-more">+{Object.keys(metadata).length - 3} more</span>
      )}
    </span>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ActivityLogsView({ user, plan }) {
  const [logs, setLogs]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError]         = useState(null)
  const [hasMore, setHasMore]     = useState(false)
  const [page, setPage]           = useState(1)

  // Filters
  const [actionType, setActionType] = useState('all')
  const [search, setSearch]         = useState('')
  const [dateRange, setDateRange]   = useState('7d')
  const [sortAsc, setSortAsc]       = useState(false)

  // Fetch logs from API
  const fetchLogs = useCallback(async (pageNum, replace) => {
    if (replace) setLoading(true)
    else setLoadingMore(true)
    setError(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      const params = new URLSearchParams({
        page:  String(pageNum),
        limit: String(PAGE_SIZE),
        sort:  sortAsc ? 'asc' : 'desc',
      })
      if (actionType !== 'all') params.set('action_prefix', actionType)
      if (search.trim())        params.set('search', search.trim())
      const from = dateRangeFrom(dateRange)
      if (from)                 params.set('from', from)

      const res = await fetch(`/api/activity-logs?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()

      if (!res.ok) {
        setError(json.error || 'Failed to load activity logs.')
        setLoading(false)
        setLoadingMore(false)
        return
      }

      const newLogs = json.logs || []
      setLogs(prev => replace ? newLogs : [...prev, ...newLogs])
      setHasMore(newLogs.length === PAGE_SIZE)
    } catch (err) {
      setError(err.message || 'Network error.')
    }

    setLoading(false)
    setLoadingMore(false)
  }, [actionType, search, dateRange, sortAsc])

  // Refetch on filter/sort change
  useEffect(() => {
    setPage(1)
    fetchLogs(1, true)
  }, [fetchLogs])

  const handleLoadMore = () => {
    const next = page + 1
    setPage(next)
    fetchLogs(next, false)
  }

  // ── Chip style helper ────────────────────────────────────────────────────
  const chipStyle = (active) => ({
    fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.10em', textTransform: 'uppercase',
    padding: '4px 10px', border: '1px solid', cursor: 'pointer', transition: 'all 120ms',
    borderColor: active ? 'var(--ink)' : 'var(--hairline)',
    background:  active ? 'var(--ink)' : 'transparent',
    color:       active ? 'var(--surface)' : 'var(--ink-3)',
  })

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="admin-logs">

      {/* Toolbar */}
      <div className="admin-logs__toolbar">

        {/* Action type */}
        <div className="admin-logs__filter-row">
          <span className="admin-logs__filter-label">Type</span>
          {ACTION_TYPE_OPTIONS.map(opt => (
            <button
              key={opt.key}
              style={chipStyle(actionType === opt.key)}
              onClick={() => setActionType(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="admin-logs__toolbar-divider" />

        {/* Date range */}
        <div className="admin-logs__filter-row">
          <span className="admin-logs__filter-label">Period</span>
          {DATE_RANGE_OPTIONS.map(opt => (
            <button
              key={opt.key}
              style={chipStyle(dateRange === opt.key)}
              onClick={() => setDateRange(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="admin-logs__toolbar-divider" />

        {/* Sort toggle */}
        <button
          className="admin-logs__sort-btn"
          onClick={() => setSortAsc(v => !v)}
          title={sortAsc ? 'Oldest first' : 'Newest first'}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 4l4-3 4 3M2 8l4 3 4-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          {sortAsc ? 'Oldest first' : 'Newest first'}
        </button>

        {/* Refresh */}
        <button
          className="admin-logs__sort-btn"
          onClick={() => { setPage(1); fetchLogs(1, true) }}
          disabled={loading}
          title="Refresh logs"
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M13.5 8A5.5 5.5 0 1 1 8 2.5c1.8 0 3.4.87 4.4 2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            <polyline points="12 1 12.5 4.7 9 4.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Refresh
        </button>

        {/* Search */}
        <div className="admin-logs__search-wrap">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="admin-logs__search-icon">
            <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M10.5 10.5l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input
            className="admin-logs__search"
            type="search"
            placeholder="Search actor or target…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="admin-logs__search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="admin-logs__loading">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="admin-logs__row admin-logs__row--skeleton">
              <div className="skeleton-line" style={{ width: '12%' }} />
              <div className="skeleton-line" style={{ width: '18%' }} />
              <div className="skeleton-line" style={{ width: '14%' }} />
              <div className="skeleton-line" style={{ width: '20%' }} />
              <div className="skeleton-line" style={{ width: '28%' }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="admin-logs__error">
          <span>{error}</span>
          <button className="btn btn--ghost" style={{ fontSize: 12, marginTop: 12 }}
            onClick={() => fetchLogs(1, true)}>
            Retry
          </button>
        </div>
      ) : logs.length === 0 ? (
        <div className="admin-logs__empty">
          <div className="admin-logs__empty-icon">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect x="5" y="4" width="22" height="24" rx="2" stroke="var(--ink-3)" strokeWidth="1.4"/>
              <path d="M10 10h12M10 15h12M10 20h7" stroke="var(--ink-3)" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
          </div>
          <div className="admin-logs__empty-title">No activity logs</div>
          <div className="admin-logs__empty-sub">
            {search
              ? `No results for "${search}"`
              : 'No actions recorded for the selected filters.'}
          </div>
          {(search || actionType !== 'all' || dateRange !== 'all') && (
            <button
              className="btn btn--ghost"
              style={{ fontSize: 12, marginTop: 16 }}
              onClick={() => { setSearch(''); setActionType('all'); setDateRange('7d') }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Log count */}
          <div className="admin-logs__count">
            {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
            {hasMore ? '+' : ''}
            {actionType !== 'all' && ` · ${ACTION_TYPE_OPTIONS.find(o => o.key === actionType)?.label}`}
          </div>

          {/* Table */}
          <div className="admin-logs__table-wrap">
            <table className="admin-logs__table">
              <thead>
                <tr>
                  <th className="admin-logs__th">Time</th>
                  <th className="admin-logs__th">Actor</th>
                  <th className="admin-logs__th">Action</th>
                  <th className="admin-logs__th">Target</th>
                  <th className="admin-logs__th">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="admin-logs__row">
                    {/* Time */}
                    <td className="admin-logs__td admin-logs__td--time">
                      <span
                        className="admin-logs__time"
                        title={log.created_at}
                      >
                        {timeAgo(log.created_at)}
                      </span>
                    </td>

                    {/* Actor */}
                    <td className="admin-logs__td admin-logs__td--actor">
                      <div className="admin-logs__actor">
                        <span className="admin-logs__actor-email">
                          {log.actor_email || log.actor_id?.slice(0, 8) || '—'}
                        </span>
                        {log.actor_plan && <PlanBadgeInline plan={log.actor_plan} />}
                      </div>
                    </td>

                    {/* Action */}
                    <td className="admin-logs__td admin-logs__td--action">
                      <span className="admin-logs__action-label">
                        {actionLabel(log.action)}
                      </span>
                      <span className="admin-logs__action-key" title={log.action}>
                        {log.action}
                      </span>
                    </td>

                    {/* Target */}
                    <td className="admin-logs__td admin-logs__td--target">
                      {log.target_name || log.target_id
                        ? (
                          <span className="admin-logs__target">
                            {log.target_name && (
                              <span className="admin-logs__target-name">{log.target_name}</span>
                            )}
                            {log.target_type && (
                              <span className="admin-logs__target-type">{log.target_type}</span>
                            )}
                            {log.target_id && !log.target_name && (
                              <span className="admin-logs__target-id">
                                {log.target_id.slice(0, 8)}…
                              </span>
                            )}
                          </span>
                        )
                        : <span className="admin-logs__empty-cell">—</span>
                      }
                    </td>

                    {/* Details / metadata */}
                    <td className="admin-logs__td admin-logs__td--details">
                      <MetadataPreview metadata={log.metadata} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="admin-logs__load-more-wrap">
              <button
                className="admin-logs__load-more"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
