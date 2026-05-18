import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function PrivacyPage() {
  usePageTitle('Privacy & Data')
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
          <span>Privacy</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>PRIVACY &amp; DATA</span></div>
        <h1 className="info-page__title">Your data,<br /><em>your control.</em></h1>
        <p className="info-page__lede">Last updated: May 2026</p>
      </div>

      <div className="info-page__body">
        <div className="info-page__section">
          <h2>What we collect</h2>
          <p>We collect the minimum data necessary to provide the SureFit service:</p>
          <ul>
            <li><strong>Account data</strong> — your email address and display name when you sign up.</li>
            <li><strong>Body twin measurements</strong> — height, chest, waist, and hip measurements you enter voluntarily. These are stored securely and used solely to generate fit scores.</li>
            <li><strong>Order data</strong> — details of purchases you make through the platform, including your shipping address.</li>
            <li><strong>Usage data</strong> — pages visited, products viewed, and try-on interactions, used to improve recommendations.</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>How we use your data</h2>
          <ul>
            <li>To provide fit scores and virtual try-on functionality.</li>
            <li>To process and fulfill your orders.</li>
            <li>To send transactional emails (order confirmations, shipping updates).</li>
            <li>To improve our product and fix bugs.</li>
          </ul>
          <p>We do not sell your personal data to third parties. We do not use your body measurements for advertising.</p>
        </div>

        <div className="info-page__section">
          <h2>Data storage</h2>
          <p>
            Your data is stored on Supabase infrastructure hosted in secure, redundant data centres. Body twin measurements are encrypted at rest. We retain your data for as long as your account is active.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Your rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Access all data we hold about you.</li>
            <li>Correct inaccurate data.</li>
            <li>Delete your account and all associated data at any time from Account Settings.</li>
            <li>Export your data in a portable format.</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>Cookies</h2>
          <p>
            We use essential cookies required for authentication and session management. We do not use third-party tracking or advertising cookies.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Contact</h2>
          <p>
            For privacy enquiries, contact us at <a href="mailto:privacy@surefit.co">privacy@surefit.co</a>.
          </p>
        </div>
      </div>

      <div className="info-page__cta">
        <Link to="/terms" className="btn btn--ghost">Terms of Service</Link>
        <Link to="/help" className="btn btn--ghost">Help Center</Link>
      </div>
    </div>
  )
}
