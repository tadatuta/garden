export const modes = ['near', 'posed', 'roam', 'still']
const pref = 'hortus.movement'
export function movement() {
  const override = new URLSearchParams(location.search).get('motion')
  if (modes.includes(override)) return override
  try {
    const saved = localStorage.getItem(pref)
    if (modes.includes(saved)) return saved
  } catch {
    /* Browser storage can be disabled. Links carry the setting too. */
  }
  return modes[0]
}
export function remember(mode) {
  if (modes.includes(mode))
    try {
      localStorage.setItem(pref, mode)
    } catch {}
}
