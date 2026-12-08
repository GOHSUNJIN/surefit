// One neutral plan badge everywhere. Staff plans get an outline so they stand apart.
export default function PlanBadge({ plan }) {
  const p = plan || 'free'
  const staff = p === 'admin' || p === 'master'
  return <span className={'ui-plan' + (staff ? ' is-staff' : '')}>{p === 'business' ? 'Seller' : p[0].toUpperCase() + p.slice(1)}</span>
}
