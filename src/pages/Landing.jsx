import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Logo, Page, Pot, Flame } from '../components/Bits.jsx'
import { useAuth } from '../lib/auth.jsx'

const floaters = ['🍅', '🌶️', '🧅', '🧄', '🥬', '🍋', '🫚', '🥕']
const steps = [
  ['01', 'Tell AVORÉL', 'What you want to cook, your stove, how many mouths. Speak it or type it.'],
  ['02', 'It plans the meal', 'Ingredients, quantities and every step are prepared and kept ready behind the scenes.'],
  ['03', 'Cook one step at a time', 'Hear each instruction, press Done, then Continue. No scrolling with oily hands.'],
  ['04', 'Ask anything, anytime', '“Is the oil hot enough?” Ask out loud and AVORÉL answers out loud.'],
]

export default function Landing() {
  const { user } = useAuth()
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 600], [0, 120])
  const fade = useTransform(scrollY, [0, 450], [1, 0])
  const cta = user ? '/kitchen' : '/auth'
  return (
    <Page className="landing">
      <header className="topbar">
        <Logo height={30} />
        <Link className="btn ghost sm" to={user ? '/kitchen' : '/auth'}>{user ? 'My kitchens' : 'Log in'}</Link>
      </header>

      <section className="hero">
        {floaters.map((f, i) => (
          <motion.span key={i} className="floater" style={{ left: `${6 + i * 12}%`, top: `${14 + ((i * 37) % 55)}%`, fontSize: 28 + (i % 3) * 10 }}
            animate={{ y: [0, -18, 0], rotate: [0, 8, -8, 0] }} transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }}>{f}</motion.span>
        ))}
        <motion.div className="hero-inner" style={{ y, opacity: fade }}>
          <motion.img src="/avorel-logo-light.png" alt="AVORÉL" className="hero-logo" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} />
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>Cook anything.<br /><em>Hands full, mind free.</em></motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>Your AI kitchen guide. Tell it what you’re cooking and what you’re cooking on, then follow along, one calm step at a time, by voice or text.</motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="row center">
            <Link to={cta} className="btn primary lg"><Flame size={18} /> Enter Kitchen</Link>
          </motion.div>
          <div className="hero-pot"><Pot /></div>
        </motion.div>
      </section>

      <section className="how">
        <motion.h2 initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>How AVORÉL works</motion.h2>
        <div className="how-grid">
          {steps.map(([n, t, d], i) => (
            <motion.div key={n} className="how-card" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ delay: i * 0.1 }} whileHover={{ y: -8, rotate: -0.6 }}>
              <span className="how-n">{n}</span><h3>{t}</h3><p>{d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <motion.h2 initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>What’s cooking today?</motion.h2>
        <Link to={cta} className="btn primary lg">Enter Kitchen</Link>
      </section>
      <footer className="foot"><img src="/avorel-logo-light.png" alt="" height="22" /><span>© {new Date().getFullYear()} AVORÉL</span></footer>
    </Page>
  )
}
