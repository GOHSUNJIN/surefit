// 12 hue-family buckets for catalog filtering
export const COLOR_FAMILIES = [
  { key: 'black',  label: 'Black',  value: '#1a1a1a' },
  { key: 'white',  label: 'White',  value: '#f5f5f0' },
  { key: 'gray',   label: 'Grey',   value: '#9ca3af' },
  { key: 'beige',  label: 'Beige',  value: '#d4c5a9' },
  { key: 'brown',  label: 'Brown',  value: '#6b4c35' },
  { key: 'red',    label: 'Red',    value: '#b91c1c' },
  { key: 'pink',   label: 'Pink',   value: '#e8a090' },
  { key: 'orange', label: 'Orange', value: '#c4622d' },
  { key: 'yellow', label: 'Yellow', value: '#c9a227' },
  { key: 'green',  label: 'Green',  value: '#2d4a2d' },
  { key: 'blue',   label: 'Blue',   value: '#2563eb' },
  { key: 'purple', label: 'Purple', value: '#7c3aed' },
]

function hexToHSL(hex) {
  const full = hex.startsWith('#') ? hex : '#' + hex
  const r = parseInt(full.slice(1, 3), 16) / 255
  const g = parseInt(full.slice(3, 5), 16) / 255
  const b = parseInt(full.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const L = (max + min) / 2
  const S = d === 0 ? 0 : d / (L < 0.5 ? (max + min) : (2 - max - min))
  let h = 0
  if (d !== 0) {
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return { H: h * 360, S: S * 100, L: L * 100 }
}

export function hexToColorFamily(hex) {
  if (!hex || hex.length < 4) return 'black'
  const { H, S, L } = hexToHSL(hex)
  if (L < 12) return 'black'
  if (L > 87 && S < 22) return 'white'
  if (S < 10) return L < 35 ? 'black' : L > 75 ? 'white' : 'gray'
  if (S < 20) {
    if (H >= 15 && H < 70) return L < 50 ? 'brown' : 'beige'
    return L < 35 ? 'black' : L > 75 ? 'white' : 'gray'
  }
  if (H < 18 || H >= 345) {
    if (L > 60) return 'pink'
    if (L < 18) return 'black'
    return 'red'
  }
  if (H < 45) {
    if (L > 62 && S < 55) return 'beige'
    if (L > 62) return 'pink'
    if (L < 35) return 'brown'
    return S > 48 ? 'orange' : 'brown'
  }
  if (H < 68) {
    if (L < 30) return 'brown'
    return S < 40 ? 'beige' : 'yellow'
  }
  if (H < 155) return 'green'
  if (H < 198) return L < 42 ? 'blue' : 'green'
  if (H < 250) return 'blue'
  if (H < 320) return 'purple'
  return L > 45 ? 'pink' : 'purple'
}

export function isSimilarColor(productHex, filterHex) {
  if (!productHex || !filterHex) return false
  const c1 = hexToHSL(productHex)
  const c2 = hexToHSL(filterHex)
  const achro1 = c1.S < 15 || c1.L < 15 || c1.L > 88
  const achro2 = c2.S < 15 || c2.L < 15 || c2.L > 88
  if (achro1 && achro2) return Math.abs(c1.L - c2.L) < 22
  if (achro1 !== achro2) return false
  const hueDist = Math.min(Math.abs(c1.H - c2.H), 360 - Math.abs(c1.H - c2.H))
  return hueDist < 28 && Math.abs(c1.L - c2.L) < 35 && Math.abs(c1.S - c2.S) < 55
}

// Spectrum order: neutrals → earth/warm → red/pink → purple/blue → green/yellow
export const PRESET_COLORS = [
  { label: 'Black',       value: '#1a1a1a' },
  { label: 'Charcoal',    value: '#3d3d3d' },
  { label: 'Grey',        value: '#9ca3af' },
  { label: 'Stone',       value: '#d6d3cd' },
  { label: 'White',       value: '#f5f5f0' },
  { label: 'Cream',       value: '#ede8de' },
  { label: 'Ivory',       value: '#f5f0e8' },
  { label: 'Ecru',        value: '#d4c8b0' },
  { label: 'Sand',        value: '#d4c5a9' },
  { label: 'Beige',       value: '#c9b99a' },
  { label: 'Camel',       value: '#b5874e' },
  { label: 'Tan',         value: '#a07850' },
  { label: 'Khaki',       value: '#b8a878' },
  { label: 'Mustard',     value: '#c9a227' },
  { label: 'Gold',        value: '#c8932a' },
  { label: 'Brown',       value: '#6b4c35' },
  { label: 'Chocolate',   value: '#3d1f0f' },
  { label: 'Rust',        value: '#a04a2a' },
  { label: 'Terracotta',  value: '#c4622d' },
  { label: 'Coral',       value: '#e0705a' },
  { label: 'Red',         value: '#b91c1c' },
  { label: 'Burgundy',    value: '#6b1f2a' },
  { label: 'Blush',       value: '#e8a090' },
  { label: 'Rose',        value: '#d4607a' },
  { label: 'Fuchsia',     value: '#d4398a' },
  { label: 'Pink',        value: '#f0c4d4' },
  { label: 'Mauve',       value: '#b8849a' },
  { label: 'Lavender',    value: '#c4b5fd' },
  { label: 'Purple',      value: '#7c3aed' },
  { label: 'Navy',        value: '#1e2d4a' },
  { label: 'Blue',        value: '#2563eb' },
  { label: 'Sky',         value: '#7ab8d4' },
  { label: 'Teal',        value: '#2d7a7a' },
  { label: 'Forest',      value: '#2d4a2d' },
  { label: 'Olive',       value: '#6b7c4a' },
  { label: 'Sage',        value: '#8fa880' },
]
