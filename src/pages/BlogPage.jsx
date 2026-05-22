import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'

const PER_PAGE = 6

export default function BlogPage() {
  usePageTitle('Blog')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [query, setQuery] = useState('')
  const [inputVal, setInputVal] = useState('')
  const debounceRef = useRef(null)

  useEffect(() => {
    setLoading(true)
    let q = supabase
      .from('blog_posts')
      .select('id, title, slug, excerpt, cover_image_url, author, created_at', { count: 'exact' })
      .eq('published', true)
      .order('created_at', { ascending: false })
      .range(page * PER_PAGE, (page + 1) * PER_PAGE - 1)

    if (query.trim()) {
      q = q.or(`title.ilike.%${query.trim()}%,excerpt.ilike.%${query.trim()}%`)
    }

    q.then(({ data, count }) => {
      setPosts(data || [])
      setTotal(count || 0)
      setLoading(false)
    })
  }, [query, page])

  function handleInput(val) {
    setInputVal(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setQuery(val)
      setPage(0)
    }, 300)
  }

  const totalPages = Math.ceil(total / PER_PAGE)

  return (
    <div className="info-page">
      <div className="info-page__head">
        <div className="info-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Blog</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>BLOG</span></div>
        <h1 className="info-page__title">Stories from<br /><em>SureFit.</em></h1>
        {!loading && total > 0 && (
          <p className="info-page__lede">Thoughts on fashion, fit, and technology.</p>
        )}
      </div>

      <div className="info-page__body">
        {/* Search bar */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ position: 'relative', maxWidth: 400 }}>
            <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden="true"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-3)', pointerEvents: 'none' }}>
              <circle cx="7.5" cy="7.5" r="5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M11.5 11.5L16 16" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            <input
              type="search"
              value={inputVal}
              onChange={e => handleInput(e.target.value)}
              placeholder="Search posts…"
              style={{
                width: '100%', boxSizing: 'border-box',
                padding: '9px 12px 9px 34px', fontSize: 13,
                border: '1px solid var(--hairline)', borderRadius: 4,
                background: 'var(--surface)', color: 'var(--ink)',
                fontFamily: 'inherit', outline: 'none',
              }}
            />
            {inputVal && (
              <button
                onClick={() => { setInputVal(''); setQuery(''); setPage(0) }}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 16, lineHeight: 1, padding: 2 }}
              >×</button>
            )}
          </div>
          {query.trim() && !loading && (
            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 8, fontFamily: 'var(--mono)' }}>
              {total} result{total !== 1 ? 's' : ''} for "{query}"
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ color: 'var(--ink-3)', fontSize: 13, padding: '20px 0' }}>Loading…</div>
        ) : posts.length === 0 ? (
          <div className="info-page__section">
            {query.trim() ? (
              <div className="info-page__coming-soon">
                <p>No posts found for "{query}".</p>
                <button onClick={() => { setInputVal(''); setQuery(''); setPage(0) }}
                  style={{ fontSize: 13, color: 'var(--accent)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginTop: 8 }}>
                  Clear search
                </button>
              </div>
            ) : (
              <div className="info-page__coming-soon">
                <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true" style={{ opacity: 0.2, marginBottom: 20 }}>
                  <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.2"/>
                  <path d="M24 14v10l7 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <p>We're working on our first posts.</p>
                <p>Check back soon — or follow us on Instagram for the latest updates.</p>
              </div>
            )}
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gap: 0 }}>
              {posts.map(post => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  style={{ display: 'grid', gridTemplateColumns: post.cover_image_url ? '200px 1fr' : '1fr', gap: 24, textDecoration: 'none', color: 'inherit', padding: '24px 0', borderTop: '1px solid var(--hairline)' }}
                >
                  {post.cover_image_url && (
                    <div style={{ aspectRatio: '4/3', overflow: 'hidden', borderRadius: 4 }}>
                      <img src={post.cover_image_url} alt={post.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
                    <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.06em', color: 'var(--ink-3)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                      <span>{new Date(post.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      {post.author && <span>By {post.author}</span>}
                    </div>
                    <h2 style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 'clamp(20px, 3vw, 28px)', lineHeight: 1.2, margin: 0 }}>{post.title}</h2>
                    {post.excerpt && (
                      <p style={{ fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.6, margin: 0 }}>{post.excerpt}</p>
                    )}
                    <span style={{ fontSize: 13, color: 'var(--accent)', marginTop: 4 }}>Read more →</span>
                  </div>
                </Link>
              ))}
              {/* bottom border */}
              <div style={{ borderTop: '1px solid var(--hairline)' }} />
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 32, paddingTop: 24 }}>
                <button
                  onClick={() => { setPage(p => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                  disabled={page === 0}
                  className="btn btn--ghost"
                  style={{ fontSize: 13, padding: '8px 18px', opacity: page === 0 ? 0.35 : 1 }}
                >
                  ← Previous
                </button>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', letterSpacing: '0.06em' }}>
                  {page + 1} / {totalPages}
                </div>
                <button
                  onClick={() => { setPage(p => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                  disabled={page >= totalPages - 1}
                  className="btn btn--ghost"
                  style={{ fontSize: 13, padding: '8px 18px', opacity: page >= totalPages - 1 ? 0.35 : 1 }}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {!loading && total === 0 && !query && (
        <div className="info-page__cta">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="btn btn--solid">Follow on Instagram <span className="btn__arrow">→</span></a>
          <Link to="/about" className="btn btn--ghost">About us</Link>
        </div>
      )}
    </div>
  )
}
