import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'

const parseGuide = (g) => {
  if (!g) return null
  if (typeof g === 'string') { try { return JSON.parse(g) } catch { return null } }
  return typeof g === 'object' ? g : null
}
const hasFilledGuide = (g) => {
  const obj = parseGuide(g)
  return obj && Object.values(obj).some(row =>
    row && typeof row === 'object' && [row.chest, row.waist, row.hip].some(v => String(v ?? '').trim())
  )
}

export function useProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [sizeGuideMap, setSizeGuideMap] = useState({})

  useEffect(() => {
    supabase.from('products').select('*').neq('published', false).order('id')
      .then(async ({ data, error }) => {
        if (!error && data?.length > 0) {
          const withColour = data.filter(p => p.variants?.length > 0 || p.swatches?.length > 0)
          const ownerIds = [...new Set(withColour.map(p => p.owner_id).filter(Boolean))]
          const { data: profiles } = await supabase.from('profiles')
            .select('user_id, default_size_guide')
            .in('user_id', ownerIds)
          const guideMap = Object.fromEntries((profiles || []).map(p => [p.user_id, p.default_size_guide]))
          setSizeGuideMap(guideMap)
          setProducts(
            withColour
              .map(p => ({ ...p, new: p.is_new }))
              .filter(p => hasFilledGuide(p.size_guide) || hasFilledGuide(guideMap[p.owner_id]))
          )
        }
        setLoading(false)
      })
  }, [])

  return { products, loading, sizeGuideMap }
}
