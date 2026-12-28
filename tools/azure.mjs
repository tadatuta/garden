import { terrain as makeTerrain } from './lib/terrain.mjs'
import { resumeCast } from '../src/world/identity.js'
import { limbContacts } from './lib/limbs.js'
import { failPose } from './lib/contacts.mjs'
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
const ground = makeTerrain()
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  height,
  animate: [],
  mounts: [],
  r: randomSeed(254),
  paints: [],
  cast: [],
  block() {},
}
// The first three groups include the preceding fish and its rider.
w.sceneKey = 'carousel'
resumeCast(w, cpu ? 246 : 250, 19)
race(w, 1, 4)
w.scene.updateMatrixWorld()
groundAnimals(w)
const [animal, ...passengers] = w.cast.slice(7)
assert.deepEqual(
  [animal, ...passengers].map((a) => a.id),
  [cpu ? 254 : 258, cpu ? 255 : 259, 10020, 10021]
)
const tracks = voices(w).filter((v) => v.actor === animal || passengers.includes(v.actor))
assert.deepEqual(
  tracks.map((v) => v.name),
  ['bellow', 'chuckle', 'sigh', 'laugh']
)
assert.deepEqual(
  tracks.map((v) => v.cue[1]),
  [5.28, 9.34, 8.15, 7.26]
)
const cradle = passengers[0].o.parent
const shell = cradle.children[0].geometry
const sides = cpu ? 82 : 146,
  rows = cpu ? 75 : 133
// The wall precedes the tendrils, black ribs and lead-white highlights.
// Sample just the load-bearing surface rather than the painted ridges.
const bowl = new T.BufferGeometry()
  .setAttribute('position', shell.attributes.position.clone())
  .setIndex(new T.BufferAttribute(shell.index.array.slice(0, sides * (rows - 1) * 6), 1))
bowl.rotateX(Math.PI / 2)
const top = surfaceSampler(bowl, -1, 1)
const eye = new T.Vector3(),
  v = eye.clone(),
  tmp = eye.clone(),
  tip = eye.clone()
const frame = new T.Matrix4()
const grip = new T.Vector3(-0.245, passengers[0].body.pelvis + 0.216, 0.476).applyMatrix4(
  passengers[0].o.matrix
)
const vertices = shell.attributes.position
let leastGap = 1,
  seatError = 0,
  depth = -1,
  handError = 0,
  plant = 0
const frames = [
  ...Array.from({ length: 48 }, (_, i) => (26.7 * i) / 48),
  5.31,
  5.95,
  7.54,
  8.76,
  9.5,
  10.2,
  // The far shoulder used to fold inward during the long exhale on full.
  21.25,
  21.75,
  32,
].sort((a, b) => a - b)
for (const t of frames) {
  for (const update of w.animate) update(t)
  w.scene.updateMatrixWorld()
  perform(w, t, eye)
  limbContacts(passengers, (a, b, part, depth, point) => {
    failPose(part + ' overlap ' + Math.round(depth * 1000) + ' mm', t, [a.o.name, b.o.name], point)
  })
  frame.copy(animal.b[1]).invert().multiply(cradle.matrix)
  plant = Math.max(plant, Math.abs(frame.elements[13] - 2.263))
  let next = Infinity,
    hand = 10
  for (const [i, { o, b }] of passengers.entries()) {
    const { position: p, joints: j } = o.geometry.attributes
    let floor = Infinity,
      lo = Infinity,
      hi = -Infinity
    for (let k = 0; k < p.count; k++) {
      const slot = j.getX(k)
      v.fromBufferAttribute(p, k)
        .applyMatrix4(b[slot])
        .lerp(tmp.fromBufferAttribute(p, k).applyMatrix4(b[j.getY(k)]), j.getZ(k) / 255)
        .applyMatrix4(o.matrix)
      lo = Math.min(lo, v.z)
      hi = Math.max(hi, v.z)
      const { x, y, z } = v
      if (i === 0 && (slot === 15 || slot === 25)) {
        hand = Math.min(hand, grip.distanceTo(v))
        continue
      }
      if (x > -0.37 && y > 0.32 && Math.abs(z) < 0.634) continue
      const gap = y - top(x, -z, -100)
      depth = Math.max(depth, -gap)
      if (slot === 1 || slot === 19 || slot === 22) floor = Math.min(floor, gap)
    }
    leastGap = Math.min(leastGap, next - hi)
    next = lo
    seatError = Math.max(seatError, Math.abs(floor))
  }
  handError = Math.max(handError, hand)
}
let stem = Infinity
for (let i = sides * rows; i < vertices.count; i++)
  stem = Math.min(stem, tip.fromBufferAttribute(vertices, i).distanceTo(grip))
console.log(
  'Seat, shell overlap, gap between riders, palm, tip, saddle',
  seatError,
  depth,
  leastGap,
  handError,
  stem,
  plant
)
assert(plant < 1e-5)
assert(leastGap > 0.004)
assert(handError < 0.029 && stem < 0.026)
assert(depth < 0.006 && seatError < 0.006)
