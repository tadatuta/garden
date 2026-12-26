import assert from 'node:assert/strict'
import { worldClock } from '../src/world/clock.js'
for (const mode of ['still', 'posed', 'roam', 'near']) {
  let updates = 0,
    poses = 0,
    audio = 0
  const w = {
    uniforms: { t: { value: -1 } },
    animate: [
      (t) => {
        updates++
        assert.equal(t, w.uniforms.t.value)
      },
    ],
    perform(t, p) {
      poses++
      assert.equal(t, w.uniforms.t.value)
      assert(p.x >= 0)
    },
  }
  const clock = worldClock(w, mode)
  const tick = (x) => clock.tick(1 / 50, { x }, () => audio++)
  tick(0)
  assert.equal(updates, 1)
  const start = w.uniforms.t.value
  assert.equal(start, mode === 'still' ? 0 : 0.02)
  clock.setStill(true)
  for (let i = 0; i < 600; i++) tick(i)
  assert.equal(updates, 1)
  assert.equal(poses, 1)
  assert.equal(audio, 601)
  assert.equal(w.uniforms.t.value, start)
  clock.setStill(false)
  tick(601)
  assert.equal(w.uniforms.t.value, start + 0.02)
  assert.equal(w.motion, mode === 'still' ? 'near' : mode)
}
console.log('Cold tableau, pause and restart, stationary shaders, active camera clock in all four modes')
