import { Link } from 'react-router-dom'

const IG = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4.5" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>
const XX = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" strokeLinecap="round" /></svg>
const TT = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M9 12a4 4 0 104 4V4a5 5 0 005 5" strokeLinecap="round" strokeLinejoin="round" /></svg>

export function Footer({ user }) {
  const cols = user ? [
    ['Shop', [['Catalog', '/catalog'], ['Saved items', '/saved'], ['Your orders', '/orders'], ['History', '/history']]],
    ['Your fit', [['Fit history', '/fit-history'], ['Sizing guide', '/sizing-guide'], ['Plans', '/plans'], ['Live demo', '/demo']]],
    ['Company', [['About SureFit', '/about'], ['The blog', '/blog'], ['Careers', '/careers'], ['Press', '/press']]],
    ['Support', [['Help center', '/help'], ['Give feedback', '/report'], ['Refund policy', '/refund-policy'], ['Privacy & data', '/privacy']]],
  ] : [
    ['Product', [['Live demo', '/demo'], ['Browse the catalog', '/catalog'], ['Plans', '/plans'], ['Sizing guide', '/sizing-guide']]],
    ['For brands', [['Sell on SureFit', '/plans'], ['Brand dashboard', '/business'], ['The blog', '/blog']]],
    ['Company', [['About SureFit', '/about'], ['Careers', '/careers'], ['Press', '/press']]],
    ['Support', [['Help center', '/help'], ['Refund policy', '/refund-policy'], ['Privacy & data', '/privacy'], ['Terms of service', '/terms']]],
  ]
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__main">
          <div className="footer__brandcol">
            <div className="footer__logo"><span className="dot" />SureFit</div>
            <p className="footer__tag">{user ? 'Fitted to your body twin. Every piece, scored before you buy.' : 'Wear it before you buy it. Fit-aware shopping for independent fashion.'}</p>
            <div className="footer__social">
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">{IG}</a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="X / Twitter">{XX}</a>
              <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" aria-label="TikTok">{TT}</a>
            </div>
          </div>
          {cols.map(([h, links]) => (
            <div key={h}>
              <div className="footer__col-title">{h}</div>
              <div className="footer__links">
                {links.map(([l, to]) => <Link key={l} to={to} className="footer__link">{l}</Link>)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="footer__barwrap">
        <div className="footer__bar">
          <span className="footer__note">© {new Date().getFullYear()} SureFit · Singapore</span>
          <nav className="footer__legal" aria-label="Legal">
            <Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/refund-policy">Returns</Link><Link to="/license">Licensing</Link>
          </nav>
          <span className="footer__note">EN · SGD</span>
        </div>
      </div>
    </footer>
  )
}
