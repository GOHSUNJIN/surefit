export function Quote() {
  return (
    <section className="quote">
      <div className="quote__inner">
        <div className="quote__mark">"</div>
        <blockquote className="quote__text">
          The first try-on tool that didn't lie to me. I sized down once, and the
          coat arrived cut exactly the way the preview said it would.
        </blockquote>
        <div className="quote__by">
          <div className="quote__avatar" />
          <div>
            <div className="quote__name">Iris Mehta</div>
            <div className="quote__role">EDITOR · FOLIO QUARTERLY · MEMBER '24</div>
          </div>
        </div>
      </div>
      <div className="quote__stats">
        <div className="quote__stat">
          <div className="quote__stat-num">94<span>%</span></div>
          <div className="quote__stat-lbl">Would not buy without it</div>
        </div>
        <div className="quote__stat">
          <div className="quote__stat-num">4.9<span>/5</span></div>
          <div className="quote__stat-lbl">App Store · 18,400 reviews</div>
        </div>
        <div className="quote__stat">
          <div className="quote__stat-num">12s</div>
          <div className="quote__stat-lbl">Average render time</div>
        </div>
      </div>
    </section>
  )
}
