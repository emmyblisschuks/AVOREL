// Voice in/out.
// Output: browser speechSynthesis (free).
// Input: browser SpeechRecognition where it works (Chrome/Edge/Safari). In Brave, Firefox, or when the
// browser's speech service is blocked ("network" error), it records audio and transcribes it on the server.
import { useCallback, useEffect, useRef, useState } from 'react'
import { transcribeAudio } from './api'

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
const canRecord = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
// Brave ships SpeechRecognition but blocks Google's speech service, so it always fails with "network".
let serverMode = !SR || (typeof navigator !== 'undefined' && !!navigator.brave)

export const voiceSupported = { listen: !!SR || canRecord, speak: !!synth }

// Small bridge so any voice failure shows up on screen instead of failing silently.
export const notify = (msg) => { try { window.dispatchEvent(new CustomEvent('avorel-voice', { detail: msg })) } catch {} }

// ---------------- Speech output ----------------
let keep = [] // hold references so Chrome doesn't garbage-collect utterances mid-speech
let token = 0
let speaking = false
export const isSpeaking = () => speaking

function loadVoices() {
  return new Promise((resolve) => {
    const v = synth.getVoices()
    if (v.length) return resolve(v)
    const t = setTimeout(() => resolve(synth.getVoices()), 1200)
    synth.addEventListener('voiceschanged', () => { clearTimeout(t); resolve(synth.getVoices()) }, { once: true })
  })
}

export async function speak(text, { rate = 0.98, onEnd } = {}) {
  if (!synth || !text) return
  const my = ++token
  synth.cancel()
  const voices = await loadVoices()
  if (my !== token) return // a newer speak()/stop happened while voices were loading
  const v = voices.find((x) => /en-(NG|GB|US)/i.test(x.lang) && /female|google|natural|samantha|aria|zira/i.test(x.name)) || voices.find((x) => x.lang?.startsWith('en')) || null
  const parts = String(text).match(/[^.!?]+[.!?]*\s*/g) || [String(text)]
  keep = parts.map((p, i) => {
    const u = new SpeechSynthesisUtterance(p.trim())
    u.rate = rate; u.pitch = 1; u.lang = v?.lang || 'en-US'
    if (v) u.voice = v
    u.onstart = () => { speaking = true }
    u.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return
      speaking = false
      notify(e.error === 'not-allowed' ? 'Sound is blocked until you tap something on the page. Tap Repeat.' : `Voice output failed (${e.error}).`)
    }
    if (i === parts.length - 1) u.onend = () => { speaking = false; if (my === token) onEnd?.() }
    return u
  })
  setTimeout(() => { // Chrome drops speak() calls made in the same tick as cancel()
    if (my !== token) return
    synth.resume()
    keep.forEach((u) => synth.speak(u))
  }, 80)
}
export const stopSpeaking = () => { token++; speaking = false; synth?.cancel() }

// ---------------- Server-side transcription (works in Brave/Firefox) ----------------
function recordAndTranscribe(onText, onState) {
  let stopped = false, recorder = null, stream = null, ctx = null
  const api = { stop: () => { stopped = true; try { recorder?.state === 'recording' && recorder.stop() } catch {} } }
  ;(async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e) {
      onState?.(false)
      return notify(e.name === 'NotAllowedError' ? 'Microphone is blocked. Click the lock icon in the address bar and allow the microphone.' : 'No microphone found.')
    }
    if (stopped) { stream.getTracks().forEach((t) => t.stop()); return onState?.(false) }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported?.(m)) || ''
    recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
    const chunks = []
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop()); try { ctx?.close() } catch {}
      onState?.(false)
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
      if (blob.size < 1500) return notify('Did not hear anything. Try again.')
      onState?.('busy')
      try {
        const b64 = await new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1]); f.onerror = rej; f.readAsDataURL(blob) })
        const { text } = await transcribeAudio(b64, blob.type)
        if (text?.trim()) onText(text.trim()); else notify('Did not catch that. Try again.')
      } catch (e) { notify(e.message || 'Transcription failed.') } finally { onState?.(false) }
    }
    recorder.start()
    onState?.(true)
    // auto-stop: after ~1.6s of silence once speech started, or at 20s
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      const an = ctx.createAnalyser(); an.fftSize = 1024
      ctx.createMediaStreamSource(stream).connect(an)
      const buf = new Uint8Array(an.fftSize)
      let heard = false, quietSince = Date.now()
      const t0 = Date.now()
      const tick = () => {
        if (stopped || recorder.state !== 'recording') return
        an.getByteTimeDomainData(buf)
        let peak = 0; for (const b of buf) peak = Math.max(peak, Math.abs(b - 128))
        if (peak > 12) { heard = true; quietSince = Date.now() }
        if ((heard && Date.now() - quietSince > 1600) || Date.now() - t0 > 20000 || (!heard && Date.now() - t0 > 8000)) return api.stop()
        setTimeout(tick, 120)
      }
      tick()
    } catch { setTimeout(() => api.stop(), 8000) }
  })()
  return api
}

