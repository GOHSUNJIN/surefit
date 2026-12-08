import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

const FAQS = [
  {
    cat: 'Getting Started',
    items: [
      { q: 'What is a body twin?', a: 'A digital model of your body built from four measurements: height, chest, waist, and hip. Takes under 90 seconds to set up and generates accurate fit scores for any garment.' },
      { q: 'How do I measure myself?', a: 'Use a soft tape measure. Chest: around the fullest part. Waist: ~2 cm above your belly button. Hip: around the fullest part. Height: stand straight against a wall.' },
      { q: 'Can I have more than one body twin?', a: 'Free accounts store 1 body twin. Member accounts store up to 3. Useful for different fit preferences or family members.' },
    ],
  },
  {
    cat: 'Orders',
    items: [
      { q: 'How do I cancel an order?', a: 'Go to your Orders page, click the order, and select "Cancel Order". Once confirmed or shipped it can no longer be cancelled through the platform. Contact the seller directly.' },
      { q: 'How do I track my order?', a: 'The My Orders page shows each step as it happens: Placed, Confirmed, Shipped and Delivered. You\'ll receive email updates at each stage.' },
      { q: 'What if my item doesn\'t fit?', a: 'Returns are managed by the individual seller. Each listing shows the seller\'s return policy. Contact the seller via the order details page.' },
    ],
  },
  {
    cat: 'Account and Billing',
    items: [
      { q: 'How do I upgrade to Member?', a: 'Go to Plans from the nav and choose Member. Nothing is charged in the app yet.' },
      { q: 'How do I cancel my subscription?', a: 'Open Account Settings, go to the Plan tab and choose Cancel Subscription.' },
      { q: 'How do I delete my account?', a: 'Open Account Settings and use Delete Account at the bottom of the Profile tab. This permanently removes your body twin, saved items, and order history.' },
    ],
  },
  {
    cat: 'For Businesses',
    items: [
      { q: 'How do I list my products?', a: 'Create a Business account, then use the Brand Portal to add listings. Include garment measurements for the best fit results.' },
      { q: 'How does featuring work?', a: 'Featured slots are curated by the SureFit team. If your product is selected, you\'ll get a notification in the Business portal and an email.' },
      { q: 'Can I manage orders through SureFit?', a: 'Yes. The Business portal shows all incoming orders, lets you update status, view buyer details, and download reports.' },
    ],
  },
]

export default function HelpPage() {
  usePageTitle('Help Center')
  const [open, setOpen] = useState(null)

  return (
    <div className="help-page">
      <div className="help-page__head">
        <div className="info-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Help</span>
        </div>
        <div className="help-page__title-row">
          <div>
            <p className="page-han" lang="ko">고객센터</p>
            <h1 className="help-page__title">How Can We Help?</h1>
          </div>
          <p className="help-page__sub">
            Find answers below. Still stuck?{' '}
            <a href="mailto:hello@surefit.co">Email Us</a>.
          </p>
        </div>
      </div>

      <div className="help-grid">
        {FAQS.map(section => (
          <div key={section.cat} className="help-cat">
            <div className="help-cat__h">{section.cat}</div>
            {section.items.map((item, i) => {
              const key = `${section.cat}-${i}`
              const isOpen = open === key
              return (
                <div key={key} className={'help-faq__item' + (isOpen ? ' is-open' : '')}>
                  <button className="help-faq__q" onClick={() => setOpen(isOpen ? null : key)}>
                    <span className="help-faq__q-text">{item.q}</span>
                    <span className="help-faq__icon" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                  </button>
                  <div className="help-faq__a"><p>{item.a}</p></div>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <div className="help-page__cta">
        <a href="mailto:hello@surefit.co" className="btn btn--solid">Email Support</a>
        <Link to="/report" className="btn btn--ghost">Send Feedback</Link>
      </div>
    </div>
  )
}
