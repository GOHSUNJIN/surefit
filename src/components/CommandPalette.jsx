import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { navItemsFor } from '../sections/Nav.jsx'

const SEARCH = <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><circle cx="7.5" cy="7.5" r="6" /><path d="M12 12l4 4" strokeLinecap="round" /></svg>

// ⌘K / Ctrl+K palette: pages, actions and products.
export default function CommandPalette({ open, onClose, user, plan, theme, onThemeChange, onEditTwin, onOpenAccount, onOpenCart }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [shown, setShown] = useState(false)
  const [products, setProducts] = useState(null)
  const inputRef = useRef(null)
  const isPortal = plan === 'business' || plan === 'admin' || plan === 'master'

  useEffect(() => {
    if (!open) { setShown(false); setQ(''); setSel(0); return }
    const id = requestAnimationFrame(() => { setShown(true); inputRef.current?.focus() })
    if (products === null) {
      supabase.from('products').select('id, name, brand').neq('published', false).limit(400)
        .then(({ data }) => setProducts(data || []))
    }
    return () => cancelAnimationFrame(id)
  }, [open, products])

  const all = useMemo(() => {
    const items = navItemsFor(plan, user)
      .filter(i => i.to)
      .map(i => ({ type: 'Go to', label: i.label, run: () => navigate(i.to) }))
    if (user && !isPortal) {
      items.push({ type: 'Action', label: 'Edit body twin', run: () => onEditTwin?.() })
      items.push({ type: 'Action', label: 'Open bag', run: () => onOpenCart?.() })
    }
    if (user) items.push({ type: 'Action', label: 'Account settings', run: () => onOpenAccount?.() })
    items.push({ type: 'Theme', label: theme === 'onyx' ? 'Switch to light mode' : 'Switch to dark mode', run: () => onThemeChange?.(theme === 'onyx' ? 'light' : 'onyx') })
    for (const p of products || []) {
      items.push({ type: 'Product', label: p.name, sub: p.brand, run: () => navigate(`/product/${p.id}`) })
    }
    return items
  }, [plan, user, isPortal, theme, products, navigate, onEditTwin, onOpenCart, onOpenAccount, onThemeChange])

  const ql = q.trim().toLowerCase()
  const results = !ql
    ? all.filter(i => i.type !== 'Product').slice(0, 9)
    : all.filter(i => `${i.label} ${i.sub || ''}`.toLowerCase().includes(ql)).slice(0, 14)

  const run = (item) => { onClose(); item?.run() }

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(results.length - 1, s + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); run(results[sel]) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }

  if (!open) return null
  return createPortal(
    <div className={'cmdk' + (shown ? ' in' : '')} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="cmdk__panel" role="dialog" aria-modal="true" aria-label="Search">
        <div className="cmdk__inputrow">
          {SEARCH}
          <input
            ref={inputRef}
            className="cmdk__input"
            placeholder="Search products, pages and actions…"
            autoComplete="off"
            aria-label="Search"
            value={q}
            onChange={e => { setQ(e.target.value); setSel(0) }}
            onKeyDown={onKey}
          />
          <button className="cmdk__esc" onClick={onClose}>Esc</button>
        </div>
        <div className="cmdk__list" role="listbox">
          {results.length ? results.map((r, i) => (
            <button key={`${r.type}-${r.label}-${i}`} role="option" aria-selected={i === sel} className={'cmdk__item' + (i === sel ? ' is-sel' : '')} onMouseEnter={() => setSel(i)} onClick={() => run(r)}>
              <span className="cmdk__itype">{r.type}</span>
              <span className="cmdk__ilabel">{r.label}</span>
              {r.sub && <span className="cmdk__isub">{r.sub}</span>}
              <span className="cmdk__ent">↵</span>
            </button>
          )) : <div className="cmdk__empty">No matches for “{q}”</div>}
        </div>
      </div>
    </div>,
    document.body,
  )
}
