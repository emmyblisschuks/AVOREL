import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getShared, copyShared } from '../lib/api'
import { Logo, Page, Icon } from '../components/Bits.jsx'
import { RecipeSheet } from '../components/Cookbook.jsx'

export default function SharedMeal() {
  const { token } = useParams()
  const nav = useNavigate()
  const [meal, setMeal] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getShared(token).then(setMeal).catch((e) => setErr(e.message))
  }, [token])

  useEffect(() => {
    if (!meal) return
    const old = document.title
    document.title = `${meal.title || meal.dish} - AVORÉL`
    return () => { document.title = old }
  }, [meal])

  async function save(andCook) {
    setBusy(true); setErr('')
    try { const id = await copyShared(token); nav(andCook ? `/cook/${id}` : '/kitchen') } catch (e) { setErr(e.message); setBusy(false) }
  }

  return (
    <Page className="bookpage">
      <header className="topbar no-print"><Logo height={28} to="/kitchen" /><Link to="/kitchen" className="btn ghost sm">My kitchens</Link></header>
      {err && !meal && <div className="center-col"><p className="note err">{err}</p><Link to="/kitchen" className="btn primary">Go to my kitchens</Link></div>}
      {!meal && !err && <div className="spinner" />}
      {meal && (
        <>
          <div className="book-bar no-print">
            <p className="muted">{meal.is_owner ? 'This is your own meal, shared by link.' : `${meal.author ? meal.author + ' shared this meal with you.' : 'A meal shared with you.'}`}</p>
            <div className="row">
              {!meal.is_owner && <button className="btn primary" disabled={busy} onClick={() => save(true)}>{busy ? 'Saving…' : 'Save and cook it'}</button>}
              {!meal.is_owner && <button className="btn ghost" disabled={busy} onClick={() => save(false)}>Save to my kitchens</button>}
              <button className="btn ghost" onClick={() => window.print()}><Icon name="download" size={18} /> Save as PDF</button>
            </div>
          </div>
          {err && <p className="note err bookmsg">{err}</p>}
          <article className="book"><RecipeSheet m={meal} n={0} by={meal.is_owner ? null : meal.author} /></article>
        </>
      )}
    </Page>
  )
}
