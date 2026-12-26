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
  cast: Array(190),
  block() {},
}
// The crowd audit does not see the actual width of a horse. Check both
// riding lanes against the lateral envelope of each animal's own coat.
race(w, 0, 24)
race(w, 1, 31)
w.cast = w.cast.slice(190)
w.scene.updateMatrixWorld()
groundAnimals(w)
const eye = new T.Vector3(),
  v = eye.clone(),
  q = eye.clone()
const barrel = new T.Matrix4(),
  neck = new T.Matrix4()
const envelopes = new Map()
const riders = w.cast
  .filter((a) => a.seat)
  .map((a) => {
    const g = a.mount.o.geometry
    if (!envelopes.has(g)) {
      // A windblown mane has two different silhouettes. Project the
      // right and left sides separately instead of assuming symmetry.
      const opposite = new T.BufferGeometry()
        .setIndex(g.index)
        .setAttribute('position', g.attributes.position.clone())
        .scale(1, 1, -1)
      envelopes.set(g, [surfaceSampler(g, 0.42, 2.71), surfaceSampler(opposite, 0.42, 2.71)])
      opposite.dispose()
    }
    const { position: p, joints: j } = a.o.geometry.attributes
    const points = []
    for (let i = 0; i < p.count; i++) {
      const id = j.getX(i)
      if (id < 13 || id > 24) continue
      points.push({
        rest: new T.Vector3().fromBufferAttribute(p, i),
        start: a.b[id],
        end: a.b[j.getY(i)],
        weight: j.getZ(i) / 255,
        id,
      })
    }
    return { a, side: envelopes.get(g), points }
  })
assert.equal(w.mounts.length, 55)
assert.equal(riders.length, 63)
for (const g of w.mounts.slice(31, 35)) assert.equal(g.children.filter((o) => o.actor?.seat).length, 1)
assert(riders.every(({ a }) => a.body.feminine === false))
let tests = 0
const overlaps = new Map()
for (let f = 0; f < 48; f++) {
  const t = f * 0.673
  for (const update of w.animate) update(t)
  w.scene.updateMatrixWorld()
  perform(w, t, eye)
  for (const { a, side, points } of riders) {
    assert(a.seat.y < a.mount.beast.h + 0.8 && a.seat.y > a.mount.beast.h, 'Bad seat ' + a.id)
    barrel.copy(a.mount.b[1]).invert().multiply(a.o.matrix)
    neck.copy(a.mount.b[2]).invert().multiply(a.o.matrix)
    for (const { rest, start, end, weight, id } of points) {
      v.copy(rest).applyMatrix4(start).lerp(q.copy(rest).applyMatrix4(end), weight)
      q.copy(v).applyMatrix4(barrel)
      // Between withers and head the neck has its own twist.
      if (q.x > 0.531 && id < 19) q.copy(v).applyMatrix4(neck)
      if (Math.abs(q.z) > 0.57 || q.y > 2.71) continue
      const depth = side[q.z < 0 ? 1 : 0](q.x, q.y, -Infinity) - Math.abs(q.z)
      tests++
      if (depth > 0.005 && depth > (overlaps.get(a.id)?.depth ?? 0)) {
        overlaps.set(a.id, { joint: id, t, depth, at: q.toArray(), name: a.o.name })
      }
    }
  }
}
console.log(w.mounts.length, 'mounts', riders.length, 'riders', tests, 'points', overlaps)
assert.equal(overlaps.size, 0)
