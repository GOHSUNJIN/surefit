import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function PressPage() {
  usePageTitle('Press')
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
          <span>Press</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>PRESS</span></div>
        <h1 className="info-page__title">Press &amp;<br /><em>media.</em></h1>
        <p className="info-page__lede">
          For press enquiries, interview requests, or media assets, contact us at{' '}
          <a href="mailto:press@surefit.co">press@surefit.co</a>.
        </p>
      </div>

      <div className="info-page__body">
        <div className="info-page__section">
          <h2>About SureFit</h2>
          <p>
            SureFit is Singapore's fit-aware fashion platform. We let shoppers build a digital body twin from four measurements and virtually try on garments from independent brands and retailers — before they buy. Founded in 2026, SureFit is on a mission to reduce fashion returns and make online sizing transparent.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Key facts</h2>
          <ul>
            <li>Founded: 2026, Singapore</li>
            <li>Platform: SaaS + marketplace</li>
            <li>Try-on technology: AI body twin, 4-measurement input</li>
            <li>Average fit score accuracy: 92%</li>
            <li>Return rate reduction: −38% average</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>Media assets</h2>
          <p>
            Logos, product screenshots, and brand guidelines are available on request. Email <a href="mailto:press@surefit.co">press@surefit.co</a> with your publication and deadline.
          </p>
        </div>
      </div>

      <div className="info-page__cta">
        <a href="mailto:press@surefit.co" className="btn btn--solid">Press enquiry <span className="btn__arrow">→</span></a>
        <Link to="/about" className="btn btn--ghost">About us</Link>
      </div>
    </div>
  )
}
