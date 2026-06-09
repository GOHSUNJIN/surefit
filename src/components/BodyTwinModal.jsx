import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import Mark from './Mark.jsx'
import { useFocusTrap } from '../lib/useFocusTrap.js'

import { CM_TO_IN, IN_TO_CM, cmToFeetInches, fmtHeight, fmtIn } from '../lib/units.js'

const FREE_TWIN_LIMIT = 1

function feetInchesToCm(feet, inches) {
  return Math.round((feet * 12 + inches) * IN_TO_CM)
}

function validateMeasurements(heightCm, chestCm, waistCm, hipCm, inseamCm, shoulderCm) {
  const w = []
  if (heightCm < 100 || heightCm > 250) w.push('Height looks unusual — expected 100–250 cm')
  if (chestCm  <  60 || chestCm  > 200) w.push('Chest measurement looks unusual — expected 60–200 cm')
  if (waistCm  <  40 || waistCm  > 180) w.push('Waist measurement looks unusual — expected 40–180 cm')
  if (hipCm    <  60 || hipCm    > 200) w.push('Hip measurement looks unusual — expected 60–200 cm')
  if (waistCm >= chestCm && chestCm > 0) w.push('Waist looks wider than chest — double-check your measurements')
  if (hipCm > chestCm + 65 && chestCm > 0) w.push('Hip seems very large relative to chest — double-check')
  if (chestCm > 130) w.push('Chest over 130 cm — did you mean to enter inches?')
  if (waistCm > 115) w.push('Waist over 115 cm — did you mean to enter inches?')
  if (inseamCm && (inseamCm < 30 || inseamCm > 130)) w.push('Inseam looks unusual — expected 30–130 cm (about 12–51 in)')
  if (shoulderCm && (shoulderCm < 25 || shoulderCm > 75)) w.push('Shoulder width looks unusual — expected 25–75 cm (about 10–30 in)')
  return w
}


