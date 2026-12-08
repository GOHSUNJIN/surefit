// Dashboard to-do list: what needs the owner's attention now, with one action each.
export default function TodoList({ items, loading, emptyText = 'Nothing needs you right now.', links = [] }) {
  const open = items.filter(i => i.count > 0)
  return (
    <section className="todo" aria-label="To do">
      <div className="todo__head">
        <h2 className="todo__title">To Do</h2>
        {!loading && <span className="todo__count">{open.length ? `${open.length} open` : 'All clear'}</span>}
      </div>
      {loading ? (
        <div className="todo__empty">Checking your store…</div>
      ) : open.length === 0 ? (
        <div className="todo__empty">{emptyText}</div>
      ) : (
        <ul className="todo__list">
          {open.map(i => (
            <li key={i.key} className={'todo__item' + (i.urgent ? ' is-urgent' : '')}>
              <span className="todo__num">{i.count}</span>
              <span className="todo__txt">
                <span className="todo__label">{i.label}</span>
                {i.hint && <span className="todo__hint">{i.hint}</span>}
              </span>
              <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={i.onClick}>{i.action}</button>
            </li>
          ))}
        </ul>
      )}
      {links.length > 0 && (
        <nav className="todo__links" aria-label="Shortcuts">
          {links.map(l => <button key={l.label} type="button" className="todo__link" onClick={l.onClick}>{l.label}</button>)}
        </nav>
      )}
    </section>
  )
}
