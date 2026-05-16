import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { usePageTitle } from '../lib/usePageTitle.js'

const CATEGORIES = [
  { value: 'bug',     label: 'Bug report',      desc: 'Something is broken or not working as expected' },
  { value: 'feature', label: 'Feature request',  desc: 'Suggest an improvement or new capability' },
  { value: 'other',   label: 'Other',            desc: 'Anything else you want to share with us' },
]

export default function ReportPage({ user, displayName }) {
  usePageTitle('Feedback')
  const [category, setCategory]     = useState('bug')
  const [title, setTitle]           = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted]   = useState(false)
  const [error, setError]           = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim() || !description.trim()) return
    const cooldownKey = `sf_report_last_${user.id}`
    const lastMs = parseInt(localStorage.getItem(cooldownKey) || '0', 10)
    const waitMs = 10 * 60 * 1000
    if (Date.now() - lastMs < waitMs) {
      const mins = Math.ceil((waitMs - (Date.now() - lastMs)) / 60000)
      setError(`Please wait ${mins} minute${mins !== 1 ? 's' : ''} before submitting another report.`)
      return
    }
    setSubmitting(true)
    setError(null)
    const { error: err } = await supabase.from('reports').insert({
      user_id:     user.id,
      user_email:  user.email,
      user_name:   displayName || user.email?.split('@')[0],
      title:       title.trim(),
      description: description.trim(),
      category,
      status:      'open',
    })
    setSubmitting(false)
    if (err) { setError(err.message); return }
    localStorage.setItem(cooldownKey, Date.now().toString())
    setSubmitted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (submitted) {
    return (
      <div className="report-page">
        <div className="report-page__success">
          <div className="report-page__success-icon">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <circle cx="18" cy="18" r="16" stroke="var(--accent)" strokeWidth="1.4"/>
              <path d="M11 18l5 5 9-9" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="section__kicker" style={{ justifyContent: 'center', marginBottom: 12 }}><span>SUBMITTED</span></div>
          <h2 className="report-page__success-title">Report received.</h2>
          <p className="report-page__success-sub">
            We've got your report and will review it shortly.<br/>
            If we need to follow up, we'll reach you at<br/>
            <strong style={{ color: 'var(--ink)' }}>{user.email}</strong>
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              className="btn btn--ghost"
              onClick={() => { setSubmitted(false); setTitle(''); setDescription(''); setCategory('bug') }}
            >
              Submit another
            </button>
            <Link to="/" className="btn btn--solid" style={{ textDecoration: 'none' }}>
              Back to home <span className="btn__arrow">→</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="report-page">
      <div className="report-page__head">
        <div className="report-page__breadcrumb">
          <Link to="/" className="catalog-page__back">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            Home
          </Link>
          <span className="catalog-page__sep">/</span>
          <span>Report</span>
        </div>

        <div className="report-page__hero">
          <div>
            <div className="section__kicker"><span>FEEDBACK</span></div>
            <h1 className="report-page__title">Tell us what<br/>you <em>think.</em></h1>
          </div>
          <p className="report-page__sub">
            Spotted a bug, have an idea, or just want to say something?<br/>
            We read every submission.
          </p>
        </div>
      </div>

      <div className="report-page__body">
        <form onSubmit={handleSubmit} className="report-form">

          {/* Category */}
          <div className="report-form__field">
            <label className="report-form__label">Type</label>
            <div className="report-form__cats">
              {CATEGORIES.map(c => (
                <button
                  key={c.value}
                  type="button"
                  className={'report-form__cat' + (category === c.value ? ' is-active' : '')}
                  onClick={() => setCategory(c.value)}
                >
                  <span className="report-form__cat-label">{c.label}</span>
                  <span className="report-form__cat-desc">{c.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div className="report-form__field">
            <label className="report-form__label" htmlFor="report-title">
              Title <span className="report-form__req">*</span>
            </label>
            <input
              id="report-title"
              className="report-form__input"
              type="text"
              placeholder="A brief summary of the issue"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={120}
              required
              autoFocus
            />
          </div>

          {/* Description */}
          <div className="report-form__field">
            <label className="report-form__label" htmlFor="report-desc">
              Description <span className="report-form__req">*</span>
            </label>
            <textarea
              id="report-desc"
              className="report-form__textarea"
              placeholder="What happened? What did you expect? Steps to reproduce if it's a bug…"
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={2000}
              rows={7}
              required
            />
            <div className="report-form__char">{description.length}/2000</div>
          </div>

          {error && (
            <div className="report-form__error">{error}</div>
          )}

          <div className="report-form__footer">
            <div className="report-form__info">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M8 7v5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                <circle cx="8" cy="5" r="0.75" fill="currentColor"/>
              </svg>
              Replies will be sent to {user.email}
            </div>
            <button
              type="submit"
              className="btn btn--solid btn--lg"
              disabled={submitting || !title.trim() || !description.trim()}
            >
              {submitting ? 'Submitting…' : 'Submit report'}
              {!submitting && <span className="btn__arrow">→</span>}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}
