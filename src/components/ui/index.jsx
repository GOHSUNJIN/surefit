// Shared SureFit UI pieces. One size scale, square edges, orange and white.
// Styles live in src/styles/seoul.css under "Shared components".
import { Link } from 'react-router-dom'

const cx = (...c) => c.filter(Boolean).join(' ')

// variant: 'primary' (orange) | 'outline' (white with orange edge) | 'quiet' (text only)
// size: 'md' (44px) | 'sm' (36px)
export function Button({ variant = 'primary', size = 'md', to, className, children, ...rest }) {
  const cls = cx('ui-btn', `ui-btn--${variant}`, size === 'sm' && 'ui-btn--sm', className)
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>
  return <button type="button" className={cls} {...rest}>{children}</button>
}

// tone: 'neutral' | 'accent' (orange tint) | 'solid' (orange) | 'good' | 'bad'
export function Badge({ tone = 'neutral', className, children, ...rest }) {
  return <span className={cx('ui-badge', `ui-badge--${tone}`, className)} {...rest}>{children}</span>
}

export function Chip({ on = false, count, className, children, ...rest }) {
  return (
    <button type="button" className={cx('ui-chip', on && 'is-on', className)} aria-pressed={on} {...rest}>
      {children}
      {count != null && <span className="ui-chip__count">{count}</span>}
    </button>
  )
}

export function Card({ as: Tag = 'div', className, children, ...rest }) {
  return <Tag className={cx('ui-card', className)} {...rest}>{children}</Tag>
}

// Fit score ring: the logo's ring, used wherever a score appears.
// size in px; animate fills it once on first paint (skipped for reduced motion).
export function FitRing({ score, size = 44, label, animate = false, className }) {
  const s = Math.max(0, Math.min(100, Math.round(score ?? 0)))
  const tone = s >= 85 ? 'good' : s >= 68 ? 'ok' : 'poor'
  const stroke = size >= 80 ? 6 : size >= 56 ? 5 : 4
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className={cx('ui-ring', `ui-ring--${tone}`, animate && 'ui-ring--animate', className)}
      style={{ width: size, height: size, '--ring-c': c, '--ring-off': c * (1 - s / 100) }}
      role="img" aria-label={label || `Fit score ${s} out of 100`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="ui-ring__track" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} className="ui-ring__bar" strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={c * (1 - s / 100)} strokeLinecap="butt"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="ui-ring__num" style={{ fontSize: Math.round(size * 0.34) }}>{s}</span>
    </span>
  )
}

// One empty state for every list: square icon tile, short title, one sentence, optional action.
export function EmptyState({ title, body, action, icon }) {
  return (
    <div className="ui-empty">
      <span className="ui-empty__icon" aria-hidden="true">
        {icon || <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="4" y="3" width="14" height="16" /><path d="M7.5 8h7M7.5 11.5h7M7.5 15h4" /></svg>}
      </span>
      <p className="ui-empty__title">{title}</p>
      {body && <p className="ui-empty__body">{body}</p>}
      {action}
    </div>
  )
}

