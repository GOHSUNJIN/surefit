export function GarmentSilhouette({ type }) {
  const f = 'rgba(255,255,255,0.15)'
  const s = 'rgba(255,255,255,0.5)'
  const sw = 1.2
  const d = { fill: 'none', stroke: 'rgba(255,255,255,0.3)', strokeWidth: '0.8' }
  const svgProps = {
    viewBox: '0 0 200 250', width: '100%', height: '100%',
    preserveAspectRatio: 'xMidYMax meet',
    style: { position: 'absolute', inset: 0 },
    'aria-hidden': 'true',
  }
  if (type === 'Outerwear') return (
    <svg {...svgProps}>
      <path d="M55 50 Q100 32 145 50 L158 230 L42 230 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M55 50 L20 145 L40 148 L58 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M145 50 L180 145 L160 148 L142 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 60 L62 105 L100 88 Z" {...d}/>
      <path d="M100 60 L138 105 L100 88 Z" {...d}/>
      <line x1="100" y1="92" x2="100" y2="215" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" strokeDasharray="3 5"/>
      {[118,148,178].map(y=><circle key={y} cx="100" cy={y} r="2" fill="rgba(255,255,255,0.4)"/>)}
    </svg>
  )
  if (type === 'Knitwear') return (
    <svg {...svgProps}>
      <path d="M42 65 Q100 42 158 65 L164 215 L36 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M42 65 L12 158 L34 162 L44 82 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M158 65 L188 158 L166 162 L156 82 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M72 55 Q100 38 128 55 Q100 50 72 55 Z" fill="rgba(0,0,0,0.25)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.8"/>
      {[204,211,218].map(y=><line key={y} x1="38" y1={y} x2="162" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8"/>)}
    </svg>
  )
  if (type === 'Dresses') return (
    <svg {...svgProps}>
      <rect x="72" y="18" width="14" height="52" rx="3" fill={f} stroke={s} strokeWidth={sw}/>
      <rect x="114" y="18" width="14" height="52" rx="3" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M58 70 L142 70 L146 118 L54 118 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M54 118 L22 238 L178 238 L146 118 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <line x1="54" y1="118" x2="146" y2="118" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7"/>
    </svg>
  )
  if (type === 'Shirting') return (
    <svg {...svgProps}>
      <path d="M48 55 Q100 38 152 55 L156 215 L44 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M48 55 L16 148 L36 152 L50 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M152 55 L184 148 L164 152 L150 72 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 48 L64 82 L100 68 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <path d="M100 48 L136 82 L100 68 Z" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      {[82,108,134,160,186].map(y=><circle key={y} cx="100" cy={y} r="2.2" fill="rgba(255,255,255,0.4)"/>)}
      <rect x="56" y="84" width="22" height="18" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6"/>
    </svg>
  )
  if (type === 'Denim') return (
    <svg {...svgProps}>
      <rect x="32" y="28" width="136" height="26" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M32 54 L28 238 L94 238 L100 54 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M168 54 L172 238 L106 238 L100 54 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M38 62 L62 82 L86 62" {...d}/>
      <path d="M162 62 L138 82 L114 62" {...d}/>
      <line x1="100" y1="54" x2="100" y2="135" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" strokeDasharray="3 4"/>
      <circle cx="100" cy="43" r="2.5" fill="rgba(255,255,255,0.4)"/>
    </svg>
  )
  if (type === 'Suiting') return (
    <svg {...svgProps}>
      <path d="M44 48 Q100 30 156 48 L160 215 L40 215 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M44 48 L10 50 L8 190 L38 194 L46 68 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M156 48 L190 50 L192 190 L162 194 L154 68 Z" fill={f} stroke={s} strokeWidth={sw}/>
      <path d="M100 58 L50 115 L100 92 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <path d="M100 58 L150 115 L100 92 Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9"/>
      <circle cx="100" cy="128" r="4" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9"/>
      <rect x="108" y="74" width="24" height="16" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6"/>
      <path d="M110 74 L120 67 L130 74" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.3)" strokeWidth="0.6"/>
    </svg>
  )
  return null
}
