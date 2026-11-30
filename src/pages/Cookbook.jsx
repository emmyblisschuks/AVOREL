import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { getMealsForBook } from '../lib/api'
import { Logo, Page, Icon } from '../components/Bits.jsx'
import { CoverSheet, ContentsSheet, RecipeSheet } from '../components/Cookbook.jsx'

export default function Cookbook() {
  const { user } = useAuth()
  const [sp] = useSearchParams()
  const [meals, setMeals] = useState(null)
  const [err, setErr] = useState('')
  const ids = (sp.get('ids') || '').split(',').filter(Boolean)
  const name = user?.user_metadata?.display_name || user?.email?.split('@')[0]

  useEffect(() => {
    getMealsForBook(ids.length ? ids : null).then(setMeals).catch((e) => setErr(e.message))
    // eslint-disable-next-line
  }, [sp.get('ids')])

  // The document title becomes the PDF file name in the print dialog.
  useEffect(() => {
    if (!meals?.length) return
    const old = document.title
    document.title = meals.length === 1 ? `${meals[0].title || meals[0].dish} - AVORÉL` : 'AVORÉL Cookbook'
    return () => { document.title = old }
  }, [meals])

  const multi = (meals?.length || 0) > 1
  return (
    <Page className="bookpage">
      <header className="topbar no-print"><Logo height={28} to="/kitchen" /><Link to="/kitchen" className="btn ghost sm">Back</Link></header>
      {err && <p className="note err bookmsg">{err}</p>}
      {meals === null && !err && <div className="spinner" />}
      {meals?.length === 0 && <div className="center-col"><p className="muted">No completed meals to export yet.</p><Link to="/kitchen" className="btn primary">Back to kitchens</Link></div>}
      {meals?.length > 0 && (
        <>
          <div className="book-bar no-print">
            <p className="muted">{multi ? `${meals.length} recipes ready.` : 'Recipe ready.'} Tap Save as PDF, then choose “Save as PDF” as the destination.</p>
            <button className="btn primary" onClick={() => window.print()}><Icon name="download" size={18} /> Save as PDF</button>
          </div>
          <article className="book">
            {multi && <CoverSheet count={meals.length} by={name} />}
            {multi && <ContentsSheet meals={meals} />}
            {meals.map((m, i) => <RecipeSheet key={m.id} m={m} n={multi ? i + 1 : 0} />)}
          </article>
        </>
      )}
    </Page>
  )
}
