import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function CareersPage() {
  usePageTitle('Careers')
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
          <span>Careers</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>CAREERS</span></div>
        <h1 className="info-page__title">Build the future<br /><em>of fashion fit.</em></h1>
        <p className="info-page__lede">
          We're a small team doing ambitious work. If you care about craft, fashion, and technology — we'd love to hear from you.
        </p>
      </div>

      <div className="info-page__body">
        <div className="info-page__section">
          <h2>Who we are</h2>
          <p>
            SureFit is based in Singapore and operates at the intersection of fashion retail, AI, and consumer software. We move fast, we care about quality, and we believe that the best product wins.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Open roles</h2>
          <div className="careers-empty">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true" style={{ opacity: 0.25, marginBottom: 16 }}>
              <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M14 20h12M20 14v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <p>No open roles right now.</p>
            <p>We'll post here when we're hiring. In the meantime, feel free to send a speculative application to <a href="mailto:careers@surefit.co">careers@surefit.co</a>.</p>
          </div>
        </div>

        <div className="info-page__section">
          <h2>What we value</h2>
          <ul>
            <li>Craft — we take pride in what we build.</li>
            <li>Clarity — clear thinking, clear communication.</li>
            <li>Ownership — you own your work end to end.</li>
            <li>Speed — we move fast and iterate constantly.</li>
          </ul>
        </div>
      </div>

      <div className="info-page__cta">
        <a href="mailto:careers@surefit.co" className="btn btn--solid">Send application <span className="btn__arrow">→</span></a>
        <Link to="/about" className="btn btn--ghost">About us</Link>
      </div>
    </div>
  )
}
