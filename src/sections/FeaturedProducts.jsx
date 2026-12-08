import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { effectivePrice } from '../lib/products.js'
import ProductThumb from '../components/ProductThumb.jsx'

// Landing strip: up to four featured pieces. Fit scores stay locked for guests.
export function FeaturedProducts({ onSignUp }) {
  const [picks, setPicks] = useState([])
  useEffect(() => {
    supabase.from('products').select('*').eq('featured', true).neq('published', false).limit(4)
      .then(async ({ data }) => {
        const featured = data || []
        if (featured.length >= 4) { setPicks(featured); return }
        const { data: latest } = await supabase.from('products').select('*').neq('published', false).order('created_at', { ascending: false }).limit(8)
        const extra = (latest || []).filter(p => !featured.some(f => f.id === p.id))
        setPicks([...featured, ...extra].slice(0, 4))
      })
  }, [])
  if (!picks.length) return null
  return (
    <>
      <div className="shead"><div className="shead__kicker">In the catalog</div><h2 className="shead__title">See it on <em>real pieces.</em></h2></div>
      <div className="lfeat">
        <div className="lfeat__grid">
          {picks.map(p => {
            const onSale = effectivePrice(p) !== p.price
            const tag = onSale ? 'Sale' : p.is_new ? 'New' : null
            return (
              <Link key={p.id} to={`/product/${p.id}`} className="ftile">
                <ProductThumb product={p} className="ftile__visual" hanClass="ftile__han">
                  {tag && <span className="ftile__tag">{tag}</span>}
                  <span className="ftile__fit"><span className="ftile__fit-num">—</span><span className="ftile__fit-lbl">Fit · locked</span></span>
                </ProductThumb>
                <div className="ftile__meta">
                  <div className="ftile__brand">{p.brand}</div>
                  <div className="ftile__name">{p.name}</div>
                  <div className="ftile__price">S${effectivePrice(p)}</div>
                </div>
              </Link>
            )
          })}
        </div>
        <div className="lfeat__foot"><span>Fit scores unlock when you build your body twin.</span><button className="lfeat__link" onClick={onSignUp}>Build your twin →</button></div>
      </div>
    </>
  )
}
