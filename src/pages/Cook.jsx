import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { getKitchen, getStep, saveProgress, askAvorel } from '../lib/api'
import { speak, stopSpeaking, useListener, voiceSupported, dictate } from '../lib/voice'
import { Logo, Page, Flame, Steam, stoveLabel, Icon } from '../components/Bits.jsx'

const MIN_READ = 8 // seconds the Done button stays locked on a plain step (so steps aren't skipped by accident)
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination)
      g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3)
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3)
    })
  } catch {}
}

function Ring({ total, left, label }) {
  const R = 52, C = 2 * Math.PI * R
  const pct = total ? left / total : 0
  return (
    <div className="ring">
      <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r={R} className="bg" /><circle cx="60" cy="60" r={R} className="fg" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} /></svg>
      <div><b>{fmt(left)}</b><small>{label}</small></div>
    </div>
  )
}

export default function Cook() {
  const { id } = useParams()
  const [k, setK] = useState(null)
  const [err, setErr] = useState('')
  const [phase, setPhase] = useState('loading') // loading | prep | step | finished
  const [idx, setIdx] = useState(0)
  const [step, setStep] = useState(null)
  const [stepLoading, setStepLoading] = useState(false)
  const [ack, setAck] = useState(false)
  const [gate, setGate] = useState(0)
  const [timer, setTimer] = useState({ total: 0, left: 0, running: false, done: false })
  const [skipped, setSkipped] = useState(false)
  const [have, setHave] = useState({})
  const [voiceOn, setVoiceOn] = useState(() => { try { return localStorage.getItem('avorel-voice') !== 'off' } catch { return true } })
  const [q, setQ] = useState('')
  const [answer, setAnswer] = useState('')
  const [asking, setAsking] = useState(false)
  const [micOn, setMicOn] = useState(false)
  const endAt = useRef(0)
  const dict = useRef(null)

  const say = useCallback((t) => { if (voiceOn) speak(t) }, [voiceOn])

  useEffect(() => {
    getKitchen(id).then((row) => {
      setK(row)
      if (row.status === 'finished') setPhase('finished')
      else if (row.status === 'cooking') { setIdx(row.current_step); setPhase('step'); loadStep(row.current_step, row) }
      else setPhase('prep')
    }).catch((e) => setErr(e.message))
    return () => stopSpeaking()
    // eslint-disable-next-line
  }, [id])

  async function loadStep(i, row = k) {
    if (row && i >= row.total_steps) return finish(row)
    setStepLoading(true); setAck(false); setSkipped(false); setAnswer('')
    try {
      const s = await getStep(id, i)
      if (!s) return finish(row)
      setIdx(i); setStep(s); setGate(MIN_READ)
      setTimer({ total: s.timer_seconds || 0, left: s.timer_seconds || 0, running: false, done: false })
      setPhase('step')
      if (voiceOn) speak(`Step ${i + 1}. ${s.speak || s.instruction}`)
    } catch (e) { setErr(e.message) } finally { setStepLoading(false) }
  }

  async function startCooking() {
    await saveProgress(id, { status: 'cooking', current_step: 0 }); setK((x) => ({ ...x, status: 'cooking', current_step: 0 }))
    loadStep(0)
  }
  async function finish(row = k) {
    stopSpeaking(); setPhase('finished')
    await saveProgress(id, { status: 'finished', current_step: row?.total_steps ?? idx }).catch(() => {})
    if (voiceOn) speak('Your meal is ready.')
  }
  async function restart() {
    await saveProgress(id, { status: 'planned', current_step: 0 }); setK((x) => ({ ...x, status: 'planned', current_step: 0 })); setPhase('prep')
  }

  // read-gate countdown
  useEffect(() => {
    if (phase !== 'step' || gate <= 0) return
    const t = setTimeout(() => setGate((g) => g - 1), 1000)
    return () => clearTimeout(t)
  }, [gate, phase])

  // cooking timer
  useEffect(() => {
    if (!timer.running) return
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      if (left <= 0) { setTimer((s) => ({ ...s, left: 0, running: false, done: true })); beep(); if (voiceOn) speak('Time is up. Check your pot, then press Done.') }
      else setTimer((s) => ({ ...s, left }))
    }, 500)
    return () => clearInterval(t)
  }, [timer.running, voiceOn])

  const needsTimer = !!step?.timer_seconds
  const canDone = gate <= 0 && (!needsTimer || timer.done || skipped)

  function startTimer() {
    if (!timer.total || timer.running) return
    const left = timer.done ? timer.total : timer.left || timer.total
    endAt.current = Date.now() + left * 1000
    setTimer((s) => ({ ...s, left, running: true, done: false }))
  }
  const pauseTimer = () => setTimer((s) => ({ ...s, running: false }))

  function onDone() { if (!canDone || ack) return; setAck(true); say('Press Continue for the next step.') }
  async function onContinue() {
    if (!ack) return
    stopSpeaking()
    const n = idx + 1
    if (n >= k.total_steps) return finish()
    await saveProgress(id, { current_step: n }).catch(() => {})
    setK((x) => ({ ...x, current_step: n }))
    loadStep(n)
  }
  function skipWait() {
    if (confirm('Skip the wait? Only do this if the food has really had its time.')) { pauseTimer(); setSkipped(true); setGate(0) }
  }

  async function ask(question) {
    const text = (question || q).trim(); if (!text) return
    setAsking(true); setAnswer('')
    try {
      const { answer: a } = await askAvorel({ kitchen_id: id, step_index: phase === 'step' ? idx : null, question: text })
      setAnswer(a); setQ(''); say(a)
    } catch (e) { setAnswer(e.message) } finally { setAsking(false) }
  }

  // voice commands
  const onHeard = (raw) => {
    const t = raw.toLowerCase()
    if (phase === 'prep' && /\b(start|begin|ready)\b/.test(t)) return startCooking()
    if (phase !== 'step') return ask(raw)
    if (/\b(done|finished|i have done|i've done)\b/.test(t)) return canDone ? (ack ? onContinue() : onDone()) : say('Hold on, give it a little more time.')
    if (/\b(continue|next step|next)\b/.test(t)) return ack ? onContinue() : say('Press done first, once you have finished this step.')
    if (/\b(repeat|say that again|again)\b/.test(t)) return say(step.speak || step.instruction)
    if (/\b(start|begin) (the )?timer\b/.test(t)) return startTimer()
    if (/\b(pause|stop) (the )?timer\b/.test(t)) return pauseTimer()
    if (/\b(stop talking|quiet|mute|silence)\b/.test(t)) return stopSpeaking()
    ask(raw)
  }
  const mic = useListener(onHeard)
  const toggleVoice = () => { const v = !voiceOn; setVoiceOn(v); try { localStorage.setItem('avorel-voice', v ? 'on' : 'off') } catch {}; if (!v) stopSpeaking() }

  if (err) return <Page><div className="center-col"><p className="note err">{err}</p><Link className="btn primary" to="/kitchen">Back to kitchens</Link></div></Page>
  if (phase === 'loading') return <div className="splash"><div className="spinner" /></div>

  const total = k.total_steps || 0
  const pct = phase === 'finished' ? 100 : phase === 'prep' ? 0 : Math.round((idx / total) * 100)

  return (
    <Page className="cook">
      <header className="topbar">
        <Logo height={28} to="/kitchen" />
        <div className="row">
          <button className={`pill ${voiceOn ? 'on' : ''}`} onClick={toggleVoice} title="Read steps aloud"><Icon name={voiceOn ? 'speaker' : 'mute'} size={16} /> {voiceOn ? 'Voice on' : 'Voice off'}</button>
          {mic.supported && <button className={`pill ${mic.listening ? 'on live' : ''}`} onClick={() => (mic.listening ? mic.stop() : mic.start())}><Icon name="mic" size={16} /> {mic.listening ? 'Listening' : 'Talk to AVORÉL'}</button>}
        </div>
      </header>
      <div className="topprogress"><motion.span animate={{ width: `${pct}%` }} /></div>

      <div className="stage">
        <AnimatePresence mode="wait">
          {phase === 'prep' && (
            <motion.section key="prep" className="card big" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }}>
              <p className="eyebrow">{stoveLabel(k.stove)} · {k.servings} {k.servings === 1 ? 'person' : 'people'}</p>
              <h1>{k.title}</h1>
              {k.intro && <p className="lead">{k.intro}</p>}
              <h3>Ingredients</h3>
              <ul className="ingredients">
                {(k.ingredients || []).map((g, i) => (
                  <li key={i} className={have[i] ? 'got' : ''} onClick={() => setHave((h) => ({ ...h, [i]: !h[i] }))}>
                    <span className="check">{have[i] ? <Icon name="check" size={14} stroke={3} /> : null}</span>
                    <span><b>{g.quantity}</b> {g.name}{g.note ? <em> — {g.note}</em> : null}</span>
                  </li>
                ))}
              </ul>
              <p className="muted">{total} steps ahead. Missing something? Ask below and AVORÉL will suggest a swap.</p>
              <button className="btn primary lg full" onClick={startCooking}><Flame size={18} /> Start cooking</button>
            </motion.section>
          )}

          {phase === 'step' && step && (
            <motion.section key={`s${idx}`} className="card big step" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.35 }}>
              <p className="eyebrow">Step {idx + 1} of {total}</p>
              <h1>{step.title}</h1>
              <p className="instruction">{step.instruction}</p>
              <div className="tags">
                {step.heat && <span className="tag"><Icon name="flame" size={16} /> {step.heat}</span>}
                {step.tip && <span className="tag tip"><Icon name="bulb" size={16} /> {step.tip}</span>}
                {step.warning && <span className="tag warn"><Icon name="warn" size={16} /> {step.warning}</span>}
              </div>

              {needsTimer && (
                <div className="timerbox">
                  <Ring total={timer.total} left={timer.left} label={timer.done ? 'time’s up' : timer.running ? 'cooking' : 'ready'} />
                  <div className="col">
                    {!timer.running ? <button className="btn ghost" onClick={startTimer}>{timer.done ? 'Restart timer' : timer.left < timer.total ? 'Resume timer' : `Start ${fmt(timer.total)} timer`}</button> : <button className="btn ghost" onClick={pauseTimer}>Pause</button>}
                    {!timer.done && !skipped && <button className="link" onClick={skipWait}>Skip the wait</button>}
                  </div>
                </div>
              )}

              <div className="actions">
                <button className="btn ghost" onClick={() => say(step.speak || step.instruction)}><Icon name="repeat" size={16} /> Repeat</button>
                {!ack ? (
                  <button className="btn primary lg grow" disabled={!canDone || stepLoading} onClick={onDone}>
                    {canDone ? 'DONE' : needsTimer && gate <= 0 ? 'Waiting for the timer…' : `DONE in ${gate}s`}
                  </button>
                ) : (
                  <motion.button className="btn go lg grow" initial={{ scale: 0.92 }} animate={{ scale: 1 }} onClick={onContinue}>{idx + 1 >= total ? 'FINISH' : 'CONTINUE'}</motion.button>
                )}
              </div>
            </motion.section>
          )}

          {phase === 'finished' && (
            <motion.section key="fin" className="card big center" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }}>
              <motion.div className="seal" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160 }}><Icon name="check" size={44} stroke={2} /></motion.div>
              <h1>{k.title} is ready.</h1>
              <p className="lead">Serve it while it is hot.</p>
              <div className="row center finish-actions"><Link className="btn ghost" to="/kitchen">Back to kitchen</Link><button className="btn ghost" onClick={restart}>Cook it again</button><Link className="btn primary" to="/kitchen/new">Cook something new</Link></div>
            </motion.section>
          )}
        </AnimatePresence>

        <div className="askbar">
          <div className="inputrow">
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder="Ask a question, e.g. is the oil hot enough?" />
            {voiceSupported.listen && <button className={`mic ${micOn ? 'on' : ''}`} onClick={() => { if (micOn) dict.current?.stop(); else dict.current = dictate((t) => ask(t), setMicOn) }} aria-label="Ask by voice"><Icon name="mic" /></button>}
            <button className="btn primary sm" onClick={() => ask()} disabled={asking || !q.trim()}>{asking ? '…' : 'Ask'}</button>
          </div>
          <AnimatePresence>{answer && <motion.p className="answer" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{answer}</motion.p>}</AnimatePresence>
        </div>
      </div>
      <div className="cook-fire"><Steam n={6} /><div className="fire-row">{[0, 1, 2, 3, 4].map((i) => <Flame key={i} size={34} level={0.6 + (i % 2) * 0.3} />)}</div></div>
    </Page>
  )
}
