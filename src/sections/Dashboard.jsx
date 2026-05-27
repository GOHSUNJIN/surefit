import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useProducts } from '../lib/useProducts.js'
import { fitScore } from '../lib/fitScore.js'
import { parseGuide } from '../lib/parseGuide.js'

const CM_TO_IN = 0.393701

function formatHeight(cm) {
  const totalInches = cm * CM_TO_IN
  const ft = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches % 12)
  return `${ft}'${inches}"`
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function formatDate() {
  return new Date().toLocaleDateString('en-SG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()
}

export function Dashboard({ user, plan, onUpgrade, onEditTwin, bodyTwin, bodyTwins = [], onSwitchTwin, onOpenAccount, displayName, onUpdateTwin }) {
  const [useCm, setUseCm] = useState(() => {
    try { return localStorage.getItem(`sf_unit_${user?.id}`) === 'metric' } catch { return false }
  })
  const { products, sizeGuideMap } = useProducts()
  const fitCount = useMemo(() => {
    if (!bodyTwin || !products.length) return null
    let count = 0
    for (const p of products) {
      const guide = parseGuide(p.size_guide) || parseGuide(sizeGuideMap[p.owner_id])
      if (!guide) continue
      const pSizes = p.variants?.length ? [...new Set(p.variants.flatMap(v => v.sizes || []))] : (p.sizes || [])
      const fg = Object.fromEntries(Object.entries(guide).filter(([s]) => pSizes.includes(s)))
      if (!Object.keys(fg).length) continue
      const result = fitScore(bodyTwin, fg, p.category, p.fabric_type || 'woven', bodyTwin.fit_preference || 'regular')
      if (result && result.score >= 68) count++
    }
    return count
  }, [bodyTwin, products, sizeGuideMap])

  const handlePrefChange = (pref) => {
    if (!bodyTwin || pref === bodyTwin.fit_preference) return
    onUpdateTwin?.({ fit_preference: pref })
    supabase.from('body_twins').update({ fit_preference: pref }).eq('id', bodyTwin.id).then(() => {})
  }

  const toggleUnit = (e) => {
    e.stopPropagation()
    setUseCm(v => {
      const next = !v
      try { localStorage.setItem(`sf_unit_${user?.id}`, next ? 'metric' : 'imperial') } catch {}
      return next
    })
  }

  return (
    <div className="dash">

      {/* Hero header */}
      <header className="dash__hero">
        <div className="dash__hero-meta">
          <span className="dash__date">{formatDate()}</span>
          <span className={`nav__plan-badge nav__plan-badge--${plan ?? 'free'}`}>
            {plan === 'master' ? 'Master' : plan === 'member' ? 'Member' : plan === 'admin' ? 'Admin' : 'Free'}
          </span>
        </div>
        <h1 className="dash__greeting">
          {greeting()},<br />
          <span className="dash__name">{displayName}</span><span className="dash__dot">.</span>
        </h1>
        {plan === 'free' && (
          <div className="dash__upgrade-nudge">
            <span>Unlock unlimited try-ons, 3 body twins, and paste-any-link import.</span>
            <button className="btn btn--solid" onClick={onUpgrade}>Upgrade to Member →</button>
          </div>
        )}
      </header>

      {/* Quick nav strip */}
      <nav className="dash__strip">
        {[
          { label: 'Catalog', sub: 'Browse pieces', to: '/catalog', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><rect x="3" y="3" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/><rect x="12" y="3" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/><rect x="3" y="12" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/><rect x="12" y="12" width="7" height="7" stroke="currentColor" strokeWidth="1.3"/></svg>
          )},
          { label: 'Saved', sub: 'Your wishlist', to: '/saved', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><path d="M11 18L3.5 10.5a5 5 0 017-7.1 5 5 0 017 7.1L11 18z" stroke="currentColor" strokeWidth="1.3"/></svg>
          )},
          { label: 'History', sub: 'Past try-ons', to: '/history', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="1.3"/><path d="M11 7v4l3 2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
          )},
          { label: 'Plans', sub: plan === 'free' ? 'Upgrade' : 'Your plan', to: '/plans', icon: (
            <svg width="20" height="20" viewBox="0 0 22 22" fill="none"><path d="M11 3l2.4 5.2 5.6.8-4 4 .9 5.7L11 16l-4.9 2.7.9-5.7-4-4 5.6-.8z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>
          ), highlight: plan === 'free' },
        ].map(item => (
          <Link key={item.label} to={item.to} className={'dash__strip-item' + (item.highlight ? ' is-highlight' : '')}>
            <span className="dash__strip-icon">{item.icon}</span>
            <span className="dash__strip-label">{item.label}</span>
            <span className="dash__strip-sub">{item.sub}</span>
          </Link>
        ))}
      </nav>

      {/* Main cards */}
      <div className="dash__cards">
        {/* Try-on card */}
        <div className="dash__card dash__card--dark dash__card--standby">
          <div className="dash__card-kicker">Try-on Studio</div>
          <div className="dash__card-title">Your fit.<br />Before you buy.</div>
          <div className="dash__card-body">
            <p className="dash__standby-desc">
              Drop any garment, get a real-time fit score against your body twin. We're building it now.
            </p>
            <div className="dash__standby-bar">
              <div className="dash__standby-bar__fill" />
            </div>
            <div className="dash__standby-eta">In development</div>
          </div>
          <Link to="/demo" className="dash__card-foot dash__card-foot--accent" style={{ textDecoration: 'none' }}>
            Preview the demo →
          </Link>
        </div>

        {/* Body twin card */}
        <div className="dash__card dash__card--light" onClick={onEditTwin} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && onEditTwin()}>
          <div className="dash__card-kicker">Body twin</div>
          {bodyTwin ? (
            <>
              <div className="dash__twin-header">
                <div className="dash__twin-name">{bodyTwin.name || 'My Twin'}</div>
                <button className="dash__twin-unit-toggle" onClick={toggleUnit}>
                  <span className={!useCm ? 'is-on' : ''}>in</span>
                  <span className="dash__twin-unit-sep">/</span>
                  <span className={useCm ? 'is-on' : ''}>cm</span>
                </button>
              </div>
              {bodyTwins.length > 1 && (
                <div className="dash__twin-tabs">
                  {bodyTwins.map((t, i) => (
                    <button
                      key={t.id}
                      className={'dash__twin-tab' + (t.id === bodyTwin.id ? ' is-on' : '')}
                      onClick={e => { e.stopPropagation(); if (t.id !== bodyTwin.id) onSwitchTwin?.(t) }}
                    >
                      {t.name || `Twin ${i + 1}`}
                    </button>
                  ))}
                </div>
              )}
              <div className="dash__twin-grid">
                {[
                  { label: 'Height', value: useCm ? `${Math.round(bodyTwin.height_cm)} cm` : formatHeight(bodyTwin.height_cm) },
                  { label: 'Chest',  value: useCm ? `${Math.round(bodyTwin.chest_cm)} cm`  : `${Math.round(bodyTwin.chest_cm  * CM_TO_IN)}"` },
                  { label: 'Waist',  value: useCm ? `${Math.round(bodyTwin.waist_cm)} cm`  : `${Math.round(bodyTwin.waist_cm  * CM_TO_IN)}"` },
                  { label: 'Hip',    value: useCm ? `${Math.round(bodyTwin.hip_cm)} cm`    : `${Math.round(bodyTwin.hip_cm    * CM_TO_IN)}"` },
                ].map(m => (
                  <div key={m.label} className="dash__twin-stat">
                    <div className="dash__twin-lbl">{m.label}</div>
                    <div className="dash__twin-val">{m.value}</div>
                  </div>
                ))}
              </div>
              <div className="dash__twin-pref-row">
                {['slim', 'regular', 'relaxed'].map(pref => (
                  <button
                    key={pref}
                    className={'dash__twin-pref-btn' + (bodyTwin.fit_preference === pref ? ' is-on' : '')}
                    onClick={e => { e.stopPropagation(); handlePrefChange(pref) }}
                  >
                    {pref}
                  </button>
                ))}
              </div>
              <div className="dash__card-foot dash__card-foot--accent">Edit twin →</div>
            </>
          ) : (
            <>
              <div className="dash__card-title">Your measurements.<br />Always ready.</div>
              <p className="dash__card-desc">Set up your body twin once — get accurate fit scores on every garment.</p>
              <div className="dash__card-foot dash__card-foot--accent">Set up twin →</div>
            </>
          )}
        </div>

        {/* Fit score card */}
        <div className="dash__card dash__card--accent">
          <div className="dash__card-kicker">Fit score</div>
          <div className="dash__card-title">Know before<br />you buy.</div>
          <div className="dash__card-body">
            <div className="dash__card-stat">
              {fitCount !== null ? (
                <>
                  <span className="dash__card-stat-num">{fitCount}</span>
                  <span className="dash__card-stat-lbl">pieces fit you</span>
                </>
              ) : (
                <>
                  <span className="dash__card-stat-num">92<span style={{ fontSize: '0.5em', fontWeight: 400 }}>%</span></span>
                  <span className="dash__card-stat-lbl">prediction accuracy</span>
                </>
              )}
            </div>
          </div>
          <div className="dash__card-foot dash__card-foot--muted">Powered by your body twin</div>
        </div>
      </div>

      {/* Quick links row */}
      <div className="dash__shelf">
        <div className="dash__shelf-head">
          <span className="dash__shelf-title">Recent activity</span>
          <Link to="/history" className="dash__shelf-more">View all →</Link>
        </div>
        <div className="dash__shelf-empty">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="1.2"/><path d="M16 10v6l4 2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
          <span>No try-ons yet — browse the catalog to get started.</span>
          <Link to="/catalog" className="btn btn--ghost" style={{ fontSize: 13 }}>Browse catalog →</Link>
        </div>
      </div>

    </div>
  )
}
