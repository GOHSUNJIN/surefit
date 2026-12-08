import { useState, useEffect, useRef } from 'react'
import { supabase, logActivity } from '../../lib/supabase.js'

const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const Spinner = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"
    style={{ animation: 'spin 0.8s linear infinite', verticalAlign: 'middle' }}>
    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5"/>
    <path d="M7 1.5A5.5 5.5 0 0112.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
)

const Field = ({ label, hint, children }) => (
  <div style={{ marginBottom: 20 }}>
    <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--mono)', letterSpacing: '0.08em', color: 'var(--ink-3)', marginBottom: 6, textTransform: 'uppercase' }}>{label}</label>
    {children}
    {hint && <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 4 }}>{hint}</div>}
  </div>
)

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  border: '1px solid var(--hairline)', borderRadius: 4,
  padding: '9px 12px', fontSize: 13, fontFamily: 'inherit',
  background: 'var(--surface)', color: 'var(--ink)',
  outline: 'none',
}

const toolbarBtnStyle = {
  padding: '4px 9px', fontSize: 12, fontFamily: 'var(--mono)',
  background: 'var(--surface)', border: '1px solid var(--hairline)',
  borderRadius: 4, cursor: 'pointer', color: 'var(--ink-2)',
  display: 'inline-flex', alignItems: 'center', gap: 4,
  lineHeight: 1,
}

async function getToken() {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token
}

/* ── Markdown renderer (mirrors BlogPostPage) ── */
function parseBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part
  )
}

function ContentPreview({ content, excerpt, coverUrl }) {
  const lines = (content || '').split('\n')
  return (
    <div style={{ border: '1px solid var(--hairline)', borderRadius: 4, padding: 24, minHeight: 460, background: 'var(--surface)' }}>
      {coverUrl && (
        <div style={{ margin: '0 0 24px', borderRadius: 4, overflow: 'hidden', maxHeight: 260 }}>
          <img src={coverUrl} alt="Cover" style={{ width: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
      )}
      {excerpt && (
        <p style={{ fontStyle: 'italic', fontSize: 15, color: 'var(--ink-2)', lineHeight: 1.7, marginBottom: 20, borderLeft: '2px solid var(--accent)', paddingLeft: 14 }}>
          {excerpt}
        </p>
      )}
      <div style={{ fontSize: 14, color: 'var(--ink-2)' }}>
        {lines.map((line, i) => {
          if (line.startsWith('### ')) return <h3 key={i} style={{ fontFamily: 'var(--display)', fontWeight: 400, fontSize: 16, margin: '24px 0 8px', color: 'var(--ink)' }}>{parseBold(line.slice(4))}</h3>
          if (line.startsWith('## '))  return <h2 key={i} style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 20, margin: '32px 0 10px', color: 'var(--ink)' }}>{parseBold(line.slice(3))}</h2>
          if (line.startsWith('# '))   return <h1 key={i} style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 26, margin: '40px 0 14px', color: 'var(--ink)' }}>{parseBold(line.slice(2))}</h1>
          if (line.trim() === '---')   return <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--hairline)', margin: '28px 0' }} />
          const img = line.match(/^!\[(.*?)\]\((.*?)\)$/)
          if (img) return (
            <div key={i} style={{ margin: '20px 0' }}>
              <img src={img[2]} alt={img[1]} style={{ width: '100%', borderRadius: 4, display: 'block' }} loading="lazy" />
              {img[1] && img[1] !== 'image' && <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 4, fontStyle: 'italic', textAlign: 'center' }}>{img[1]}</div>}
            </div>
          )
          if (line.trim() === '') return <div key={i} style={{ height: 8 }} />
          return <p key={i} style={{ marginBottom: 0, lineHeight: 1.8 }}>{parseBold(line)}</p>
        })}
      </div>
    </div>
  )
}

