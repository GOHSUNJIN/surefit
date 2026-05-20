import { Link } from 'react-router-dom'
import { GarmentSilhouette } from '../components/GarmentSilhouette.jsx'

export function Catalog() {
  const cats = [
    { n: '01', name: 'Outerwear', count: 312, tone: '#2a2622', han: '아우터' },
    { n: '02', name: 'Knitwear',  count: 248, tone: '#a98c5e', han: '니트'  },
    { n: '03', name: 'Dresses',   count: 196, tone: '#7a1f24', han: '드레스' },
    { n: '04', name: 'Shirting',  count: 274, tone: '#9c8f6f', han: '셔츠'  },
    { n: '05', name: 'Denim',     count: 182, tone: '#5a7493', han: '데님'  },
    { n: '06', name: 'Suiting',   count: 141, tone: '#3d3128', han: '수트'  },
  ]
  return (
    <section className="cat" id="catalog">
      <div className="section__head section__head--split">
        <div>
          <div className="section__kicker">
            <span>CATALOG</span>
          </div>
          <h2 className="section__title">
            <span>Twelve hundred pieces.</span>
            <span className="section__title-italic">All on you.</span>
          </h2>
        </div>
        <p className="section__sub">
          Curated from independent labels and major houses. New drops every Thursday.
        </p>
      </div>
      <div className="cat__grid">
        {cats.map(c => (
          <Link className="cat__card" key={c.n} to={`/catalog?category=${encodeURIComponent(c.name)}`} style={{ '--cat-tone': c.tone }}>
            <div className="cat__num">{c.n}</div>
            <div className="cat__visual">
              <div className="cat__visual-inner" />
              <GarmentSilhouette type={c.name} />
              <span className="cat__han">{c.han}</span>
              <span className="cat__placeholder">model · {c.name.toLowerCase()}</span>
            </div>
            <div className="cat__meta">
              <span className="cat__name">{c.name}</span>
              <span className="cat__count">{c.count} styles →</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
