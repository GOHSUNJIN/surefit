import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

const OSS = [
  { name: 'React',           license: 'MIT', owner: 'Meta Platforms, Inc.' },
  { name: 'Vite',            license: 'MIT', owner: 'Evan You & Vite contributors' },
  { name: 'React Router',    license: 'MIT', owner: 'Remix Software, Inc.' },
  { name: 'Supabase JS',     license: 'MIT', owner: 'Supabase, Inc.' },
  { name: 'Stripe JS',       license: 'MIT', owner: 'Stripe, Inc.' },
]

export default function LicensePage() {
  usePageTitle('Licensing')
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
          <span>Licensing</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>LICENSING</span></div>
        <h1 className="info-page__title">What you can<br /><em>and cannot do.</em></h1>
        <p className="info-page__lede">Last updated: May 2026</p>
      </div>

      <div className="info-page__body">

        <div className="info-page__section">
          <h2>Platform licence</h2>
          <p>
            SureFit is a proprietary software platform operated by SureFit Pte. Ltd. Access to the platform is
            granted under a limited, non-exclusive, non-transferable licence tied to your account and plan.
            You may not copy, modify, distribute, reverse-engineer, or create derivative works of any part of
            the SureFit platform without prior written permission.
          </p>
        </div>

        <div className="info-page__section">
          <h2>What you can do</h2>
          <ul>
            <li>Browse the catalog, save items, and make purchases as a registered user.</li>
            <li>List and sell products on the platform under a Business plan.</li>
            <li>Share direct links to product pages on the SureFit platform.</li>
            <li>Embed the SureFit storefront link in your own marketing with attribution.</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>What you cannot do</h2>
          <ul>
            <li>Scrape, crawl, or systematically extract data from the platform.</li>
            <li>Reproduce SureFit's UI, branding, or source code in any other product.</li>
            <li>Use automated tools to place orders, manipulate stock, or exploit pricing.</li>
            <li>Resell, sublicense, or transfer your account access to another party.</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>Product content</h2>
          <p>
            Product images, descriptions, and brand assets uploaded by sellers remain the intellectual property
            of the respective brand or seller. By uploading content to SureFit, sellers grant SureFit a
            non-exclusive licence to display that content on the platform and in marketing materials.
          </p>
          <p>
            User-generated content — including reviews, ratings, and photos — is licensed by the submitting
            user to SureFit for display on the platform. We will not sell or license your content to third
            parties without your consent.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Open-source acknowledgements</h2>
          <p>
            SureFit is built on open-source software. The following packages are used under their respective
            licences, which permit use in commercial products.
          </p>
          <table className="biz-table" style={{ marginTop: 16 }}>
            <thead>
              <tr>
                <th>Package</th>
                <th>Licence</th>
                <th>Copyright holder</th>
              </tr>
            </thead>
            <tbody>
              {OSS.map(({ name, license, owner }) => (
                <tr key={name}>
                  <td style={{ fontWeight: 500 }}>{name}</td>
                  <td><span className="biz-badge">{license}</span></td>
                  <td style={{ color: 'var(--ink-2)', fontSize: 12 }}>{owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ marginTop: 16 }}>
            Full licence texts for each package are available in their respective repositories on GitHub.
            The MIT licence permits use, copying, modification, and distribution provided the original
            copyright notice is retained.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Contact</h2>
          <p>
            For licensing enquiries, partnership requests, or permission to use SureFit branding, please
            contact us at <a href="mailto:legal@surefit.co">legal@surefit.co</a>.
          </p>
        </div>

      </div>
    </div>
  )
}
