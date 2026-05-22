import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function BlogPage() {
  usePageTitle('Blog')
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('blog_posts')
      .select('id, title, slug, excerpt, cover_image_url, author, created_at')
      .eq('published', true)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setPosts(data || [])
        setLoading(false)
      })
  }, [])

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
        {!loading && posts.length > 0 && (
          <p className="info-page__lede">Thoughts on fashion, fit, and technology.</p>
        )}
      </div>

      <div className="info-page__body">
        {loading ? (
          <div style={{ color: 'var(--ink-3)', fontSize: 13, padding: '20px 0' }}>Loading…</div>
        ) : posts.length === 0 ? (
          <div className="info-page__section">
            <div className="info-page__coming-soon">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true" style={{ opacity: 0.2, marginBottom: 20 }}>
                <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M24 14v10l7 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <p>We're working on our first posts.</p>
              <p>Check back soon — or follow us on Instagram for the latest updates.</p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 32 }}>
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
          </div>
        )}
      </div>

      {!loading && posts.length === 0 && (
        <div className="info-page__cta">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="btn btn--solid">Follow on Instagram <span className="btn__arrow">→</span></a>
          <Link to="/about" className="btn btn--ghost">About us</Link>
        </div>
      )}
    </div>
  )
}
