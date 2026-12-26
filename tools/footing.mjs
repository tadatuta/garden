// Exercise the same terrain, specimens, routes and two circuits without
// building unrelated panels or depending on the LOD cache.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { land } from '../src/world/land.js'
import { height } from '../src/world/map.js'
import { eden } from '../src/world/eden.js'
import { litter } from '../src/world/litter.js'
import { carousel } from '../src/world/carousel.js'
import { routes, travel } from '../src/world/walk.js'
import { terrainY } from '../src/world/grove.js'
import { slopes } from '../src/world/slopes.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const w = {
  cpu,
  r: randomSeed(7934),
  height,
  scene: new T.Scene(),
  paints: [],
  paint: new T.MeshBasicMaterial(),
  blocks: [],
  block(...args) {
    this.blocks.push(args)
  },
  animate: [],
  after: [],
  mounts: [],
}
land(w)
eden(w)
carousel(w)
litter(w)
w.scene.updateMatrixWorld()
routes(w, 'roam')
slopes(w)
const animals = w.cast.filter((a) => a.beast?.feet && (a.u || a.pace))
assert.equal(animals.length, 67)
assert.equal(w.tracks.length, 2)
assert(w.trees.length > 100 && w.shrubs.length > 100)
assert(w.walkers.some((a) => a.beast))

// Check the middle of every segment, too. The buffers are measured
// from trunks to the canopy edge, not to the tiny visitor blockers.
let clearance = Infinity
const obstruction = [...w.trees, ...w.shrubs]
function checkPath(path, radius) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      u = b.x - a.x,
      v = b.z - a.z
    for (const { x, z, r } of obstruction) {
      if (Math.abs(x - a.x) > r + radius + 1 || Math.abs(z - a.z) > r + radius + 1) continue
      const t = T.MathUtils.clamp(((x - a.x) * u + (z - a.z) * v) / (u * u + v * v || 1), 0, 1)
      clearance = Math.min(clearance, Math.hypot(x - a.x - t * u, z - a.z - t * v) - r - radius)
    }
  }
}
for (const [lane, track] of w.tracks.entries()) checkPath(track, lane ? 2.94 : 1.64)
checkPath(w.courses[1].broad, 2.94)
for (const { o } of w.litter) checkPath([o.position, o.position], o.scale.y * 0.64)
for (const a of animals) {
  if (a.pace) continue
  const radius = 1.8 * a.o.scale.y
  checkPath([a.o.position, a.o.position], radius)
  for (const path of a.route?.alternatives ?? []) checkPath(path.points, radius)
}
assert(clearance >= 0, 'tree clearance ' + clearance)

// Skin vertices independently with the same two joint weights as the
// shader. Check the actual underside of each paw or hoof after rotation,
// including the planted diagonal and the independent stamping gesture.
const p = new T.Vector3(),
  q = new T.Vector3(),
  eye = new T.Vector3(0, 10, -110)
// Only the two rabbits in Eden and the porcupine stand on terrain.
// The hare on the blue fish is supported by a curved moving surface.
const small = w.cast.filter(
  (a) => a.o.parent === w.scene && ['rabbit', 'porcupine'].includes(a.beast?.kind)
)
assert.equal(small.length, 3)
for (const { o } of small) {
  const { position } = o.geometry.attributes
  const minimum = [Infinity, Infinity]
  for (let i = 0; i < position.count; i++) {
    const side = position.getZ(i) < 0 ? 0 : 1
    p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
    minimum[side] = Math.min(minimum[side], p.y - terrainY(w.ground, p.x, p.z))
  }
  assert(
    minimum.every((d) => Math.abs(d) < 0.001),
    o.name + ' ' + minimum
  )
}
const bipeds = new Set()
for (const [kind, u, v] of [
  ['dog', 274, 373],
  ['cat', 339, 263],
]) {
  const a = animals.find((a) => a.u === u && a.v === v)
  assert.equal(a.beast.kind, kind)
  assert.deepEqual(
    a.beast.feet.map(({ hind, i }) => [hind, i]),
    [
      [true, 15],
      [true, 21],
    ]
  )
  bipeds.add(a)
}
for (const a of animals) if (!bipeds.has(a)) assert.equal(a.beast.feet.length, 4, a.o.name)
const sample = new Map()
for (const { o, beast } of animals) {
  const { position, joints } = o.geometry.attributes
  const points = []
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getZ(i) > 127 ? joints.getY(i) : joints.getX(i)
    const foot = beast.feet.findIndex((f) => f.i + 2 === bone)
    if (position.getY(i) < 0.11 || i % 79 === 0) points.push({ i, foot })
  }
  sample.set(o, points)
}
let lowest = Infinity,
  highest = 0,
  checks = 0
const moved = new Set()
for (let step = 0; step <= 480; step++) {
  const time = step * 0.2
  for (const fn of w.animate) fn(time)
  travel(w, time, eye)
  for (const a of animals) {
    if (a.pace && step % 8 !== a.id % 8 && step !== 0) continue
    if (a.stride) moved.add(a)
    const { o, b } = a
    o.updateWorldMatrix(true, false)
    a.update(a, time, eye)
    const { position, joints } = o.geometry.attributes
    const gap = a.beast.feet.map(() => Infinity)
    for (const { i, foot } of sample.get(o)) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(b[joints.getY(i)])
      p.applyMatrix4(b[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      const distance = p.y - terrainY(w.ground, p.x, p.z)
      if (foot >= 0) gap[foot] = Math.min(gap[foot], distance)
      lowest = Math.min(lowest, distance)
      if (!(distance >= -0.006)) assert.fail(o.name + ' at ' + time + 's ' + distance)
    }
    gap.sort((a, b) => a - b)
    const planted = bipeds.has(a) ? (a.stride ? 1 : 2) : a.pace || a.stride ? 2 : 3
    highest = Math.max(highest, gap[planted - 1])
    assert(gap[planted - 1] < 0.004, o.name + ' hovering at ' + time + 's ' + gap)
    checks += gap.length
  }
}
assert(moved.size >= 2)
console.log({ animals: animals.length, moved: moved.size, checks, lowest, highest, clearance })
