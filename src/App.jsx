import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useAuth } from './lib/auth.jsx'
import Landing from './pages/Landing.jsx'
import Auth from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Setup from './pages/Setup.jsx'
import Cook from './pages/Cook.jsx'

function Protected({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="splash"><div className="spinner" /></div>
  if (!user) return <Navigate to="/auth" replace />
  return children
}

export default function App() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname.split('/')[1] + (location.pathname.startsWith('/cook') ? '' : location.pathname)}>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/kitchen" element={<Protected><Dashboard /></Protected>} />
        <Route path="/kitchen/new" element={<Protected><Setup /></Protected>} />
        <Route path="/cook/:id" element={<Protected><Cook /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}
