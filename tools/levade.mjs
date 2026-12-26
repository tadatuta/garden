import { voices, hoofbeats } from '../src/acoustics.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { race } from '../src/world/carousel.js'
import { perform } from '../src/world/rig.js'
import { groundAnimals } from '../src/world/footing.js'
import { surfaceSampler } from '../src/world/sculpt.js'
import { terrainY } from '../src/world/grove.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const groundPoints = ground.attributes.position
for (let i = 0; i < groundPoints.count; i++)
  groundPoints.setY(i, height(groundPoints.getX(i), groundPoints.getZ(i)))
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
const row = w.mounts.slice(7, 11)
const [white, , , last] = row
const [, , blue, magpie] = last.children
const rider = last.children[1].actor
const group = row.flatMap((o) => o.children.map((obj) => obj.actor))
assert.equal(group.length, 10)
assert.deepEqual(
  group
    .filter((a) => !a.additional)
    .map((a) => a.id)
    .sort((a, b) => a - b),
  [262, 263, 264, 265, 266, 267, 268, 269, 270, 271]
)
assert.equal(w.mounts[11].children[0].actor.id, 272)
const sources = voices(w).filter((s) => group.includes(s.actor))
assert.equal(sources.length, 10)
assert.equal(new Set(sources.map((s) => s.actor)).size, 10)
assert(sources.every((s) => s.event && s.cue[0] === 26.4 && s.bone))
assert.equal(new Set(sources.map((s) => s.cue[1])).size, 10)
w.scene.updateMatrixWorld()
groundAnimals(w)
// Keep the route, full posing pipeline and all contact constraints,
// but skip the unrelated riders when sampling every frame of a lap.
w.cast = w.cast.filter((a) => group.includes(a))
const camera = new T.PerspectiveCamera()
const v = new T.Vector3(),
  u = v.clone()
const crown = v.clone()
const inv = new T.Matrix4()
let off = 0,
  low = Infinity,
  raised = Infinity,
  high = 0,
  miss = 0,
  width = 0,
  perched = 0
const a = white.children[0].actor
const wings = [blue, magpie]
const hair = []
const { position: p, joints: j } = rider.o.geometry.attributes
for (let i = 0; i < p.count; i++)
  if (j.getX(i) === 3 && j.getY(i) === 2) hair.push(v.clone().fromBufferAttribute(p, i))
const outlines = row.map(({ children: [mount, rider] }) =>
  [mount, rider].map(({ actor, geometry }) => {
    const { position: p, joints: j } = geometry.attributes
    const ids = []
    for (let i = 0; i < p.count; i++)
      if (i % 17 === 0 || Math.abs(p.getZ(i)) > 0.57 || (actor.body && Math.abs(p.getX(i)) > 0.4))
        ids.push(i)
    return { actor, p, j, ids }
  })
)
// Pressure under the pelvis, measured separately from the two thighs.
// Check left and right against the arched top of the moving back.
const seats = row.map(({ children: [mount, rider] }) => {
  const g = mount.geometry
  const top = new T.BufferGeometry()
    .setIndex(g.index)
    .setAttribute('position', g.attributes.position.clone())
    .rotateX(Math.PI / 2)
  return { mount, rider, fur: surfaceSampler(top, -0.28, 0.28) }
})
function pressure({ mount, rider, fur }) {
  const { position: p, joints: j } = rider.geometry.attributes,
    { b } = rider.actor
  inv.copy(mount.actor.b[1]).invert().multiply(rider.matrix)
  const nearest = [Infinity, Infinity]
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id !== 1 && id !== 19 && id !== 22) continue
    v.fromBufferAttribute(p, i)
      .applyMatrix4(b[id])
      .lerp(u.fromBufferAttribute(p, i).applyMatrix4(b[j.getY(i)]), j.getZ(i) / 255)
      .applyMatrix4(inv)
    if (v.x < -0.23 || v.x > -0.041 || Math.abs(v.z) > 0.165 || Math.abs(v.z) < 0.041) continue
    const side = v.z > 0 ? 1 : 0
    nearest[side] = Math.min(nearest[side], v.y - fur(v.x, -v.z, -Infinity))
  }
  assert(
    nearest.every((x) => x > -0.001 && x < 0.009),
    rider.name + ' ' + nearest
  )
}

