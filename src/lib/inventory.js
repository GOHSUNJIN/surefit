// getSizeStock: returns the tracked qty for a specific size, or null if no tracking
export function getSizeStock(product, activeVariant, size) {
  if (activeVariant?.size_stock && Object.keys(activeVariant.size_stock).length > 0) {
    const qty = activeVariant.size_stock[size]
    return qty === undefined ? null : qty
  }
  if (product.size_stock && Object.keys(product.size_stock).length > 0) {
    const qty = product.size_stock[size]
    return qty === undefined ? null : qty
  }
  return null
}

// productHasSize: true if the product has available stock for the given size
export function productHasSize(p, size) {
  if (!size) return true
  if (p.variants?.length) {
    return p.variants.some(v => {
      if (!(v.sizes || []).includes(size)) return false
      if (!v.size_stock || !Object.keys(v.size_stock).length) return true
      return (v.size_stock[size] ?? 1) > 0
    })
  }
  if (!(p.sizes || []).includes(size)) return false
  if (!p.size_stock || !Object.keys(p.size_stock).length) return true
  return (p.size_stock[size] ?? 1) > 0
}

// productHasAnyStock: true if any size/variant has positive stock (or no tracking)
export function productHasAnyStock(p) {
  if (p.variants?.length) {
    return p.variants.some(v => {
      if (!v.size_stock || !Object.keys(v.size_stock).length) return true
      return Object.values(v.size_stock).some(qty => typeof qty === 'number' && qty > 0)
    })
  }
  if (!p.size_stock || !Object.keys(p.size_stock).length) return true
  return Object.values(p.size_stock).some(qty => typeof qty === 'number' && qty > 0)
}

// getLowestStock: returns the lowest positive tracked qty across all sizes/variants, or null
export function getLowestStock(product) {
  if (product.variants?.length) {
    let lowest = Infinity
    for (const v of product.variants) {
      if (!v.size_stock) continue
      for (const qty of Object.values(v.size_stock)) {
        if (typeof qty === 'number' && qty > 0 && qty < lowest) lowest = qty
      }
    }
    return lowest < Infinity ? lowest : null
  }
  if (product.size_stock && Object.keys(product.size_stock).length) {
    const stocks = Object.values(product.size_stock).filter(v => typeof v === 'number' && v > 0)
    return stocks.length ? Math.min(...stocks) : null
  }
  return null
}
