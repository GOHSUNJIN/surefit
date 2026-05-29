export function parseGuide(g) {
  if (!g) return null
  if (typeof g === 'string') { try { return JSON.parse(g) } catch { return null } }
  return typeof g === 'object' ? g : null
}

export function hasFilledGuide(g) {
  const obj = parseGuide(g)
  if (!obj) return false
  return Object.entries(obj).some(([k, row]) =>
    k !== '_v' && row && typeof row === 'object' && Object.values(row).some(v => String(v ?? '').trim())
  )
}

/** Returns the flat size guide for a given category from a raw (possibly versioned) brand default. */
export function extractDefaultGuide(raw, category) {
  const g = parseGuide(raw)
  if (!g) return null
  if (g._v === 2) return category === 'Shoes' ? (g.shoes || null) : (g.apparel || null)
  // Legacy flat guide is apparel-only
  if (category === 'Shoes') return null
  return g
}
