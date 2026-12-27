// A crowd of passengers may all be born at the centre of the carousel.
// Reuse one geometry, retain a different bind-space profile for each.
import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = { cpu, scene: new T.Scene(), paints: [], block() {} }
for (let i = 0; i < 14; i++) person(w, 913, 450, 1.31, 1.571, 'ride', 1, 0)
for (let i = 0; i < 17; i++) person(w, 820 + 3.6 * i, 589, 0.96, 0, 'stand', 1, 0)
const weight = (a) =>
  [27, 30, 31].flatMap((i) => a.b[i].elements.filter((_, k) => i !== 31 || k !== 7)).join()
const ages = w.cast.map((a) => a.b[27].elements[0])
assert(Math.min(...ages) < 0.1 && Math.max(...ages) > 0.9)
assert.equal(new Set(w.cast.map((a) => a.b[27].elements[1])).size, w.cast.length)
assert.equal(new Set(w.cast.map(weight)).size, w.cast.length)
assert.equal(w.poses.size, 2)
assert.equal(new Set(w.cast.map((a) => a.o.geometry)).size, 2)
const before = w.cast.map(weight)
for (const a of w.cast) {
  const m = new T.Matrix4().multiplyMatrices(a.b[28], a.b[29])
  assert(m.elements.every((v, i) => Math.abs(v - Number(i % 5 === 0)) < 1e-8))
  assert.equal(a.b[31].elements[15], -1)
  const joints = a.o.geometry.attributes.joints
  for (let i = 0; i < joints.count; i++) assert(Math.max(joints.getX(i), joints.getY(i)) <= 26)
}
w.scene.updateMatrixWorld()
const air = w.cast.map(() => [])
for (let i = 0; i < 160; i++) {
  perform(w, i / 12, new T.Vector3(0, 1.62, 0))
  w.cast.forEach((a, k) => air[k].push(a.b[31].elements[7]))
}
for (const cycle of air) {
  assert(Math.min(...cycle) < -0.65 && Math.max(...cycle) > 0.65)
  assert(cycle.every((v) => Math.abs(v) <= 1.25))
}
assert.equal(new Set(air.map((c) => c.join())).size, w.cast.length)
assert.deepEqual(w.cast.map(weight), before)
console.log('31 distinct profiles on 2 shared geometries, stable through blinks, movement and glances')
