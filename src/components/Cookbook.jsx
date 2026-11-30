import { stoveLabel } from './Bits.jsx'

export const fmtTime = (sec) => {
  if (!sec) return ''
  if (sec < 60) return `${sec} sec`
  if (sec < 3600) return `${Math.round(sec / 60)} min`
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60)
  return m ? `${h} h ${m} min` : `${h} h`
}

export const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

export function CoverSheet({ count, by }) {
  return (
    <section className="sheet cover">
      <p className="r-no">AVORÉL</p>
      <h1>My Cookbook</h1>
      <div className="rule" />
      <p className="cover-sub">{count} {count === 1 ? 'recipe' : 'recipes'}, cooked step by step</p>
      {by && <p className="cover-by">Compiled for {by}</p>}
      <p className="cover-date">{fmtDate(new Date())}</p>
    </section>
  )
}

export function ContentsSheet({ meals }) {
  return (
    <section className="sheet toc">
      <h2>Contents</h2>
      <ol>
        {meals.map((m, i) => (
          <li key={m.id}><a href={`#r-${m.id}`}><span className="n">{String(i + 1).padStart(2, '0')}</span><span className="t">{m.title || m.dish}</span><span className="d">{m.servings} {m.servings === 1 ? 'person' : 'people'}</span></a></li>
        ))}
      </ol>
    </section>
  )
}

export function RecipeSheet({ m, n, by }) {
  const steps = m.steps || []
  const timed = steps.reduce((a, s) => a + (s.timer_seconds || 0), 0)
  const meta = [
    ['Serves', `${m.servings} ${m.servings === 1 ? 'person' : 'people'}`],
    ['Cooked on', stoveLabel(m.stove)],
    m.time_pref && ['Time', m.time_pref],
    timed > 0 && ['Timed cooking', fmtTime(timed)],
    m.spice && ['Spice', m.spice],
    m.skill && ['Level', m.skill],
  ].filter(Boolean)
  return (
    <section className="sheet recipe" id={`r-${m.id}`}>
      {n ? <p className="r-no">Recipe {String(n).padStart(2, '0')}</p> : <p className="r-no">AVORÉL recipe</p>}
      <h2>{m.title || m.dish}</h2>
      {by && <p className="r-by">Shared by {by}</p>}
      {m.intro && <p className="r-intro">{m.intro}</p>}
      <dl className="r-meta">{meta.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

      <h3>Ingredients</h3>
      <ul className="r-ing">
        {(m.ingredients || []).map((g, i) => <li key={i}><b>{g.quantity}</b> {g.name}{g.note ? <em> ({g.note})</em> : null}</li>)}
      </ul>

      <h3>Method</h3>
      <ol className="r-steps">
        {steps.map((s) => (
          <li key={s.idx}>
            <h4>{s.title}</h4>
            <p>{s.instruction}</p>
            {(s.heat || s.timer_seconds) && <p className="r-line"><b>{[s.heat, s.timer_seconds ? `Timer ${fmtTime(s.timer_seconds)}` : null].filter(Boolean).join('  ·  ')}</b></p>}
            {s.tip && <p className="r-tip"><b>Tip.</b> {s.tip}</p>}
            {s.warning && <p className="r-warn"><b>Careful.</b> {s.warning}</p>}
          </li>
        ))}
      </ol>

      <div className="r-notes"><h3>Cook’s notes</h3><i /><i /><i /></div>
      <p className="r-foot">AVORÉL · Cooked on {fmtDate(m.updated_at || m.created_at || new Date())}</p>
    </section>
  )
}
