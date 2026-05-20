import { PLAN_COLORS } from '../../constants/plans.js'

export default function PlanBadge({ plan }) {
  const s = PLAN_COLORS[plan] || PLAN_COLORS.free
  return (
    <span style={{
      fontFamily: 'var(--mono)', fontSize: 10, letterSpacing: '0.12em',
      textTransform: 'uppercase', padding: '3px 0',
      background: s.bg, color: s.color,
      display: 'inline-block', width: 72, textAlign: 'center',
    }}>{plan || 'free'}</span>
  )
}
