import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'

export default function BroadcastView() {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [segment, setSegment] = useState('all')
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [confirmed, setConfirmed] = useState(false)
  const [touched, setTouched] = useState({ subject: false, body: false })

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
        body: JSON.stringify({ subject, body, segment }),
      })
      const json = await res.json()
      if (!res.ok || json.error) { setError(json.error || 'Failed to send'); return }
      setResult(json)
      setSubject('')
      setBody('')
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

      <div className="biz-form__field" style={{ marginBottom: 20 }}>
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

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {sending ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-3)' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite' }}>
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            Sending to {SEGMENTS.find(s => s.value === segment)?.label.toLowerCase()}…
          </div>
        ) : !confirmed ? (
          <button className="btn btn--solid"
            onClick={handleSend}
            style={{ fontSize: 12, padding: '9px 22px' }}>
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
    </div>
  )
}