for (let k = 0; k <= 2400; k++) {
  const t = k / 25
  for (const fn of w.animate) fn(t)
  w.scene.updateMatrixWorld()
  camera.position.copy(white.position).addScalar(2)
  perform(w, t, camera.position)
  if (k % 100 === 0) seats.forEach(pressure)
  for (const foot of a.beast.feet) {
    let gap = Infinity
    for (const point of foot.sole) {
      v.copy(point)
        .applyMatrix4(a.b[foot.i + 2])
        .applyMatrix4(a.o.matrixWorld)
      gap = Math.min(gap, v.y - terrainY(ground, v.x, v.z))
    }
    low = Math.min(low, gap)
    if (a.beast.rearing(t) === 1) {
      if (foot.hind) off = Math.max(off, Math.abs(gap))
      else {
        raised = Math.min(raised, gap)
        high = Math.max(high, gap)
      }
    }
  }
  for (const obj of wings) assert(obj.matrixWorld.elements.every(Number.isFinite))
  v.copy(rider.perch).applyMatrix4(rider.b[15]).applyMatrix4(rider.o.matrix)
  miss = Math.max(miss, v.distanceTo(magpie.position))
  inv.copy(rider.o.matrix).multiply(rider.b[3]).invert()
  v.copy(blue.position).applyMatrix4(inv)
  if (!k) crown.copy(v)
  assert(v.distanceTo(crown) < 0.008)
  if (k % 12) continue
  let nearest = Infinity
  for (const point of hair) nearest = Math.min(nearest, point.distanceTo(v))
  perched = Math.max(perched, nearest)
  for (const pair of outlines) {
    for (const { actor, p, j, ids } of pair) {
      for (const i of ids) {
        v.fromBufferAttribute(p, i)
          .applyMatrix4(actor.b[j.getX(i)])
          .lerp(u.fromBufferAttribute(p, i).applyMatrix4(actor.b[j.getY(i)]), j.getZ(i) / 255)
          .applyMatrix4(actor.o.matrix)
        width = Math.max(width, Math.abs(v.z))
      }
    }
  }
}
console.log({ off, low, high, raised, width, perched, miss })
assert(low > -1e-6 && off < 1e-6)
assert(raised > 0.32 && high < 0.94)
assert(width < 0.735)
assert(perched < 0.007 && miss < 0.0001)
for (const time of [0.81, 8.36]) {
  const taps = []
  for (let f = -5; f < 5; f++)
    hoofbeats(row, camera, time + 0.02 * f, time + 0.02 * (f + 1), (...args) => taps.push(args[2]))
  assert.deepEqual(taps.sort(), [0, 0.038])
}

// Freeze the far flank in front of a visitor while the two raised
// poses and the intervening walk play out. All four wait together.
for (const fn of w.animate) fn(0)
const visitor = new T.Vector3(2.3, 1.55, 0.91)
  .applyAxisAngle(new T.Vector3(0, 1, 0), last.rotation.y)
  .add(last.position)
const clock = row.map((g) => g.children[0].actor)
for (let i = 1; i <= 120; i++) for (const fn of w.animate) fn(i * 0.1, visitor)
assert(clock.every((m) => m.rideTime === a.rideTime && m.gaitWeight < 0.01))
const halt = a.rideTime
visitor.y += 30
for (let i = 121; i <= 160; i++) for (const fn of w.animate) fn(i * 0.1, visitor)
assert(clock.every((m) => m.rideTime === a.rideTime && m.rideTime > halt + 3.9))
// An uninterrupted approach includes two stops at the painted pose.
for (const fn of w.animate) fn(0)
let prev = 0,
  stops = 0
for (let i = 1; i <= 280; i++) {
  const t = i / 25
  for (const fn of w.animate) fn(t, visitor)
  if (a.beast.rearing(t) > 0.02) {
    assert(clock.every((m) => m.rideTime === prev))
    stops++
  }
  prev = a.rideTime
}
assert(stops > 45 && prev > 7)
