import { PLAN_COLORS } from '../../constants/plans.js'

export default function PlanBadge({ plan }) {
  const s = PLAN_COLORS[plan] || PLAN_COLORS.free
  return (
    <span style={{
      fontSize: 12, fontWeight: 600, padding: '3px 0',
      background: s.bg, color: s.color,
      display: 'inline-block', width: 72, textAlign: 'center',
    }}>{(plan || 'free')[0].toUpperCase() + (plan || 'free').slice(1)}</span>
  )
}
