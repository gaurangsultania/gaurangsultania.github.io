// Tiny bits of per-tab memory for the room: which view the visitor chose and
// which corner they were in when they opened a case study.
const get = (k) => {
  try { return sessionStorage.getItem(k) } catch { return null }
}
const set = (k, v) => {
  try { sessionStorage.setItem(k, v) } catch { /* private mode */ }
}

export const getView = () => (get('room:view') === 'list' ? 'list' : 'room')
export const setView = (v) => set('room:view', v)
export const rememberCorner = (c) => set('room:corner', c)

// where a case study's "back" link should go
export function backToWork() {
  if (getView() === 'list') return { to: '/', state: { section: 'work' } }
  const corner = get('room:corner') || 'work'
  return { to: { pathname: '/', search: `?corner=${corner}` }, state: { section: 'room' } }
}
