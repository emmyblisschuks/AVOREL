import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth.jsx'
import { Logo, Page } from '../components/Bits.jsx'
import { fmtDate } from '../components/Cookbook.jsx'

const Msg = ({ m }) => (m ? <p className={`note ${m.t}`} role="status">{m.m}</p> : null)

export default function Account() {
  const { user, recovery, clearRecovery } = useAuth()
  const nav = useNavigate()
  const current = user?.user_metadata?.display_name || ''
  const [name, setName] = useState(current)
  const [nameMsg, setNameMsg] = useState(null)
  const [savingName, setSavingName] = useState(false)
  const [stats, setStats] = useState(null)
  const [cur, setCur] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [pwMsg, setPwMsg] = useState(null)
  const [savingPw, setSavingPw] = useState(false)
  const [voice, setVoice] = useState(() => { try { return localStorage.getItem('avorel-voice') !== 'off' } catch { return true } })

  useEffect(() => {
    supabase.from('avorel_sessions').select('status,share_token').then(({ data }) => {
      if (data) setStats({ done: data.filter((k) => k.status === 'finished').length, shared: data.filter((k) => k.share_token).length })
    })
  }, [])

  async function saveName(e) {
    e.preventDefault()
    const n = name.trim().slice(0, 40)
    if (!n) return setNameMsg({ t: 'err', m: 'Type the name you want AVORÉL to call you.' })
    setSavingName(true); setNameMsg(null)
    try {
      const { error } = await supabase.auth.updateUser({ data: { display_name: n } })
      if (error) throw error
      await supabase.from('avorel_profiles').upsert({ id: user.id, display_name: n })
      setName(n); setNameMsg({ t: 'ok', m: 'Name updated.' })
    } catch (err) { setNameMsg({ t: 'err', m: err.message || 'Could not save. Try again.' }) } finally { setSavingName(false) }
  }

  async function changePassword(e) {
    e.preventDefault()
    setPwMsg(null)
    if (!recovery && !cur) return setPwMsg({ t: 'err', m: 'Enter your current password.' })
    if (pw.length < 8) return setPwMsg({ t: 'err', m: 'Use at least 8 characters for the new password.' })
    if (pw !== pw2) return setPwMsg({ t: 'err', m: 'The new passwords do not match.' })
    if (!recovery && pw === cur) return setPwMsg({ t: 'err', m: 'The new password must be different from the current one.' })
    setSavingPw(true)
    try {
      if (!recovery) {
        const { error: bad } = await supabase.auth.signInWithPassword({ email: user.email, password: cur })
        if (bad) throw new Error('Your current password is not correct.')
      }
      const { error } = await supabase.auth.updateUser({ password: pw })
      if (error) throw error
      await supabase.auth.signOut({ scope: 'others' }).catch(() => {}) // log out any other devices
      clearRecovery(); setCur(''); setPw(''); setPw2('')
      setPwMsg({ t: 'ok', m: 'Password changed. Other devices have been logged out.' })
    } catch (err) { setPwMsg({ t: 'err', m: err.message || 'Could not change the password.' }) } finally { setSavingPw(false) }
  }

  const toggleVoice = () => { const v = !voice; setVoice(v); try { localStorage.setItem('avorel-voice', v ? 'on' : 'off') } catch {} }
  const initial = (current || user?.email || '?').charAt(0).toUpperCase()

  return (
    <Page className="account">
      <header className="topbar"><Logo height={28} to="/kitchen" /><Link to="/kitchen" className="btn ghost sm">Back to kitchen</Link></header>
      <div className="acct-wrap">
        <h1>Profile</h1>

        <section className="card acct-hero">
          <span className="avatar">{initial}</span>
          <div>
            <h3>{current || 'Your profile'}</h3>
            <p className="muted">{user?.email}</p>
            {user?.created_at && <p className="muted tiny">Cooking with AVORÉL since {fmtDate(user.created_at)}</p>}
          </div>
          {stats && <div className="acct-stats"><div><b>{stats.done}</b><span>meals cooked</span></div><div><b>{stats.shared}</b><span>shared</span></div></div>}
        </section>

        <form className="card" onSubmit={saveName}>
          <h3>Your details</h3>
          <label>Name<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" /></label>
          <label>Email<input value={user?.email || ''} readOnly disabled /></label>
          <Msg m={nameMsg} />
          <button className="btn primary" disabled={savingName || name.trim() === current}>{savingName ? 'Saving…' : 'Save name'}</button>
        </form>

        <form className="card" onSubmit={changePassword}>
          <h3>{recovery ? 'Set a new password' : 'Change password'}</h3>
          {recovery && <p className="note ok">You opened a reset link. Choose a new password below.</p>}
          {!recovery && <label>Current password<input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" placeholder="••••••••" /></label>}
          <label>New password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" placeholder="At least 8 characters" /></label>
          <label>Confirm new password<input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" placeholder="Type it again" /></label>
          <Msg m={pwMsg} />
          <button className="btn primary" disabled={savingPw}>{savingPw ? 'Saving…' : 'Update password'}</button>
        </form>

        <section className="card">
          <h3>Settings</h3>
          <div className="setting">
            <div><b>Read steps aloud</b><p className="muted tiny">AVORÉL speaks each step when you cook.</p></div>
            <button type="button" role="switch" aria-checked={voice} className={`switch ${voice ? 'on' : ''}`} onClick={toggleVoice}><span /></button>
          </div>
        </section>

        <button className="btn ghost" onClick={async () => { await supabase.auth.signOut(); nav('/') }}>Log out</button>
      </div>
    </Page>
  )
}
