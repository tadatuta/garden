export const modes = ['near', 'posed', 'roam', 'still']
const pref = 'hortus.movement'
const resume = 'hortus.running'
function read(key) {
  try {
    const saved = localStorage.getItem(key)
    if (modes.includes(saved)) return saved
  } catch {
    /* Browser storage can be disabled. Links carry the setting too. */
  }
}
export function movement() {
  const override = new URLSearchParams(location.search).get('motion')
  return modes.includes(override) ? override : (read(pref) ?? 'near')
}
export function runningMode(mode) {
  const active = mode === 'still' ? read(resume) : mode
  return active && active !== 'still' ? active : 'near'
}
export function remember(mode, running = runningMode(mode)) {
  if (!modes.includes(mode)) return
  try {
    localStorage.setItem(pref, mode)
    localStorage.setItem(resume, running)
  } catch {}
}
