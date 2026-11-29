// Voice in/out using the browser's built-in Web Speech API (free, no key).
import { useCallback, useEffect, useRef, useState } from 'react'

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const voiceSupported = { listen: !!SR, speak: typeof window !== 'undefined' && 'speechSynthesis' in window }

export function speak(text, { rate = 0.98, onEnd } = {}) {
  if (!voiceSupported.speak || !text) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = rate
  u.pitch = 1
  const voices = window.speechSynthesis.getVoices()
  const v = voices.find((x) => /en-(NG|GB|US)/i.test(x.lang) && /female|google|natural|samantha|aria/i.test(x.name)) || voices.find((x) => x.lang?.startsWith('en'))
  if (v) u.voice = v
  if (onEnd) u.onend = onEnd
  window.speechSynthesis.speak(u)
}
export const stopSpeaking = () => voiceSupported.speak && window.speechSynthesis.cancel()

/** Continuous listener. onHeard(text) is called with every final phrase. */
export function useListener(onHeard) {
  const [listening, setListening] = useState(false)
  const rec = useRef(null)
  const wanted = useRef(false)
  const cb = useRef(onHeard)
  cb.current = onHeard

  const start = useCallback(() => {
    if (!SR) return false
    wanted.current = true
    const r = new SR()
    r.lang = 'en-NG'
    r.continuous = true
    r.interimResults = false
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) cb.current(e.results[i][0].transcript.trim())
      }
    }
    r.onend = () => {
      if (wanted.current) { try { r.start() } catch {} } else setListening(false)
    }
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { wanted.current = false; setListening(false) }
    }
    try { r.start(); rec.current = r; setListening(true) } catch {}
    return true
  }, [])

  const stop = useCallback(() => {
    wanted.current = false
    try { rec.current?.stop() } catch {}
    setListening(false)
  }, [])

  useEffect(() => () => { wanted.current = false; try { rec.current?.stop() } catch {} }, [])
  return { listening, start, stop, supported: !!SR }
}

/** One-shot dictation into a text field. */
export function dictate(onText, onState) {
  if (!SR) return null
  const r = new SR()
  r.lang = 'en-NG'
  r.interimResults = false
  r.onresult = (e) => onText(e.results[0][0].transcript)
  r.onstart = () => onState?.(true)
  r.onend = () => onState?.(false)
  r.onerror = () => onState?.(false)
  r.start()
  return r
}