export default function BlogView() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('list')
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 15
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [previewMode, setPreviewMode] = useState(false)
  const [adminName, setAdminName] = useState('')

  const [form, setForm] = useState({ title: '', slug: '', excerpt: '', content: '', cover_image_url: '', author: '', published: false })
  const [slugLocked, setSlugLocked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [coverUploading, setCoverUploading] = useState(false)
  const [inlineUploading, setInlineUploading] = useState(false)
  const coverRef = useRef(null)
  const inlineImageRef = useRef(null)
  const contentRef = useRef(null)

  useEffect(() => {
    fetchPosts()
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return
      const { data } = await supabase.from('profiles').select('display_name').eq('user_id', session.user.id).single()
      setAdminName(data?.display_name || session.user.email?.split('@')[0] || '')
    })
  }, [])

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
    setForm({ title: '', slug: '', excerpt: '', content: '', cover_image_url: '', author: adminName, published: false })
    setSlugLocked(false)
    setSaveError('')
    setPreviewMode(false)
    setView('form')
  }

  function openEdit(post) {
    setEditing(post)
    setForm({ title: post.title, slug: post.slug, excerpt: post.excerpt || '', content: post.content || '', cover_image_url: post.cover_image_url || '', author: post.author || '', published: post.published })
    setSlugLocked(true)
    setSaveError('')
    setPreviewMode(false)
    setView('form')
  }

  function handleTitleChange(e) {
    const title = e.target.value
    setForm(f => ({ ...f, title, ...(!slugLocked ? { slug: slugify(title) } : {}) }))
  }

  /* ── Toolbar helpers ── */
  function insertHeading(level) {
    const el = contentRef.current
    if (!el) return
    const prefix = '#'.repeat(level) + ' '
    const { selectionStart: s, value } = el
    const lineStart = value.lastIndexOf('\n', s - 1) + 1
    const lineEnd = value.indexOf('\n', s)
    const lineEndPos = lineEnd === -1 ? value.length : lineEnd
    const lineContent = value.slice(lineStart, lineEndPos).replace(/^#{1,3}\s*/, '')
    const newVal = value.slice(0, lineStart) + prefix + lineContent + value.slice(lineEndPos)
    setForm(f => ({ ...f, content: newVal }))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(lineStart + prefix.length, lineStart + prefix.length + lineContent.length)
    })
  }

  function insertBold() {
    const el = contentRef.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e, value } = el
    const selected = value.slice(s, e) || 'bold text'
    const newVal = value.slice(0, s) + `**${selected}**` + value.slice(e)
    setForm(f => ({ ...f, content: newVal }))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + 2, s + 2 + selected.length)
    })
  }

  function insertDivider() {
    const el = contentRef.current
    if (!el) return
    const { selectionStart: s, value } = el
    const insertion = '\n---\n'
    const newVal = value.slice(0, s) + insertion + value.slice(s)
    setForm(f => ({ ...f, content: newVal }))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + insertion.length, s + insertion.length)
    })
  }

  /* ── Cover upload ── */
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

  /* ── Inline image upload ── */
  async function handleInlineImageUpload(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setInlineUploading(true)
    const ext = file.name.split('.').pop()
    const path = `blog/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: true })
    if (!error) {
      const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(path)
      const el = contentRef.current
      const pos = el ? el.selectionStart : (form.content || '').length
      const md = `\n![image](${publicUrl})\n`
      setForm(f => ({ ...f, content: f.content.slice(0, pos) + md + f.content.slice(pos) }))
    }
    setInlineUploading(false)
    if (inlineImageRef.current) inlineImageRef.current.value = ''
  }

  async function handleSave() {
    if (!form.title.trim() || !form.slug.trim()) { setSaveError('Title and slug are required.'); return }
    setSaving(true)
    setSaveError('')
    const token = await getToken()
    const method = editing ? 'PATCH' : 'POST'
    const body = editing ? { id: editing.id, ...form } : form
    const res = await fetch('/api/blog', { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
    const json = await res.json()
    if (!res.ok) { setSaveError(json.error || 'Save failed.'); setSaving(false); return }
    const postId = json.post?.id || editing?.id
    logActivity(
      editing ? 'admin.blog_post.updated' : 'admin.blog_post.created',
      'blog_post', postId, form.title,
      { slug: form.slug, published: form.published }
    )
    await fetchPosts()
    setSaving(false)
    setView('list')
  }

  async function handleDelete(id) {
    const post = posts.find(p => p.id === id)
    const token = await getToken()
    await fetch('/api/blog', { method: 'DELETE', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ id }) })
    logActivity('admin.blog_post.deleted', 'blog_post', id, post?.title)
    setConfirmDelete(null)
    fetchPosts()
  }

  /* ── Form ── */
  if (view === 'form') {
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 32, paddingBottom: 20, borderBottom: '1px solid var(--hairline)' }}>
          <button className="btn btn--ghost" style={{ padding: '6px 14px', fontSize: 13 }} onClick={() => setView('list')}>Back</button>
          <span style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 20 }}>{editing ? 'Edit Post' : 'New post'}</span>
          {/* Edit / Preview tabs */}
          <div style={{ marginLeft: 'auto', display: 'flex', border: '1px solid var(--hairline)', borderRadius: 4, overflow: 'hidden' }}>
            <button
              onClick={() => setPreviewMode(false)}
              style={{ padding: '5px 14px', fontSize: 12, fontFamily: 'var(--mono)', border: 'none', cursor: 'pointer',
                background: !previewMode ? 'var(--ink)' : 'transparent',
                color: !previewMode ? 'var(--surface)' : 'var(--ink-3)' }}>
              Edit
            </button>
            <button
              onClick={() => setPreviewMode(true)}
              style={{ padding: '5px 14px', fontSize: 12, fontFamily: 'var(--mono)', border: 'none', cursor: 'pointer',
                background: previewMode ? 'var(--ink)' : 'transparent',
                color: previewMode ? 'var(--surface)' : 'var(--ink-3)' }}>
              Preview
            </button>
          </div>
        </div>

        <div className="blog-form__layout" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 32, alignItems: 'start' }}>
          {/* ── Main ── */}
          <div>
            <Field label="Title">
              <input style={{ ...inputStyle, fontSize: 15, fontWeight: 500 }} type="text" value={form.title} onChange={handleTitleChange} placeholder="Post title" />
            </Field>

            {previewMode ? (
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--mono)', letterSpacing: '0.08em', color: 'var(--ink-3)', marginBottom: 6, textTransform: 'uppercase' }}>Preview</label>
                <ContentPreview content={form.content} excerpt={form.excerpt} coverUrl={form.cover_image_url} />
              </div>
            ) : (
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 11, fontFamily: 'var(--mono)', letterSpacing: '0.08em', color: 'var(--ink-3)', marginBottom: 6, textTransform: 'uppercase' }}>Content</label>

                {/* Toolbar */}
                <div style={{ display: 'flex', gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
                  {[1, 2, 3].map(level => (
                    <button key={level} type="button" style={toolbarBtnStyle} onClick={() => insertHeading(level)} title={`Heading ${level}`}>
                      H{level}
                    </button>
                  ))}
                  <div style={{ width: 1, background: 'var(--hairline)', margin: '0 4px' }} />
                  <button type="button" style={{ ...toolbarBtnStyle, fontWeight: 700 }} onClick={insertBold} title="Bold">B</button>
                  <div style={{ width: 1, background: 'var(--hairline)', margin: '0 4px' }} />
                  <button type="button" style={toolbarBtnStyle} onClick={insertDivider} title="Divider">Rule</button>
                  <button
                    type="button"
                    style={{ ...toolbarBtnStyle, color: inlineUploading ? 'var(--ink-3)' : 'var(--ink-2)' }}
                    onClick={() => inlineImageRef.current?.click()}
                    disabled={inlineUploading}
                    title="Insert image"
                  >
                    {inlineUploading ? <><Spinner /> Uploading…</> : '+ image'}
                  </button>
                  <input ref={inlineImageRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleInlineImageUpload} />
                </div>

                <textarea
                  ref={contentRef}
                  style={{ ...inputStyle, resize: 'none', lineHeight: 1.7, minHeight: 460, fontFamily: 'var(--mono)', fontSize: 13 }}
                  value={form.content}
                  onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  placeholder={'# Heading 1\n## Heading 2\n\nWrite your post here…\n\nUse the toolbar above to add headers, bold text, and images.'}
                />
                <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 4 }}>
                  Supports: <code style={{ background: 'var(--hairline)', padding: '0 4px', borderRadius: 2 }}># H1</code>{' '}
                  <code style={{ background: 'var(--hairline)', padding: '0 4px', borderRadius: 2 }}>## H2</code>{' '}
                  <code style={{ background: 'var(--hairline)', padding: '0 4px', borderRadius: 2 }}>**bold**</code>{' '}
                  <code style={{ background: 'var(--hairline)', padding: '0 4px', borderRadius: 2 }}>![alt](url)</code>
                </div>
              </div>
            )}
          </div>

          {/* ── Sidebar ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div style={{ border: '1px solid var(--hairline)', borderRadius: 6, overflow: 'hidden' }}>

              {/* Publish strip */}
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--hairline)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{form.published ? 'Published' : 'Draft'}</span>
                <button
                  className={`settings-toggle${form.published ? ' is-on' : ''}`}
                  onClick={() => setForm(f => ({ ...f, published: !f.published }))}
                  aria-pressed={form.published}
                />
              </div>

              <div style={{ padding: 16 }}>
                <Field label="Slug" hint={`/blog/${form.slug || '…'}`}>
                  <input
                    style={inputStyle}
                    type="text"
                    value={form.slug}
                    onChange={e => { setSlugLocked(true); setForm(f => ({ ...f, slug: e.target.value })) }}
                    placeholder="post-url-slug"
                  />
                </Field>

                <Field label="Author">
                  <div style={{ fontSize: 13, color: 'var(--ink-2)', padding: '9px 12px', border: '1px solid var(--hairline)', borderRadius: 4, background: 'color-mix(in srgb, var(--surface) 60%, var(--hairline))', userSelect: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {form.author || '–'}
                  </div>
                </Field>

                <Field label="Excerpt">
                  <textarea
                    style={{ ...inputStyle, resize: 'none', lineHeight: 1.6 }}
                    rows={3}
                    value={form.excerpt}
                    onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))}
                    placeholder="Short summary for listings"
                  />
                </Field>

                <Field label="Cover Image" hint="Optional. Shown at the top of the post and in the listing.">
                  {form.cover_image_url ? (
                    <div style={{ position: 'relative' }}>
                      <img src={form.cover_image_url} alt="Cover" style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 4, display: 'block' }} />
                      <button onClick={() => setForm(f => ({ ...f, cover_image_url: '' }))}
                        style={{ position: 'absolute', top: 6, right: 6, background: 'var(--ink)', color: 'var(--surface)', border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                    </div>
                  ) : (
                    <div onClick={() => coverRef.current?.click()}
                      style={{ border: '1px dashed var(--hairline)', borderRadius: 4, padding: '16px', cursor: 'pointer', textAlign: 'center', color: 'var(--ink-3)', fontSize: 12 }}>
                      {coverUploading ? <><Spinner /> Uploading…</> : '+ Upload cover'}
                    </div>
                  )}
                  <input ref={coverRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleCoverUpload} />
                </Field>
              </div>

              {saveError && (
                <div style={{ margin: '0 16px 12px', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 4, padding: '8px 12px', fontSize: 12, color: '#A23A2A' }}>{saveError}</div>
              )}

              <div style={{ padding: '0 16px 16px' }}>
                <button className="btn btn--solid btn--full" onClick={handleSave} disabled={saving}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {saving ? <><Spinner /> Saving…</> : editing ? 'Save Changes' : 'Publish post'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  /* ── List ── */
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div style={{ fontSize: 13, color: 'var(--ink-3)' }}>{loading ? '–' : `${posts.length} post${posts.length !== 1 ? 's' : ''}`}</div>
        <button className="btn btn--solid" style={{ fontSize: 13, padding: '8px 18px' }} onClick={openNew}>New Post</button>
      </div>

      {loading ? (
        <div style={{ color: 'var(--ink-3)', fontSize: 13 }}><Spinner /> Loading…</div>
      ) : posts.length === 0 ? (
        <div style={{ color: 'var(--ink-3)', fontSize: 13, padding: '40px 0' }}>No posts yet. Create your first one.</div>
      ) : (
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <table style={{ width: '100%', minWidth: 580, borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--hairline)' }}>
              {['Title', 'Slug', 'Status', 'Author', 'Published', 'Last edited', ''].map(h => (
                <th key={h} style={{ textAlign: 'left', padding: '8px 12px 8px 0', fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.06em', color: 'var(--ink-3)', fontWeight: 500 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {posts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(post => (
              <tr key={post.id} style={{ borderBottom: '1px solid var(--hairline)' }}>
                <td style={{ padding: '12px 12px 12px 0', fontWeight: 500, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.title}</td>
                <td style={{ padding: '12px 12px 12px 0', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{post.slug}</td>
                <td style={{ padding: '12px 12px 12px 0' }}>
                  {post.published
                    ? <span style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--accent-text)', background: 'color-mix(in srgb, var(--accent) 12%, transparent)', padding: '2px 8px', borderRadius: 4 }}>Published</span>
                    : <span style={{ fontSize: 11, fontFamily: 'var(--mono)', color: 'var(--ink-3)', background: 'var(--hairline)', padding: '2px 8px', borderRadius: 4 }}>Draft</span>
                  }
                </td>
                <td style={{ padding: '12px 12px 12px 0', color: 'var(--ink-3)', fontFamily: 'var(--mono)', fontSize: 11, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {post.author || '–'}
                </td>
                <td style={{ padding: '12px 12px 12px 0', color: 'var(--ink-3)', whiteSpace: 'nowrap', fontFamily: 'var(--mono)', fontSize: 11 }}>
                  {new Date(post.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })}
                </td>
                <td style={{ padding: '12px 12px 12px 0', color: 'var(--ink-3)', whiteSpace: 'nowrap', fontFamily: 'var(--mono)', fontSize: 11 }}>
                  {post.updated_at && post.updated_at !== post.created_at
                    ? new Date(post.updated_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' })
                    : '–'}
                </td>
                <td style={{ padding: '12px 0', whiteSpace: 'nowrap', textAlign: 'right' }}>
                  {post.published && (
                    <a href={`/blog/${post.slug}`}
                      style={{ fontSize: 12, color: 'var(--accent-text)', background: 'none', border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', marginRight: 6, textDecoration: 'none' }}>
                      View ↗
                    </a>
                  )}
                  <button onClick={() => openEdit(post)} style={{ fontSize: 12, color: 'var(--ink-2)', background: 'none', border: '1px solid var(--hairline)', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', marginRight: 6 }}>Edit</button>
                  {confirmDelete === post.id ? (
                    <>
                      <button onClick={() => handleDelete(post.id)} style={{ fontSize: 12, color: '#fff', background: '#A23A2A', border: 'none', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', marginRight: 4 }}>Confirm</button>
                      <button onClick={() => setConfirmDelete(null)} style={{ fontSize: 12, color: 'var(--ink-3)', background: 'none', border: '1px solid var(--hairline)', borderRadius: 4, padding: '4px 10px', cursor: 'pointer' }}>Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmDelete(post.id)} style={{ fontSize: 12, color: '#A23A2A', background: 'none', border: '1px solid #fca5a5', borderRadius: 4, padding: '4px 10px', cursor: 'pointer' }}>Delete</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {Math.ceil(posts.length / PAGE_SIZE) > 1 && (
          <div className="pagination" style={{ marginTop: 20 }}>
            <button className="pagination__btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
            <span className="pagination__info">{page} / {Math.ceil(posts.length / PAGE_SIZE)}</span>
            <button className="pagination__btn" onClick={() => setPage(p => Math.min(Math.ceil(posts.length / PAGE_SIZE), p + 1))} disabled={page === Math.ceil(posts.length / PAGE_SIZE)}>Next</button>
          </div>
        )}
        </div>
      )}
    </div>
  )
}
