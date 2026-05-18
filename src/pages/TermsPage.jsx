import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function TermsPage() {
  usePageTitle('Terms of Service')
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
          <span>Terms</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>TERMS OF SERVICE</span></div>
        <h1 className="info-page__title">Terms of<br /><em>Service.</em></h1>
        <p className="info-page__lede">Last updated: May 2026 · Governing law: Singapore</p>
      </div>

      <div className="info-page__body">
        <div className="info-page__section">
          <h2>1. Acceptance</h2>
          <p>By accessing or using SureFit ("the Service"), you agree to be bound by these Terms. If you do not agree, do not use the Service.</p>
        </div>

        <div className="info-page__section">
          <h2>2. The Service</h2>
          <p>
            SureFit is a virtual try-on and fit-scoring platform that allows users to create a body twin and virtually try on garments listed by participating brands and retailers. SureFit is not a fashion brand; we are a technology platform connecting shoppers and sellers.
          </p>
        </div>

        <div className="info-page__section">
          <h2>3. Accounts</h2>
          <p>You must provide accurate information when creating an account. You are responsible for maintaining the security of your credentials. SureFit reserves the right to suspend accounts that violate these Terms.</p>
        </div>

        <div className="info-page__section">
          <h2>4. Orders and payments</h2>
          <p>Orders placed through SureFit are fulfilled by the respective business sellers. SureFit acts as an intermediary and is not the seller of record unless explicitly stated. Prices are displayed in Singapore Dollars (SGD) and include applicable GST where stated.</p>
          <p>You may cancel a pending order from your Orders page at any time before it is confirmed by the seller.</p>
        </div>

        <div className="info-page__section">
          <h2>5. Body twin data</h2>
          <p>
            Your body measurements are used solely to generate fit scores. You may delete your body twin at any time. SureFit does not share body measurement data with sellers or third parties.
          </p>
        </div>

        <div className="info-page__section">
          <h2>6. Business accounts</h2>
          <p>
            Business accounts must represent genuine brands or retailers. Listings must be accurate and comply with Singapore consumer protection laws. SureFit reserves the right to remove listings that are misleading or violate platform policies.
          </p>
        </div>

        <div className="info-page__section">
          <h2>7. Intellectual property</h2>
          <p>SureFit's platform, design, and technology are owned by SureFit Pte. Ltd. Product images and descriptions remain the property of their respective rights holders.</p>
        </div>

        <div className="info-page__section">
          <h2>8. Limitation of liability</h2>
          <p>
            SureFit is provided "as is". To the maximum extent permitted by law, SureFit Pte. Ltd. shall not be liable for indirect, incidental, or consequential damages arising from use of the platform.
          </p>
        </div>

        <div className="info-page__section">
          <h2>9. Changes to these Terms</h2>
          <p>We may update these Terms at any time. Continued use of the Service after changes constitutes acceptance of the new Terms.</p>
        </div>

        <div className="info-page__section">
          <h2>10. Contact</h2>
          <p>
            Legal enquiries: <a href="mailto:legal@surefit.co">legal@surefit.co</a><br />
            SureFit Pte. Ltd. · Singapore · UEN 202600000A
          </p>
        </div>
      </div>

      <div className="info-page__cta">
        <Link to="/privacy" className="btn btn--ghost">Privacy &amp; Data</Link>
        <Link to="/help" className="btn btn--ghost">Help Center</Link>
      </div>
    </div>
  )
}
