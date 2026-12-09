import { useState, useRef, useEffect } from 'react'
import { supabase, logActivity } from '../../lib/supabase.js'
import { Tabs, Chip, Section, Field, List, ListRow, EmptyState } from '../ui/index.jsx'

const SEGMENT_LABELS = { all: 'Everyone', members: 'Members', member: 'Members', business: 'Sellers', free: 'Free Shoppers' }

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

  if (loading) return <p className="ui-loading">Loading broadcasts…</p>
  if (!logs.length) return <EmptyState title="No Broadcasts Yet" body="Emails you send from Compose are listed here." />

  const fmt = d => new Date(d).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0')
  return (
    <List label="Sent broadcasts">
      {logs.map(log => (
        <ListRow key={log.id}
          eyebrow={`${SEGMENT_LABELS[log.segment] || log.segment}, ${log.recipient_count} sent`}
          title={log.subject}
          body={expanded === log.id ? null : log.body}
          meta={expanded === log.id ? <span className="ui-row__full">{log.body}</span> : null}
          aside={<span>{fmt(log.created_at)}</span>}
          actions={<button type="button" className="ui-link" onClick={() => setExpanded(expanded === log.id ? null : log.id)}>{expanded === log.id ? 'Hide Message' : 'Show Message'}</button>} />
      ))}
    </List>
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
      const res = await fetch('/api/admin-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ subject, body, segment, imageUrl }),
      })
      const json = await res.json()
      if (!res.ok || json.error) { setError(json.error || 'Failed to send'); return }
      setResult(json)
      logActivity('admin.broadcast.sent', 'broadcast', null, subject, { segment, sent: json.sent, total: json.total })
      onLog?.('Broadcast sent', `"${subject}" to ${SEGMENTS.find(s => s.value === segment)?.label}, ${json.sent} sent`)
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
    { value: 'members',  label: 'Members' },
    { value: 'business', label: 'Sellers' },
    { value: 'free',     label: 'Free Shoppers' },
  ]

  const segLabel = (SEGMENTS.find(x => x.value === segment)?.label || '').toLowerCase()
  const subjectMissing = touched.subject && !subject.trim() && body.trim()
  const bodyMissing = touched.body && !body.trim() && subject.trim()
  return (
    <div className="ui-narrow">
      <Tabs label="Broadcast" value={tab} onChange={setTab} items={[{ key: 'compose', label: 'Compose' }, { key: 'history', label: 'History' }]} />

      {tab === 'history' ? <BroadcastHistory /> : (
        <Section title="New Broadcast" description="Emails go only to people who have not opted out of marketing emails."
          footer={sending ? (
            <p className="ui-field__hint">Sending to {segLabel}…</p>
          ) : !confirmed ? (
            <button type="button" className="ui-btn ui-btn--primary" onClick={handleSend}>Send Broadcast</button>
          ) : (
            <>
              <span className="ui-field__hint">Send to all {segLabel}?</span>
              <button type="button" className="ui-btn ui-btn--danger" onClick={handleSend}>Confirm Send</button>
              <button type="button" className="ui-link" onClick={() => setConfirmed(false)}>Cancel</button>
            </>
          )}>
          {result && <p className="ui-note ui-note--ok">Sent to {result.sent} of {result.total} recipient{result.total !== 1 ? 's' : ''}.</p>}
          {error && <p className="ui-note ui-note--error">{error}</p>}
          {touched.subject && touched.body && !subject.trim() && !body.trim() && <p className="ui-note ui-note--error">Add a subject and a message before sending.</p>}

          <Field label="Audience">
            <div className="ui-chips" role="group" aria-label="Audience">
              {SEGMENTS.map(x => <Chip key={x.value} on={segment === x.value} onClick={() => setSegment(x.value)}>{x.label}</Chip>)}
            </div>
          </Field>
          <Field label="Subject" required hint={subjectMissing ? 'Add a subject.' : null}>
            <input value={subject} maxLength={120} placeholder="Winter edit is live"
              onChange={e => { setSubject(e.target.value); setConfirmed(false) }}
              onBlur={() => setTouched(t => ({ ...t, subject: true }))}
              aria-invalid={subjectMissing || undefined} />
          </Field>
          <Field label="Message" required hint={bodyMissing ? 'Add a message.' : 'Plain text. Line breaks are kept.'}>
            <textarea rows={8} maxLength={4000} value={body} placeholder="Write the email here."
              onChange={e => { setBody(e.target.value); setConfirmed(false) }}
              onBlur={() => setTouched(t => ({ ...t, body: true }))}
              aria-invalid={bodyMissing || undefined} />
            <span className="ui-field__count">{body.length} / 4000</span>
          </Field>
          <Field label="Image" optional hint="Shows above the message. JPG, PNG or WebP.">
            {imageUrl ? (
              <div className="ui-upload__preview">
                <img src={imageUrl} alt="Broadcast" />
                <button type="button" className="ui-link" onClick={() => { setImageUrl(''); if (fileRef.current) fileRef.current.value = '' }}>Remove Image</button>
              </div>
            ) : (
              <button type="button" className="ui-upload" onClick={() => fileRef.current?.click()} disabled={imageUploading}>
                {imageUploading ? 'Uploading…' : 'Upload Image'}
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImageSelect} style={{ display: 'none' }} />
          </Field>
        </Section>
      )}
    </div>
  )
}
