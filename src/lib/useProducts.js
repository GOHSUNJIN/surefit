import { useState, useEffect } from 'react'
import { supabase } from './supabase.js'
import { PRODUCTS as STATIC_PRODUCTS } from './products.js'

export function useProducts() {
  const [products, setProducts] = useState(STATIC_PRODUCTS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('products').select('*').order('id')
      .then(({ data, error }) => {
        if (!error && data?.length > 0) {
          // map is_new → new to match component expectations
          setProducts(data.map(p => ({ ...p, new: p.is_new })))
        }
        setLoading(false)
      })
  }, [])

  return { products, loading }
}
