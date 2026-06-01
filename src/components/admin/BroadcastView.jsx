import { useState, useRef, useEffect } from 'react'
import { supabase, logActivity } from '../../lib/supabase.js'

const SEGMENT_LABELS = { all: 'Everyone', members: 'Members', business: 'Business', free: 'Free users' }

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function BroadcastHistory() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    supabase.from('broadcast_logs').select('*').order('created_at', { ascending: false }).limit(50)
      .then(({ data }) => { setLogs(data || []); setLoading(false) })
  }, [])

  if (loading) return (
    <div style={{ padding: '40px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>Loading…</div>
  )
  if (!logs.length) return (
    <div style={{ padding: '60px 0', textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.08em' }}>No broadcasts sent yet</div>
  )

  return (
    <div>
      {logs.map(log => (
        <div key={log.id} style={{ borderBottom: '1px solid var(--hairline)', padding: '16px 0' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 4 }}>
            <span style={{ fontWeight: 500, fontSize: 14, color: 'var(--ink)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.subject}</span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', flexShrink: 0 }}>{timeAgo(log.created_at)}</span>
          </div>
          <div style={{ display: 'flex', gap: 12, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginBottom: 6 }}>
            <span>{SEGMENT_LABELS[log.segment] || log.segment}</span>
            <span>·</span>
            <span>{log.recipient_count} sent</span>
            <span>·</span>
            <span>{new Date(log.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
          <button
            onClick={() => setExpanded(expanded === log.id ? null : log.id)}
            style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, letterSpacing: '0.06em' }}
          >
            {expanded === log.id ? '▲ Hide message' : '▼ Show message'}
          </button>
          {expanded === log.id && (
            <div style={{ marginTop: 10, padding: '12px 16px', background: 'var(--surface-2)', fontSize: 13, color: 'var(--ink-2)', whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
              {log.body}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default function BroadcastView({ onLog }) {
  const [tab, setTab] = useState('compose')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [segment, setSegment] = useState('all')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [confirmed, setConfirmed] = useState(false)
  const [touched, setTouched] = useState({ subject: false, body: false })
  const [imageUrl, setImageUrl] = useState('')
  const [imageUploading, setImageUploading] = useState(false)
  const fileRef = useRef(null)

  const handleImageSelect = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImageUploading(true)
    setError(null)
    const ext = file.name.split('.').pop()
    const path = `broadcast/${Date.now()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, { upsert: true })
    if (uploadError) { setError('Image upload failed: ' + uploadError.message); setImageUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
    setImageUrl(publicUrl)
    setImageUploading(false)
  }

  const handleSend = async () => {
    setTouched({ subject: true, body: true })
    if (!subject.trim() || !body.trim()) return
    if (!confirmed) { setConfirmed(true); return }
    setSending(true)
    setError(null)
    setResult(null)
    setConfirmed(false)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/admin-broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ subject, body, segment, imageUrl }),
      })
      const json = await res.json()
      if (!res.ok || json.error) { setError(json.error || 'Failed to send'); return }
      setResult(json)
      logActivity('admin.broadcast.sent', 'broadcast', null, subject, { segment, sent: json.sent, total: json.total })
      onLog?.('Broadcast sent', `"${subject}" → ${SEGMENTS.find(s => s.value === segment)?.label}, ${json.sent} sent`)
      setSubject('')
      setBody('')
      setImageUrl('')
    } catch (e) {
      setError(e.message)
    } finally {
      setSending(false)
    }
  }

  const SEGMENTS = [
    { value: 'all',      label: 'Everyone' },
    { value: 'members',  label: 'Members only' },
    { value: 'business', label: 'Business accounts' },
    { value: 'free',     label: 'Free users' },
  ]

  return (
    <div style={{ maxWidth: 620 }}>
      <div style={{ display: 'flex', gap: 0, marginBottom: 28, borderBottom: '1px solid var(--hairline)' }}>
        {[['compose', 'Compose'], ['history', 'History']].map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} style={{
            fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase',
            padding: '8px 18px', background: 'none', border: 'none', cursor: 'pointer',
            color: tab === v ? 'var(--ink)' : 'var(--ink-3)',
            borderBottom: tab === v ? '2px solid var(--ink)' : '2px solid transparent',
            marginBottom: -1,
          }}>{l}</button>
        ))}
      </div>

      {tab === 'history' ? <BroadcastHistory /> : <>

      {result && (
        <div style={{ marginBottom: 24, padding: '14px 18px', background: '#f0faf4', border: '1px solid #a8d8b9', fontFamily: 'var(--mono)', fontSize: 12, color: '#2a7a4b' }}>
          Sent to {result.sent} of {result.total} recipient{result.total !== 1 ? 's' : ''}.
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 16, padding: '10px 14px', background: '#fdf0f0', border: '1px solid #e8b4b4', fontFamily: 'var(--mono)', fontSize: 12, color: '#b83232' }}>
          {error}
        </div>
      )}

      <div className="biz-form__field" style={{ marginBottom: 16 }}>
        <label className="biz-form__label">Audience</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SEGMENTS.map(s => (
            <button key={s.value} type="button"
              onClick={() => setSegment(s.value)}
              style={{
                padding: '6px 14px', border: '1px solid', fontFamily: 'var(--mono)', fontSize: 11,
                letterSpacing: '0.06em', cursor: 'pointer', transition: 'all 120ms',
                borderColor: segment === s.value ? 'var(--ink)' : 'var(--hairline)',
                background: segment === s.value ? 'var(--ink)' : 'transparent',
                color: segment === s.value ? 'var(--surface)' : 'var(--ink-3)',
              }}
            >{s.label}</button>
          ))}
        </div>
      </div>

      {touched.subject && touched.body && !subject.trim() && !body.trim() && (
        <div style={{ marginBottom: 16, padding: '10px 14px', background: '#fdf0f0', border: '1px solid #e8b4b4', fontFamily: 'var(--mono)', fontSize: 12, color: '#b83232' }}>
          Please fill in the subject and message before sending.
        </div>
      )}

      <div className="biz-form__field" style={{ marginBottom: 16 }}>
        <label className="biz-form__label">Subject *</label>
        <input
          className="biz-form__input"
          value={subject}
          onChange={e => { setSubject(e.target.value); setConfirmed(false) }}
          onBlur={() => setTouched(t => ({ ...t, subject: true }))}
          maxLength={120}
          placeholder="Summer sale — 20% off everything"
          style={touched.subject && !subject.trim() && body.trim() ? { borderColor: '#c0392b' } : {}}
        />
        {touched.subject && !subject.trim() && body.trim() && (
          <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: '#c0392b', marginTop: 4 }}>Subject is required</div>
        )}
      </div>

      <div className="biz-form__field" style={{ marginBottom: 16 }}>
        <label className="biz-form__label">Message *</label>
        <textarea className="biz-form__input biz-form__textarea sset-textarea"
          value={body}
          onChange={e => { setBody(e.target.value); setConfirmed(false) }}
          onBlur={() => setTouched(t => ({ ...t, body: true }))}
          rows={8} maxLength={4000}
          placeholder="Write your email body here. Plain text — line breaks are preserved."
          style={touched.body && !body.trim() && subject.trim() ? { borderColor: '#c0392b' } : {}}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
          {touched.body && !body.trim() && subject.trim()
            ? <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: '#c0392b' }}>Message is required</span>
            : <span />
          }
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)' }}>{body.length}/4000</span>
        </div>
      </div>

      <div className="biz-form__field" style={{ marginBottom: 24 }}>
        <label className="biz-form__label">Image (optional)</label>
        {imageUrl ? (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <img src={imageUrl} alt="Broadcast" style={{ maxWidth: '100%', maxHeight: 200, display: 'block', border: '1px solid var(--hairline)' }} />
            <button
              onClick={() => { setImageUrl(''); if (fileRef.current) fileRef.current.value = '' }}
              style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,0.6)', color: '#fff', border: 'none', borderRadius: 2, width: 24, height: 24, cursor: 'pointer', fontSize: 14, lineHeight: '24px', textAlign: 'center', padding: 0 }}
            >×</button>
          </div>
        ) : (
          <div
            onClick={() => fileRef.current?.click()}
            style={{ border: '1px dashed var(--hairline)', padding: '20px 0', textAlign: 'center', cursor: imageUploading ? 'default' : 'pointer', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.06em', transition: 'border-color 150ms' }}
            onMouseEnter={e => !imageUploading && (e.currentTarget.style.borderColor = 'var(--ink-3)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--hairline)')}
          >
            {imageUploading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Uploading…
              </span>
            ) : 'Click to upload image'}
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" onChange={handleImageSelect} style={{ display: 'none' }} />
        <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', marginTop: 6 }}>
          Image appears above your message in the email. JPG, PNG, WebP.
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {sending ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            Sending to {SEGMENTS.find(s => s.value === segment)?.label.toLowerCase()}…
          </div>
        ) : !confirmed ? (
          <button className="btn btn--solid" onClick={handleSend} style={{ fontSize: 12, padding: '9px 22px' }}>
            Send broadcast
          </button>
        ) : (
          <>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' }}>Send to all {SEGMENTS.find(s => s.value === segment)?.label.toLowerCase()}?</span>
            <button className="btn btn--ghost" onClick={() => setConfirmed(false)} style={{ fontSize: 11, padding: '7px 14px' }}>Cancel</button>
            <button className="btn btn--solid" onClick={handleSend}
              style={{ fontSize: 11, padding: '7px 14px', background: '#c0392b', borderColor: '#c0392b' }}>
              Confirm send
            </button>
          </>
        )}
      </div>
      <div style={{ marginTop: 16, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', lineHeight: 1.8 }}>
        Only sends to users who have not opted out of marketing emails.
      </div>

      </>}
    </div>
  )
}
