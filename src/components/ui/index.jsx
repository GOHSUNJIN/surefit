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
