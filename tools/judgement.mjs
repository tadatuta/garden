import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { prince } from '../src/world/prince.js'
import { period, impacts, ducatAt } from '../src/world/cycle.js'

detail(true)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  scene: new T.Scene(),
  ground,
  paints: [],
  animate: [],
  after: [],
  block() {},
  uniforms: { sink: { value: new T.Vector3() } },
}
prince(w, 1718, 835)
for (const f of w.after) f()
const { head, lower, upper, shell, coins, ripples } = w.judgement
const parts = [head, lower, upper, shell, ...coins, ripples]
assert(shell.material.transparent && shell.material.side === T.DoubleSide)
assert.equal(shell.material.depthWrite, false)
assert.equal(coins.length, 3)
const cast = w.cast.filter((a) => parts.includes(a.o))
assert.equal(cast.length, 3)
assert.equal(w.uniforms.sink.value.z, 1.536)
for (const o of parts) {
  assert(o.parent === w.scene)
  for (const attr of Object.values(o.geometry.attributes))
    assert(attr.array.every(Number.isFinite), o.name)
}
let seconds = 0
const hits = []
w.chime = (x, z, k) => hits.push({ x, z, k, seconds })
function frame(t) {
  seconds = t
  for (const fn of w.animate) fn(t)
  for (const actor of cast) actor.update(actor, t)
  w.scene.updateMatrixWorld()
  const snapshot = [
    ...parts.flatMap((o) => o.matrix.elements),
    ...cast.flatMap((a) => a.b.flatMap((b) => b.elements)),
    shell.material.uniforms.wash.value,
  ]
  assert(snapshot.every(Number.isFinite))
  return snapshot
}
function same(a, b) {
  assert.equal(a.length, b.length)
  assert(a.every((x, i) => Math.abs(x - b[i]) < 1e-8))
}
frame(17)
assert.equal(hits.length, 0)
w.cycle = true
const start = frame(0),
  top = shell.position.y + 6.31 * shell.scale.y
const reference = lower.position.y
for (let k = 0; k <= period * 60; k++) {
  const t = k / 30
  const current = frame(t)
  if (t % period <= 4 || t % period >= 28) same(current, start)
  if (t === 16) assert(lower.position.y < reference - 0.18)
  assert(Math.abs(top - shell.position.y - 6.31 * shell.scale.y) < 1e-8)
  assert(
    Math.abs(
      reference - lower.position.y - (reference + 3.19 - shell.position.y - 3.19 * shell.scale.y)
    ) < 0.01
  )
}
assert.deepEqual(
  hits.map((h) => h.k),
  [2, 1, 0, 2, 1, 0]
)
hits.forEach(({ seconds, k, x, z }) => {
  assert(Math.abs((seconds % period) - impacts[k]) < 0.034)
  assert(Math.hypot(x - ripples.position.x, z - ripples.position.z) < 1e-6)
  const last = ducatAt(impacts[k] - 0.001, k)
  assert(last.scale < 0.01 && Math.abs(last.y + reference - 0.069) < 0.01)
})
console.log('Two 32-second cycles, six impacts, exact hold and return, fixed collar and aligned hem')
