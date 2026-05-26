import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'

const CM_TO_IN = 0.393701
const IN_TO_CM = 2.54

function cmToFeetInches(cm) {
  const totalInches = cm * CM_TO_IN
  const feet = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches % 12)
  return { feet, inches }
}

function feetInchesToCm(feet, inches) {
  return Math.round((feet * 12 + inches) * IN_TO_CM)
}

function validateMeasurements(heightCm, chestCm, waistCm, hipCm) {
  const w = []
  if (heightCm < 100 || heightCm > 250) w.push('Height looks unusual — expected 100–250 cm')
  if (chestCm  <  60 || chestCm  > 200) w.push('Chest measurement looks unusual — expected 60–200 cm')
  if (waistCm  <  40 || waistCm  > 180) w.push('Waist measurement looks unusual — expected 40–180 cm')
  if (hipCm    <  60 || hipCm    > 200) w.push('Hip measurement looks unusual — expected 60–200 cm')
  if (waistCm >= chestCm && chestCm > 0) w.push('Waist looks wider than chest — double-check your measurements')
  if (hipCm > chestCm + 65 && chestCm > 0) w.push('Hip seems very large relative to chest — double-check')
  if (chestCm > 130) w.push('Chest over 130 cm — did you mean to enter inches?')
  if (waistCm > 115) w.push('Waist over 115 cm — did you mean to enter inches?')
  return w
}

