// Separate touch hardware from software WebGL. Both use smaller meshes,
// but phones still have a GPU and should retain detail during movement.
export function displayProfile(software, handheld, recovery = false) {
  const lite = software || handheld
  const budget = recovery ? 440000 : software ? 814000 : handheld ? 1040000 : 3686400
  const step = handheld ? 0.12 : 0.085
  const target = handheld ? 1 / 30 : 1 / 48
  let scale = 1,
    age = 0,
    mean = target,
    level = 0
  function resize(width, height, dpr) {
    scale = Math.min(dpr, recovery ? 1 : lite ? 1.5 : 2, Math.sqrt(budget / (width * height)))
    age = 0
    level = 0
    mean = target
    return scale
  }
  function adapt(dt) {
    // Shader compilation, a hidden tab and the first frame after a
    // teleport must not decide the quality of the next scene.
    if (!(dt > 0 && dt < 0.24)) return
    mean += (dt - mean) * (1 - Math.exp(-dt * 2.4))
    age += dt
    if (age < 1.8) return
    const prev = level
    if (mean > target * 1.22 && level < 4) level++
    else if (mean < target * 0.87 && age > 4 && level > 0) level--
    if (level !== prev) {
      age = 0
      mean = target
      return scale * (1 - step * level)
    }
  }
  return { lite, resize, adapt }
}

// A killed WebContent process cannot signal failure to JS. Its replacement
// in the same tab can see the unfinished launch. Ordinary navigation runs
// pagehide, and a stale marker must not permanently reduce quality.
export function phoneLaunch() {
  const key = 'hortus.loading'
  try {
    const storage = window.sessionStorage
    const now = Date.now()
    const age = now - Number(storage.getItem(key))
    storage.setItem(key, String(now))
    function finish() {
      window.removeEventListener('pagehide', finish)
      try {
        storage.removeItem(key)
      } catch {
        /* Storage can become inaccessible after navigation. */
      }
    }
    window.addEventListener('pagehide', finish, { once: true })
    return { recovery: age >= 0 && age < 10 * 60 * 1000, finish }
  } catch {
    // The normal mobile profile works even with storage disabled.
  }
}
