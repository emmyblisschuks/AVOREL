// AVORÉL AI backend. Deploy as an Edge Function named "avorel-guide" (JWT verification ON).
// Secret: set ONE of GEMINI_API_KEY, GROQ_API_KEY, ANTHROPIC_API_KEY
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const STOVE_NOTES: Record<string, string> = {
  gas: 'Gas cooker: describe flame as low / medium / high and say when to turn it down.',
  hotplate: 'Electric hot plate: slow to heat and slow to cool. Say when to switch off early and let residual heat finish, and to preheat.',
  electric: 'Electric cooker: use ring heat settings and mention preheating.',
  induction: 'Induction: use power levels 1-9, needs induction-safe pots, heats very fast.',
  firewood: 'Three-stone / firewood fire: control heat by adding or pulling out wood, moving embers, and covering. Never use knob settings. Warn about smoke and sparks.',
  charcoal: 'Charcoal pot: control heat with fanning, spreading or banking coals and partly covering. Mention good ventilation.',
  kerosene: 'Kerosene stove: control heat with the wick height. Warn about fumes and never refuel a hot stove.',
  other: 'Unknown stove: use general heat words (low, medium, high) and tell the cook how to judge heat by sight and sound.',
}

// Fetch with a hard timeout, so one slow/overloaded upstream call can't hang forever
// and eat the whole function's wall-clock budget (Supabase kills the function at ~150s).
async function fetchWithTimeout(url: string, opts: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new Error('AI service error (timeout).')
    throw e
  } finally {
    clearTimeout(t)
  }
}

// Retries a fetch-producing call on transient upstream errors (429 rate-limited, 500/502/503/504 overloaded)
// or a timeout, with short exponential backoff. Does NOT retry on 4xx errors that mean the request itself is
// wrong (400, 401, 404). Caps total time so the function can't be killed for running too long.
async function withRetry(attempt: () => Promise<Response>, tries = 2): Promise<Response> {
  let lastErr: unknown
  for (let i = 0; i < tries; i++) {
    let r: Response
    try {
      r = await attempt()
    } catch (e) {
      // network error or timeout: retry unless this was the last try
      if (i === tries - 1) throw e
      lastErr = (e as Error).message
      await new Promise((res) => setTimeout(res, 500 * Math.pow(2, i)))
      continue
    }
    if (r.ok) return r
    const transient = r.status === 429 || r.status === 500 || r.status === 502 || r.status === 503 || r.status === 504
    // Non-transient (400/401/404...) or out of tries: return as-is so the caller can read the upstream message
    if (!transient || i === tries - 1) return r
    lastErr = r.status
    await new Promise((res) => setTimeout(res, 500 * Math.pow(2, i))) // 500ms, 1000ms
  }
  throw new Error(`AI service error (${lastErr}).`)
}

