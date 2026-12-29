// A crowd of passengers may all be born at the centre of the carousel.
// Reuse one geometry, retain a different bind-space profile for each.
import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
const cpu = !process.argv.includes('--full')
detail(cpu)
const world = () => ({ cpu, scene: new T.Scene(), paints: [], block() {} })
const w = { ...world(), portraitTemplates: new Map() }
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
// The standing figure reuses the rider's head before each pose rotates it.
// Compare against a fresh build, including texture coordinates and weights.
assert.equal(w.portraitTemplates.size, 1)
const cached = w.cast[14].o.geometry
const fresh = person(world(), 820, 589, 0.96, 0, 'stand', 1, 0).geometry
assert.deepEqual(cached.sitter.face, fresh.sitter.face)
assert.deepEqual(cached.index.array, fresh.index.array)
assert.deepEqual(Object.keys(cached.attributes), Object.keys(fresh.attributes))
for (const [name, attr] of Object.entries(fresh.attributes))
  assert.deepEqual(cached.attributes[name].array, attr.array, name)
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
// Share long hair separately. Pose-specific features bypass the head cache.
person(w, 820, 589, 1, 0, 'stand', 1, 0, 0, 0, true)
assert.equal(w.portraitTemplates.size, 2)
person(w, 820, 589, 1, 0, 'guard', 1, 0)
person(w, 820, 589, 1, 0, 'ride', 0, 0, 0, 0, false)
assert.equal(w.portraitTemplates.size, 2)
console.log('31 distinct profiles on 2 shared geometries, stable through blinks, movement and glances')
