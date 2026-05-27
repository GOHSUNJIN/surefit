import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

const SIZES = [
  { size: 'XS', chest: 'fits 80–84 cm', waist: 'fits 60–64 cm', hip: 'fits 86–90 cm' },
  { size: 'S',  chest: 'fits 84–88 cm', waist: 'fits 64–68 cm', hip: 'fits 90–94 cm' },
  { size: 'M',  chest: 'fits 88–92 cm', waist: 'fits 68–72 cm', hip: 'fits 94–98 cm' },
  { size: 'L',  chest: 'fits 92–96 cm', waist: 'fits 72–76 cm', hip: 'fits 98–102 cm' },
  { size: 'XL', chest: 'fits 96–102 cm', waist: 'fits 76–82 cm', hip: 'fits 102–108 cm' },
]

export default function SizingGuidePage() {
  usePageTitle('Sizing Guide')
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
          <span>Sizing Guide</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>SIZING GUIDE</span></div>
        <h1 className="info-page__title">Find your<br /><em>perfect fit.</em></h1>
        <p className="info-page__lede">
          All measurements are in centimetres. For the most accurate result, set up your body twin and let SureFit calculate your fit score automatically.
        </p>
      </div>

      <div className="info-page__body">
        <div className="info-page__section">
          <h2>How to measure</h2>
          <div className="sizing-guide__tips">
            <div className="sizing-guide__tip">
              <div className="sizing-guide__tip-label">CHEST</div>
              <p>Measure around the fullest part of your chest, keeping the tape parallel to the floor. Breathe normally.</p>
            </div>
            <div className="sizing-guide__tip">
              <div className="sizing-guide__tip-label">WAIST</div>
              <p>Measure around your natural waist — approximately 2–3 cm above your belly button, at the narrowest point.</p>
            </div>
            <div className="sizing-guide__tip">
              <div className="sizing-guide__tip-label">HIP</div>
              <p>Stand with feet together. Measure around the fullest part of your hips and seat.</p>
            </div>
            <div className="sizing-guide__tip">
              <div className="sizing-guide__tip-label">HEIGHT</div>
              <p>Stand barefoot against a flat wall. Mark the top of your head and measure from floor to mark.</p>
            </div>
          </div>
        </div>

        <div className="info-page__section">
          <h2>Standard size chart</h2>
          <div className="sizing-guide__table-wrap">
            <table className="sizing-guide__table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chest</th>
                  <th>Waist</th>
                  <th>Hip</th>

                </tr>
              </thead>
              <tbody>
                {SIZES.map(row => (
                  <tr key={row.size}>
                    <td><strong>{row.size}</strong></td>
                    <td>{row.chest}</td>
                    <td>{row.waist}</td>
                    <td>{row.hip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ marginTop: 16, fontSize: 13, color: 'var(--ink-3)' }}>
            These are general guidelines. Individual brands may size differently — always check the specific brand's size guide on each product listing.
          </p>
        </div>

        <div className="info-page__section">
          <h2>Between sizes?</h2>
          <p>If your measurements fall between two sizes, consider the garment type:</p>
          <ul>
            <li>For structured pieces (blazers, tailored trousers) — size up for comfort.</li>
            <li>For fitted pieces (bodycon, slim fit) — size up if any measurement exceeds the smaller size.</li>
            <li>For oversized or relaxed fits — you can go with either size.</li>
          </ul>
          <p>Your SureFit body twin takes all of this into account when calculating your fit score.</p>
        </div>
      </div>

      <div className="info-page__cta">
        <Link to="/catalog" className="btn btn--solid">Shop the catalog <span className="btn__arrow">→</span></Link>
        <Link to="/help" className="btn btn--ghost">Help Center</Link>
      </div>
    </div>
  )
}