// Picks the provider from whichever key is set: GEMINI_API_KEY, GROQ_API_KEY or ANTHROPIC_API_KEY.
async function claude(system: string, user: string, maxTokens = 4000, asJson = false) {
  const gem = Deno.env.get('GEMINI_API_KEY'), groq = Deno.env.get('GROQ_API_KEY'), ant = Deno.env.get('ANTHROPIC_API_KEY')
  if (gem) {
    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash'
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    const call = (cfg: Record<string, unknown>) => withRetry(() => fetchWithTimeout(url, {
      method: 'POST', headers: { 'x-goog-api-key': gem, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { maxOutputTokens: Math.max(maxTokens, 2000), temperature: 0.6, ...cfg },
      }),
    }, 45000))
    const jsonCfg = asJson ? { responseMimeType: 'application/json' } : {}
    // 400 INVALID_ARGUMENT usually means the model rejects an option (thinkingConfig / responseMimeType).
    // Try the full config first, then progressively simpler ones.
    let r = await call({ ...jsonCfg, thinkingConfig: { thinkingBudget: 0 } })
    if (r.status === 400) r = await call({ ...jsonCfg })
    if (r.status === 400 && asJson) r = await call({})
    if (!r.ok) {
      let detail = ''
      try { detail = (await r.json())?.error?.message ?? '' } catch { /* ignore */ }
      console.error('Gemini error', r.status, detail)
      throw new Error(`AI service error (${r.status})${detail ? ': ' + detail : ''}`)
    }
    const d = await r.json()
    const out = (d.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('')
    if (!out.trim()) throw new Error(`AI service returned nothing (${d.candidates?.[0]?.finishReason || d.promptFeedback?.blockReason || 'empty'}). Please try again.`)
    return out
  }
  if (groq) {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { Authorization: `Bearer ${groq}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: Deno.env.get('GROQ_MODEL') || 'llama-3.3-70b-versatile', max_tokens: maxTokens, temperature: 0.6, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], ...(asJson ? { response_format: { type: 'json_object' } } : {}) }),
    })
    if (!r.ok) throw new Error(`AI service error (${r.status}).`)
    const d = await r.json()
    return d.choices?.[0]?.message?.content ?? ''
  }
  if (ant) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'x-api-key': ant, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: Deno.env.get('ANTHROPIC_MODEL') || 'claude-sonnet-4-6', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
    })
    if (!r.ok) throw new Error(`AI service error (${r.status}).`)
    const d = await r.json()
    return d.content.filter((c: any) => c.type === 'text').map((c: any) => c.text).join('')
  }
  throw new Error('The AI key is not set up yet. Add GEMINI_API_KEY, GROQ_API_KEY or ANTHROPIC_API_KEY to this function’s secrets.')
}

// Speech-to-text for browsers whose built-in recognition is blocked (Brave, Firefox). Gemini only.
async function transcribe(audio: string, mime: string) {
  const gem = Deno.env.get('GEMINI_API_KEY')
  if (!gem) throw new Error('Voice input needs GEMINI_API_KEY set on this function.')
  const model = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash'
  const r = await withRetry(() => fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'x-goog-api-key': gem, 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [
        { inlineData: { mimeType: mime, data: audio } },
        { text: 'Transcribe this speech exactly. The speaker may have a Nigerian accent and may mention foods like maggi, plantain, crayfish, egusi, garri. Return only the transcript text. If there is no speech, return an empty string.' },
      ] }],
      generationConfig: { temperature: 0, maxOutputTokens: 500 },
    }),
  }, 30000))
  if (!r.ok) {
    let detail = ''
    try { detail = (await r.json())?.error?.message ?? '' } catch { /* ignore */ }
    throw new Error(`Transcription failed (${r.status})${detail ? ': ' + detail : ''}`)
  }
  const d = await r.json()
  return (d.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('').trim()
}

const clip = (s: unknown, n: number) => String(s ?? '').slice(0, n)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const auth = req.headers.get('Authorization') ?? ''
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return json({ error: 'Please log in again.' }, 401)
    const body = await req.json()

    // ---------- Transcribe recorded audio ----------
    if (body.mode === 'transcribe') {
      const audio = String(body.audio ?? '')
      if (!audio || audio.length > 6_000_000) return json({ error: 'Recording was empty or too long.' }, 400)
      const mime = String(body.mime || 'audio/webm').split(';')[0]
      return json({ text: await transcribe(audio, mime) })
    }

    // ---------- Ask a question mid-cook ----------
    if (body.mode === 'ask') {
      const { data: k } = await sb.from('avorel_sessions').select('*').eq('id', body.kitchen_id).single()
      if (!k) return json({ error: 'Kitchen not found.' }, 404)
      let stepText = ''
      if (body.step_index !== null && body.step_index !== undefined) {
        const { data: s } = await sb.from('avorel_steps').select('title,instruction').eq('session_id', k.id).eq('idx', body.step_index).maybeSingle()
        if (s) stepText = `Current step ${body.step_index + 1}: ${s.title}. ${s.instruction}`
      }
      const system = `You are AVORÉL, a calm kitchen guide speaking to someone who is cooking right now. Answer in 1 to 3 short, plain sentences that sound good read aloud. No markdown, no lists, no emojis. Be practical and safety-aware. If it could be unsafe (hot oil, gas, firewood, raw meat), say so briefly. ${STOVE_NOTES[k.stove] ?? ''}`
      const ctx = `Meal: ${k.title}. For ${k.servings} people on ${k.stove}. ${stepText}\nIngredients: ${JSON.stringify(k.ingredients).slice(0, 1500)}\nCook asks: ${clip(body.question, 500)}`
      return json({ answer: (await claude(system, ctx, 300)).trim() })
    }

    // ---------- Generate the whole kitchen plan ----------
    const dish = clip(body.dish, 120).trim()
    const servings = Math.max(1, Math.min(50, Number(body.servings) || 2))
    const stove = String(body.stove || 'other')
    if (dish.length < 2) return json({ error: 'Tell AVORÉL what you want to cook.' }, 400)

    const system = `You are AVORÉL, an expert home-cooking guide with deep knowledge of Nigerian, West African and international cuisine. Create a complete, safe, realistic cooking plan.
Return ONLY valid JSON (no markdown, no commentary) in this exact shape:
{"title":string,"intro":string (1-2 plain sentences),"ingredients":[{"name":string,"quantity":string,"note":string|null}],"steps":[{"title":string (2-5 words),"instruction":string (clear, specific, 1-3 sentences: what to do, exact amounts, when to stir, what to look/smell/hear for),"speak":string (same instruction rewritten to sound natural when spoken aloud, short sentences),"heat":string|null (e.g. "Medium flame", "Low heat", "Add two small pieces of wood"),"timer_seconds":integer|null (ONLY when the cook must wait or cook for a set time, e.g. boiling, simmering, frying, resting),"tip":string|null,"warning":string|null}]}
Rules:
- Scale all quantities exactly for ${servings} people. Use easy household measures (cups, tablespoons, teaspoons, grams, pieces, tin/derica/cooking spoon where natural to the dish).
- Tailor every heat instruction to the stove. ${STOVE_NOTES[stove] ?? STOVE_NOTES.other}
- Order steps exactly as a person would do them, starting with washing hands and prep. One action group per step. Between 8 and 22 steps.
- Respect the cook's level, spice preference, time limit, allergies/diet, cookware and notes. Never include an ingredient they must avoid; suggest a swap instead.
- Include food safety (cook chicken/meat through, wash produce, hot oil care) only where relevant, as "warning".
- Plain, direct language. No emojis, no exclamation marks, no filler or cheerleading.
- Be honest: if the dish is unclear, pick the most common version and say so in the intro.`
    const prompt = `Dish: ${dish}\nStove: ${stove}\nPeople: ${servings}\nCooking level: ${clip(body.skill, 40) || 'not given'}\nSpice: ${clip(body.spice, 40) || 'not given'}\nTime available: ${clip(body.time_pref, 60) || 'not given'}\nAllergies/avoid: ${clip(body.diet, 200) || 'none given'}\nCookware: ${clip(body.cookware, 200) || 'not given'}\nExtra notes from the cook: ${clip(body.notes, 1500) || 'none'}`

    let txt = await claude(system, prompt, 6000, true)
    txt = txt.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
    let plan: any
    try { plan = JSON.parse(txt) } catch { return json({ error: 'AVORÉL could not format that plan. Please try again.' }, 502) }
    if (!Array.isArray(plan.steps) || !plan.steps.length) return json({ error: 'AVORÉL could not build steps for that. Try rephrasing.' }, 502)
    const steps = plan.steps.slice(0, 30)

    const { data: row, error } = await sb.from('avorel_sessions').insert({
      user_id: user.id, dish, title: clip(plan.title, 120) || dish, intro: clip(plan.intro, 400), stove, servings,
      skill: clip(body.skill, 40) || null, spice: clip(body.spice, 40) || null, time_pref: clip(body.time_pref, 60) || null,
      diet: clip(body.diet, 200) || null, cookware: clip(body.cookware, 200) || null, notes: clip(body.notes, 1500) || null,
      ingredients: Array.isArray(plan.ingredients) ? plan.ingredients.slice(0, 60) : [], total_steps: steps.length,
    }).select('id').single()
    if (error) throw error

    const { error: e2 } = await sb.from('avorel_steps').insert(steps.map((s: any, i: number) => ({
      session_id: row.id, idx: i, title: clip(s.title, 80) || `Step ${i + 1}`, instruction: clip(s.instruction, 800), speak: clip(s.speak, 800) || null,
      heat: s.heat ? clip(s.heat, 80) : null, timer_seconds: Number.isInteger(s.timer_seconds) && s.timer_seconds > 0 ? Math.min(s.timer_seconds, 14400) : null,
      tip: s.tip ? clip(s.tip, 300) : null, warning: s.warning ? clip(s.warning, 300) : null,
    })))
    if (e2) throw e2
    return json({ id: row.id })
  } catch (e) {
    return json({ error: (e as Error).message || 'Something went wrong.' }, 500)
  }
})
