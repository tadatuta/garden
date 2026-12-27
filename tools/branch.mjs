import { voices } from '../src/acoustics.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height } from '../src/world/map.js'
import { race } from '../src/world/carousel.js'
import { perform } from '../src/world/rig.js'
import { groundAnimals } from '../src/world/footing.js'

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
const row = w.mounts.find((group) => group.children[0].actor.beast.kind === 'bear')
const [bear, rider, tree] = row.children
const a = rider.actor
const birds = tree.children
assert.equal(birds.length, 5)
const ensemble = [bear, rider, ...birds].map((o) => o.actor)
assert(ensemble.every(Boolean))
const calls = voices(w).filter((s) => ensemble.includes(s.actor))
assert.equal(calls.length, 7)
assert(calls.every((s) => s.bone && s.event && s.cue[0] === 24.8))
assert.equal(new Set(calls.map((s) => s.cue[1])).size, 7)
assert.equal(w.mounts[12].children[0].actor.id, 275)
w.scene.updateMatrixWorld()
groundAnimals(w)
w.cast = ensemble
const p = new T.Vector3(),
  q = p.clone()
const eye = row.position.clone().addScalar(1)
const perches = birds.map((o) => o.position.clone())
const turned = new Set()
const start = row.position.clone()
const orb = new T.Vector3(-49 / 274, 276 / 274, 0.034),
  radius = 64.4 / 274
let worst = 0,
  travel = 0,
  low = Infinity
for (let frame = 0; frame <= 496; frame++) {
  const t = frame / 10
  for (const update of w.animate) update(t)
  w.scene.updateMatrixWorld()
  perform(w, t, eye)
  travel = Math.max(travel, start.distanceTo(row.position))
  p.copy(a.perch).applyMatrix4(a.b[18]).applyMatrix4(rider.matrix)
  worst = Math.max(worst, p.distanceTo(tree.position))
  for (const { id, wrist } of a.body.arms) {
    p.fromArray(wrist).applyMatrix4(a.b[id + 1])
    q.fromArray(wrist).applyMatrix4(a.b[id + 2])
    assert(p.distanceTo(q) < 0.00001, 'wrist ' + t)
  }
  for (const [i, o] of birds.entries()) {
    const { b } = o.actor
    assert(o.position.equals(perches[i]))
    if (Math.abs(b[2].elements[1]) > 0.07) turned.add(i)
    if (i !== 2 && i !== 3) continue
    assert(Math.abs(o.position.distanceTo(orb) - radius) < 0.00001)
    // Keep the folded wings and breast clear of the orb through both calls.
    const { position, joints: j } = o.geometry.attributes
    for (let k = 0; k < position.count; k++) {
      if (j.getX(k) === 0) continue
      p.fromBufferAttribute(position, k)
      q.copy(p).applyMatrix4(b[j.getY(k)])
      p.applyMatrix4(b[j.getX(k)])
        .lerp(q, j.getZ(k) / 255)
        .applyMatrix4(o.matrix)
      low = Math.min(low, p.distanceTo(orb) - radius)
    }
  }
}
console.log({ travel, worst, low, turned: turned.size, calls: calls.length })
assert(travel > 12)
assert(worst < 0.00001)
assert.equal(turned.size, 5)
assert(low >= 0)
