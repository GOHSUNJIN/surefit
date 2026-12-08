import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'

export function Footer({ user }) {
  const cols = user ? [
    ['Shop', [['Catalog', '/catalog'], ['Saved Items', '/saved'], ['Your Orders', '/orders'], ['History', '/history']]],
    ['Your Fit', [['Fit History', '/fit-history'], ['Sizing Guide', '/sizing-guide'], ['Plans', '/plans'], ['Live Demo', '/demo']]],
    ['Help', [['Help Center', '/help'], ['Give Feedback', '/report'], ['Refund Policy', '/refund-policy'], ['Privacy and Data', '/privacy']]],
  ] : [
    ['Shop', [['Catalog', '/catalog'], ['Live Demo', '/demo'], ['Plans', '/plans'], ['Sizing Guide', '/sizing-guide']]],
    ['Help', [['Help Center', '/help'], ['Refund Policy', '/refund-policy'], ['Privacy and Data', '/privacy'], ['Terms of Service', '/terms']]],
    ['SureFit', [['About SureFit', '/about'], ['Sell on SureFit', '/plans'], ['Journal', '/blog'], ['Press', '/press']]],
  ]
  return (
    <footer className="sf-footer">
      <div className="sf-footer__inner">
        <div className="sf-footer__brand">
          <Link to="/" aria-label="SureFit home"><Logo size={26} /></Link>
          <p>Fit scores for every label, from your own measurements.</p>
        </div>
        {cols.map(([h, links]) => (
          <nav key={h} aria-label={h} className="sf-footer__col">
            <p className="sf-footer__h">{h}</p>
            {links.map(([l, to]) => <Link key={l} to={to}>{l}</Link>)}
          </nav>
        ))}
      </div>
      <div className="sf-footer__bar">
        <span>Made in Singapore, inspired by Seoul</span>
        <span>Nothing is charged in the app yet</span>
      </div>
    </footer>
  )
}
