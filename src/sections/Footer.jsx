import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <div className="footer-bg">
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <div className="footer__brand-mark">
            <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="11" cy="11" r="3" fill="currentColor" />
            </svg>
            <span>SureFit</span>
          </div>
          <p>Fit-aware shopping for independent fashion. Try before you buy — virtually.</p>
          <div className="footer__socials">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="footer__social-link" aria-label="Instagram">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>
              </svg>
            </a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="footer__social-link" aria-label="X / Twitter">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className="footer__social-link" aria-label="TikTok">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 12a4 4 0 104 4V4a5 5 0 005 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </a>
          </div>
          <div className="footer__locale">EN · SGD · SINGAPORE</div>
        </div>

        <div className="footer__cols">
          <div>
            <div className="footer__col-h">SHOP</div>
            <Link to="/catalog">Catalog</Link>
            <Link to="/catalog?sort=featured">Featured</Link>
            <Link to="/saved">Saved Items</Link>
            <Link to="/history">Try-on History</Link>
          </div>
          <div>
            <div className="footer__col-h">PLATFORM</div>
            <Link to="/plans">Pricing &amp; Plans</Link>
            <Link to="/business">Brand Dashboard</Link>
            <Link to="/products">Manage Listings</Link>
            <Link to="/sizing-guide">Sizing Guide</Link>
          </div>
          <div>
            <div className="footer__col-h">COMPANY</div>
            <Link to="/about">About SureFit</Link>
            <Link to="/careers">Careers</Link>
            <Link to="/press">Press</Link>
            <Link to="/blog">Blog</Link>
          </div>
          <div>
            <div className="footer__col-h">SUPPORT</div>
            <Link to="/help">Help Center</Link>
            <Link to="/sizing-guide">Sizing Guide</Link>
            <Link to="/refund-policy">Refund Policy</Link>
            <Link to="/privacy">Privacy &amp; Data</Link>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/license">Licensing</Link>
          </div>
        </div>
      </div>

      <div className="footer__bottom">
        <span>© 2026 SUREFIT PTE. LTD. · SINGAPORE · UEN 202600000A</span>
        <div className="footer__bottom-links">
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/refund-policy">Returns</Link>
          <Link to="/license">Licensing</Link>
        </div>
        <span className="footer__bottom-mark">MADE WITH CARE IN SG</span>
      </div>
    </footer>
    </div>
  )
}
