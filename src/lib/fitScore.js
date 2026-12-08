// ─── Ease tables ────────────────────────────────────────────────────────────
// Height is optional on a chart ("M is cut for 170 cm"). When a chart has it,
// it scores the length of the piece; when it doesn't, the weights renormalise
// and the score is the same as before.
// ease = garment_measurement_cm - body_measurement_cm
//
// Size charts come in two kinds:
//   'body'    the body measurement each size is cut for ("M fits an 88 cm chest").
//             This is what the SG template, the brand chart editor and the public
//             Sizing Guide use, so it is the default.
//   'garment' the finished garment measured flat x 2 (only the demo uses this).
// A body chart is turned into a garment equivalent by adding the middle of the
// category's ideal ease, so a body that matches a size exactly scores that size
// at the top of its ideal range.
// ideal  → 85–100 score
// accept → 60–84 score
// outside accept → 0–59 score (drops with distance)

const EASE_TABLES = {
  fitted_dress: {
    chest:  { ideal: [2,  6],  accept: [-2, 10] },
    waist:  { ideal: [2,  4],  accept: [-2,  8] },
    hip:    { ideal: [4,  8],  accept: [ 0, 14] },
    height:   { ideal: [-4,  4], accept: [-9,  9] },
    weights: { chest: 0.35, waist: 0.35, hip: 0.30, height: 0.12 },
  },
  casual_top: {
    chest:  { ideal: [8,  14], accept: [2, 22] },
    waist:  { ideal: [6,  16], accept: [0, 24] },
    hip:    { ideal: [6,  12], accept: [0, 20] },
    height:   { ideal: [-4,  4], accept: [-9,  9] },
    weights: { chest: 0.50, waist: 0.25, hip: 0.25, height: 0.12 },
  },
  oversized: {
    chest:  { ideal: [16, 28], accept: [ 8, 40] },
    waist:  { ideal: [10, 30], accept: [ 4, 42] },
    hip:    { ideal: [10, 26], accept: [ 4, 38] },
    height:   { ideal: [-4,  4], accept: [-9,  9] },
    weights: { chest: 0.60, waist: 0.20, hip: 0.20, height: 0.12 },
  },
  trousers: {
    chest:  { ideal: [4, 20],  accept: [-4, 32] },
    waist:  { ideal: [2,  6],  accept: [-2, 12] },
    hip:    { ideal: [4, 10],  accept: [ 0, 18] },
    inseam: { ideal: [-2, 2],  accept: [-4,  4] },
    weights: { chest: 0.08, waist: 0.37, hip: 0.37, inseam: 0.18 },
  },
  pants: {
    waist:  { ideal: [2,  6],  accept: [-2, 12] },
    hip:    { ideal: [4, 10],  accept: [ 0, 18] },
    inseam: { ideal: [-2, 2],  accept: [-4,  4] },
    weights: { waist: 0.42, hip: 0.36, inseam: 0.22 },
  },
  outerwear: {
    chest:    { ideal: [12, 20], accept: [4, 30] },
    waist:    { ideal: [ 8, 18], accept: [2, 26] },
    hip:      { ideal: [ 8, 16], accept: [2, 24] },
    shoulder: { ideal: [-1,  1], accept: [-2,  2] },
    height:   { ideal: [-4,  4], accept: [-9,  9] },
    weights: { chest: 0.40, waist: 0.18, hip: 0.14, shoulder: 0.28, height: 0.12 },
  },
  knit: {
    chest:  { ideal: [4, 12],  accept: [-4, 20] },
    waist:  { ideal: [2, 10],  accept: [-4, 18] },
    hip:    { ideal: [4, 12],  accept: [-4, 20] },
    height:   { ideal: [-4,  4], accept: [-9,  9] },
    weights: { chest: 0.40, waist: 0.30, hip: 0.30, height: 0.12 },
  },
}

// Maps product categories to ease table keys (null = no fit scoring)
const CATEGORY_TO_TYPE = {
  Outerwear: 'outerwear',
  Knitwear:  'knit',
  Dresses:   'fitted_dress',
  Shirting:  'casual_top',
  Denim:     'pants',
  Suiting:   'outerwear',
  Trousers:  'pants',
  Shorts:    'pants',
  Shoes:     null,
}

// Knitwear and stretch fabrics need less ease — the fabric compensates
const FABRIC_MULT = {
  woven:   1.0,
  stretch: 0.72,
  knit:    0.88,
}

// Shifts ideal and acceptable ease ranges up (relaxed) or down (fitted).
// 4 cm is one step on the SG chart, so relaxed sizes up by one and fitted down by one.
const PREF_SHIFT = { relaxed: 4, regular: 0, fitted: -4 }


