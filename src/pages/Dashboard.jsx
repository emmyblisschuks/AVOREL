import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth.jsx'
import { listKitchens, deleteKitchen, shareKitchen, unshareKitchen } from '../lib/api'
import { peekNext } from '../lib/next.js'
import { Logo, Page, Flame, Icon, stoveLabel } from '../components/Bits.jsx'
import { fmtDate } from '../components/Cookbook.jsx'

function ShareDialog({ k, onClose, onStopped, onShared }) {
  const [token, setToken] = useState(null)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)
  useEffect(() => { shareKitchen(k.id).then((t) => { setToken(t); onShared(k.id, t) }).catch((e) => setErr(e.message)) }, [k.id])
  const link = token ? `${window.location.origin}/meal/${token}` : ''
  const title = k.title || k.dish

  async function copy() {
    try { await navigator.clipboard.writeText(link) } catch {
      const el = document.getElementById('share-link'); el?.select(); document.execCommand?.('copy')
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }
  async function stop() {
    if (!confirm('Stop sharing? The old link will stop working.')) return
    try { await unshareKitchen(k.id); onStopped(k.id); onClose() } catch (e) { setErr(e.message) }
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="card modal" role="dialog" aria-label="Share meal" onClick={(e) => e.stopPropagation()}>
        <div className="row between"><h3>Share “{title}”</h3><button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
        <p className="muted">Anyone with this link can open the meal after they log in or create an account.</p>
        {err && <p className="note err">{err}</p>}
        {!token && !err && <div className="spinner" />}
        {token && (
          <>
            <div className="linkbox"><input id="share-link" readOnly value={link} onFocus={(e) => e.target.select()} /><button className="btn primary sm" onClick={copy}><Icon name="copy" size={16} /> {copied ? 'Copied' : 'Copy'}</button></div>
            <div className="row">
              {navigator.share && <button className="btn ghost sm" onClick={() => navigator.share({ title: `${title} on AVORÉL`, text: `Cook ${title} with me on AVORÉL`, url: link }).catch(() => {})}><Icon name="share" size={16} /> Share via…</button>}
              <button className="link" onClick={stop}>Stop sharing</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')
  const [sel, setSel] = useState({})
  const [sharing, setSharing] = useState(null)
  const name = user?.user_metadata?.display_name || user?.email?.split('@')[0]

  useEffect(() => { const n = peekNext(); if (n) nav(n, { replace: true }) }, [nav]) // came here from a shared link via email confirmation
  useEffect(() => { listKitchens().then(setItems).catch((e) => setErr(e.message)) }, [])

  async function remove(k) {
    if (!confirm(k.status === 'finished' ? `Delete “${k.title || k.dish}” from your cookbook? This cannot be undone.` : 'Delete this kitchen?')) return
    try { await deleteKitchen(k.id); setItems((x) => x.filter((i) => i.id !== k.id)); setSel(({ [k.id]: _, ...r }) => r) } catch (e) { setErr(e.message) }
  }

  const done = (items || []).filter((k) => k.status === 'finished')
  const active = (items || []).filter((k) => k.status !== 'finished')
  const picked = done.filter((k) => sel[k.id]).map((k) => k.id)
  const exportBook = (ids) => nav('/cookbook' + (ids?.length ? `?ids=${ids.join(',')}` : ''))

  return (
    <Page className="dash">
      <header className="topbar">
        <Logo height={30} />
        <div className="row">
          <Link to="/account" className="acct-btn" aria-label="Profile and settings"><span className="avatar sm">{(name || '?').charAt(0).toUpperCase()}</span><span className="acct-label">Profile</span></Link>
          <button className="btn ghost sm" onClick={async () => { await supabase.auth.signOut(); nav('/') }}>Log out</button>
        </div>
      </header>
      <section className="dash-hero">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>Hello, {name}.<br /><em>What are we cooking?</em></motion.h1>
        <Link to="/kitchen/new" className="btn primary lg enter"><Flame size={18} /> Enter Kitchen</Link>
      </section>

      {err && <p className="note err bookmsg">{err}</p>}
      {items === null && !err && <div className="spinner" />}

      {items && (
        <section className="list">
          <h3>Your kitchens</h3>
          {active.length === 0 && <p className="muted">Nothing on the stove. Start one with Enter Kitchen.</p>}
          <div className="grid">
            {active.map((k, i) => (
              <motion.div key={k.id} className="card kcard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <h4>{k.title || k.dish}</h4>
                <p className="muted">{stoveLabel(k.stove)} · {k.servings} {k.servings === 1 ? 'person' : 'people'}</p>
                <div className="progress"><span style={{ width: `${k.total_steps ? Math.round((k.current_step / k.total_steps) * 100) : 0}%` }} /></div>
                <div className="row">
                  <Link to={`/cook/${k.id}`} className="btn primary sm">{k.status === 'cooking' ? 'Resume' : 'Start'}</Link>
                  <button className="btn ghost sm" onClick={() => remove(k)}>Delete</button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {items && (
        <section className="list">
          <div className="sect-head">
            <h3>Your cookbook <small className="muted">· {done.length} completed</small></h3>
            {done.length > 0 && <button className="btn ghost sm" onClick={() => exportBook(picked)}><Icon name="book" size={16} /> {picked.length ? `Export ${picked.length} selected` : 'Export all as cookbook'}</button>}
          </div>
          {done.length === 0 && <p className="muted">Meals you finish cooking will show up here. You can share them, delete them, or turn them into a cookbook.</p>}
          <div className="grid">
            {done.map((k, i) => (
              <motion.div key={k.id} className={`card kcard ${sel[k.id] ? 'sel' : ''}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <label className="pick"><input type="checkbox" checked={!!sel[k.id]} onChange={(e) => setSel((s) => ({ ...s, [k.id]: e.target.checked }))} /><span>Select for cookbook</span></label>
                <h4>{k.title || k.dish}</h4>
                <p className="muted">{stoveLabel(k.stove)} · {k.servings} {k.servings === 1 ? 'person' : 'people'}</p>
                <p className="muted tiny">Completed {fmtDate(k.updated_at || k.created_at)}{k.share_token ? ' · Shared' : ''}</p>
                <Link to={`/cook/${k.id}`} className="btn primary sm">Cook again</Link>
                <div className="acts">
                  <button className="btn ghost sm" onClick={() => setSharing(k)}><Icon name="share" size={16} /> Share</button>
                  <button className="btn ghost sm" onClick={() => exportBook([k.id])}><Icon name="download" size={16} /> Export</button>
                  <button className="btn ghost sm danger" onClick={() => remove(k)}><Icon name="trash" size={16} /> Delete</button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {sharing && <ShareDialog k={sharing} onClose={() => setSharing(null)} onShared={(id, t) => setItems((x) => x.map((i) => (i.id === id ? { ...i, share_token: t } : i)))} onStopped={(id) => setItems((x) => x.map((i) => (i.id === id ? { ...i, share_token: null } : i)))} />}
    </Page>
  )
}
