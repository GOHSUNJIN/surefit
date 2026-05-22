import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function BlogPostPage() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  usePageTitle(post?.title || 'Blog')

  useEffect(() => {
    supabase
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) setNotFound(true)
        else setPost(data)
        setLoading(false)
      })
  }, [slug])

  if (loading) {
    return (
      <div className="info-page">
        <div style={{ color: 'var(--ink-3)', fontSize: 13, padding: '60px 0' }}>Loading…</div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="info-page">
        <div className="info-page__head">
          <div className="info-page__breadcrumb">
            <Link to="/blog" className="catalog-page__back">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
              Blog
            </Link>
          </div>
          <h1 className="info-page__title">Post not<br /><em>found.</em></h1>
        </div>
        <div className="info-page__cta">
          <Link to="/blog" className="btn btn--ghost">← Back to blog</Link>
        </div>
      </div>
    )
  }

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
          <Link to="/blog" className="catalog-page__back">Blog</Link>
          <span className="catalog-page__sep">/</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>{post.title}</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>BLOG</span></div>
        <h1 className="info-page__title" style={{ maxWidth: 640 }}>{post.title}</h1>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.06em', color: 'var(--ink-3)', marginTop: 12 }}>
          {new Date(post.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {post.cover_image_url && (
        <div style={{ margin: '0 0 40px', borderRadius: 6, overflow: 'hidden', maxHeight: 420 }}>
          <img src={post.cover_image_url} alt={post.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
      )}

      <div className="info-page__body">
        <div className="info-page__section">
          {post.excerpt && (
            <p style={{ fontStyle: 'italic', fontSize: 17, color: 'var(--ink-2)', lineHeight: 1.7, marginBottom: 28, borderLeft: '2px solid var(--accent)', paddingLeft: 16 }}>
              {post.excerpt}
            </p>
          )}
          <div style={{ fontSize: 15, lineHeight: 1.85, color: 'var(--ink-2)' }}>
            {(post.content || '').split('\n').map((para, i) =>
              para.trim() ? <p key={i} style={{ marginBottom: 18 }}>{para}</p> : <br key={i} />
            )}
          </div>
        </div>
      </div>

      <div className="info-page__cta">
        <Link to="/blog" className="btn btn--ghost">← Back to blog</Link>
      </div>
    </div>
  )
}
