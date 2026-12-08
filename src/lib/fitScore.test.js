// Run with: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fitScore, fitCoverage } from './fitScore.js'
import { getSchema } from './guideSchema.js'

// Three sample products, each using the store's "Load SG standard sizing" chart.
export const PRODUCTS = [
  { name: 'Wool Overcoat',     category: 'Outerwear', fabric: 'woven' },
  { name: 'Poplin Shirt',      category: 'Shirting',  fabric: 'woven' },
  { name: 'Tailored Trousers', category: 'Trousers',  fabric: 'woven' },
].map(p => ({ ...p, guide: getSchema(p.category).template }))

// Body profiles in cm. The SG ones match the template exactly.
export const BODIES = [
  { name: 'SG S',       expect: 'S',  body: { height_cm: 160, chest_cm: 84, waist_cm: 66, hip_cm: 90,  inseam_cm: 76 } },
  { name: 'SG M',       expect: 'M',  body: { height_cm: 168, chest_cm: 88, waist_cm: 70, hip_cm: 94,  inseam_cm: 78 } },
  { name: 'SG L',       expect: 'L',  body: { height_cm: 174, chest_cm: 92, waist_cm: 74, hip_cm: 98,  inseam_cm: 80 } },
  { name: 'SG XL',      expect: 'XL', body: { height_cm: 178, chest_cm: 96, waist_cm: 78, hip_cm: 102, inseam_cm: 82 } },
  // Tall and slim: S around the body, but legs longer than any size's inseam.
  { name: 'Tall slim',  expect: 'S',  body: { height_cm: 186, chest_cm: 85, waist_cm: 65, hip_cm: 91,  inseam_cm: 84 } },
]

for (const b of BODIES) {
  for (const p of PRODUCTS) {
    test(`${b.name} gets ${b.expect} in ${p.name}`, () => {
      const r = fitScore(b.body, p.guide, p.category, p.fabric, 'regular')
      assert.equal(r.recommendedSize, b.expect)
      assert.ok(r.score >= 75, `score ${r.score} should read as a good fit`)
    })
  }
}

test('an exact SG M match scores Ideal on every measurement', () => {
  const r = fitScore(BODIES[1].body, PRODUCTS[0].guide, 'Outerwear', 'woven', 'regular')
  for (const m of ['chest', 'waist', 'hip']) {
    assert.equal(r.breakdown[m].ease, 0)
    assert.equal(r.breakdown[m].label, 'Ideal')
  }
  assert.equal(r.verdict, 'Great fit')
})

test('relaxed sizes up one, fitted sizes down one', () => {
  const m = BODIES[1].body
  assert.equal(fitScore(m, PRODUCTS[0].guide, 'Outerwear', 'woven', 'relaxed').recommendedSize, 'L')
  assert.equal(fitScore(m, PRODUCTS[0].guide, 'Outerwear', 'woven', 'fitted').recommendedSize, 'S')
})

test('a size smaller than you is never called Relaxed or Ideal', () => {
  const r = fitScore(BODIES[3].body, PRODUCTS[0].guide, 'Outerwear', 'woven', 'regular')
  const s = r.allSizes.S.breakdown
  for (const m of ['chest', 'waist', 'hip']) {
    assert.ok(s[m].ease < 0)
    assert.ok(['Snug', 'Slightly tight', 'Too tight'].includes(s[m].label), s[m].label)
  }
})

test('a tight spot is never reported as a good fit', () => {
  // Coat cut for a 60 cm waist on a 70 cm waist
  const guide = { M: { chest: '88', waist: '60', hip: '94' } }
  const r = fitScore(BODIES[1].body, guide, 'Outerwear', 'woven', 'regular')
  assert.notEqual(r.verdict, 'Good fit')
  assert.notEqual(r.verdict, 'Great fit')
})

test('garment charts (demo) still score as garment measurements', () => {
  const garment = { M: { chest: '104', waist: '86', hip: '110' }, L: { chest: '108', waist: '90', hip: '114' } }
  const r = fitScore(BODIES[1].body, garment, 'Outerwear', 'woven', 'regular', 'garment')
  assert.equal(r.recommendedSize, 'M')
  assert.equal(r.breakdown.chest.ease, 16)
})

test('height on a chart scores length; without it the score is unchanged', () => {
  const body = { ...BODIES[1].body, height_cm: 182 }
  const plain = { M: { chest: '88', waist: '70', hip: '94' } }
  const withHeight = { M: { chest: '88', waist: '70', hip: '94', height: '170' } }
  const a = fitScore(BODIES[1].body, plain, 'Outerwear', 'woven', 'regular')
  const b = fitScore(body, plain, 'Outerwear', 'woven', 'regular')
  assert.equal(a.score, b.score)
  const c = fitScore(body, withHeight, 'Outerwear', 'woven', 'regular')
  assert.ok(c.score < b.score, `${c.score} should be below ${b.score}`)
  assert.ok(['Slightly short', 'Too short'].includes(c.breakdown.height.label), c.breakdown.height.label)
})

test('coverage lists what a score uses and what the twin could add', () => {
  const guide = { M: { chest: '88', waist: '70', hip: '94', height: '172' } }
  assert.deepEqual(fitCoverage(BODIES[1].body, guide, 'Outerwear').used, ['chest', 'waist', 'hip', 'height'])
  const { height_cm, ...noHeight } = BODIES[1].body
  const cov = fitCoverage(noHeight, guide, 'Outerwear')
  assert.deepEqual(cov.used, ['chest', 'waist', 'hip'])
  assert.deepEqual(cov.addToTwin, ['height'])
  assert.ok(height_cm)
})
