import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

const FAQS = [
  {
    cat: 'Getting started',
    items: [
      { q: 'What is a body twin?', a: 'A body twin is a digital model of your body built from four measurements: height, chest, waist, and hip. It takes under 90 seconds to set up and is used to generate accurate fit scores for any garment in the catalog.' },
      { q: 'How do I measure myself?', a: 'Use a soft tape measure. Chest: measure around the fullest part of your chest. Waist: measure around your natural waist (about 2 cm above your belly button). Hip: measure around the fullest part of your hips. Height: stand straight against a wall.' },
      { q: 'Can I have more than one body twin?', a: 'Free accounts can store 1 body twin. Member accounts can store up to 3, useful if you want to save measurements for different fit preferences or for family members.' },
    ],
  },
  {
    cat: 'Orders',
    items: [
      { q: 'How do I cancel an order?', a: 'You can cancel any pending order from your Orders page. Click the order, then select "Cancel order". Once an order is confirmed or shipped, it can no longer be cancelled through the platform — contact the seller directly.' },
      { q: 'How do I track my order?', a: 'Your Orders page shows the current status of all orders: Pending → Confirmed → Shipped → Delivered. You\'ll receive email updates at each stage.' },
      { q: 'What if my item doesn\'t fit?', a: 'Returns are managed by the individual seller. Each listing shows the seller\'s return policy. Contact the seller via the order details page.' },
    ],
  },
  {
    cat: 'Account & billing',
    items: [
      { q: 'How do I upgrade to Member?', a: 'Go to Plans from the navigation menu and click "Start 14-day trial". You\'ll be taken to a secure checkout. The trial is free; billing starts after 14 days.' },
      { q: 'How do I cancel my subscription?', a: 'Go to Account Settings and select "Manage subscription". You can cancel at any time; access continues until the end of your billing period.' },
      { q: 'How do I delete my account?', a: 'Go to Account Settings and scroll to the Danger Zone. Deleting your account permanently removes all your data, including your body twin, saved items, and order history.' },
    ],
  },
  {
    cat: 'For businesses',
    items: [
      { q: 'How do I list my products on SureFit?', a: 'Create a Business account, then use the Brand Portal to add listings. Include garment measurements and size guides for the best fit results.' },
      { q: 'How does SureFit get featured on the homepage?', a: 'Featured slots are curated by the SureFit team. If your product is selected, you\'ll receive a notification in your Business portal and an email.' },
      { q: 'Can I manage orders through SureFit?', a: 'Yes. The Business portal shows all incoming orders for your products. You can update order status, view buyer details, and download order reports.' },
    ],
  },
]

export default function HelpPage() {
  usePageTitle('Help Center')
  const [open, setOpen] = useState(null)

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
          <span>Help</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>HELP CENTER</span></div>
        <h1 className="info-page__title">How can we<br /><em>help?</em></h1>
        <p className="info-page__lede">
          Find answers to common questions. Can't find what you need?{' '}
          <a href="mailto:hello@surefit.co">Email us</a>.
        </p>
      </div>

      <div className="info-page__body">
        {FAQS.map(section => (
          <div key={section.cat} className="info-page__section">
            <h2>{section.cat}</h2>
            <div className="help-faq">
              {section.items.map((item, i) => {
                const key = `${section.cat}-${i}`
                const isOpen = open === key
                return (
                  <div key={key} className={'faq__item' + (isOpen ? ' is-open' : '')}>
                    <button className="faq__q" onClick={() => setOpen(isOpen ? null : key)}>
                      <span className="faq__q-text">{item.q}</span>
                      <span className="faq__q-icon" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                    </button>
                    <div className="faq__a"><p>{item.a}</p></div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="info-page__cta">
        <a href="mailto:hello@surefit.co" className="btn btn--solid">Email support <span className="btn__arrow">→</span></a>
        <Link to="/report" className="btn btn--ghost">Send feedback</Link>
      </div>
    </div>
  )
}
