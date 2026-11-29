import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth.jsx'
import { listKitchens, deleteKitchen } from '../lib/api'
import { Logo, Page, Flame, stoveLabel } from '../components/Bits.jsx'

export default function Dashboard() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')
  const name = user?.user_metadata?.display_name || user?.email?.split('@')[0]

  useEffect(() => { listKitchens().then(setItems).catch((e) => setErr(e.message)) }, [])
  async function remove(id) {
    if (!confirm('Delete this kitchen?')) return
    await deleteKitchen(id); setItems((x) => x.filter((k) => k.id !== id))
  }
  return (
    <Page className="dash">
      <header className="topbar">
        <Logo height={30} />
        <button className="btn ghost sm" onClick={async () => { await supabase.auth.signOut(); nav('/') }}>Log out</button>
      </header>
      <section className="dash-hero">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>Hello, {name}.<br /><em>What are we cooking?</em></motion.h1>
        <Link to="/kitchen/new" className="btn primary lg enter"><Flame size={18} /> Enter Kitchen</Link>
      </section>
      <section className="list">
        <h3>Your recent kitchens</h3>
        {err && <p className="note err">{err}</p>}
        {items === null && !err && <div className="spinner" />}
        {items?.length === 0 && <p className="muted">Nothing yet. Your first meal is one tap away.</p>}
        <div className="grid">
          {items?.map((k, i) => (
            <motion.div key={k.id} className="card kcard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }}>
              <h4>{k.title || k.dish}</h4>
              <p className="muted">{stoveLabel(k.stove)} · {k.servings} {k.servings === 1 ? 'person' : 'people'}</p>
              <div className="progress"><span style={{ width: `${k.total_steps ? Math.round((k.current_step / k.total_steps) * 100) : 0}%` }} /></div>
              <div className="row">
                <Link to={`/cook/${k.id}`} className="btn primary sm">{k.status === 'finished' ? 'Cook again' : k.status === 'cooking' ? 'Resume' : 'Start'}</Link>
                <button className="btn ghost sm" onClick={() => remove(k.id)}>Delete</button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
    </Page>
  )
}
