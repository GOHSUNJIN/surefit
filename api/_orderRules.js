// Pure order rules, shared by the API and the tests.

// Which status an order may move to from each status. One step back is
// allowed as an undo. Cancelled and returned are final: cancelling gives the
// stock back, so reopening would sell it twice. Returned only comes from an
// approved return request.
export const STATUS_MOVES = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled', 'pending'],
  shipped: ['delivered', 'cancelled', 'confirmed'],
  delivered: ['shipped'],
  cancelled: [],
  returned: [],
}

export function canMoveStatus(from, to) {
  return (STATUS_MOVES[from] || []).includes(to)
}

export const RETURN_WINDOW_DAYS = 14
export const PENDING_ORDER_LIMIT = 3
export const PENDING_EXPIRY_HOURS = 72

export function withinReturnWindow(deliveredAt, now = new Date()) {
  if (!deliveredAt) return false
  return now - new Date(deliveredAt) <= RETURN_WINDOW_DAYS * 24 * 3600 * 1000
}

// Discount code values sellers and staff may set.
export function validDiscount(type, value) {
  const v = Number(value)
  if (!Number.isFinite(v)) return false
  if (type === 'percent') return v >= 1 && v <= 90
  if (type === 'fixed') return v > 0 && v <= 10000
  return false
}

const round2 = n => Math.round(n * 100) / 100

// Totals for one checkout. lines: [{ ownerId, unitPrice, qty }].
// code: { type, value, scope, ownerId } or null. fees: { [ownerId]: fee }.
// Returns per-line discount and total, the discount, delivery and grand total.
export function priceOrder(lines, code, fees, defaultFee = 4.99) {
  const applies = l => code && (code.scope === 'global' || l.ownerId === code.ownerId)
  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.qty, 0))
  const applicable = round2(lines.filter(applies).reduce((s, l) => s + l.unitPrice * l.qty, 0))
  let discount = 0
  if (code && applicable > 0) {
    discount = code.type === 'percent'
      ? round2(applicable * code.value / 100)
      : Math.min(round2(Number(code.value)), applicable)
  }
  // Split the discount across lines by value; the last line takes the rounding.
  const appl = lines.map((l, i) => ({ l, i })).filter(x => applies(x.l))
  const lineDiscount = lines.map(() => 0)
  let given = 0
  appl.forEach(({ l, i }, k) => {
    const share = k === appl.length - 1 ? round2(discount - given) : round2(discount * (l.unitPrice * l.qty) / applicable)
    lineDiscount[i] = share
    given = round2(given + share)
  })
  const owners = [...new Set(lines.map(l => l.ownerId || '__unknown__'))]
  const feeFor = o => (o !== '__unknown__' && fees[o] != null ? Math.max(0, Number(fees[o])) : defaultFee)
  const delivery = round2(owners.reduce((s, o) => s + feeFor(o), 0))
  return {
    subtotal,
    discount,
    delivery,
    total: round2(subtotal - discount + delivery),
    lines: lines.map((l, i) => ({ discount: lineDiscount[i], total: round2(Math.max(0, l.unitPrice * l.qty - lineDiscount[i])) })),
    feeFor,
  }
}