/** One-shot dictation. onText(text) gets the result. onState(true|'busy'|false) reports recording / transcribing / idle. */
export function dictate(onText, onState) {
  if (!voiceSupported.listen) { notify('Voice input is not supported in this browser.'); return null }
  stopSpeaking()
  if (serverMode) return recordAndTranscribe(onText, onState)
  let fallback = null
  const r = new SR()
  r.lang = 'en-NG'
  r.interimResults = false
  r.onresult = (e) => onText(e.results[0][0].transcript)
  r.onstart = () => onState?.(true)
  r.onend = () => { if (!fallback) onState?.(false) }
  r.onerror = (e) => {
    if (e.error === 'network' || e.error === 'service-not-allowed' || e.error === 'language-not-supported') {
      if (canRecord) { serverMode = true; fallback = recordAndTranscribe(onText, onState); return }
      return notify('Voice input is blocked in this browser. Type your question instead.')
    }
    if (e.error === 'not-allowed') return notify('Microphone is blocked. Click the lock icon in the address bar and allow the microphone.')
    if (e.error === 'no-speech') return notify('Did not hear anything. Try again.')
    if (e.error !== 'aborted') notify(`Voice input error (${e.error}).`)
  }
  try { r.start() } catch { onState?.(false) }
  return { stop: () => { try { r.stop() } catch {} ; fallback?.stop() } }
}

/** Talk-to-AVORÉL button. Hands-free where the browser supports it; otherwise one phrase per press. */
export function useListener(onHeard) {
  const [listening, setListening] = useState(false)
  const rec = useRef(null)
  const wanted = useRef(false)
  const cb = useRef(onHeard)
  cb.current = onHeard

  const start = useCallback(() => {
    if (!voiceSupported.listen) return false
    wanted.current = true
    if (serverMode) {
      rec.current = dictate((t) => cb.current(t), (s) => { setListening(!!s); if (!s) wanted.current = false })
      return true
    }
    const r = new SR()
    r.lang = 'en-NG'
    r.continuous = true
    r.interimResults = false
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal && !isSpeaking()) cb.current(e.results[i][0].transcript.trim())
      }
    }
    r.onend = () => { if (wanted.current) { try { r.start() } catch {} } else setListening(false) }
    r.onerror = (e) => {
      if (e.error === 'network' || e.error === 'service-not-allowed') {
        wanted.current = false; setListening(false)
        if (canRecord) { serverMode = true; notify('Switched voice input mode. Press Talk to AVORÉL again.') } else notify('Voice input is blocked in this browser.')
      } else if (e.error === 'not-allowed') {
        wanted.current = false; setListening(false)
        notify('Microphone is blocked. Click the lock icon in the address bar and allow the microphone.')
      } else if (e.error === 'audio-capture') {
        wanted.current = false; setListening(false); notify('No microphone found.')
      }
    }
    try { r.start(); rec.current = r; setListening(true) } catch { setListening(false) }
    return true
  }, [])

  const stop = useCallback(() => {
    wanted.current = false
    try { rec.current?.stop() } catch {}
    setListening(false)
  }, [])

  useEffect(() => () => { wanted.current = false; try { rec.current?.stop() } catch {} }, [])
  return { listening, start, stop, supported: voiceSupported.listen }
}
