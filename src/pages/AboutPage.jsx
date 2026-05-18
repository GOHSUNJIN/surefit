import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function AboutPage() {
  usePageTitle('About')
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
          <span>About</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>ABOUT</span></div>
        <h1 className="info-page__title">We built the fit<br /><em>layer for fashion.</em></h1>
        <p className="info-page__lede">
          SureFit is a Singapore-based technology company on a mission to eliminate sizing uncertainty from online fashion retail.
        </p>
      </div>

      <div className="info-page__body">
        <div className="info-page__section">
          <h2>The problem we're solving</h2>
          <p>
            Over 30% of all online fashion orders are returned — and sizing is the number one reason. Shoppers can't tell how a garment will actually fit their body. Size charts are inconsistent. Model photos are misleading. The result is billions in wasted returns, unhappy customers, and enormous environmental cost.
          </p>
        </div>

        <div className="info-page__section">
          <h2>What we do</h2>
          <p>
            SureFit lets shoppers build a precise digital body twin from four measurements taken in under 90 seconds. They can then virtually try on any garment in our catalog — and get a detailed fit score that accounts for cut, fabric, and personal preference.
          </p>
          <p>
            For brands and multi-label retailers, we provide a white-label fit widget, returns analytics, and a business portal to manage listings, track orders, and reach shoppers who are already primed to buy.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Our team</h2>
          <p>
            We're a small, focused team based in Singapore. We care deeply about craft — in software, in fashion, and in how the two interact.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Contact</h2>
          <p>
            For partnerships and business inquiries, reach us at <a href="mailto:hello@surefit.co">hello@surefit.co</a>.<br />
            For press enquiries, see our <Link to="/press">Press page</Link>.
          </p>
        </div>
      </div>

      <div className="info-page__cta">
        <Link to="/catalog" className="btn btn--solid">Browse the catalog <span className="btn__arrow">→</span></Link>
        <Link to="/plans" className="btn btn--ghost">View plans</Link>
      </div>
    </div>
  )
}
