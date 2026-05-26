export function parseGuide(g) {
  if (!g) return null
  if (typeof g === 'string') { try { return JSON.parse(g) } catch { return null } }
  return typeof g === 'object' ? g : null
}

export function hasFilledGuide(g) {
  const obj = parseGuide(g)
  return obj && Object.values(obj).some(row =>
    row && typeof row === 'object' && [row.chest, row.waist, row.hip].some(v => String(v ?? '').trim())
  )
}
