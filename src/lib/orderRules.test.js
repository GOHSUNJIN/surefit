import { test } from 'node:test'
import assert from 'node:assert/strict'
import { priceOrder, canMoveStatus, validDiscount, withinReturnWindow } from '../../api/_orderRules.js'

test('two sellers, one seller code: discount only on that seller, one fee each', () => {
  const lines = [
    { ownerId: 'a', unitPrice: 100, qty: 1 },
    { ownerId: 'a', unitPrice: 50, qty: 2 },
    { ownerId: 'b', unitPrice: 80, qty: 1 },
  ]
  const code = { type: 'percent', value: 10, scope: 'business', ownerId: 'a' }
  const r = priceOrder(lines, code, { a: 5, b: 0 })
  assert.equal(r.subtotal, 280)
  assert.equal(r.discount, 20)
  assert.deepEqual(r.lines.map(l => l.discount), [10, 10, 0])
  assert.deepEqual(r.lines.map(l => l.total), [90, 90, 80])
  assert.equal(r.delivery, 5)
  assert.equal(r.total, 265)
  // Line totals plus delivery always add up to the order total.
  assert.equal(r.lines.reduce((s, l) => s + l.total, 0) + r.delivery, r.total)
})

test('rounding: the split discount adds up exactly', () => {
  const lines = [1, 2, 3].map(() => ({ ownerId: 'a', unitPrice: 33.33, qty: 1 }))
  const r = priceOrder(lines, { type: 'fixed', value: 10, scope: 'global' }, {})
  assert.equal(r.lines.reduce((s, l) => s + l.discount, 0).toFixed(2), '10.00')
})

test('a fixed code never discounts more than the pieces it covers, fees never go negative', () => {
  const r = priceOrder([{ ownerId: 'a', unitPrice: 20, qty: 1 }], { type: 'fixed', value: 50, scope: 'global' }, { a: -5 })
  assert.equal(r.discount, 20)
  assert.equal(r.delivery, 0)
  assert.equal(r.total, 0)
})

test('order status moves', () => {
  assert.ok(canMoveStatus('pending', 'confirmed'))
  assert.ok(canMoveStatus('shipped', 'confirmed'))
  assert.ok(!canMoveStatus('cancelled', 'confirmed'))
  assert.ok(!canMoveStatus('delivered', 'returned'))
  assert.ok(!canMoveStatus('pending', 'delivered'))
})

test('discount limits and return window', () => {
  assert.ok(validDiscount('percent', 15))
  assert.ok(!validDiscount('percent', 500))
  assert.ok(!validDiscount('fixed', -20))
  const now = new Date('2026-12-20T00:00:00Z')
  assert.ok(withinReturnWindow('2026-12-10T00:00:00Z', now))
  assert.ok(!withinReturnWindow('2026-11-30T00:00:00Z', now))
})
