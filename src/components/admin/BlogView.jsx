import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabase.js'

const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const Spinner = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"
    style={{ animation: 'spin 0.8s linear infinite', verticalAlign: 'middle' }}>
    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5"/>
    <path d="M7 1.5A5.5 5.5 0 0112.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
)

const LABEL = {
  display: 'block', fontSize: 11, fontFamily: 'var(--mono)',
  letterSpacing: '0.08em', color: 'var(--ink-3)', marginBottom: 6, textTransform: 'uppercase',
}

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
}

export default function BlogView() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('list')
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const [form, setForm] = useState({ title: '', slug: '', excerpt: '', content: '', cover_image_url: '', published: false })
  const [slugLocked, setSlugLocked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [coverUploading, setCoverUploading] = useState(false)
  const coverRef = useRef(null)

  useEffect(() => { fetchPosts() }, [])

  async function fetchPosts() {
    setLoading(true)
    const token = await getToken()
    const res = await fetch('/api/blog', { headers: { Authorization: `Bearer ${token}` } })
    const json = await res.json()
    setPosts(json.posts || [])
    setLoading(false)
  }

  function openNew() {
    setEditing(null)
    setForm({ title: '', slug: '', excerpt: '', content: '', cover_image_url: '', published: false })
    setSlugLocked(false)
    setSaveError('')
    setView('form')
  }

  function openEdit(post) {
    setEditing(post)
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt || '',
      content: post.content || '',
      cover_image_url: post.cover_image_url || '',
      published: post.published,
    })
    setSlugLocked(true)
    setSaveError('')
    setView('form')
  }

  function handleTitleChange(e) {
    const title = e.target.value
    setForm(f => ({ ...f, title, ...(!slugLocked ? { slug: slugify(title) } : {}) }))
  }

  function handleSlugChange(e) {
    setSlugLocked(true)
    setForm(f => ({ ...f, slug: e.target.value }))
  }

  async function handleCoverUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setCoverUploading(true)
    const ext = file.name.split('.').pop()
    const path = `blog/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: true })
    if (!error) {
      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
      setForm(f => ({ ...f, cover_image_url: publicUrl }))
    }
    setCoverUploading(false)
    if (coverRef.current) coverRef.current.value = ''
  }

  async function handleSave() {
    if (!form.title.trim() || !form.slug.trim()) {
      setSaveError('Title and slug are required.')
      return
    }
    setSaving(true)
    setSaveError('')
    const token = await getToken()
    const method = editing ? 'PATCH' : 'POST'
    const body = editing ? { id: editing.id, ...form } : form
    const res = await fetch('/api/blog', {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (!res.ok) {
      setSaveError(json.error || 'Save failed.')
      setSaving(false)
      return
    }
    await fetchPosts()
    setSaving(false)
    setView('list')
  }

  async function handleDelete(id) {
    const token = await getToken()
    await fetch('/api/blog', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id }),
    })
    setConfirmDelete(null)
    fetchPosts()
  }

  /* ── Form view ── */
  if (view === 'form') {
    return (
      <div style={{ maxWidth: 720 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 32 }}>
          <button className="btn btn--ghost" style={{ padding: '6px 14px', fontSize: 13 }} onClick={() => setView('list')}>← Back</button>
          <h2 style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 22, margin: 0 }}>
            {editing ? 'Edit post' : 'New post'}
          </h2>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={LABEL}>Title</label>
          <input
            className="broadcast-input"
            type="text"
            value={form.title}
            onChange={handleTitleChange}
            placeholder="Post title"
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={LABEL}>Slug</label>
          <input
            className="broadcast-input"
            type="text"
            value={form.slug}
            onChange={handleSlugChange}
            placeholder="post-url-slug"
          />
          <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 4 }}>
            URL: /blog/{form.slug || '…'}
          </div>
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={LABEL}>Excerpt</label>
          <textarea
            className="broadcast-input"
            rows={3}
            value={form.excerpt}
            onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))}
            placeholder="Short summary shown in listings"
            style={{ resize: 'vertical' }}
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={LABEL}>Content</label>
          <textarea
            className="broadcast-input"
            rows={14}
            value={form.content}
            onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            placeholder="Post body — plain text or markdown"
            style={{ resize: 'vertical', fontFamily: 'var(--mono)', fontSize: 13 }}
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <label style={LABEL}>Cover image</label>
          {form.cover_image_url ? (
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img src={form.cover_image_url} alt="Cover" style={{ height: 120, width: 200, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--hairline)', display: 'block' }} />
              <button
                onClick={() => setForm(f => ({ ...f, cover_image_url: '' }))}
                style={{ position: 'absolute', top: 6, right: 6, background: 'var(--ink)', color: 'var(--surface)', border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                aria-label="Remove cover"
              >×</button>
            </div>
          ) : (
            <div
              onClick={() => coverRef.current?.click()}
              style={{ border: '1px dashed var(--hairline)', borderRadius: 6, padding: '20px 24px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ink-3)', fontSize: 13 }}
            >
              {coverUploading ? <><Spinner /> Uploading…</> : '+ Upload cover image'}
            </div>
          )}
          <input ref={coverRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleCoverUpload} />
        </div>

        <div style={{ marginBottom: 28, display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className={`settings-toggle${form.published ? ' is-on' : ''}`}
            onClick={() => setForm(f => ({ ...f, published: !f.published }))}
            aria-pressed={form.published}
          />
          <span style={{ fontSize: 13, color: 'var(--ink-2)' }}>
            {form.published ? 'Published — visible to everyone' : 'Draft — only visible to admins'}
          </span>
        </div>

        {saveError && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 6, padding: '10px 14px', fontSize: 13, color: '#b91c1c', marginBottom: 16 }}>
            {saveError}
          </div>
        )}

        <button
          className="btn btn--solid"
          style={{ minWidth: 120, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? <><Spinner /> Saving…</> : (editing ? 'Save changes' : 'Publish post')}
        </button>
      </div>
    )
  }

  /* ── List view ── */
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 13, color: 'var(--ink-3)' }}>
          {loading ? '—' : `${posts.length} post${posts.length !== 1 ? 's' : ''}`}
        </div>
        <button className="btn btn--solid" style={{ fontSize: 13, padding: '8px 18px' }} onClick={openNew}>
          + New post
        </button>
      </div>

      {loading ? (
        <div style={{ color: 'var(--ink-3)', fontSize: 13 }}><Spinner /> Loading…</div>
      ) : posts.length === 0 ? (
        <div style={{ color: 'var(--ink-3)', fontSize: 13, padding: '40px 0' }}>No posts yet. Create your first one.</div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--hairline)' }}>
              {['Title', 'Slug', 'Status', 'Date', ''].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '8px 12px 8px 0', fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.06em', color: 'var(--ink-3)', fontWeight: 500 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {posts.map(post => (
              <tr key={post.id} style={{ borderBottom: '1px solid var(--hairline)' }}>
                <td style={{ padding: '12px 12px 12px 0', fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.title}</td>
                <td style={{ padding: '12px 12px 12px 0', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.slug}</td>
                <td style={{ padding: '12px 12px 12px 0' }}>
                  {post.published
                    ? <span style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 12%, transparent)', padding: '2px 8px', borderRadius: 4 }}>Published</span>
                    : <span style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--ink-3)', background: 'var(--hairline)', padding: '2px 8px', borderRadius: 4 }}>Draft</span>
                  }
                </td>
                <td style={{ padding: '12px 12px 12px 0', color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>
                  {new Date(post.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
                <td style={{ padding: '12px 0', whiteSpace: 'nowrap', textAlign: 'right' }}>
                  <button
                    onClick={() => openEdit(post)}
                    style={{ fontSize: 12, color: 'var(--ink-2)', background: 'none', border: '1px solid var(--hairline)', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', marginRight: 6 }}
                  >Edit</button>
                  {confirmDelete === post.id ? (
                    <>
                      <button
                        onClick={() => handleDelete(post.id)}
                        style={{ fontSize: 12, color: '#fff', background: '#dc2626', border: 'none', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', marginRight: 4 }}
                      >Confirm</button>
                      <button
                        onClick={() => setConfirmDelete(null)}
                        style={{ fontSize: 12, color: 'var(--ink-3)', background: 'none', border: '1px solid var(--hairline)', borderRadius: 4, padding: '4px 10px', cursor: 'pointer' }}
                      >Cancel</button>
                    </>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(post.id)}
                      style={{ fontSize: 12, color: '#dc2626', background: 'none', border: '1px solid #fca5a5', borderRadius: 4, padding: '4px 10px', cursor: 'pointer' }}
                    >Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
