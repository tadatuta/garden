import { setWalkMode } from './walk.js'

// The eye, physics and level of detail follow real time. The tableau
// gets exactly one pose on cold start and no ticks while it is still.
export function worldClock(w, initial) {
  let running = initial === 'still' ? 'near' : initial
  w.motion = initial
  let t = 0,
    posed = false
  return {
    get running() {
      return running
    },
    setMode(mode) {
      setWalkMode(w, mode)
      w.setSwimMode(mode)
      running = mode
      posed = false
    },
    setStill(still) {
      w.motion = still ? 'still' : running
    },
    tick(dt, eye, mix) {
      const active = w.motion !== 'still'
      if (active) t += dt
      if (active || !posed) {
        w.uniforms.t.value = t
        for (const update of w.animate) update(t, eye)
      }
      mix()
      if (active || !posed) w.perform(t, eye)
      posed = true
    },
  }
}
