import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle.js'

export default function RefundPolicyPage() {
  usePageTitle('Refund & Returns Policy')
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
          <span>Refund Policy</span>
        </div>
        <div className="section__kicker" style={{ marginBottom: 18 }}><span>REFUNDS &amp; RETURNS</span></div>
        <h1 className="info-page__title">Refund &amp;<br /><em>Returns.</em></h1>
        <p className="info-page__lede">Last updated: June 2026 · Governing law: Singapore</p>
      </div>

      <div className="info-page__body">

        <div className="info-page__section">
          <h2>1. Overview</h2>
          <p>
            SureFit is a marketplace platform. Orders are fulfilled by independent business sellers ("Sellers") who list products on the platform. SureFit acts as an intermediary — the Seller, not SureFit, is the party responsible for fulfilling and accepting returns of physical items.
          </p>
          <p>
            This policy sets the minimum return standards that all Sellers on SureFit must honour. Sellers may offer more generous terms at their discretion.
          </p>
        </div>

        <div className="info-page__section">
          <h2>2. Return window</h2>
          <p>
            You may request a return within <strong>14 calendar days</strong> of the delivery date shown in your order. Requests made after this window will not be accepted unless the item is defective or was incorrectly described (see Section 6).
          </p>
          <p>
            To initiate a return, go to <Link to="/orders" className="pp-brand-link">Orders</Link>, find the delivered order, and tap <strong>Return</strong>. You may optionally provide a reason to help the Seller process your request faster.
          </p>
        </div>

        <div className="info-page__section">
          <h2>3. Eligible items</h2>
          <p>To be accepted for return, items must be:</p>
          <ul>
            <li>Unworn and unwashed</li>
            <li>In original condition with all tags attached</li>
            <li>In original or equivalent packaging</li>
            <li>Returned within the 14-day window</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>4. Non-returnable items</h2>
          <p>The following items cannot be returned for hygiene or customisation reasons:</p>
          <ul>
            <li>Innerwear, underwear, and hosiery</li>
            <li>Swimwear and beachwear</li>
            <li>Earrings and pierced jewellery</li>
            <li>Items that have been altered, tailored, or customised to order</li>
            <li>Final-sale or clearance items marked non-returnable at time of purchase</li>
            <li>Items showing signs of wear, washing, or removal of tags</li>
          </ul>
        </div>

        <div className="info-page__section">
          <h2>5. Return shipping costs</h2>
          <p>
            <strong>Change of mind returns:</strong> The buyer is responsible for return shipping costs. SureFit recommends using a tracked service, as we cannot accept liability for items lost in return transit.
          </p>
          <p>
            <strong>Defective or incorrect items:</strong> If the item is faulty, damaged on arrival, or materially different from its listing, the Seller must cover return shipping. See Section 6.
          </p>
        </div>

        <div className="info-page__section">
          <h2>6. Defective or wrong items</h2>
          <p>
            If you receive an item that is defective, damaged, or significantly different from what was listed, you are entitled to a full refund or replacement regardless of the 14-day window, in accordance with the Singapore Consumer Protection (Fair Trading) Act.
          </p>
          <p>
            Please contact us via the <Link to="/help" className="pp-brand-link">Help Center</Link> within 48 hours of delivery with photos of the issue. We will coordinate with the Seller to resolve it promptly.
          </p>
        </div>

        <div className="info-page__section">
          <h2>7. Refund timeline</h2>
          <p>
            Once the Seller receives and inspects the returned item, a refund will be issued within <strong>5–7 business days</strong> to your original payment method. Processing times may vary depending on your bank or card issuer.
          </p>
          <p>
            You will receive an email confirmation when your refund is processed. If you have not received it within 10 business days, please contact us via the Help Center.
          </p>
        </div>

        <div className="info-page__section">
          <h2>8. Order cancellations</h2>
          <p>
            You may cancel a <strong>pending</strong> order at any time before it is confirmed by the Seller. To cancel, go to <Link to="/orders" className="pp-brand-link">Orders</Link> and tap <strong>Cancel order</strong>. Once an order is confirmed or shipped, it cannot be cancelled — submit a return instead after delivery.
          </p>
          <p>
            Cancellations of pending orders are refunded in full, typically within 3–5 business days.
          </p>
        </div>

        <div className="info-page__section">
          <h2>9. Member subscription</h2>
          <p>
            The SureFit Member subscription is billed monthly and renews automatically. You may cancel at any time from your account settings — your access continues until the end of the current billing period, after which no further charges are made.
          </p>
          <p>
            Subscription fees are non-refundable for the current billing period. If you believe you were charged in error, contact us within 7 days of the charge.
          </p>
        </div>

        <div className="info-page__section">
          <h2>10. Contact</h2>
          <p>
            For any return, refund, or order issue, visit the <Link to="/help" className="pp-brand-link">Help Center</Link> or submit a report via <Link to="/report" className="pp-brand-link">Report a problem</Link>. We aim to respond within 1 business day.
          </p>
        </div>

      </div>
    </div>
  )
}
