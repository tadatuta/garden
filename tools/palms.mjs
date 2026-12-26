// Project the actual skinned hand onto the knee. Checking the wrist
// alone misses the tips, especially when the fingers curl on an inhale.
import * as T from 'three'
import assert from 'node:assert/strict'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { detail } from '../src/forms.js'
import { surfaceSampler } from '../src/world/sculpt.js'
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = { cpu, scene: new T.Scene(), paints: [], block() {} }
const eye = new T.Vector3(0, 1.62, 2)
const p = eye.clone(),
  q = eye.clone()
let tests = 0
for (let k = 0; k < 6; k++) {
  const o = person(w, 900, 590, 1, 0, 'sit', k, 0)
  const a = o.actor
  w.cast = [a]
  a.phase = 0.783 * k + 0.021
  a.id = 23 + k
  o.updateMatrixWorld()
  const g = o.geometry
  const { position, joints } = g.attributes
  const ids = [],
    hand = [],
    leg = new Set()
  for (let i = 0; i < position.count; i++) {
    const slot = joints.getX(i)
    if (slot === 15 || slot === 25 || slot === 14) hand.push(i)
  }
  for (let i = 0; i < g.index.count; i += 3) {
    const tri = g.index.array.subarray(i, i + 3)
    if (!tri.some((j) => joints.getX(j) === 19 || joints.getX(j) === 20)) continue
    if (tri.every((j) => position.getY(j) < 0.29)) continue
    ids.push(...tri)
    for (const id of tri) leg.add(id)
  }
  const top = position.clone()
  const knee = new T.BufferGeometry().setIndex(ids).setAttribute('position', top)
  function move(i) {
    p.fromBufferAttribute(position, i)
    q.copy(p).applyMatrix4(a.b[joints.getY(i)])
    p.applyMatrix4(a.b[joints.getX(i)]).lerp(q, joints.getZ(i) / 255)
  }
  let least = Infinity,
    highest = -Infinity
  for (let f = 0; f < 72; f++) {
    perform(w, f * 0.163, eye)
    for (const i of leg) {
      move(i)
      top.setXYZ(i, p.x, p.z, p.y)
    }
    const sample = surfaceSampler(knee, 0.18, 0.55)
    let room = Infinity
    for (const id of hand) {
      move(id)
      if (p.z < 0.18 || p.z > 0.55) continue
      const h = sample(p.x, p.z, -Infinity)
      if (!Number.isFinite(h)) continue
      room = Math.min(room, p.y - h)
      tests++
    }
    if (Number.isFinite(room)) {
      least = Math.min(least, room)
      highest = Math.max(highest, room)
    }
  }
  console.log(k, 'palm / knee (mm)', Math.round(1000 * least), Math.round(1000 * highest))
  assert(least >= 0 && least < 0.012, 'hand should rest on the knee without crossing it')
  assert(highest - least > 0.024, 'wrist should release the knee')
}
assert(tests > 100000)
console.log(tests, 'skin probes')
