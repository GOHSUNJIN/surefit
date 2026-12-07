export const TONE_MAP = {
  Outerwear: '#3a3530',
  Knitwear:  '#6f5a48',
  Dresses:   '#7a5c5a',
  Shirting:  '#5a6168',
  Denim:     '#3f4a5c',
  Suiting:   '#2c2a28',
  Trousers:  '#4a4438',
  Shorts:    '#4a4438',
  Shoes:     '#5c5048',
}

// Redesign placeholders: a muted tone and Hangul category label stand in for
// products that don't have a photo yet.
export const RD_TONE = {
  Outerwear: '#3a3530', Knitwear: '#6f5a48', Dresses: '#7a5c5a', Shirting: '#5a6168',
  Denim: '#3f4a5c', Suiting: '#2c2a28', Trousers: '#4a4438', Shorts: '#4a4438', Shoes: '#5c5048',
}
export const HAN_MAP = {
  Outerwear: '외투', Knitwear: '니트', Dresses: '원피스', Shirting: '셔츠',
  Denim: '데님', Suiting: '정장', Trousers: '바지', Shorts: '바지', Shoes: '신발',
}

export function effectivePrice(p) {
  if (p?.sale_price != null && (!p.sale_ends_at || new Date(p.sale_ends_at) > new Date())) return p.sale_price
  return p?.price
}