export default function BodyTwinModal({ open, user, plan, onClose, onSaved, initialTwinId, onTwinSwitch }) {
  const isMember = plan === 'member' || plan === 'admin' || plan === 'master'

  const [twins,           setTwins]           = useState([])
  const [loading,         setLoading]         = useState(false)
  const [view,            setView]            = useState('list')
  const trapRef = useFocusTrap(open, view)
  const [editingTwin,     setEditingTwin]     = useState(null)
  const [showPaywall,     setShowPaywall]     = useState(false)
  const [deletingId,      setDeletingId]      = useState(null)
  const [justActivatedId, setJustActivatedId] = useState(null)
  const [listUnit,        setListUnit]        = useState('imperial')
  const [saveError,       setSaveError]       = useState('')
  const [optionalOpen,    setOptionalOpen]    = useState(false)

  const [twinName, setTwinName] = useState('')
  const [unit,     setUnit]     = useState('imperial')
  const [warnings, setWarnings] = useState([])
  const [fitPref,  setFitPref]  = useState('regular')
  const [feet,     setFeet]     = useState(5)
  const [inches,   setInches]   = useState(7)
  const [heightCm, setHeightCm] = useState(170)
  const [chest,    setChest]    = useState(36)
  const [waist,    setWaist]    = useState(28)
  const [hip,      setHip]      = useState(38)
  const [inseam,   setInseam]   = useState(0)
  const [shoulder, setShoulder] = useState(0)
  const [shoeSize, setShoeSize] = useState(0)

  useEffect(() => {
    if (!open || !user) return
    setLoading(true)
    setShowPaywall(false)
    const targetId = initialTwinId
    supabase.from('body_twins').select('*').eq('user_id', user.id).order('created_at', { ascending: true })
      .then(({ data }) => {
        setLoading(false)
        const list = data || []
        setTwins(list)
        if (list.length === 0) {
          setView('form'); setEditingTwin(null); resetForm(null)
        } else if (targetId) {
          const target = list.find(t => t.id === targetId)
          if (target) {
            setTwins(list.map(t => ({ ...t, is_active: t.id === targetId })))
            setEditingTwin(target); resetForm(target); setShowPaywall(false); setView('form')
          } else setView('list')
        } else {
          setView('list')
        }
      })
  }, [open, user])

  useEffect(() => { if (!open) return; setWarnings([]) }, [open])

  useEffect(() => {
    if (!user) return
    const saved = localStorage.getItem(`sf_unit_${user.id}`)
    if (saved) setListUnit(saved)
  }, [user?.id])

  const toggleListUnit = (u) => {
    setListUnit(u)
    try { localStorage.setItem(`sf_unit_${user?.id}`, u) } catch {}
  }

  const fmtMeasure = (cm, u = listUnit) => {
    if (!cm) return '—'
    return u === 'metric' ? `${cm} cm` : `${Math.round(cm * CM_TO_IN)}"`
  }
  const fmtHeightU = (cm, u = listUnit) => {
    if (!cm) return '—'
    if (u === 'metric') return `${cm} cm`
    const fi = cmToFeetInches(cm)
    return `${fi.feet}'${fi.inches}"`
  }

  // Pass the current active twin back when closing (so parent stays in sync)
  const handleClose = () => {
    const active = twins.find(t => t.is_active)
    if (active) onSaved?.(active)
    else onClose?.()
  }

  if (!open) return null

  function resetForm(twin) {
    const savedUnit = (user?.id ? localStorage.getItem(`sf_unit_${user.id}`) : null) || 'imperial'
    if (twin) {
      setTwinName(twin.name || '')
      const fi = cmToFeetInches(twin.height_cm || 170)
      setFeet(fi.feet); setInches(fi.inches); setHeightCm(twin.height_cm || 170)
      if (savedUnit === 'metric') {
        setChest(twin.chest_cm || 91); setWaist(twin.waist_cm || 71); setHip(twin.hip_cm || 97)
        setInseam(twin.inseam_cm || 0); setShoulder(twin.shoulder_cm || 0)
      } else {
        setChest(Math.round((twin.chest_cm || 91) * CM_TO_IN))
        setWaist(Math.round((twin.waist_cm || 71) * CM_TO_IN))
        setHip(Math.round((twin.hip_cm || 97) * CM_TO_IN))
        setInseam(twin.inseam_cm ? Math.round(twin.inseam_cm * CM_TO_IN) : 0)
        setShoulder(twin.shoulder_cm ? Math.round(twin.shoulder_cm * CM_TO_IN) : 0)
      }
      setShoeSize(twin.shoe_size_eu || 0)
      setFitPref(twin.fit_preference || 'regular')
    } else {
      setTwinName(''); setFeet(5); setInches(7); setHeightCm(170)
      if (savedUnit === 'metric') { setChest(91); setWaist(71); setHip(97) }
      else { setChest(36); setWaist(28); setHip(38) }
      setInseam(0); setShoulder(0); setShoeSize(0)
      setFitPref('regular')
    }
    setUnit(savedUnit); setWarnings([])
  }

  function openEdit(twin) { setEditingTwin(twin); resetForm(twin); setShowPaywall(false); setView('form') }

  function openNew() {
    if (!isMember && twins.length >= FREE_TWIN_LIMIT) { setShowPaywall(true); return }
    setEditingTwin(null); resetForm(null); setShowPaywall(false); setView('form')
  }

  function handleSetActive(twin) {
    if (twin.is_active) return
    setTwins(prev => prev.map(t => ({ ...t, is_active: t.id === twin.id })))
    setJustActivatedId(twin.id)
    supabase.from('body_twins').update({ is_active: false }).eq('user_id', user.id).then(() => {})
    supabase.from('body_twins').update({ is_active: true }).eq('id', twin.id).then(() => {})
    onTwinSwitch?.(twin)
    setTimeout(() => setJustActivatedId(null), 1600)
  }

  async function handleDelete(twin) {
    setDeletingId(null)
    const remaining = twins.filter(t => t.id !== twin.id)
    setTwins(remaining)
    const { error } = await supabase.from('body_twins').delete().eq('id', twin.id).eq('user_id', user.id)
    if (error) {
      console.error('Delete twin error:', error)
      setTwins(prev => [...prev, twin])
      return
    }
    if (twin.is_active && remaining.length > 0) {
      const next = remaining[0]
      setTwins(prev => prev.map(t => ({ ...t, is_active: t.id === next.id })))
      supabase.from('body_twins').update({ is_active: true }).eq('id', next.id).then(() => {})
      onSaved?.(next)
    }
  }

  const switchUnit = (u) => {
    if (u === unit) return
    toggleListUnit(u)
    if (u === 'metric') {
      setHeightCm(feetInchesToCm(feet, inches))
      setChest(Math.round(chest * IN_TO_CM)); setWaist(Math.round(waist * IN_TO_CM)); setHip(Math.round(hip * IN_TO_CM))
      if (inseam) setInseam(Math.round(inseam * IN_TO_CM))
      if (shoulder) setShoulder(Math.round(shoulder * IN_TO_CM))
    } else {
      const fi = cmToFeetInches(heightCm); setFeet(fi.feet); setInches(fi.inches)
      setChest(Math.round(chest * CM_TO_IN)); setWaist(Math.round(waist * CM_TO_IN)); setHip(Math.round(hip * CM_TO_IN))
      if (inseam) setInseam(Math.round(inseam * CM_TO_IN))
      if (shoulder) setShoulder(Math.round(shoulder * CM_TO_IN))
    }
    setUnit(u)
  }

  async function handleSave(force = false) {
    const heightFinal  = unit === 'imperial' ? feetInchesToCm(feet, inches) : heightCm
    const chestFinal   = unit === 'imperial' ? Math.round(chest   * IN_TO_CM) : chest
    const waistFinal   = unit === 'imperial' ? Math.round(waist   * IN_TO_CM) : waist
    const hipFinal     = unit === 'imperial' ? Math.round(hip     * IN_TO_CM) : hip
    const inseamFinal  = inseam  ? (unit === 'imperial' ? Math.round(inseam  * IN_TO_CM) : inseam)  : null
    const shoulderFinal = shoulder ? (unit === 'imperial' ? Math.round(shoulder * IN_TO_CM) : shoulder) : null

    if (!force) {
      const w = validateMeasurements(heightFinal, chestFinal, waistFinal, hipFinal, inseamFinal, shoulderFinal)
      if (w.length) { setWarnings(w); return }
    }

    const firstName   = user?.user_metadata?.full_name?.split(' ')[0]
    const defaultName = firstName ? `${firstName}'s Twin` : 'My Twin'
    const name  = twinName.trim() || defaultName

    const payload = {
      user_id: user.id, name,
      height_cm: heightFinal, chest_cm: chestFinal, waist_cm: waistFinal, hip_cm: hipFinal,
      inseam_cm: inseamFinal, shoulder_cm: shoulderFinal,
      shoe_size_eu: shoeSize || null,
      fit_preference: fitPref,
      is_active: !editingTwin ? true : (editingTwin?.is_active ?? false),
    }

    setSaveError('')
    setView('saving')

    if (editingTwin) {
      const { error } = await supabase.from('body_twins').update(payload).eq('id', editingTwin.id)
      if (error) {
        setView('form')
        setSaveError('Failed to save — please try again.')
        return
      }
      const updated = { ...editingTwin, ...payload }
      setTwins(prev => prev.map(t => t.id === editingTwin.id ? updated : t))
      setView('saved')
      setTimeout(() => setView('list'), 2200)
      if (updated.is_active) setTimeout(() => onSaved?.(updated), 2200)
    } else {
      supabase.from('body_twins').update({ is_active: false }).eq('user_id', user.id).then(() => {})
      const { data, error } = await supabase.from('body_twins').insert(payload).select()
      if (error || !data?.[0]) {
        setView('form')
        setSaveError('Failed to save — please try again.')
        return
      }
      const newTwin = data[0]
      setTwins(prev => [...prev.map(t => ({ ...t, is_active: false })), newTwin])
      setView('saved')
      setTimeout(() => setView('list'), 2200)
      setTimeout(() => onSaved?.(newTwin), 2200)
    }
  }

  /* ── Saving view ───────────────────────── */
  if (view === 'saving') {
    return (
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal__scrim" />
        <div className="mcard">
          <div className="mcard__head">
            <Mark />
          </div>
          <div className="mcard__body mcard__body--centered">
            <div className="btwin-saving__spinner" aria-label="Saving…" />
            <p className="mcard__sub" style={{ marginTop: 18 }}>Saving twin…</p>
          </div>
        </div>
      </div>
    )
  }

  /* ── Saved view ─────────────────────────── */
  if (view === 'saved') {
    return (
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal__scrim" onClick={handleClose} />
        <div className="mcard" ref={trapRef}>
          <div className="mcard__head">
            <Mark />
            <button className="mcard__x" onClick={handleClose} aria-label="Close">×</button>
          </div>
          <div className="mcard__body mcard__body--centered">
            <div className="btwin-saved__icon">
              <svg width="52" height="52" viewBox="0 0 56 56" fill="none">
                <circle cx="28" cy="28" r="24" stroke="var(--accent)" strokeWidth="1.4"/>
                <path d="M18 28l8 8 14-14" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <h3 className="mcard__title" style={{ marginTop: 18 }}>Twin saved</h3>
            <p className="mcard__sub">
              {editingTwin ? 'Your measurements have been updated.' : 'Fit scores across the catalog now reflect your body.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  /* ── List view ──────────────────────────── */
  if (view === 'list') {
    return (
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal__scrim" onClick={handleClose} />
        <div className="mcard" ref={trapRef}>
          <div className="mcard__head">
            <Mark />
            <button className="mcard__x" onClick={handleClose} aria-label="Close">×</button>
          </div>
          <div className="mcard__body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <h3 className="mcard__title" style={{ margin: 0 }}>Body twins</h3>
              <div className="btwin-unit-toggle">
                {['metric', 'imperial'].map(u => (
                  <button key={u} type="button" className={'btwin-unit-btn' + (listUnit === u ? ' is-on' : '')} onClick={() => toggleListUnit(u)}>
                    {u === 'imperial' ? 'in' : 'cm'}
                  </button>
                ))}
              </div>
            </div>
            <p className="mcard__sub" style={{ marginTop: 6 }}>
              {isMember
                ? 'Click a twin to make it active. Switch anytime on any product.'
                : 'Your active twin is used for fit scoring across the catalog.'}
            </p>

            {loading ? (
              <div style={{ color: 'var(--ink-3)', fontSize: 12, fontFamily: 'var(--mono)', marginTop: 20 }}>Loading…</div>
            ) : (
              <div className="btwin-list" style={{ marginTop: 20 }}>
                {twins.map(twin => (
                  <div
                    key={twin.id}
                    className={'btwin-card' + ((twin.is_active || (!twins.some(t => t.is_active) && twin === twins[0])) ? ' is-active' : '') + (justActivatedId === twin.id ? ' just-activated' : '')}
                  >
                    <div className="btwin-card__left" onClick={() => handleSetActive(twin)} role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && handleSetActive(twin)}>
                      <div className="btwin-card__radio"><div className="btwin-card__radio-dot" /></div>
                      <div>
                        <div className="btwin-card__name" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {twin.name || 'My Twin'}
                          {(twin.is_active || (!twins.some(t => t.is_active) && twin === twins[0])) && (
                            <span className={'btwin-card__activated-badge' + (justActivatedId === twin.id ? ' is-new' : '')}>Active ✓</span>
                          )}
                        </div>
                        <div className="btwin-card__stats">
                          {fmtHeightU(twin.height_cm)} &nbsp;·&nbsp; C {fmtMeasure(twin.chest_cm)} &nbsp;·&nbsp; W {fmtMeasure(twin.waist_cm)} &nbsp;·&nbsp; H {fmtMeasure(twin.hip_cm)}
                        </div>
                        {twin.fit_preference && <div className="btwin-card__pref">{twin.fit_preference} fit</div>}
                      </div>
                    </div>
                    <div className="btwin-card__actions">
                      <button className="btwin-card__btn" onClick={() => openEdit(twin)} title="Edit" aria-label="Edit">
                        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 1.5l3 3L4 13H1v-3L9.5 1.5z"/></svg>
                      </button>
                      {twins.length > 1 && (
                        deletingId === twin.id ? (
                          <div className="btwin-card__confirm">
                            <button className="btwin-card__confirm-yes" onClick={() => handleDelete(twin)}>Delete</button>
                            <button className="btwin-card__confirm-no" onClick={() => setDeletingId(null)}>Cancel</button>
                          </div>
                        ) : (
                          <button className="btwin-card__btn btwin-card__btn--del" onClick={() => setDeletingId(twin.id)} title="Delete" aria-label="Delete">
                            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4h10M5 4V2h4v2M6 7v4M8 7v4M3 4l.8 8h6.4L11 4"/></svg>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}

                {showPaywall ? (
                  <div className="btwin-paywall">
                    <div className="btwin-paywall__icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
                      </svg>
                    </div>
                    <div className="btwin-paywall__text">
                      <div className="btwin-paywall__title">Multiple twins is a member feature</div>
                      <div className="btwin-paywall__desc">Upgrade to add unlimited twins — for a partner, kids, or different fits.</div>
                    </div>
                    <div className="btwin-paywall__btns">
                      <a href="/plans" className="btn btn--solid" style={{ fontSize: 12, padding: '8px 18px' }}>Upgrade to Member →</a>
                      <button type="button" className="btwin-paywall__dismiss" onClick={() => setShowPaywall(false)}>Not now</button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={'btwin-add' + (!isMember && twins.length >= FREE_TWIN_LIMIT ? ' is-locked' : '')}
                    onClick={openNew}
                  >
                    <span className="btwin-add__icon">
                      {!isMember && twins.length >= FREE_TWIN_LIMIT
                        ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
                        : <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M7 1v12M1 7h12"/></svg>
                      }
                    </span>
                    <span>Add another twin</span>
                    {!isMember && twins.length >= FREE_TWIN_LIMIT && <span className="btwin-add__badge">Member</span>}
                  </button>
                )}
              </div>
            )}

            <button type="button" className="btn btn--ghost" onClick={handleClose} style={{ marginTop: 20, fontSize: 13, color: 'var(--ink-3)' }}>
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  /* ── Form view ──────────────────────────── */
  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="mcard" ref={trapRef}>
        <div className="mcard__head">
          <Mark />
          <button className="mcard__x" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="mcard__body">
          {twins.length > 0 && (
            <button type="button" className="btwin-back" onClick={() => { setView('list'); setShowPaywall(false) }}>
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2L3 7l6 5"/></svg>
              All twins
            </button>
          )}

          <h3 className="mcard__title" style={{ marginTop: twins.length > 0 ? 14 : 0 }}>
            {editingTwin ? 'Update your ' : 'Build your '}
            <em>twin.</em>
          </h3>
          <p className="mcard__sub">Four measurements. Built once. Fit scores on every product.</p>

          {/* Stats row — first time only */}
          {!editingTwin && twins.length === 0 && (
            <div className="mcard__stats">
              <div className="mcard__stat"><span className="mcard__stat-n">92%</span><span className="mcard__stat-l">fit accuracy</span></div>
              <div className="mcard__stat"><span className="mcard__stat-n">90s</span><span className="mcard__stat-l">to set up</span></div>
              <div className="mcard__stat"><span className="mcard__stat-n">XS–6X</span><span className="mcard__stat-l">supported</span></div>
            </div>
          )}

          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>

            {/* Name + unit toggle row */}
            <div className="btwin-form-top-row">
              <div className="field" style={{ flex: 1 }}>
                <span className="field__lbl">Name</span>
                <input
                  type="text"
                  placeholder={user?.user_metadata?.full_name?.split(' ')[0] ? `${user.user_metadata.full_name.split(' ')[0]}'s Twin` : 'My Twin'}
                  value={twinName}
                  onChange={e => setTwinName(e.target.value)}
                  maxLength={40}
                  style={{ width: '100%' }}
                />
              </div>
              <div className="btwin-unit-toggle" style={{ alignSelf: 'flex-end', marginBottom: 1 }}>
                {['metric', 'imperial'].map(u => (
                  <button key={u} type="button" className={'btwin-unit-btn' + (unit === u ? ' is-on' : '')} onClick={() => switchUnit(u)}>
                    {u === 'imperial' ? 'in' : 'cm'}
                  </button>
                ))}
              </div>
            </div>

            {/* Height */}
            <div className="field">
              <span className="field__lbl">Height</span>
              {unit === 'imperial' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ position: 'relative' }}>
                    <input type="number" min={3} max={8} value={feet} onChange={e => setFeet(Number(e.target.value))} style={{ width: '100%', paddingRight: 32 }} />
                    <span style={ulStyle}>ft</span>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input type="number" min={0} max={11} value={inches} onChange={e => setInches(Number(e.target.value))} style={{ width: '100%', paddingRight: 32 }} />
                    <span style={ulStyle}>in</span>
                  </div>
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <input type="number" min={100} max={250} value={heightCm} onChange={e => setHeightCm(Number(e.target.value))} style={{ width: '100%', paddingRight: 40 }} />
                  <span style={ulStyle}>cm</span>
                </div>
              )}
            </div>

            {/* Required measurements — 3-col grid */}
            <div className="btwin-meas-row">
              <MF label="Chest" hint="Fullest part of chest" value={chest} onChange={setChest} unit={unit === 'imperial' ? 'in' : 'cm'} min={unit === 'imperial' ? 24 : 60} max={unit === 'imperial' ? 72 : 180} guide="Wrap the tape around the fullest part of your chest, arms relaxed at your sides." compact />
              <MF label="Waist" hint="Natural waist" value={waist} onChange={setWaist} unit={unit === 'imperial' ? 'in' : 'cm'} min={unit === 'imperial' ? 20 : 50} max={unit === 'imperial' ? 60 : 150} guide="Measure your natural waist — the narrowest part of your torso, just above the belly button." compact />
              <MF label="Hip"   hint="Fullest part of hips" value={hip} onChange={setHip} unit={unit === 'imperial' ? 'in' : 'cm'} min={unit === 'imperial' ? 28 : 70} max={unit === 'imperial' ? 72 : 180} guide="Stand with feet together, wrap tape around the fullest part of your hips and seat." compact />
            </div>

            {/* Optional measurements — collapsible */}
            <div className="btwin-opt-section">
              <button type="button" className="btwin-opt-toggle" onClick={() => setOptionalOpen(v => !v)}>
                <span>Optional measurements</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: optionalOpen ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }}>
                  <path d="M2 4l4 4 4-4"/>
                </svg>
              </button>
              {optionalOpen && (
                <div className="btwin-meas-row">
                  <MF label="Inseam" hint="Inside leg" value={inseam} onChange={setInseam} unit={unit === 'imperial' ? 'in' : 'cm'} min={0} max={unit === 'imperial' ? 40 : 100} guide="Measure from the crotch seam straight down to your ankle bone. Leave as 0 to skip." optional compact />
                  <MF label="Shoulder" hint="Back width" value={shoulder} onChange={setShoulder} unit={unit === 'imperial' ? 'in' : 'cm'} min={0} max={unit === 'imperial' ? 28 : 70} guide="Measure across the back from the edge of one shoulder to the other. Leave as 0 to skip." optional compact />
                  <MF label="Shoe" hint="EU size" value={shoeSize} onChange={setShoeSize} unit="EU" min={0} max={52} guide="Enter your EU shoe size (e.g. 42 = UK 8 / US 9). Leave as 0 to skip." optional compact />
                </div>
              )}
            </div>

            {/* Fit preference */}
            <div className="btwin-pref">
              <span className="btwin-pref__lbl">Preferred fit</span>
              <div className="btwin-pref__opts">
                {['relaxed', 'regular', 'fitted'].map(p => (
                  <button key={p} type="button" className={'btwin-pref__opt' + (fitPref === p ? ' is-on' : '')} onClick={() => setFitPref(p)}>
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Warnings */}
            {warnings.length > 0 && (
              <div className="btwin-warn">
                {warnings.map((w, i) => (
                  <div key={i} className="btwin-warn__item">
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M7 1l6 11H1L7 1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M7 6v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><circle cx="7" cy="10.5" r="0.6" fill="currentColor"/></svg>
                    {w}
                  </div>
                ))}
                <button type="button" className="btwin-warn__override" onClick={() => { setWarnings([]); handleSave(true) }}>
                  Looks right — save anyway
                </button>
              </div>
            )}

            {saveError && (
              <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: '#c0392b', letterSpacing: '0.06em', textAlign: 'center', marginTop: 4 }}>
                {saveError}
              </div>
            )}

            <button type="button" className="btn btn--solid btn--full btn--lg" onClick={() => handleSave()} style={{ marginTop: 4 }}>
              {editingTwin ? 'Save changes' : 'Save my twin'}
              <span className="btn__arrow">→</span>
            </button>

            {twins.length === 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                <button type="button" className="btn btn--ghost" onClick={onClose} style={{ fontSize: 13, color: 'var(--ink-3)' }}>Skip for now</button>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', letterSpacing: '0.06em' }}>
                  <input type="checkbox" onChange={e => { if (e.target.checked) localStorage.setItem(`surefit_skip_twin_${user?.id}`, '1') }} style={{ width: 14, height: 14, cursor: 'pointer' }} />
                  Don't remind me again
                </label>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function MF({ label, hint, value, onChange, unit, min, max, guide, optional, compact }) {
  const [showGuide, setShowGuide] = useState(false)
  return (
    <div className="field">
      <span className="field__lbl" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span>
          {label}
          {!compact && optional && <span style={{ fontFamily: 'var(--mono)', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-3)', fontSize: 9, marginLeft: 6 }}>optional</span>}
          {!compact && <span style={{ fontFamily: 'var(--sans)', textTransform: 'none', letterSpacing: 0, color: 'var(--ink-3)', fontSize: 11, marginLeft: 4 }}>{hint}</span>}
        </span>
        {guide && (
          <button type="button" className={'mf-guide-btn' + (showGuide ? ' is-on' : '')} onClick={() => setShowGuide(v => !v)} aria-label={`How to measure ${label}`}>?</button>
        )}
      </span>
      {compact && hint && <span className="field__hint-sub">{hint}</span>}
      <div style={{ position: 'relative' }}>
        <input type="number" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} style={{ width: '100%', paddingRight: 40 }} />
        <span style={ulStyle}>{unit}</span>
        {guide && showGuide && compact && (
          <div className="mf-guide mf-guide--float">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
              <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2"/>
              <path d="M7 5v5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              <circle cx="7" cy="3.5" r="0.6" fill="currentColor"/>
            </svg>
            <span>{guide}</span>
          </div>
        )}
      </div>
      {guide && showGuide && !compact && (
        <div className="mf-guide">
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2"/>
            <path d="M7 5v5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
            <circle cx="7" cy="3.5" r="0.6" fill="currentColor"/>
          </svg>
          <span>{guide}</span>
        </div>
      )}
    </div>
  )
}

const ulStyle = {
  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
  fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)', pointerEvents: 'none',
}
