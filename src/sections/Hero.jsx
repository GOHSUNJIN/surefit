import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import TryOn from '../components/TryOn.jsx'

// Real numbers from the catalog (no placeholder stats).
function useCatalogStats() {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    supabase.from('products').select('brand, category').neq('published', false).limit(2000)
      .then(({ data }) => {
        const rows = data || []
        setStats({
          pieces: rows.length,
          brands: [...new Set(rows.map(r => r.brand).filter(Boolean))],
          categories: new Set(rows.map(r => r.category).filter(Boolean)).size,
        })
      })
  }, [])
  return stats
}

export function Hero({ onSignUp, freeSignupsOpen = true }) {
  const stats = useCatalogStats()
  const brands = stats?.brands || []
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  return (
    <>
      <section className="lhero" id="top">
        <div className="lhero__bar">
          <span className="lhero__brand"><span className="bdot" />SureFit</span>
          <span>Virtual try-on</span><span className="d" /><span>Singapore</span>
          {brands.length > 0 && <><span className="d" /><span>{brands.length} label{brands.length === 1 ? '' : 's'}</span></>}
        </div>
        <div className="lhero__stage">
          <div>
            <div className="lhero__eyebrow">New · Real-time fit AI</div>
            <h1 className="lhero__title">Wear it<br /><em>before</em><br />you buy it.</h1>
            <p className="lhero__lede">Build a body twin from four measurements. See any garment draped on you, in seconds.</p>
            <div className="lhero__cta">
              <button className="btn-solid lhero__primary" onClick={freeSignupsOpen ? onSignUp : undefined} disabled={!freeSignupsOpen}>
                {freeSignupsOpen ? <>Try it free <span style={{ marginLeft: 5 }}>→</span></> : 'Registrations closed'}
              </button>
              <button className="lhero__link" onClick={() => scrollTo('how')}>How it works</button>
            </div>
          </div>
          <div className="lhero__index" aria-label="SureFit at a glance">
            <div className="lhero__stat"><div className="lhero__stat-num">{stats ? stats.pieces : '—'}</div><div className="lhero__stat-lbl">Pieces live</div></div>
            <div className="lhero__stat"><div className="lhero__stat-num">{stats ? stats.brands.length : '—'}</div><div className="lhero__stat-lbl">Independent labels</div></div>
            <div className="lhero__stat"><div className="lhero__stat-num">{stats ? stats.categories : '—'}</div><div className="lhero__stat-lbl">Categories</div></div>
            <div className="lhero__stat"><div className="lhero__stat-num">4</div><div className="lhero__stat-lbl">Measurements to start</div></div>
          </div>
        </div>
      </section>
      {brands.length >= 3 && (
        <>
          <div className="marqcap">Labels on SureFit</div>
          <div className="marquee" aria-hidden="true">
            <div className="marquee__track">
              {[0, 1].map(k => brands.map(b => <div key={`${k}-${b}`} className="marquee__item">{b}</div>))}
            </div>
          </div>
        </>
      )}
    </>
  )
}

export function LiveDemo({ onSignUp }) {
  return (
    <>
      <div className="shead" id="tryon"><div className="shead__kicker">Live demo</div><h2 className="shead__title">Your twin. <em>Any garment.</em></h2></div>
      <div className="ldemo"><TryOn onSignUp={onSignUp} /></div>
    </>
  )
}

export function StickyCta({ onSignUp, freeSignupsOpen = true }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const hero = document.getElementById('top')
    if (!hero || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { threshold: 0 })
    io.observe(hero)
    return () => io.disconnect()
  }, [])
  if (!freeSignupsOpen) return null
  return (
    <div className={'stickycta' + (show ? ' is-show' : '')} aria-hidden={!show}>
      <div className="stickycta__inner">
        <span className="stickycta__txt"><b>Try SureFit free</b> · no card needed</span>
        <button className="stickycta__btn" onClick={onSignUp} tabIndex={show ? 0 : -1}>Try it free →</button>
      </div>
    </div>
  )
}
