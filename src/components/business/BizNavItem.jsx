/* ── BizNavItem ─────────────────────────────────────────── */
export default function BizNavItem({ icon, label, active, onClick, soon }) {
  return (
    <button className={'portal__nav-item' + (active ? ' is-active' : '')} onClick={onClick} disabled={soon}>
      {icon}
      <span>{label}</span>
      {soon && <span className="portal__nav-soon">soon</span>}
    </button>
  )
}