// ─── Internal helpers ────────────────────────────────────────────────────────

function parseGuideVal(val) {
  if (val === null || val === undefined || val === '') return null
  const s = String(val).trim()
  const range = s.match(/(\d+(?:\.\d+)?)\s*[–\-]\s*(\d+(?:\.\d+)?)/)
  if (range) return (parseFloat(range[1]) + parseFloat(range[2])) / 2
  if (/[a-zA-Z]/.test(s)) return null
  const n = parseFloat(s)
  return isNaN(n) ? null : n
}

function scoreMeasurement(ease, ideal, accept, shift) {
  const i = [ideal[0] + shift, ideal[1] + shift]
  const a = [accept[0] + shift, accept[1] + shift]

  if (ease >= i[0] && ease <= i[1]) {
    const center = (i[0] + i[1]) / 2
    const half   = (i[1] - i[0]) / 2 || 1
    return Math.round(100 - (Math.abs(ease - center) / half) * 15)
  }
  if (ease >= a[0] && ease <= a[1]) {
    if (ease < i[0]) {
      return Math.round(84 - ((i[0] - ease) / Math.max(i[0] - a[0], 1)) * 24)
    }
    return Math.round(84 - ((ease - i[1]) / Math.max(a[1] - i[1], 1)) * 24)
  }
  if (ease < a[0]) return Math.max(0, Math.round(59 - (a[0] - ease) * 6))
  return Math.max(0, Math.round(59 - (ease - a[1]) * 4))
}

function easeLabel(ease, ideal, accept, shift) {
  const i = [ideal[0] + shift, ideal[1] + shift]
  const a = [accept[0] + shift, accept[1] + shift]
  if (ease < a[0] - 3)  return 'Too tight'
  if (ease < a[0])       return 'Slightly tight'
  if (ease < i[0])       return 'Snug'
  if (ease <= i[1])      return 'Ideal'
  if (ease <= a[1])      return 'Relaxed'
  if (ease <= a[1] + 8)  return 'Very loose'
  return 'Too loose'
}

// Words follow the score and the direction, so a size smaller than you is never
// called "Relaxed" and one bigger than you is never called "Snug".
function bodyBasisLabel(delta, score, m) {
  if (score >= 85 && Math.abs(delta) <= 2) return 'Ideal'
  if (m === 'inseam' || m === 'height') {
    if (delta < 0) return score >= 70 ? 'Slightly short' : 'Too short'
    return score >= 70 ? 'Slightly long' : 'Too long'
  }
  if (delta < 0) return score >= 70 ? 'Snug' : score >= 50 ? 'Slightly tight' : 'Too tight'
  if (delta > 0) return score >= 70 ? 'Relaxed' : score >= 50 ? 'Very loose' : 'Too loose'
  return 'Ideal'
}

function runSizeScore(bodyTwin, guide, table, shift, fabricMult, basis = 'body') {
  const breakdown = {}
  let weightedScore = 0
  let totalWeight   = 0

  for (const m of Object.keys(table).filter(k => k !== 'weights')) {
    const bodyVal  = bodyTwin[`${m}_cm`]
    const guideVal = parseGuideVal(guide?.[m])
    const entry    = table[m]

    if (!bodyVal || guideVal === null || !entry) {
      breakdown[m] = null
      continue
    }

    const ideal  = entry.ideal.map(v => v * fabricMult)
    const accept = entry.accept.map(v => v * fabricMult)
    // For body charts, delta is how far the size sits from your body (+ = roomier).
    const delta  = guideVal - bodyVal
    const ease   = basis === 'garment' ? delta : delta + (ideal[0] + ideal[1]) / 2
    const score  = scoreMeasurement(ease, ideal, accept, shift)
    const label  = basis === 'garment'
      ? easeLabel(ease, ideal, accept, shift)
      : bodyBasisLabel(m === 'inseam' || m === 'height' ? delta : delta - shift, score, m)

    breakdown[m]  = { ease: Math.round(delta * 10) / 10, label, score }
    weightedScore += score * table.weights[m]
    totalWeight   += table.weights[m]
  }

  return {
    overall: totalWeight > 0 ? Math.round(weightedScore / totalWeight) : 0,
    breakdown,
  }
}

