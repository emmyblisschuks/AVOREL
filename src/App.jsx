import { useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useAuth } from './lib/auth.jsx'
import Landing from './pages/Landing.jsx'
import Auth from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Setup from './pages/Setup.jsx'
import Cook from './pages/Cook.jsx'
import Cookbook from './pages/Cookbook.jsx'
import SharedMeal from './pages/SharedMeal.jsx'
import Account from './pages/Account.jsx'
import { rememberNext, peekNext, clearNext } from './lib/next.js'

function Protected({ children }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  useEffect(() => { if (user && peekNext() === loc.pathname) clearNext() }, [user, loc.pathname])
  if (loading) return <div className="splash"><div className="spinner" /></div>
  if (!user) {
    // A shared meal link opened while logged out: remember it, send them to log in / sign up, then bring them back.
    if (loc.pathname.startsWith('/meal/')) rememberNext(loc.pathname)
    return <Navigate to="/auth" replace />
  }
  return children
}

function RecoveryRedirect() {
  const { user, recovery } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  useEffect(() => { if (recovery && user && loc.pathname !== '/account') nav('/account', { replace: true }) }, [recovery, user, loc.pathname, nav])
  return null
}

function VoiceToast() {
  const [msg, setMsg] = useState('')
  useEffect(() => {
    let t
    const h = (e) => { setMsg(e.detail); clearTimeout(t); t = setTimeout(() => setMsg(''), 6000) }
    window.addEventListener('avorel-voice', h)
    return () => { window.removeEventListener('avorel-voice', h); clearTimeout(t) }
  }, [])
  if (!msg) return null
  return <div role="alert" onClick={() => setMsg('')} style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 9999, maxWidth: '90vw', padding: '12px 18px', borderRadius: 14, background: '#3a2410', border: '1px solid #e8672f', color: '#fbf7e6', fontSize: 14, cursor: 'pointer' }}>{msg}</div>
}

export default function App() {
  const location = useLocation()
  return (
    <>
    <VoiceToast />
    <RecoveryRedirect />
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname.split('/')[1] + (location.pathname.startsWith('/cook') ? '' : location.pathname)}>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/kitchen" element={<Protected><Dashboard /></Protected>} />
        <Route path="/kitchen/new" element={<Protected><Setup /></Protected>} />
        <Route path="/cook/:id" element={<Protected><Cook /></Protected>} />
        <Route path="/account" element={<Protected><Account /></Protected>} />
        <Route path="/cookbook" element={<Protected><Cookbook /></Protected>} />
        <Route path="/meal/:token" element={<Protected><SharedMeal /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
    </>
  )
}
