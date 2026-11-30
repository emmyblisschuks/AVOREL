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
    .select('id,title,dish,stove,servings,status,current_step,total_steps,created_at')
    .order('created_at', { ascending: false })
    .limit(30)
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