function buildVerdict(score, breakdown) {
  if (!breakdown) return null
  const entries = Object.entries(breakdown).filter(([, v]) => v !== null)
  if (!entries.length) return null
  const [m, worst] = [...entries].sort((a, b) => a[1].score - b[1].score)[0]
  const where = m === 'height' ? 'on you' : 'in the leg'
  if (worst.label === 'Too short') return score >= 75 ? `Good fit, but short ${where}` : `Short ${where}. Look for a longer length`
  if (worst.label === 'Too long') return score >= 75 ? `Good fit, but long ${where}` : `Long ${where}. Plan to alter`
  const tight = worst.label === 'Too tight' || worst.label === 'Slightly tight'
  const loose = worst.label === 'Too loose' || worst.label === 'Very loose'
  // A tight spot overrides a good average: a coat that won't close is not a good fit.
  if (worst.label === 'Too tight') return `Tight in the ${m}. Consider sizing up`
  if (score >= 88 && !tight && !loose) return 'Great fit'
  if (score >= 75 && !tight && worst.label !== 'Too loose') return 'Good fit'
  if (tight) return `Snug in the ${m}. Consider sizing up`
  if (loose) return `Roomy in the ${m}. Consider sizing down`
  return 'Fair fit'
}


// ─── Public API ──────────────────────────────────────────────────────────────

const MEASURE_NAME = { chest: 'chest', waist: 'waist', hip: 'hip', inseam: 'inseam', shoulder: 'shoulder', height: 'height' }

/**
 * Which measurements a score uses, and which the shopper could add to sharpen it.
 * used:        measured on both the body twin and the chart
 * addToTwin:   on the chart but missing from the body twin
 */
export function fitCoverage(bodyTwin, sizeGuide, category) {
  const type = CATEGORY_TO_TYPE[category]
  if (!bodyTwin || !sizeGuide || type === null) return null
  const table = EASE_TABLES[type || 'casual_top']
  const rows = Object.values(sizeGuide).filter(r => r && typeof r === 'object')
  const onChart = m => rows.some(r => parseGuideVal(r[m]) !== null)
  const measures = Object.keys(table).filter(k => k !== 'weights')
  return {
    used: measures.filter(m => onChart(m) && bodyTwin[`${m}_cm`]).map(m => MEASURE_NAME[m]),
    addToTwin: measures.filter(m => onChart(m) && !bodyTwin[`${m}_cm`]).map(m => MEASURE_NAME[m]),
  }
}

/**
 * Score all sizes for a product against a body twin.
 * Returns the recommended size, overall score, per-measurement breakdown,
 * and scores for every size (used in the comparison toggle).
 */
export function fitScore(bodyTwin, sizeGuide, category, fabricType = 'woven', fitPreference = 'regular', basis = 'body') {
  if (!bodyTwin || !sizeGuide) return null
  const type = CATEGORY_TO_TYPE[category]
  if (type === null) return null

  const table      = EASE_TABLES[type || 'casual_top']
  const shift      = PREF_SHIFT[fitPreference] ?? 0
  const fabricMult = FABRIC_MULT[fabricType]   ?? 1.0
  const sizes      = Object.keys(sizeGuide).filter(s => sizeGuide[s])
  if (!sizes.length) return null

  const allSizes = {}
  for (const size of sizes) {
    allSizes[size] = runSizeScore(bodyTwin, sizeGuide[size], table, shift, fabricMult, basis)
  }

  let bestSize  = null
  let bestScore = -1
  for (const size of sizes) {
    if (allSizes[size].overall > bestScore) {
      bestScore = allSizes[size].overall
      bestSize  = size
    }
  }

  const best = allSizes[bestSize] || { overall: 0, breakdown: {} }

  return {
    recommendedSize: bestSize,
    score:           bestScore,
    allSizes,
    breakdown:       best.breakdown,
    verdict:         buildVerdict(bestScore, best.breakdown),
  }
}

/** Score a single specific size — used when showing a comparison panel. */
export function scoreOneSize(bodyTwin, sizeGuide, size, category, fabricType = 'woven', fitPreference = 'regular', basis = 'body') {
  if (!bodyTwin || !sizeGuide || !size || !sizeGuide[size]) return null
  const type = CATEGORY_TO_TYPE[category]
  if (type === null) return null
  const table      = EASE_TABLES[type || 'casual_top']
  const shift      = PREF_SHIFT[fitPreference] ?? 0
  const fabricMult = FABRIC_MULT[fabricType]   ?? 1.0
  return runSizeScore(bodyTwin, sizeGuide[size], table, shift, fabricMult, basis)
}

/** Colour bucket for a score — used to pick CSS modifier classes. */
export function scoreColor(score) {
  if (score >= 85) return 'good'
  if (score >= 68) return 'ok'
  return 'poor'
}

/** Colour bucket for an ease label. */
export function labelColor(label) {
  if (!label) return 'neutral'
  if (label === 'Ideal')                                   return 'good'
  if (label === 'Snug' || label === 'Relaxed')             return 'ok'
  if (label === 'Slightly short' || label === 'Slightly long') return 'ok'
  if (label === 'Slightly tight' || label === 'Very loose') return 'warn'
  return 'poor'
}
