import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'

export function useProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('products').select('*').neq('published', false).order('id')
      .then(({ data, error }) => {
        if (!error && data?.length > 0) {
          setProducts(data.map(p => ({ ...p, new: p.is_new })).filter(p => p.variants?.length > 0 || p.swatches?.length > 0))
        }
        setLoading(false)
      })
  }, [])

  return { products, loading }
}
