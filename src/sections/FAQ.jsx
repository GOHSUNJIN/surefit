import { useState } from 'react'

export function FAQ() {
  const items = [
    { q: 'Do my photos leave my device?', a: "No. Your body twin is built locally and stored encrypted under your account. We never share photos with brands, and you can wipe your twin at any time from settings." },
    { q: 'How accurate is the fit score?', a: "Across our 50,000-garment dataset, SureFit predicts the size you'll keep with 92% accuracy. We benchmark against actual return data from partner labels and recalibrate weekly." },
    { q: 'Which retailers are supported?', a: "120+ partner labels render natively, and any product page with structured size data can be imported via paste-link. Members get a Chrome extension that detects supported pages automatically." },
    { q: 'What about non-binary and plus sizes?', a: "Body twins are built from your measurements, not assumptions. We support sizes XS–6X across every category, and the fit map adapts garment ease accordingly." },
    { q: 'Can I cancel anytime?', a: "Yes — Member is monthly, no contract. Business plans are quarterly with a 30-day exit clause." },
  ]
  const [open, setOpen] = useState(0)
  return (
    <section className="faq" id="faq">
      <div className="section__head">
        <div className="section__kicker">
          <span>FAQ</span>
        </div>
        <h2 className="section__title">
          <span>Asked &amp;</span>
          <span className="section__title-italic">answered.</span>
        </h2>
      </div>
      <div className="faq__list">
        {items.map((it, i) => (
          <div className={'faq__item' + (open === i ? ' is-open' : '')} key={i}>
            <button className="faq__q" onClick={() => setOpen(open === i ? -1 : i)}>
              <span className="faq__q-num">Q.{String(i + 1).padStart(2, '0')}</span>
              <span className="faq__q-text">{it.q}</span>
              <span className="faq__q-icon" aria-hidden="true">{open === i ? '−' : '+'}</span>
            </button>
            <div className="faq__a">
              <p>{it.a}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
