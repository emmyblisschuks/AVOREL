// Remembers a shared link the visitor opened while logged out, so we can send them back after login/signup.
const KEY = 'avorel-next'
export const rememberNext = (path) => { try { localStorage.setItem(KEY, JSON.stringify({ p: path, t: Date.now() })) } catch {} }
export const peekNext = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (v && Date.now() - v.t < 24 * 3600 * 1000 && String(v.p).startsWith('/meal/')) return v.p
  } catch {}
  return null
}
export const clearNext = () => { try { localStorage.removeItem(KEY) } catch {} }
