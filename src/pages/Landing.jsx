import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Logo, Page, Icon, Pot } from '../components/Bits.jsx'
import { useAuth } from '../lib/auth.jsx'

const DEMO = [
  ['Wash and slice', 'Rinse 6 tomatoes and 2 red peppers. Slice 2 onions thin. Set the onions aside.', null],
  ['Fry the base', 'Heat 1 cup of oil on medium. Add the onions and stir for 2 minutes until soft.', '2:00'],
  ['Add the blend', 'Pour in the blended tomatoes and peppers. Stir once, then leave it to reduce.', '10:00'],
  ['Season', 'Add 2 teaspoons of salt, 1 stock cube and a teaspoon of curry. Taste after a minute.', null],
]

function Ticket() {
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState('lock')
  const [n, setN] = useState(4)
  useEffect(() => {
    let t
    if (phase === 'lock') t = n > 0 ? setTimeout(() => setN(n - 1), 700) : setTimeout(() => setPhase('ready'), 0)
    else if (phase === 'ready') t = setTimeout(() => setPhase('ack'), 1500)
    else t = setTimeout(() => { setI((x) => (x + 1) % DEMO.length); setPhase('lock'); setN(4) }, 1500)
    return () => clearTimeout(t)
  }, [phase, n])
  const [title, text, timer] = DEMO[i]
  return (
    <div className="lp-ticket" aria-label="Example of a cooking step">
      <div className="lp-t-head"><span>JOLLOF RICE</span><span>2 PEOPLE / GAS</span></div>
      <div className="lp-t-meta">STEP {String(i + 1).padStart(2, '0')} OF 12</div>
      <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h3>{title}</h3>
        <p>{text}</p>
      </motion.div>
      {timer && <div className="lp-t-timer">Timer {timer}</div>}
      <div className={`lp-t-btn ${phase}`}>
        {phase === 'lock' ? `DONE in ${n}s` : phase === 'ready' ? 'DONE' : 'CONTINUE'}
      </div>
      <div className="lp-t-dots">{DEMO.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
    </div>
  )
}

const dishes = ['Jollof rice', 'Egusi soup', 'Pancakes', 'Efo riro', 'Ofada stew', 'Moi moi', 'Fried plantain', 'Pepper soup', 'Yam porridge', 'Fried rice', 'Akara', 'Ogbono soup']

const moves = [
  ['01', 'Say what you are making', 'Type or speak the dish, pick your stove, set how many people are eating. Add anything else in your own words: what is already in the house, how spicy, what went wrong last time.'],
  ['02', 'Get the whole plan first', 'AVORÉL works out the ingredients for your number of people and every step in order, then stores it. You tick off ingredients before the first burner goes on.'],
  ['03', 'Cook one step at a time', 'Each step is read out and shown on its own, with the heat, the timing and what to look for. Press Done when you have finished it. The button turns into Continue.'],
  ['04', 'Ask while you cook', 'Not sure the oil is ready, or you ran out of thyme? Ask out loud or type it. The answer comes back short enough to hear over a pot.'],
]

const fire = [
  ['Gas cooker', 'Medium flame. Stir every minute. If it starts to spit, drop it to low.'],
  ['Electric hot plate', 'Let the plate heat for two minutes before the pot goes on. Switch it off a few minutes early; it keeps cooking after.'],
  ['Three-stone firewood', 'Pull one stick back so the fire sits low. Keep the pot over steady embers, not open flame, and stir often because the heat is uneven.'],
]

const cmds = [
  ['Done', 'Marks the step finished, once its wait is over.'],
  ['Continue / Next', 'Moves to the next step. Works after Done.'],
  ['Repeat', 'Reads the current step again.'],
  ['Start timer / Pause timer', 'Controls the countdown on timed steps.'],
  ['Stop talking', 'Silences the voice until the next step.'],
  ['Anything else', 'Treated as a question, such as: can I use curry instead of thyme?'],
]

const faq = [
  ['Which stoves does it work with?', 'Gas, electric hot plate, electric cooker, induction, three-stone firewood, charcoal and kerosene. If yours is something else, choose Other and describe it in the notes box.'],
  ['What if I am missing an ingredient?', 'Say so in the notes before you start and the plan is built around it. You can also ask mid-cook and get a swap.'],
  ['Do I have to talk to it?', 'No. Every control also works by tapping and typing. Voice is there for when your hands are busy.'],
  ['Does it work without internet?', 'No. The plan is made online and each step is fetched when you reach it.'],
  ['Who can see my meals?', 'Only you. Each account can read and change only its own meals.'],
  ['Can the plan be wrong?', 'Yes, it is generated. That is why every step says what to look, smell or hear for, so you can judge salt, heat and doneness yourself.'],
]

export default function Landing() {
  const { user } = useAuth()
  const cta = user ? '/kitchen' : '/auth'
  const { scrollYProgress } = useScroll()
  const bar = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  const [open, setOpen] = useState(0)
  return (
    <Page className="lp">
      <motion.div className="lp-bar" style={{ width: bar }} />
      <header className="topbar lp-top">
        <Logo height={30} />
        <nav className="lp-nav"><a href="#how">How it works</a><a href="#fire">Your stove</a><a href="#voice">Voice</a><a href="#faq">Questions</a></nav>
        <Link className="btn ghost sm" to={user ? '/kitchen' : '/auth'}>{user ? 'My kitchens' : 'Log in'}</Link>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-copy">
          <p className="lp-kicker">Cooking guide with voice</p>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            Dinner,<br /><i>one step</i><br />at a time.
          </motion.h1>
          <p className="lp-sub">Tell AVORÉL what you are making, what you are cooking on and how many are eating. It reads you each step, waits while you do it, and moves on when you say so.</p>
          <div className="row"><Link to={cta} className="btn primary lg">Enter Kitchen <Icon name="arrow" size={18} /></Link><a href="#how" className="btn ghost lg">See how it works</a></div>
        </div>
        <motion.div className="lp-hero-ticket" initial={{ opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ delay: 0.3, duration: 0.9 }}><Ticket /></motion.div>
      </section>

      <div className="lp-marquee" aria-hidden><div>{[...dishes, ...dishes].map((d, i) => <span key={i}>{d}</span>)}</div></div>

      <section className="lp-paper lp-why">
        <p className="lp-label">The problem with recipes</p>
        <h2>Recipes are written for people who are reading. You are standing at a stove.</h2>
        <div className="lp-two">
          <p>Your hands are wet or oily, the phone screen has locked, and you have lost your place somewhere between the onions and the pepper. The quantities are for four people and you are cooking for two. The recipe says medium heat, and you are on firewood.</p>
          <p>AVORÉL turns that around. It asks what you have and what you are cooking on, builds the meal for you, and hands you one instruction at a time. You never have to find your place again, because the app is always on the step you are on.</p>
        </div>
      </section>

      <section className="lp-how" id="how">
        <p className="lp-label light">How it works</p>
        <div className="lp-how-grid">
          <h2>Four moves,<br />start to plate.</h2>
          <div className="lp-moves">
            {moves.map(([n, t, d]) => (
              <motion.article key={n} initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.6 }}>
                <span className="lp-num">{n}</span>
                <div><h3>{t}</h3><p>{d}</p></div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="lp-paper lp-fire" id="fire">
        <p className="lp-label">Built around your stove</p>
        <h2>The same step, three different fires.</h2>
        <p className="lp-lead">Most recipes say medium heat and stop there. AVORÉL rewrites the heat for what is actually under your pot. Here is one step, fry the tomato base until the oil floats, on three stoves.</p>
        <div className="lp-fire-grid">
          {fire.map(([h, t], i) => (
            <motion.div key={h} className="lp-slip" initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }}>
              <span className="lp-t-meta">{h.toUpperCase()}</span>
              <p>{t}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="lp-pace">
        <div>
          <p className="lp-label light">Pace</p>
          <h2>It will not let you rush a boil.</h2>
          <p className="lp-lead light">Done is locked until the step has had its time, so a tap does not skip you past a simmer.</p>
        </div>
        <div className="lp-stats">
          <div><b>8s</b><span>Plain steps unlock after a short read, so nobody taps through by accident.</span></div>
          <div><b>Timer</b><span>Timed steps unlock when the countdown ends and sound a tone when it does.</span></div>
          <div><b>Skip</b><span>If the food is already ready, one confirmed tap skips the wait.</span></div>
        </div>
      </section>

      <section className="lp-voice" id="voice">
        <div className="lp-voice-head">
          <p className="lp-label">Voice</p>
          <h2>Say it, and it happens.</h2>
          <p className="lp-lead">AVORÉL reads each step aloud and listens while you work. Voice uses your browser, so it works best in Chrome and Edge. Everything also works by tapping.</p>
          <div className="lp-mic"><Icon name="mic" size={28} /></div>
        </div>
        <dl className="lp-cmds">
          {cmds.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}
        </dl>
      </section>

      <section className="lp-paper lp-setup">
        <p className="lp-label">Before you start</p>
        <h2>Five questions, then it gets to work.</h2>
        <ol className="lp-list">
          <li><b>The dish</b><span>Typed or spoken.</span></li>
          <li><b>Your stove</b><span>Seven types, plus Other.</span></li>
          <li><b>How many people</b><span>1, 2, 3, 5, 9 or any number up to 50.</span></li>
          <li><b>Your limits</b><span>Cooking level, spice, time, allergies and the pots you own.</span></li>
          <li><b>Your own words</b><span>A free notes box for everything else.</span></li>
        </ol>
        <div className="lp-pot"><Pot /></div>
      </section>

      <section className="lp-faq" id="faq">
        <p className="lp-label light">Questions</p>
        <h2>Before you ask.</h2>
        <div className="lp-acc">
          {faq.map(([q, a], i) => (
            <div key={q} className={open === i ? 'open' : ''}>
              <button onClick={() => setOpen(open === i ? -1 : i)}><span>{q}</span><Icon name="plus" size={20} /></button>
              <motion.div initial={false} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} transition={{ duration: 0.3 }}><p>{a}</p></motion.div>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-end">
        <h2>What are you cooking tonight?</h2>
        <Link to={cta} className="btn primary lg">Enter Kitchen <Icon name="arrow" size={18} /></Link>
      </section>
      <footer className="lp-foot"><img src="/avorel-logo-light.png" alt="AVORÉL" height="24" /><span>{new Date().getFullYear()}</span></footer>
    </Page>
  )
}
