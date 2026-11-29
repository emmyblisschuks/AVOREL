import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

export const Logo = ({ light = true, height = 34, to = '/' }) => (
  <Link to={to} aria-label="AVORÉL home" className="logo-link">
    <img src={light ? '/avorel-logo-light.png' : '/avorel-logo.png'} alt="AVORÉL" style={{ height }} />
  </Link>
)

export const Page = ({ children, className = '' }) => (
  <motion.main className={`page ${className}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
    {children}
  </motion.main>
)

export const Flame = ({ size = 56, level = 1 }) => (
  <svg className="flame" width={size} height={size * 1.3} viewBox="0 0 40 52" style={{ transform: `scale(${0.7 + level * 0.3})` }} aria-hidden>
    <path className="f1" d="M20 2c3 9 14 15 14 29a14 14 0 0 1-28 0C6 22 12 18 14 10c2 3 3 5 5 6 1-4 0-9 1-14z" fill="#e8602c" />
    <path className="f2" d="M20 18c2 6 8 9 8 18a8 8 0 0 1-16 0c0-6 5-9 8-18z" fill="#f2b531" />
    <path className="f3" d="M20 32c1 3 4 5 4 9a4 4 0 0 1-8 0c0-4 3-6 4-9z" fill="#fff3c4" />
  </svg>
)

export const Steam = ({ n = 5 }) => (
  <div className="steam" aria-hidden>
    {Array.from({ length: n }).map((_, i) => <span key={i} style={{ left: `${10 + i * (80 / n)}%`, animationDelay: `${i * 0.7}s` }} />)}
  </div>
)

export const Pot = ({ cooking = true }) => (
  <div className="pot" aria-hidden>
    {cooking && <Steam />}
    <div className="pot-lid" />
    <div className="pot-body"><span className="pot-handle l" /><span className="pot-handle r" /></div>
    <div className="pot-fire">{[0, 1, 2].map((i) => <Flame key={i} size={22} />)}</div>
  </div>
)

export const STOVES = [
  { id: 'gas', label: 'Gas cooker', icon: '🔥', hint: 'Adjustable flame' },
  { id: 'hotplate', label: 'Electric hot plate', icon: '♨️', hint: 'Coil / solid plate' },
  { id: 'electric', label: 'Electric cooker', icon: '🍳', hint: 'Oven + rings' },
  { id: 'induction', label: 'Induction', icon: '⚡', hint: 'Power levels' },
  { id: 'firewood', label: '3-stone / firewood', icon: '🪵', hint: 'Open fire' },
  { id: 'charcoal', label: 'Charcoal', icon: '🧱', hint: 'Coal pot' },
  { id: 'kerosene', label: 'Kerosene stove', icon: '🛢️', hint: 'Wick stove' },
  { id: 'other', label: 'Other', icon: '🍲', hint: 'Tell AVORÉL below' },
]
export const stoveLabel = (id) => STOVES.find((s) => s.id === id)?.label ?? id