// Underline tabs: one style for every page that switches between views.
// items: [{ key, label, count }]
export function Tabs({ items, value, onChange, label = 'Views', className }) {
  return (
    <div role="tablist" aria-label={label} className={cx('ui-tabs', className)}>
      {items.map(t => (
        <button key={t.key} type="button" role="tab" aria-selected={t.key === value}
          className={cx('ui-tab', t.key === value && 'is-on')} onClick={() => onChange(t.key)}>
          {t.label}
          {t.count != null && <span className="ui-tab__count">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

// One status badge with fixed meanings across the app.
// live / done = ink, action = orange outline, promo = solid orange, off / draft = neutral, danger = red text
const STATUS = {
  live: 'ink', done: 'ink', delivered: 'ink', active: 'ink',
  confirmed: 'progress', shipped: 'progress', processing: 'progress',
  pending: 'action', action: 'action', low: 'action', open: 'action', review: 'action',
  featured: 'tag', new: 'tag', promo: 'promo', sale: 'promo',
  draft: 'off', off: 'off', closed: 'off', archived: 'off', neutral: 'off',
  cancelled: 'danger', danger: 'danger', out: 'danger',
}
export function StatusBadge({ status = 'neutral', children, className }) {
  const tone = STATUS[String(status).toLowerCase()] || 'off'
  return <span className={cx('ui-status', `ui-status--${tone}`, className)}>{children}</span>
}

// Toolbar: search on the left, filters in the middle, actions on the right.
export function Toolbar({ children, className }) {
  return <div className={cx('ui-toolbar', className)}>{children}</div>
}
export function SearchInput({ value, onChange, placeholder = 'Search', label = 'Search', className }) {
  return (
    <label className={cx('ui-search', className)}>
      <span className="sr-only">{label}</span>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="7" cy="7" r="5" /><path d="M11 11l3.5 3.5" /></svg>
      <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  )
}

// Switch: an on/off control that looks like one.
export function Switch({ on, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled}
      className={cx('ui-switch', on && 'is-on')} onClick={() => onChange(!on)}>
      <span className="ui-switch__knob" aria-hidden="true" />
    </button>
  )
}

// Stat tile used by every dashboard.
export function Stat({ label, value, sub, onClick, tone }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} className={cx('ui-stat', onClick && 'is-link', tone && `ui-stat--${tone}`)} onClick={onClick}>
      <span className="ui-stat__label">{label}</span>
      <span className="ui-stat__value">{value}</span>
      {sub && <span className="ui-stat__sub">{sub}</span>}
    </Tag>
  )
}

// Bar list: label, bar scaled to the largest value, value. For small distributions.
export function BarList({ rows, format = v => v, empty = 'No data yet.', scale = 'max' }) {
  const top = Math.max(0, ...rows.map(r => r.value))
  const max = scale === 'total' ? rows.reduce((t, r) => t + r.value, 0) : top
  if (!rows.length || top === 0) return <p className="ui-barlist__empty">{empty}</p>
  return (
    <ul className="ui-barlist">
      {rows.map(r => (
        <li key={r.label}>
          <span className="ui-barlist__k">{r.label}</span>
          <span className="ui-barlist__bar" aria-hidden="true">{r.value > 0 && <i style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }} />}</span>
          <span className="ui-barlist__v">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  )
}

// Panel: a titled card with an optional Korean label and action.
export function Panel({ title, ko, action, children, className }) {
  return (
    <section className={cx('ui-panel', className)} aria-label={title}>
      <div className="ui-panel__head">
        <p className="ui-panel__title">{ko && <span lang="ko">{ko}</span>}{title}</p>
        {action}
      </div>
      {children}
    </section>
  )
}

// A list of rows inside one card. Every list in the portals uses this.
export function List({ children, className, label }) {
  return <ul className={cx('ui-list', className)} aria-label={label}>{children}</ul>
}

// One row: optional picture, title with a small label above, a line of detail, a meta line,
// and a right side for status and actions. Clickable rows get a button for the title.
export function ListRow({ media, eyebrow, title, body, meta, aside, actions, onClick, muted, className }) {
  return (
    <li className={cx('ui-row', muted && 'is-muted', onClick && 'is-link', className)}>
      {media && <div className="ui-row__media">{media}</div>}
      <div className="ui-row__main">
        {eyebrow && <p className="ui-row__eyebrow">{eyebrow}</p>}
        {onClick
          ? <button type="button" className="ui-row__title" onClick={onClick}>{title}</button>
          : <p className="ui-row__title">{title}</p>}
        {body && <p className="ui-row__body">{body}</p>}
        {meta && <p className="ui-row__meta">{meta}</p>}
      </div>
      {aside && <div className="ui-row__aside">{aside}</div>}
      {actions && <div className="ui-row__actions">{actions}</div>}
    </li>
  )
}

// A card section for forms and settings: title, one line of help, then the fields.
export function Section({ title, description, action, children, footer, className }) {
  return (
    <section className={cx('ui-section', className)} aria-label={title}>
      {(title || action) && (
        <header className="ui-section__head">
          <div>
            {title && <h3 className="ui-section__title">{title}</h3>}
            {description && <p className="ui-section__desc">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="ui-section__body">{children}</div>
      {footer && <footer className="ui-section__foot">{footer}</footer>}
    </section>
  )
}

// A labelled form field. The label is Title Case; help text sits under the control.
export function Field({ label, hint, optional, required, children, className, htmlFor }) {
  return (
    <div className={cx('ui-field', className)}>
      {label && (
        <label className="ui-field__label" htmlFor={htmlFor}>
          {label}{required && <span aria-hidden="true"> *</span>}{optional && <span className="ui-field__opt"> (Optional)</span>}
        </label>
      )}
      {children}
      {hint && <p className="ui-field__hint">{hint}</p>}
    </div>
  )
}

// A settings row: what it does on the left, the control on the right.
export function SettingRow({ title, description, children }) {
  return (
    <div className="ui-setting">
      <div className="ui-setting__text">
        <p className="ui-setting__title">{title}</p>
        {description && <p className="ui-setting__desc">{description}</p>}
      </div>
      <div className="ui-setting__control">{children}</div>
    </div>
  )
}

// Previous / Next paging under a list.
export function Pager({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null
  return (
    <nav className="ui-pager" aria-label="Pages">
      <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => onChange(page - 1)} disabled={page <= 1}>Previous</button>
      <span className="ui-pager__info">Page {page} of {pages}</span>
      <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => onChange(page + 1)} disabled={page >= pages}>Next</button>
    </nav>
  )
}
