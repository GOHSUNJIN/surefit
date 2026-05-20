export function Stars({ rating, interactive, onRate, size = 'md' }) {
  const sz = size === 'lg' ? 26 : size === 'sm' ? 13 : 16
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <svg key={n} width={sz} height={sz} viewBox="0 0 16 16"
          onClick={() => interactive && onRate?.(n)}
          style={{ cursor: interactive ? 'pointer' : 'default', flexShrink: 0 }}
          aria-hidden="true"
        >
          <path d="M8 1l1.8 3.6 4 .6-2.9 2.8.7 4L8 10l-3.6 2 .7-4L2.2 5.2l4-.6z"
            fill={n <= rating ? 'var(--accent, #c8a96e)' : 'none'}
            stroke={n <= rating ? 'var(--accent, #c8a96e)' : 'var(--hairline)'}
            strokeWidth="1"
          />
        </svg>
      ))}
    </div>
  )
}

export function RatingBar({ label, count, total }) {
  const pct = total ? Math.round((count / total) * 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', width: 10, textAlign: 'right', flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: 3, background: 'var(--hairline)', borderRadius: 2, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent, #c8a96e)', borderRadius: 2, transition: 'width 0.4s' }} />
      </div>
      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', width: 16, textAlign: 'right', flexShrink: 0 }}>{count}</span>
    </div>
  )
}

export function Avatar({ name, avatarUrl }) {
  const initials = (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const hue = (name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  if (avatarUrl) {
    return (
      <img src={avatarUrl} alt={name || ''} style={{
        width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
        objectFit: 'cover', display: 'block',
      }} />
    )
  }
  return (
    <div style={{
      width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
      background: `hsl(${hue} 22% 82%)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--mono)', fontSize: 11, fontWeight: 600,
      color: `hsl(${hue} 28% 38%)`, letterSpacing: '0.04em',
    }}>
      {initials}
    </div>
  )
}
