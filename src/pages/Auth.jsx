import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth.jsx'
import { Logo, Page, Pot } from '../components/Bits.jsx'
import { peekNext } from '../lib/next.js'

export default function Auth() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const next = peekNext()
  if (user) return <Navigate to={next || '/kitchen'} replace />

  async function submit(e) {
    e.preventDefault()
    setMsg(null)
    if (mode === 'signup') {
      if (pw.length < 8) return setMsg({ t: 'err', m: 'Use at least 8 characters for your password.' })
      if (pw !== pw2) return setMsg({ t: 'err', m: 'Passwords do not match.' })
    }
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw })
        if (error) throw error
        nav(peekNext() || '/kitchen')
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw, options: { data: { display_name: name.trim() }, emailRedirectTo: window.location.origin + '/kitchen' } })
        if (error) throw error
        if (data.session) nav(peekNext() || '/kitchen')
        else setMsg({ t: 'ok', m: 'Account created. Confirm your email, then log in.' })
      }
    } catch (err) {
      setMsg({ t: 'err', m: err.message || 'Something went wrong. Try again.' })
    } finally { setBusy(false) }
  }

  async function forgot() {
    if (!email) return setMsg({ t: 'err', m: 'Type your email first, then tap “Forgot password”.' })
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
    setMsg(error ? { t: 'err', m: error.message } : { t: 'ok', m: 'Password reset link sent. Check your email.' })
  }

  return (
    <Page className="auth">
      <div className="auth-side"><Logo height={38} /><h2>Pick up where you left off.</h2><Pot /></div>
      <form className="card auth-card" onSubmit={submit}>
        {next && <p className="note ok">Someone shared a meal with you. Log in or create an account to open it.</p>}
        <div className="tabs">
          <button type="button" className={mode === 'login' ? 'on' : ''} onClick={() => { setMode('login'); setMsg(null) }}>Log in</button>
          <button type="button" className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setMsg(null) }}>Create account</button>
        </div>
        {mode === 'signup' && <label>What should we call you?<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" /></label>}
        <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></label>
        <label>Password<input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        {mode === 'signup' && <label>Confirm password<input type="password" required value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="••••••••" autoComplete="new-password" /></label>}
        {msg && <p className={`note ${msg.t}`}>{msg.m}</p>}
        <button className="btn primary full" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
        {mode === 'login' && <button type="button" className="link" onClick={forgot}>Forgot password?</button>}
      </form>
    </Page>
  )
}
