import { useEffect } from 'react'

function tag(prop, name, value) {
  let el = document.querySelector(`meta[${prop}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(prop, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value || '')
}

const DEFAULT_DESC = 'Browse a curated catalog, save pieces you love, and try them on with your body twin — before you buy.'
const SITE = 'SureFit'
const DEFAULT_TITLE = `${SITE} — Virtual Try-On for the Way You Actually Shop`

export function useMetaTags({ title, description, image, type = 'website', price, currency = 'SGD' } = {}) {
  useEffect(() => {
    const full = title ? `${title} — ${SITE}` : DEFAULT_TITLE
    const desc = description || DEFAULT_DESC
    const img = image || ''

    document.title = full
    tag('name',     'description',         desc)
    tag('property', 'og:title',            full)
    tag('property', 'og:description',      desc)
    tag('property', 'og:image',            img)
    tag('property', 'og:url',              window.location.href)
    tag('property', 'og:type',             type)
    tag('property', 'og:site_name',        SITE)
    tag('name',     'twitter:card',        img ? 'summary_large_image' : 'summary')
    tag('name',     'twitter:title',       full)
    tag('name',     'twitter:description', desc)
    if (img) tag('name', 'twitter:image', img)
    if (price) {
      tag('property', 'og:price:amount',       String(price))
      tag('property', 'og:price:currency',     currency)
      tag('property', 'product:price:amount',  String(price))
      tag('property', 'product:price:currency',currency)
    }

    return () => { document.title = DEFAULT_TITLE }
  }, [title, description, image, type, price, currency])
}
