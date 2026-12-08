// SureFit mark: an orange fit-score ring with a short gap, around a T-shirt.
// The ring track and T-shirt follow the surrounding text colour.
export function LogoMark({ size = 28, track = 'var(--line)' }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 128 128" aria-hidden="true">
      <circle cx="64" cy="64" r="58.5" fill="none" stroke={track} strokeWidth="10.5" />
      <path d="M62.98 5.51A58.5 58.5 0 1 1 19.85 25.62" fill="none" stroke="#C4652E" strokeWidth="10.5" strokeLinecap="round" />
      <path transform="translate(3.2 0) scale(0.95 1)" d="M46.9 33.5Q63.5 55 80.2 33.5L96.7 41.2L104.7 56.9L93.3 64L88.7 56.3V96.7H39.7V56.3L35.1 64L23.3 56.9L31.3 41.2Z" fill="currentColor" />
    </svg>
  )
}

export default function Logo({ size = 28, track }) {
  return (
    <span className="logo">
      <LogoMark size={size} track={track} />
      <span className="logo__word">SureFit</span>
    </span>
  )
}
