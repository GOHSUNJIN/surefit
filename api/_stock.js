// Shared stock helpers for API routes. Prefixed with _ so Vercel does not
// deploy it as its own serverless function.

export const MAX_QTY_PER_LINE = 10
export const CART_TTL_MINUTES = 20

// Whole number from 1 to MAX_QTY_PER_LINE, or null if invalid.
export function cleanQty(raw) {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 1 || n > MAX_QTY_PER_LINE) return null
  return n
}

// Works out which stock bucket a cart line draws from.
// Returns null when the product does not track stock for this line
// (unlimited), otherwise { size, color } to pass to reserve_stock /
// release_stock.
export function stockTarget(prod, size, color) {
  if (!prod) return null
  if (color && prod.variants?.length) {
    const variant = prod.variants.find(v => v.color === color)
    if (!variant) return null
    const ss = variant.size_stock
    const tracksSize = ss && Object.keys(ss).length > 0 && size && ss[size] !== undefined
    if (!tracksSize) return null
    return { size, color }
  }
  const hasSizeStock = prod.size_stock && Object.keys(prod.size_stock).length > 0
  const sizeInStock = hasSizeStock && size && prod.size_stock[size] !== undefined
  const hasQtyStock = prod.stock_qty !== null && prod.stock_qty !== undefined
  if (!hasSizeStock && !hasQtyStock) return null
  if (hasSizeStock && !sizeInStock) return null
  return { size: sizeInStock ? size : null, color: null }
}

// Every size a product is sold in, or null if the product doesn't list any.
export function productSizes(prod) {
  if (!prod) return null
  const fromVariants = (prod.variants || []).flatMap(v => [...(v.sizes || []), ...Object.keys(v.size_stock || {})])
  const all = [...fromVariants, ...(prod.sizes || []), ...Object.keys(prod.size_stock || {})]
  return all.length ? [...new Set(all)] : null
}

export const PRODUCT_STOCK_COLUMNS = 'id, name, owner_id, published, stock_qty, size_stock, sizes, variants'

// Put stock back for order rows that are being cancelled. Only call this for
// orders that were holding stock (pending or confirmed).
export async function releaseOrderStock(supabaseAdmin, orders) {
  const ids = [...new Set(orders.map(o => o.product_id).filter(Boolean))]
  if (!ids.length) return
  const { data: prods } = await supabaseAdmin.from('products').select(PRODUCT_STOCK_COLUMNS).in('id', ids)
  const map = Object.fromEntries((prods || []).map(p => [p.id, p]))
  for (const o of orders) {
    const target = stockTarget(map[o.product_id], o.size, o.color)
    if (!target || !(o.quantity > 0)) continue
    const { error } = await supabaseAdmin.rpc('release_stock', {
      p_id: String(o.product_id), p_qty: o.quantity, p_size: target.size, p_color: target.color,
    })
    if (error) console.error('[releaseOrderStock]', error)
  }
}