export default function BodyTwinModal({ open, user, onClose, onSaved }) {
  const [unit, setUnit] = useState('imperial')
  const [existingId, setExistingId] = useState(null)
  const [saved, setSaved] = useState(false)
  const [warnings, setWarnings] = useState([])
  const [fitPref, setFitPref] = useState('regular')

  const [feet, setFeet] = useState(5)
  const [inches, setInches] = useState(7)
  const [heightCm, setHeightCm] = useState(170)
  const [chest, setChest] = useState(36)
  const [waist, setWaist] = useState(28)
  const [hip, setHip] = useState(38)

  useEffect(() => {
    if (!open) return
    setSaved(false)
    setWarnings([])
  }, [open])

  useEffect(() => {
    if (!open || !user) return
    supabase.from('body_twins').select('*').eq('user_id', user.id).limit(1).then(({ data }) => {
      if (!data || data.length === 0) return
      const twin = data[0]
      setExistingId(twin.id)
      const fi = cmToFeetInches(twin.height_cm)
      setFeet(fi.feet)
      setInches(fi.inches)
      setHeightCm(twin.height_cm)
      setChest(Math.round(twin.chest_cm * CM_TO_IN))
      setWaist(Math.round(twin.waist_cm * CM_TO_IN))
      setHip(Math.round(twin.hip_cm * CM_TO_IN))
      if (twin.fit_preference) setFitPref(twin.fit_preference)
    })
  }, [open, user])

  if (!open) return null

  const switchUnit = (u) => {
    if (u === unit) return
    if (u === 'metric') {
      setHeightCm(feetInchesToCm(feet, inches))
      setChest(Math.round(chest * IN_TO_CM))
      setWaist(Math.round(waist * IN_TO_CM))
      setHip(Math.round(hip * IN_TO_CM))
    } else {
      const fi = cmToFeetInches(heightCm)
      setFeet(fi.feet)
      setInches(fi.inches)
      setChest(Math.round(chest * CM_TO_IN))
      setWaist(Math.round(waist * CM_TO_IN))
      setHip(Math.round(hip * CM_TO_IN))
    }
    setUnit(u)
  }

  const toDisplayHeight = () =>
    unit === 'imperial' ? `${feet}'${inches}"` : `${heightCm} cm`

  function handleSave(force = false) {
    const heightFinal = unit === 'imperial' ? feetInchesToCm(feet, inches) : heightCm
    const chestFinal  = unit === 'imperial' ? Math.round(chest * IN_TO_CM) : chest
    const waistFinal  = unit === 'imperial' ? Math.round(waist * IN_TO_CM) : waist
    const hipFinal    = unit === 'imperial' ? Math.round(hip   * IN_TO_CM) : hip

    if (!force) {
      const w = validateMeasurements(heightFinal, chestFinal, waistFinal, hipFinal)
      if (w.length) { setWarnings(w); return }
    }

    const name = user?.user_metadata?.full_name
      ? `${user.user_metadata.full_name.split(' ')[0]}'s Twin`
      : 'My Twin'

    const payload = {
      user_id: user.id,
      name,
      height_cm: heightFinal,
      chest_cm: chestFinal,
      waist_cm: waistFinal,
      hip_cm: hipFinal,
      fit_preference: fitPref,
    }

    setSaved(true)

    if (existingId) {
      supabase.from('body_twins').update(payload).eq('id', existingId).then(() => {})
    } else {
      supabase.from('body_twins').insert(payload).then(() => {})
    }

    setTimeout(() => onSaved?.(payload), 1600)
  }

  return (
    <div className="modal" role="dialog" aria-modal="true">
      <div className="modal__scrim" onClick={onClose} />
      <div className="modal__panel">
        <button className="modal__x" onClick={onClose} aria-label="Close">×</button>

        <aside className="modal__aside">
          <div className="modal__aside-mark">
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M5 11 Q 11 5 17 11 Q 11 17 5 11 Z" fill="currentColor" />
            </svg>
            <span>SureFit</span>
          </div>
          <div className="modal__aside-quote" style={{ marginTop: 'auto' }}>
            <span className="modal__aside-italic" style={{ fontSize: 22 }}>Your twin.</span>
            <span className="modal__aside-by" style={{ marginTop: 12, display: 'block', lineHeight: 1.6 }}>
              Four measurements. Built once. Used every time you try something on.
            </span>
          </div>
          <div className="modal__aside-meta">
            <div>
              <div className="modal__aside-meta-num">92%</div>
              <div className="modal__aside-meta-lbl">fit accuracy</div>
            </div>
            <div>
              <div className="modal__aside-meta-num">90s</div>
              <div className="modal__aside-meta-lbl">to set up</div>
            </div>
            <div>
              <div className="modal__aside-meta-num">XS–6X</div>
              <div className="modal__aside-meta-lbl">supported</div>
            </div>
          </div>
        </aside>

        <div className="modal__main">
          {saved ? (
            <div className="btwin-saved">
              <div className="btwin-saved__icon">
                <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true">
                  <circle cx="28" cy="28" r="24" stroke="var(--accent)" strokeWidth="1.4"/>
                  <path d="M18 28l8 8 14-14" stroke="var(--accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h3 className="btwin-saved__title">Twin saved</h3>
              <p className="btwin-saved__desc">Your measurements are locked in. Fit scores across the catalog now reflect your body.</p>
            </div>
          ) : (<>
          <div className="modal__kicker">— Step 1 of 2</div>
          <h3 className="modal__title">
            Build your <span className="modal__title-italic">twin.</span>
          </h3>

          {/* Unit toggle */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
            {['imperial', 'metric'].map(u => (
              <button
                key={u}
                type="button"
                onClick={() => switchUnit(u)}
                style={{
                  padding: '6px 16px',
                  fontSize: 12,
                  fontFamily: 'var(--mono)',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  border: '1px solid',
                  borderColor: unit === u ? 'var(--ink)' : 'var(--line)',
                  background: unit === u ? 'var(--ink)' : 'transparent',
                  color: unit === u ? 'var(--surface)' : 'var(--ink-2)',
                  cursor: 'pointer',
                  transition: 'all 160ms',
                }}
              >
                {u === 'imperial' ? 'in / ft' : 'cm'}
              </button>
            ))}
          </div>

          <div className="modal__form" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Height */}
            <div className="field">
              <span className="field__lbl">Height</span>
              {unit === 'imperial' ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number" min={3} max={8}
                      value={feet}
                      onChange={e => setFeet(Number(e.target.value))}
                      style={{ width: '100%', paddingRight: 32 }}
                    />
                    <span style={unitLabel}>ft</span>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number" min={0} max={11}
                      value={inches}
                      onChange={e => setInches(Number(e.target.value))}
                      style={{ width: '100%', paddingRight: 32 }}
                    />
                    <span style={unitLabel}>in</span>
                  </div>
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <input
                    type="number" min={100} max={250}
                    value={heightCm}
                    onChange={e => setHeightCm(Number(e.target.value))}
                    style={{ width: '100%', paddingRight: 40 }}
                  />
                  <span style={unitLabel}>cm</span>
                </div>
              )}
            </div>

            {/* Chest */}
            <MeasureField
              label="Chest" hint="Fullest part of your chest"
              value={chest} onChange={setChest}
              unit={unit === 'imperial' ? 'in' : 'cm'}
              min={unit === 'imperial' ? 24 : 60}
              max={unit === 'imperial' ? 72 : 180}
            />

            {/* Waist */}
            <MeasureField
              label="Waist" hint="Natural waist, not hips"
              value={waist} onChange={setWaist}
              unit={unit === 'imperial' ? 'in' : 'cm'}
              min={unit === 'imperial' ? 20 : 50}
              max={unit === 'imperial' ? 60 : 150}
            />

            {/* Hip */}
            <MeasureField
              label="Hip" hint="Fullest part of your hips"
              value={hip} onChange={setHip}
              unit={unit === 'imperial' ? 'in' : 'cm'}
              min={unit === 'imperial' ? 28 : 70}
              max={unit === 'imperial' ? 72 : 180}
            />

            {/* Fit preference */}
            <div className="btwin-pref">
              <span className="btwin-pref__lbl">How do you like your clothes to fit?</span>
              <div className="btwin-pref__opts">
                {['relaxed', 'regular', 'fitted'].map(p => (
                  <button
                    key={p}
                    type="button"
                    className={'btwin-pref__opt' + (fitPref === p ? ' is-on' : '')}
                    onClick={() => setFitPref(p)}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Validation warnings */}
            {warnings.length > 0 && (
              <div className="btwin-warn">
                {warnings.map((w, i) => (
                  <div key={i} className="btwin-warn__item">
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M7 1l6 11H1L7 1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/><path d="M7 6v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><circle cx="7" cy="10.5" r="0.6" fill="currentColor"/></svg>
                    {w}
                  </div>
                ))}
                <button type="button" className="btwin-warn__override" onClick={() => { setWarnings([]); handleSave(true) }}>
                  Looks right — save anyway
                </button>
              </div>
            )}

            <button
              type="button"
              className="btn btn--solid btn--full btn--lg"
              onClick={handleSave}
              style={{ marginTop: 8 }}
            >
              Save my twin
              <span className="btn__arrow">→</span>
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onClose}
                style={{ textAlign: 'center', fontSize: 13, color: 'var(--ink-3)' }}
              >
                Skip for now
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: 'var(--ink-3)', fontFamily: 'var(--mono)', letterSpacing: '0.06em' }}>
                <input
                  type="checkbox"
                  onChange={e => { if (e.target.checked) localStorage.setItem(`surefit_skip_twin_${user?.id}`, '1') }}
                  style={{ width: 14, height: 14, cursor: 'pointer' }}
                />
                Don't remind me again
              </label>
            </div>
          </div>
          </>)}
        </div>
      </div>
    </div>
  )
}

function MeasureField({ label, hint, value, onChange, unit, min, max }) {
  return (
    <div className="field">
      <span className="field__lbl">
        {label}
        <span style={{ fontFamily: 'var(--sans)', textTransform: 'none', letterSpacing: 0, color: 'var(--ink-3)', fontSize: 11 }}>
          {hint}
        </span>
      </span>
      <div style={{ position: 'relative' }}>
        <input
          type="number" min={min} max={max}
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          style={{ width: '100%', paddingRight: 40 }}
        />
        <span style={unitLabel}>{unit}</span>
      </div>
    </div>
  )
}

const unitLabel = {
  position: 'absolute',
  right: 12,
  top: '50%',
  transform: 'translateY(-50%)',
  fontFamily: 'var(--mono)',
  fontSize: 11,
  color: 'var(--ink-3)',
  pointerEvents: 'none',
}
