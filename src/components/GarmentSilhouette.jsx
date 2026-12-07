import { HAN_MAP } from '../lib/products.js'

// Placeholder for products without a photo: the redesign's textured tone
// layer with the category written in Hangul. The parent provides the tone.
export function GarmentSilhouette({ type }) {
  return (
    <>
      <div className="pcard__layer" aria-hidden="true" />
      <span className="pcard__han" aria-hidden="true">{HAN_MAP[type] || '옷'}</span>
    </>
  )
}
