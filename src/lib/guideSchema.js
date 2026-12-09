export const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL']
export const SHOE_SIZES    = ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45']

const APPAREL_SCHEMA = {
  // height and shoulder are optional: fill them in and the fit score checks length and shoulders too
  fields:        ['chest', 'waist', 'hip', 'shoulder', 'height'],
  optionalFields: ['shoulder', 'height'],
  labels:        { chest: 'Chest (cm)', waist: 'Waist (cm)', hip: 'Hip (cm)', shoulder: 'Shoulder (cm)', height: 'Height (cm)' },
  scoreFields:   ['chest', 'waist', 'hip'],
  hints: {
    XS: { chest: '84',  waist: '64', hip: '88'  },
    S:  { chest: '88',  waist: '68', hip: '92'  },
    M:  { chest: '92',  waist: '72', hip: '96'  },
    L:  { chest: '96',  waist: '76', hip: '100' },
    XL: { chest: '102', waist: '82', hip: '106' },
  },
  template: {
    XS: { chest: '80', waist: '62', hip: '86'  },
    S:  { chest: '84', waist: '66', hip: '90'  },
    M:  { chest: '88', waist: '70', hip: '94'  },
    L:  { chest: '92', waist: '74', hip: '98'  },
    XL: { chest: '96', waist: '78', hip: '102' },
  },
  sizes:         APPAREL_SIZES,
  templateLabel: 'Load Singapore Standard Sizes',
}

const PANTS_SCHEMA = {
  fields:        ['waist', 'hip', 'inseam'],
  labels:        { waist: 'Waist (cm)', hip: 'Hip (cm)', inseam: 'Inseam (cm)' },
  scoreFields:   ['waist', 'hip'],
  hints: {
    XS: { waist: '64', hip: '88',  inseam: '74' },
    S:  { waist: '68', hip: '92',  inseam: '76' },
    M:  { waist: '72', hip: '96',  inseam: '78' },
    L:  { waist: '76', hip: '100', inseam: '80' },
    XL: { waist: '80', hip: '104', inseam: '82' },
  },
  template: {
    XS: { waist: '62', hip: '86',  inseam: '74' },
    S:  { waist: '66', hip: '90',  inseam: '76' },
    M:  { waist: '70', hip: '94',  inseam: '78' },
    L:  { waist: '74', hip: '98',  inseam: '80' },
    XL: { waist: '78', hip: '102', inseam: '82' },
  },
  sizes:         APPAREL_SIZES,
  templateLabel: 'Load Singapore Standard Sizes',
}

const SHORTS_SCHEMA = {
  fields:        ['waist', 'hip'],
  labels:        { waist: 'Waist (cm)', hip: 'Hip (cm)' },
  scoreFields:   ['waist', 'hip'],
  hints: {
    XS: { waist: '64', hip: '88'  },
    S:  { waist: '68', hip: '92'  },
    M:  { waist: '72', hip: '96'  },
    L:  { waist: '76', hip: '100' },
    XL: { waist: '80', hip: '104' },
  },
  template: {
    XS: { waist: '62', hip: '86'  },
    S:  { waist: '66', hip: '90'  },
    M:  { waist: '70', hip: '94'  },
    L:  { waist: '74', hip: '98'  },
    XL: { waist: '78', hip: '102' },
  },
  sizes:         APPAREL_SIZES,
  templateLabel: 'Load Singapore Standard Sizes',
}

export const GUIDE_SCHEMAS = {
  Outerwear: APPAREL_SCHEMA,
  Knitwear:  APPAREL_SCHEMA,
  Dresses:   APPAREL_SCHEMA,
  Shirting:  APPAREL_SCHEMA,
  Suiting:   APPAREL_SCHEMA,
  Denim:     PANTS_SCHEMA,
  Trousers:  PANTS_SCHEMA,
  Shorts:    SHORTS_SCHEMA,
  Shoes: {
    fields:        ['uk', 'us', 'foot_length'],
    labels:        { uk: 'UK', us: 'US', foot_length: 'Length (cm)' },
    scoreFields:   [],
    noFitScore:    true,
    hints: {
      '35': { uk: '2.5', us: '5',   foot_length: '22.0' },
      '36': { uk: '3.5', us: '6',   foot_length: '22.5' },
      '37': { uk: '4',   us: '6.5', foot_length: '23.5' },
      '38': { uk: '5',   us: '7.5', foot_length: '24.0' },
      '39': { uk: '6',   us: '8.5', foot_length: '24.5' },
      '40': { uk: '6.5', us: '9',   foot_length: '25.5' },
      '41': { uk: '7',   us: '9.5', foot_length: '26.0' },
      '42': { uk: '8',   us: '10',  foot_length: '26.5' },
      '43': { uk: '9',   us: '11',  foot_length: '27.5' },
      '44': { uk: '10',  us: '12',  foot_length: '28.0' },
      '45': { uk: '11',  us: '13',  foot_length: '28.5' },
    },
    template: {
      '36': { uk: '3.5', us: '6',   foot_length: '22.5' },
      '37': { uk: '4',   us: '6.5', foot_length: '23.5' },
      '38': { uk: '5',   us: '7.5', foot_length: '24.0' },
      '39': { uk: '6',   us: '8.5', foot_length: '24.5' },
      '40': { uk: '6.5', us: '9',   foot_length: '25.5' },
      '41': { uk: '7',   us: '9.5', foot_length: '26.0' },
      '42': { uk: '8',   us: '10',  foot_length: '26.5' },
      '43': { uk: '9',   us: '11',  foot_length: '27.5' },
    },
    sizes:         SHOE_SIZES,
    templateLabel: 'Load Standard Shoe Sizes',
  },
}

export function getSchema(category) {
  return GUIDE_SCHEMAS[category] || GUIDE_SCHEMAS.Outerwear
}

export function getSizes(category) {
  return getSchema(category).sizes
}

// Fields worth showing for a chart: optional ones only when the chart fills them in
export function visibleFields(schema, guide) {
  const opt = schema?.optionalFields || []
  const rows = guide ? Object.values(guide).filter(r => r && typeof r === 'object') : []
  return (schema?.fields || []).filter(f => !opt.includes(f) || rows.some(r => String(r[f] ?? '').trim()))
}
