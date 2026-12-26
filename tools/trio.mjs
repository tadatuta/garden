import { voices } from '../src/acoustics.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { race } from '../src/world/carousel.js'
import { perform } from '../src/world/rig.js'
import { groundAnimals } from '../src/world/footing.js'
import { surfaceSampler } from '../src/world/sculpt.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  height,
  animate: [],
  mounts: [],
  r: randomSeed(254),
  paints: [],
  cast: Array(246),
  block() {},
}
// Use the full course. A shortened outer lane changes the starting
// position, the number of metres per rider and the stopping distances.
race(w, 1, 31)
w.cast = w.cast.slice(246)
const row = w.mounts.slice(4, 7)
const [left, middle, right] = row.map((o) => o.children[1].actor)
const fish = row[1].children[2]
assert.deepEqual(
  row.flatMap((o) => o.children.slice(0, 2).map((m) => m.actor.id)),
  [256, 257, 258, 259, 260, 261]
)
assert.equal(w.mounts[7].children[0].actor.id, 262)
assert(!left.body.spineFrames, 'A reclining rider overwrote a shared riding pose')
const crew = [
  ...row.flatMap((o) => o.children.slice(0, 2).map((m) => m.actor)),
  fish.actor,
  ...fish.children.map((o) => o.actor),
]
const sources = voices(w).filter((s) => crew.includes(s.actor))
assert.equal(sources.length, 9)
assert.equal(new Set(sources.map((s) => s.actor)).size, 9)
assert(sources.every((s) => s.event && s.cue[0] === 28.6 && s.bone))
assert.equal(new Set(sources.map((s) => s.cue[1])).size, 9)
w.scene.updateMatrixWorld()
groundAnimals(w)
const eye = new T.Vector3()
const sample = surfaceSampler(fish.geometry, -0.59, 0.65)
const local = new T.Matrix4()
const riderToFish = new T.Matrix4()
const v = new T.Vector3(),
  u = v.clone(),
  s = v.clone()
const stats = crew
  .filter((a) => a.body)
  .map((a) => {
    const { position: p, joints: j } = a.o.geometry.attributes
    const ids = []
    for (let i = 0; i < p.count; i++)
      if (j.getX(i) === 15 || j.getX(i) === 25 || (j.getX(i) === 3 && i % 7 === 0)) ids.push(i)
    return { a, p, j, ids, head: 8, gap: -10, inside: 8, stretch: 0, miss: 0 }
  })
// Sample the tips of both ears, including the middle horse on a hump.
const bottom = new T.BufferGeometry()
  .setIndex(fish.geometry.index)
  .setAttribute('position', fish.geometry.attributes.position.clone())
  .rotateX(-Math.PI / 2)
const belly = surfaceSampler(bottom, -0.37, 0.37)
// The hare's paws are bound to the rigid back. Check both sides of
// the arched surface rather than its high central ridge.
const hare = fish.children.find((o) => o.actor.beast.kind === 'rabbit')
const paws = [Infinity, Infinity, Infinity, Infinity]
const sole = hare.geometry.attributes.position
const top = surfaceSampler(bottom.clone().rotateX(Math.PI), -0.2, 0.2)
for (let i = 0; i < sole.count; i++) {
  if (sole.getY(i) > 0.044 || Math.abs(sole.getZ(i)) < 0.05) continue
  const k = (sole.getX(i) > 0.013 ? 2 : 0) + (sole.getZ(i) > 0 ? 1 : 0)
  v.fromBufferAttribute(sole, i).applyMatrix4(hare.matrix)
  paws[k] = Math.min(paws[k], v.y - top(v.x, -v.z, -Infinity))
}
assert(
  paws.every((gap) => Math.abs(gap) < 0.003),
  'Hare above the scales ' + paws
)
const ears = row.map((o) => {
  const a = o.children[0].actor
  const { position: p, joints: j } = a.o.geometry.attributes
  const ids = []
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > 2.17 && (j.getX(i) === 6 || j.getX(i) === 7)) ids.push(i)
  return { a, p, j, ids, gap: 8 }
})
let incline = 0,
  wide = 0,
  narrow = Infinity
