import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'


const PATHS = {
  flame: <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1 1 1.5 2 1.5C11 8 11 5 12 3z" />,
  plate: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /></>,
  electric: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><circle cx="15" cy="10" r="2" /><path d="M7 16h10" /></>,
  bolt: <path d="M13 2 5 14h6l-1 8 8-12h-6z" />,
  wood: <><rect x="3" y="14" width="18" height="5" rx="2.5" /><path d="m7 14 2-8m8 8-2-8" /></>,
  coal: <path d="m4 17 3-8 5 2 5-3 3 9z" />,
  kerosene: <><rect x="7" y="9" width="10" height="11" rx="2" /><path d="M10 9V5h4v4M12 12v4" /></>,
  pot: <><path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" /><path d="M2 12h2m16 0h2M8 6c0-1 1-1 1-2m4 2c0-1 1-1 1-2" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0m-7 7v3" /></>,
  speaker: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="M16 9a4 4 0 0 1 0 6" /></>,
  mute: <><path d="M4 9v6h4l5 4V5L8 9z" /><path d="m17 9 4 6m0-6-4 6" /></>,
  repeat: <path d="M4 12a8 8 0 0 1 14-5l2 2m0-5v5h-5m5 3a8 8 0 0 1-14 5l-2-2m0 5v-5h5" />,
  bulb: <path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z" />,
  warn: <><path d="m12 3 10 18H2z" /><path d="M12 10v5m0 3v.5" /></>,
  check: <path d="m5 12 5 5 9-10" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4m-7.6 6.8 7.6 4.4" /></>,
  download: <path d="M12 4v11m-5-4 5 5 5-5M5 20h14" />,
  trash: <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" />,
  book: <path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
}
export const Icon = ({ name, size = 20, stroke = 1.6 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="icon">{PATHS[name]}</svg>
)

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
  { id: 'gas', label: 'Gas cooker', icon: 'flame', hint: 'Adjustable flame' },
  { id: 'hotplate', label: 'Electric hot plate', icon: 'plate', hint: 'Coil / solid plate' },
  { id: 'electric', label: 'Electric cooker', icon: 'electric', hint: 'Oven + rings' },
  { id: 'induction', label: 'Induction', icon: 'bolt', hint: 'Power levels' },
  { id: 'firewood', label: '3-stone / firewood', icon: 'wood', hint: 'Open fire' },
  { id: 'charcoal', label: 'Charcoal', icon: 'coal', hint: 'Coal pot' },
  { id: 'kerosene', label: 'Kerosene stove', icon: 'kerosene', hint: 'Wick stove' },
  { id: 'other', label: 'Other', icon: 'pot', hint: 'Tell AVORÉL below' },
]
export const stoveLabel = (id) => STOVES.find((s) => s.id === id)?.label ?? id
