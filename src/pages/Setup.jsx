import { useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { generateKitchen } from '../lib/api'
import { dictate, voiceSupported } from '../lib/voice'
import { Logo, Page, Pot, STOVES, Icon } from '../components/Bits.jsx'

const SERVINGS = [1, 2, 3, 5, 9]
const SKILL = ['Beginner', 'Comfortable', 'Confident']
const SPICE = ['Mild', 'Medium', 'Hot']
const TIME = ['Quick (under 30 min)', 'Normal', 'No rush']

function Mic({ onText }) {
  const [on, setOn] = useState(false)
  const r = useRef(null)
  if (!voiceSupported.listen) return null
  return <button type="button" className={`mic ${on ? 'on' : ''}`} aria-label="Speak" onClick={() => { if (on) r.current?.stop(); else r.current = dictate(onText, setOn) }}><Icon name="mic" /></button>
}

const Chips = ({ options, value, onChange }) => (
  <div className="chips">{options.map((o) => (
    <button type="button" key={o} className={`chip ${value === o ? 'on' : ''}`} onClick={() => onChange(value === o ? '' : o)}>{o}</button>
  ))}</div>
)

export default function Setup() {
  const nav = useNavigate()
  const [dish, setDish] = useState('')
  const [stove, setStove] = useState('')
  const [servings, setServings] = useState(2)
  const [skill, setSkill] = useState('')
  const [spice, setSpice] = useState('')
  const [time, setTime] = useState('')
  const [diet, setDiet] = useState('')
  const [cookware, setCookware] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ready = dish.trim().length > 1 && stove && servings > 0

  async function next() {
    setErr(''); setBusy(true)
    try {
      const { id } = await generateKitchen({ dish: dish.trim(), stove, servings, skill, spice, time, diet: diet.trim(), cookware: cookware.trim(), notes: notes.trim() })
      nav(`/cook/${id}`)
    } catch (e) { setErr(e.message || 'Could not plan this meal. Try again.'); setBusy(false) }
  }

  return (
    <Page className="setup">
      <header className="topbar"><Logo height={30} to="/kitchen" /><Link to="/kitchen" className="btn ghost sm">Back</Link></header>

      <AnimatePresence>
        {busy && (
          <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Pot />
            <h2>AVORÉL is planning your meal…</h2>
            <p className="muted">Working out ingredients, quantities and every step for your {stove === 'firewood' ? 'firewood fire' : 'stove'}.</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="setup-wrap">
        <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>Set up your kitchen</motion.h1>
        <p className="muted lead">Answer a few quick things so AVORÉL can guide you properly.</p>

        <motion.section className="card q" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <h3><span>1</span> What do you want to cook?</h3>
          <div className="inputrow"><input value={dish} onChange={(e) => setDish(e.target.value)} placeholder="e.g. Jollof rice, egusi soup, pancakes…" /><Mic onText={setDish} /></div>
        </motion.section>

        <motion.section className="card q" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3><span>2</span> What are you cooking on?</h3>
          <div className="stoves">{STOVES.map((s) => (
            <motion.button type="button" whileTap={{ scale: 0.96 }} whileHover={{ y: -3 }} key={s.id} className={`stove ${stove === s.id ? 'on' : ''}`} onClick={() => setStove(s.id)}>
              <b><Icon name={s.icon} size={26} /></b><strong>{s.label}</strong><small>{s.hint}</small>
            </motion.button>
          ))}</div>
        </motion.section>

        <motion.section className="card q" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <h3><span>3</span> How many people are eating?</h3>
          <div className="chips big">{SERVINGS.map((n) => <button type="button" key={n} className={`chip ${servings === n ? 'on' : ''}`} onClick={() => setServings(n)}>{n}</button>)}
            <input className="num" type="number" min="1" max="50" value={servings} onChange={(e) => setServings(Math.max(1, Math.min(50, +e.target.value || 1)))} aria-label="Custom number of people" />
          </div>
        </motion.section>

        <motion.section className="card q" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <h3><span>4</span> Make it fit you <small>(optional)</small></h3>
          <label>Your cooking level<Chips options={SKILL} value={skill} onChange={setSkill} /></label>
          <label>Spice level<Chips options={SPICE} value={spice} onChange={setSpice} /></label>
          <label>Time you have<Chips options={TIME} value={time} onChange={setTime} /></label>
          <label>Allergies or foods to avoid<input value={diet} onChange={(e) => setDiet(e.target.value)} placeholder="e.g. no pork, allergic to peanuts, vegetarian" /></label>
          <label>Pots and tools you have<input value={cookware} onChange={(e) => setCookware(e.target.value)} placeholder="e.g. one big pot, small frying pan, no blender" /></label>
        </motion.section>

        <motion.section className="card q" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <h3><span>5</span> Anything else AVORÉL should know?</h3>
          <div className="inputrow top"><textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Write or speak anything: ingredients you already have, how you like it, what went wrong last time…" /><Mic onText={(t) => setNotes((n) => (n ? n + ' ' : '') + t)} /></div>
        </motion.section>

        {err && <p className="note err">{err}</p>}
        <div className="sticky-next"><button className="btn primary lg full" disabled={!ready || busy} onClick={next}>Next</button></div>
      </div>
    </Page>
  )
}
