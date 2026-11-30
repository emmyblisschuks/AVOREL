import { supabase } from './supabase'

async function callGuide(body) {
  const { data, error } = await supabase.functions.invoke('avorel-guide', { body })
  if (error) {
    let msg = error.message
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error } catch {}
    throw new Error(msg)
  }
  if (data?.error) throw new Error(data.error)
  return data
}

export const generateKitchen = (input) => callGuide({ mode: 'generate', ...input })
export const askAvorel = (input) => callGuide({ mode: 'ask', ...input })

export async function listKitchens() {
  const { data, error } = await supabase
    .from('avorel_sessions')
    .select('id,title,dish,stove,servings,status,current_step,total_steps,created_at,updated_at,share_token')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return data
}

export async function getKitchen(id) {
  const { data, error } = await supabase.from('avorel_sessions').select('*').eq('id', id).single()
  if (error) throw error
  return data
}

// Steps are pulled one at a time, exactly as requested.
export async function getStep(sessionId, idx) {
  const { data, error } = await supabase.from('avorel_steps').select('*').eq('session_id', sessionId).eq('idx', idx).maybeSingle()
  if (error) throw error
  return data
}

export async function saveProgress(id, patch) {
  const { error } = await supabase.from('avorel_sessions').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function deleteKitchen(id) {
  const { error } = await supabase.from('avorel_sessions').delete().eq('id', id)
  if (error) throw error
}

export const transcribeAudio = (audio, mime) => callGuide({ mode: 'transcribe', audio, mime })

// ---- Cookbook export + sharing ----
// Completed meals with their steps (all, or only the given ids). Private notes/allergies are not selected.
export async function getMealsForBook(ids) {
  let q = supabase.from('avorel_sessions')
    .select('id,title,dish,intro,stove,servings,skill,spice,time_pref,cookware,ingredients,total_steps,created_at,updated_at')
    .eq('status', 'finished').order('updated_at', { ascending: false })
  if (ids?.length) q = q.in('id', ids)
  const { data: meals, error } = await q
  if (error) throw error
  if (!meals.length) return []
  const { data: steps, error: e2 } = await supabase.from('avorel_steps').select('*').in('session_id', meals.map((m) => m.id)).order('idx')
  if (e2) throw e2
  return meals.map((m) => ({ ...m, steps: steps.filter((s) => s.session_id === m.id) }))
}

export async function shareKitchen(id) {
  const { data, error } = await supabase.from('avorel_sessions').select('share_token,status').eq('id', id).single()
  if (error) throw error
  if (data.status !== 'finished') throw new Error('Finish cooking this meal before sharing it.')
  if (data.share_token) return data.share_token
  const token = crypto.randomUUID()
  const { error: e2 } = await supabase.from('avorel_sessions').update({ share_token: token }).eq('id', id)
  if (e2) throw e2
  return token
}

export async function unshareKitchen(id) {
  const { error } = await supabase.from('avorel_sessions').update({ share_token: null }).eq('id', id)
  if (error) throw error
}

export async function getShared(token) {
  const { data, error } = await supabase.rpc('avorel_get_shared', { p_token: token })
  if (error) throw new Error('This link is not valid.')
  if (!data) throw new Error('This shared meal is no longer available. The owner may have stopped sharing it.')
  return { ...data.session, steps: data.steps, author: data.author, is_owner: data.is_owner }
}

export async function copyShared(token) {
  const { data, error } = await supabase.rpc('avorel_copy_shared', { p_token: token })
  if (error) throw new Error(error.message || 'Could not save this meal.')
  return data
}
