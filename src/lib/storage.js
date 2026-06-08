export const STORAGE_KEYS = {
  unit:           (userId) => `sf_unit_${userId}`,
  recentlyViewed: (userId) => userId ? `sf_recently_viewed_${userId}` : 'sf_recently_viewed',
  bizOnboarded:   (userId) => `sf_biz_onboarded_${userId}`,
  revenueGoal:    () => 'sf_revenue_goal',
  cart:           () => 'sf_cart',
}

export function storageGet(key, fallback = null) {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}

export function storageSet(key, value) {
  try { localStorage.setItem(key, value) } catch {}
}

export function storageRemove(key) {
  try { localStorage.removeItem(key) } catch {}
}

export function getUnit(userId) {
  return storageGet(STORAGE_KEYS.unit(userId)) === 'imperial' ? 'in' : 'cm'
}

export function setUnit(userId, unit) {
  storageSet(STORAGE_KEYS.unit(userId), unit === 'in' ? 'imperial' : 'metric')
}
