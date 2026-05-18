import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function BlogPage() {
  usePageTitle('Blog')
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
        <p className="info-page__lede">Thoughts on fashion, fit, and technology. Coming soon.</p>
      </div>

      <div className="info-page__body">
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
      </div>

      <div className="info-page__cta">
        <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="btn btn--solid">Follow on Instagram <span className="btn__arrow">→</span></a>
        <Link to="/about" className="btn btn--ghost">About us</Link>
      </div>
    </div>
  )
}
