import { EmptyState } from '../ui/index.jsx'
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { supabase, logActivity } from '../../lib/supabase.js'

const CAT_COLOR = { bug: 'var(--accent)', feature: '#2a7a4a', other: 'var(--ink-3)' }
const CAT_LABEL = { bug: 'Bug', feature: 'Feature request', other: 'Other' }

function timeAgoReport(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

function ReportDetailModal({ report, onClose, onResolve, onReopen, resolving }) {
  const ref = useRef(null)
  const [resolverName, setResolverName] = useState(null)
  const [showCompose, setShowCompose] = useState(false)
  const [subject, setSubject] = useState(`Re: ${report.title}`)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (report.status === 'resolved' && report.resolved_by) {
      supabase.from('profiles').select('display_name').eq('user_id', report.resolved_by).single()
        .then(({ data }) => { if (data?.display_name) setResolverName(data.display_name) })
    }
  }, [report.resolved_by, report.status])

  const handleSendEmail = async () => {
    if (!message.trim()) return
    setSending(true)
    setSendResult(null)
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token
      const res = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type: 'report-reply', to: report.user_email, subject, message, reporterUserId: report.user_id }),
      })
      const json = await res.json()
      if (res.ok && json.ok) {
        setSendResult({ ok: true })
        setShowCompose(false)
        setMessage('')
      } else {
        setSendResult({ ok: false, error: json.error || 'Failed to send' })
      }
    } catch (err) {
      setSendResult({ ok: false, error: err.message || 'Network error' })
    }
    setSending(false)
  }

  const dateStr = new Date(report.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })
  const timeStr = new Date(report.created_at).toLocaleTimeString('en-SG', { hour: '2-digit', minute: '2-digit' })

  return createPortal(
    <div className="rmodal__scrim" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="rmodal" ref={ref}>
        <button className="rmodal__close" onClick={onClose} aria-label="Close">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
        </button>

        <div className="rmodal__cat" style={{ color: CAT_COLOR[report.category] }}>
          {CAT_LABEL[report.category] || report.category}
        </div>
        <h2 className="rmodal__title">{report.title}</h2>

        <hr className="rmodal__divider" />

        <p className="rmodal__desc">{report.description}</p>

        <hr className="rmodal__divider" />

        <div className="rmodal__meta">
          <div className="rmodal__meta-row">
            <span className="rmodal__meta-label">From</span>
            <span className="rmodal__meta-val">{report.user_name}</span>
          </div>
          <div className="rmodal__meta-row">
            <span className="rmodal__meta-label">Email</span>
            <a href={`mailto:${report.user_email}`} className="rmodal__meta-link">{report.user_email}</a>
          </div>
          <div className="rmodal__meta-row">
            <span className="rmodal__meta-label">Submitted</span>
            <span className="rmodal__meta-val">{dateStr}, {timeStr}</span>
          </div>
          {report.status === 'resolved' && report.resolved_at && (
            <div className="rmodal__meta-row">
              <span className="rmodal__meta-label">Resolved</span>
              <span className="rmodal__meta-val">
                {new Date(report.resolved_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}
                {resolverName && <span style={{ color: 'var(--ink-3)', marginLeft: 6 }}>· by {resolverName}</span>}
              </span>
            </div>
          )}
        </div>

        {report.status === 'open' && <hr className="rmodal__divider" />}

        {report.status === 'open' && (showCompose ? (
          <div className="rmodal__compose">
            <div className="rmodal__compose-field">
              <span className="rmodal__meta-label">To</span>
              <span className="rmodal__meta-val" style={{ color: 'var(--ink-3)' }}>{report.user_email}</span>
            </div>
            <div className="rmodal__compose-field">
              <span className="rmodal__meta-label">Subject</span>
              <input
                className="rmodal__compose-input"
                value={subject}
                onChange={e => setSubject(e.target.value)}
              />
            </div>
            <textarea
              className="rmodal__compose-body"
              placeholder="Write your message…"
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={5}
            />
            {sendResult?.error && (
              <div style={{ color: 'var(--accent-text)', fontFamily: 'var(--mono)', fontSize: 11, marginBottom: 10 }}>
                {sendResult.error}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn--solid"
                style={{ fontSize: 12, padding: '7px 20px' }}
                onClick={handleSendEmail}
                disabled={sending || !message.trim()}
              >
                {sending ? 'Sending…' : 'Send'}
              </button>
              <button
                className="btn btn--ghost"
                style={{ fontSize: 12, padding: '7px 18px' }}
                onClick={() => { setShowCompose(false); setSendResult(null) }}
                disabled={sending}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button
              className="btn btn--ghost"
              style={{ fontSize: 12, padding: '7px 18px' }}
              onClick={() => { setShowCompose(true); setSendResult(null) }}
            >
              Email Reporter
            </button>
            {sendResult?.ok && (
              <span style={{ color: '#2a7a4a', fontFamily: 'var(--mono)', fontSize: 11 }}>Email Sent</span>
            )}
          </div>
        ))}

        <div className="rmodal__actions">
          {report.status === 'open' ? (
            <button
              className="btn btn--solid"
              onClick={() => onResolve(report.id)}
              disabled={resolving === report.id}
            >
              {resolving === report.id ? 'Saving…' : 'Mark resolved'}
              
            </button>
          ) : (
            <div className="rmodal__resolved-row">
              <div className="rmodal__resolved-badge">
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Resolved
              </div>
              <button
                className="btn btn--ghost"
                style={{ fontSize: 12, padding: '7px 18px' }}
                onClick={() => onReopen(report.id)}
                disabled={resolving === report.id}
              >
                Reopen
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

export default function ReportsView({ currentUser }) {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('open')
  const [catFilter, setCatFilter] = useState('all')
  const [resolving, setResolving] = useState(null)
  const [selected, setSelected] = useState(null)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 20

  useEffect(() => {
    supabase.from('reports').select('*').order('created_at', { ascending: false })
      .then(({ data }) => { setReports(data || []); setLoading(false) })
  }, [])

  const handleResolve = async (id) => {
    setResolving(id)
    const report = reports.find(r => r.id === id)
    await supabase.from('reports')
      .update({ status: 'resolved', resolved_by: currentUser.id, resolved_at: new Date().toISOString() })
      .eq('id', id).then(() => {})
    logActivity('admin.report.resolved', 'report', id, report?.title, { category: report?.category, user_email: report?.user_email })
    setReports(prev => prev.map(r => r.id === id ? { ...r, status: 'resolved', resolved_by: currentUser.id, resolved_at: new Date().toISOString() } : r))
    setSelected(prev => prev?.id === id ? { ...prev, status: 'resolved', resolved_by: currentUser.id, resolved_at: new Date().toISOString() } : prev)
    setResolving(null)
  }

  const handleReopen = async (id) => {
    setResolving(id)
    const report = reports.find(r => r.id === id)
    await supabase.from('reports')
      .update({ status: 'open', resolved_by: null, resolved_at: null })
      .eq('id', id).then(() => {})
    logActivity('admin.report.reopened', 'report', id, report?.title, { category: report?.category })
    setReports(prev => prev.map(r => r.id === id ? { ...r, status: 'open', resolved_by: null, resolved_at: null } : r))
    setSelected(prev => prev?.id === id ? { ...prev, status: 'open', resolved_by: null, resolved_at: null } : prev)
    setResolving(null)
  }

  const openCount = reports.filter(r => r.status === 'open').length
  const resolvedCount = reports.filter(r => r.status === 'resolved').length

  const filtered = reports
    .filter(r => tab === 'open' ? r.status === 'open' : r.status === 'resolved')
    .filter(r => catFilter === 'all' || r.category === catFilter)
  const pageCount = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => { setPage(1) }, [tab, catFilter])

  return (
    <div>
      {/* Header strip */}
      <div className="rpt-header">
        <div className="rpt-header__tabs">
          <button className={'rpt-tab' + (tab === 'open' ? ' is-active' : '')} onClick={() => { setTab('open'); setCatFilter('all') }}>
            Open
            {openCount > 0 && <span className="rpt-tab__count">{openCount}</span>}
          </button>
          <button className={'rpt-tab' + (tab === 'resolved' ? ' is-active' : '')} onClick={() => { setTab('resolved'); setCatFilter('all') }}>
            Resolved
            {resolvedCount > 0 && <span className="rpt-tab__count rpt-tab__count--dim">{resolvedCount}</span>}
          </button>
        </div>
        {tab === 'open' && (
          <div className="rpt-header__cats">
            {[['all', 'All'], ['bug', 'Bugs'], ['feature', 'Features'], ['other', 'Other']].map(([val, lbl]) => (
              <button
                key={val}
                className={'rpt-cat-chip' + (catFilter === val ? ' is-active' : '')}
                onClick={() => setCatFilter(val)}
                style={catFilter === val && val !== 'all' ? { color: CAT_COLOR[val], borderColor: CAT_COLOR[val] } : {}}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>
          Loading…
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 4h16v11h-8l-4 3v-3H3z" /></svg>}
          title={tab === 'open' ? 'No Open Reports' : 'No Resolved Reports'}
          body={tab === 'open' ? 'Bug reports and feedback from users show up here.' : 'Reports you resolve are kept here.'} />
      ) : (
        <>
          <div className="rpt-list">
            {paginated.map(r => (
              <button key={r.id} className={'rpt-row' + (r.status === 'resolved' ? ' rpt-row--resolved' : '')} onClick={() => setSelected(r)}>
                <div className="rpt-row__left">
                  <span className="rpt-row__cat" style={{ color: CAT_COLOR[r.category] }}>
                    {CAT_LABEL[r.category] || r.category}
                  </span>
                  <span className="rpt-row__title">{r.title}</span>
                  <span className="rpt-row__preview">{r.description}</span>
                </div>
                <div className="rpt-row__right">
                  <span className="rpt-row__user">{r.user_name}</span>
                  <span className="rpt-row__date">{timeAgoReport(r.created_at)}</span>
                  <span className="rpt-row__dot" data-status={r.status} />
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="rpt-row__arr">
                    <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </button>
            ))}
          </div>
          {pageCount > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 28 }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '6px 14px', border: '1px solid var(--hairline)', background: 'none', cursor: page === 1 ? 'default' : 'pointer', opacity: page === 1 ? 0.4 : 1 }}>Previous</button>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>{page} / {pageCount}</span>
              <button onClick={() => setPage(p => Math.min(pageCount, p + 1))} disabled={page === pageCount}
                style={{ fontFamily: 'var(--mono)', fontSize: 11, padding: '6px 14px', border: '1px solid var(--hairline)', background: 'none', cursor: page === pageCount ? 'default' : 'pointer', opacity: page === pageCount ? 0.4 : 1 }}>Next</button>
            </div>
          )}
        </>
      )}

      {selected && (
        <ReportDetailModal
          report={selected}
          onClose={() => setSelected(null)}
          onResolve={handleResolve}
          onReopen={handleReopen}
          resolving={resolving}
        />
      )}
    </div>
  )
}