const localP = (a, p, id) => new T.Vector3(...p).applyMatrix4(a.b[id]).applyMatrix4(a.o.matrixWorld)
for (let f = 0; f <= 960; f++) {
  const t = f / (960 * 0.0107)
  for (const fn of w.animate) fn(t)
  w.scene.updateMatrixWorld()
  eye.copy(row[1].position).addScalar(2)
  perform(w, t, eye)
  local.copy(fish.matrixWorld).invert()
  const m = row[1].position
  for (const group of row) {
    const { length, pace } = group.children[0].actor
    const stride = (w.courses[1].length * 0.0107 * 2 * Math.PI * 0.53) / (pace * group.scale.x)
    assert(length > 0.78 * stride && length < 1.45 * stride, 'Unbounded stride in a turn')
  }
  for (const o of [row[0], row[2]]) {
    incline = Math.max(incline, Math.abs(o.position.y - m.y))
    assert(Math.abs(Math.hypot(o.position.x - m.x, o.position.z - m.z) - 1.03888) < 0.00001)
  }
  for (const entry of stats) {
    const { a, p, j, ids } = entry
    const { b, body } = a
    for (const { id, wrist, elbow, shoulder, d } of body.arms) {
      if (d > 0 && a !== right) continue
      const gap = v
        .fromArray(wrist)
        .applyMatrix4(b[id + 1])
        .distanceTo(u.fromArray(wrist).applyMatrix4(b[id + 2]))
      if (gap > entry.miss) {
        entry.miss = gap
        entry.time = t
        entry.side = d
      }
      const length =
        v.fromArray(wrist).distanceTo(u.fromArray(elbow)) + s.fromArray(shoulder).distanceTo(u)
      const ext = s.applyMatrix4(b[2]).distanceTo(v.applyMatrix4(b[id + 2])) / length
      entry.stretch = Math.max(ext, entry.stretch)
    }
    if (f % 6) continue
    riderToFish.multiplyMatrices(local, a.o.matrixWorld)
    let nearest = 8
    for (const i of ids) {
      const id = j.getX(i)
      if (a === middle && id !== 3) continue
      v.fromBufferAttribute(p, i)
        .applyMatrix4(b[id])
        .lerp(u.fromBufferAttribute(p, i).applyMatrix4(b[j.getY(i)]), j.getZ(i) / 255)
        .applyMatrix4(riderToFish)
      const z = sample(v.x, v.y)
      if (z === undefined) continue
      const clearance = v.z - z
      if (id === 3) entry.head = Math.min(entry.head, clearance)
      else nearest = Math.min(nearest, clearance)
    }
    if (a !== middle) {
      entry.gap = Math.max(entry.gap, nearest)
      entry.inside = Math.min(entry.inside, nearest)
    }
  }
  if (f % 4 === 0)
    for (const e of ears) {
      const { p, j, a } = e
      riderToFish.multiplyMatrices(local, a.o.matrixWorld)
      for (const i of e.ids) {
        v.fromBufferAttribute(p, i)
          .applyMatrix4(a.b[j.getX(i)])
          .lerp(u.fromBufferAttribute(p, i).applyMatrix4(a.b[j.getY(i)]), j.getZ(i) / 255)
          .applyMatrix4(riderToFish)
        const gap = -belly(v.x, v.z, -Infinity) - v.y
        if (gap < e.gap) {
          e.gap = gap
          e.when = t
          e.point = v.toArray()
        }
      }
    }
  const palms = [middle, right].map((a, i) => {
    const { knuckle, id } = a.body.arms[i]
    return localP(a, knuckle, id + 2)
  })
  const span = palms[0].distanceTo(palms[1])
  wide = Math.max(wide, span)
  narrow = Math.min(narrow, span)
}
for (const { a, stretch, head, miss } of stats) console.log(a.id, { stretch, head, miss })
console.log(
  { wide, narrow, incline, paws },
  ears.map(({ a, gap, when, point, ids }) => [a.id, gap, when, point, ids.length])
)
assert(
  ears.every((e) => e.ids.length > 0 && e.gap > 0.005),
  'Ear touching the belly'
)
assert(incline > 0.65)
assert(narrow > 0.091 && wide < 0.108)
for (const { a, miss, stretch, head, gap, inside } of stats) {
  assert(miss < 1e-5 && stretch < 1.055, 'Detached wrist ' + a.id)
  assert(head > 0.01, 'Head against the flank ' + a.id)
  if (a !== middle) assert(inside > -0.012 && gap < 0.012, 'Grip ' + a.id)
}
// A walker directly in front of the right flank can stop the whole row.
// They should ride on together once the path is free.
for (const fn of w.animate) fn(0)
const stop = new T.Vector3(2.12, 1.55, 0)
  .applyAxisAngle(new T.Vector3(0, 1, 0), row[2].rotation.y)
  .add(row[2].position)
const mounts = row.map((g) => g.children[0].actor)
for (let f = 1; f <= 100; f++) for (const fn of w.animate) fn(f * 0.1, stop)
assert(mounts.every((a) => a.gaitWeight < 0.01 && a.rideTime === mounts[0].rideTime))
const halted = mounts[0].rideTime
for (let f = 101; f <= 140; f++) for (const fn of w.animate) fn(f * 0.1, new T.Vector3(0, 80, 0))
assert(mounts.every((a) => a.rideTime > halted + 3.9 && a.rideTime === mounts[0].rideTime))
