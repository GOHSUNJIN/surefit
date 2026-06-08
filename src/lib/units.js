export const CM_TO_IN = 0.393701
export const IN_TO_CM = 2.54

export const CM_GUIDE_FIELDS = new Set(['chest', 'waist', 'hip', 'inseam', 'foot_length'])

export function cmToFeetInches(cm) {
  const totalInches = cm * CM_TO_IN
  const feet = Math.floor(totalInches / 12)
  const inches = Math.round(totalInches % 12)
  return { feet, inches }
}

export function fmtHeight(cm) {
  if (!cm) return '—'
  const { feet, inches } = cmToFeetInches(cm)
  return `${feet}'${inches}"`
}

export function fmtIn(cm) {
  return cm ? `${Math.round(cm * CM_TO_IN)}"` : '—'
}

export function fmtGuide(val) {
  if (val === null || val === undefined || val === '') return '—'
  const s = String(val).trim()
  if (/[–\-]/.test(s) && /\d/.test(s)) return s.replace('-', '–')
  const n = parseFloat(s)
  return isNaN(n) ? s : String(n)
}

export function fmtGuideIn(val) {
  if (val === null || val === undefined || val === '') return '—'
  const s = String(val).trim()
  const rangeMatch = s.match(/^([\d.]+)\s*[–\-]\s*([\d.]+)$/)
  if (rangeMatch) {
    return `${(parseFloat(rangeMatch[1]) * CM_TO_IN).toFixed(1)}–${(parseFloat(rangeMatch[2]) * CM_TO_IN).toFixed(1)}`
  }
  const n = parseFloat(s)
  return isNaN(n) ? s : (n * CM_TO_IN).toFixed(1)
}

export function convertGuide(guide, toIn) {
  if (!toIn || !guide) return guide
  return Object.fromEntries(
    Object.entries(guide).map(([size, row]) => [
      size,
      Object.fromEntries(
        Object.entries(row).map(([f, v]) => {
          if (!CM_GUIDE_FIELDS.has(f)) return [f, v]
          const n = parseFloat(v)
          return [f, isNaN(n) ? v : parseFloat((n * CM_TO_IN).toFixed(1))]
        })
      ),
    ])
  )
}
