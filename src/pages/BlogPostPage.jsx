import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useMetaTags } from '../lib/useMetaTags.js'

function parseBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part
  )
}

function renderContent(text) {
  const lines = (text || '').split('\n')
  return lines.map((line, i) => {
    if (line.startsWith('### ')) {
      return <h3 key={i} style={{ fontFamily: 'var(--display)', fontWeight: 400, fontSize: 18, margin: '28px 0 10px', color: 'var(--ink)' }}>{parseBold(line.slice(4))}</h3>
    }
    if (line.startsWith('## ')) {
      return <h2 key={i} style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 22, margin: '36px 0 12px', color: 'var(--ink)' }}>{parseBold(line.slice(3))}</h2>
    }
    if (line.startsWith('# ')) {
      return <h1 key={i} style={{ fontFamily: 'var(--display)', fontWeight: 300, fontSize: 28, margin: '44px 0 16px', color: 'var(--ink)' }}>{parseBold(line.slice(2))}</h1>
    }
    if (line.trim() === '---') {
      return <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--hairline)', margin: '32px 0' }} />
    }
    const imgMatch = line.match(/^!\[(.*?)\]\((.*?)\)$/)
    if (imgMatch) {
      return (
        <div key={i} style={{ margin: '24px 0' }}>
          <img src={imgMatch[2]} alt={imgMatch[1]} style={{ width: '100%', borderRadius: 6, display: 'block' }} loading="lazy" />
          {imgMatch[1] && imgMatch[1] !== 'image' && (
            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 6, fontStyle: 'italic', textAlign: 'center' }}>{imgMatch[1]}</div>
          )}
        </div>
      )
    }
    if (line.trim() === '') {
      return <div key={i} style={{ height: 10 }} />
    }
    return <p key={i} style={{ marginBottom: 0, lineHeight: 1.85 }}>{parseBold(line)}</p>
  })
}

export default function BlogPostPage() {
  const { slug } = useParams()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const excerpt = post?.content ? post.content.replace(/[#\n*![\]()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) : ''
  useMetaTags({
    title: post?.title || 'Blog',
    description: excerpt || undefined,
    image: post?.cover_image_url || undefined,
    type: 'article',
  })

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
          <p className="page-han" lang="ko">블로그</p>
          <h1 className="info-page__title">Post Not Found</h1>
        </div>
        <div className="info-page__cta">
          <Link to="/blog" className="btn btn--ghost">Back to blog</Link>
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
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>Blog</span></div>
        <h1 className="info-page__title" style={{ maxWidth: 640 }}>{post.title}</h1>
        <div style={{ fontFamily: 'var(--mono)', fontSize: 11, letterSpacing: '0.06em', color: 'var(--ink-3)', marginTop: 12, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <span>{new Date(post.created_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          {post.author && <span>By {post.author}</span>}
          {post.updated_at && post.updated_at !== post.created_at && (
            <span style={{ opacity: 0.6 }}>Edited {new Date(post.updated_at).toLocaleDateString('en-SG', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
          )}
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
          <div style={{ fontSize: 15, color: 'var(--ink-2)' }}>
            {renderContent(post.content)}
          </div>
        </div>
      </div>

      <div className="info-page__cta">
        <Link to="/blog" className="btn btn--ghost">Back to blog</Link>
      </div>
    </div>
  )
}
