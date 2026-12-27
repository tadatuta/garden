import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { wimple } from '../src/world/wagers/wimple.js'
import { debtor } from '../src/world/wagers/debtor.js'
import { inkwell } from '../src/world/wagers/ink.js'
import { charter } from '../src/world/wagers/charter.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  scene: new T.Scene(),
  cpu,
  ground,
  paints: [],
  animate: [],
  after: [],
  block() {},
  uniforms: { sink: { value: new T.Vector3() }, soulHem: { value: 0 } },
}
const pig = wimple(w).actor
const man = debtor(w).actor
const taps = []
w.cue = (name, o) => {
  assert.equal(name, 'ink')
  assert.equal(o.name, 'Чернильница')
  taps.push(o.getWorldPosition(new T.Vector3()))
}
inkwell(w)
const vellum = charter(w)
const mouth = voices(w).find((s) => s.actor === man)
const grunt = voices(w).find((s) => s.actor === pig)
assert.equal(grunt.bone, pig.b[4])
assert.equal(mouth.bone, man.b[man.face.slot])
assert.equal(grunt.cue[0], 21)
assert.equal(mouth.cue[0], 21)
assert(grunt.cue[1] < mouth.cue[1])
const ink = w.scene.getObjectByName('Чернильница')
const nib = new T.Vector3()
const vec = new T.Vector3()
const initial = new T.Vector3()
const start = new T.Vector3()
const base = vellum.position
let clearance = Infinity,
  separation = 0,
  stroke = 0,
  jaw = 0
const nibBind = new T.Vector3(-2.15, 1.56, 0.715)
const edge = vellum.geometry.attributes.position
let heightAtKnee = -Infinity
for (let i = 0; i < edge.count; i++) heightAtKnee = Math.max(heightAtKnee, edge.getY(i))
assert(heightAtKnee > 1.44 && heightAtKnee < 1.49)
for (let f = 0; f <= 840; f++) {
  const t = f / 20
  for (const a of w.cast) a.update(a, t)
  for (const action of w.animate) action(t)
  w.scene.updateMatrixWorld()
  const bottle = ink.getWorldPosition(vec)
  if (!f) initial.copy(bottle)
  if (f % 420 === 0) assert(initial.distanceTo(bottle) < 1e-6)
  stroke = Math.max(stroke, bottle.distanceTo(initial))
  nib.copy(nibBind).applyMatrix4(pig.b[2])
  clearance = Math.min(clearance, nib.y - heightAtKnee)
  const lip = locate(mouth, vec)
  if (!f) start.copy(lip)
  if (f % 420 === 0) assert(start.distanceTo(lip) < 1e-6)
  separation = Math.max(separation, start.distanceTo(lip))
  assert(lip.distanceTo(base) < 4)
  jaw = Math.max(jaw, Math.abs(pig.b[5].elements[1] - pig.b[4].elements[1]))
}
assert.equal(taps.length, 4)
assert(taps[0].distanceTo(taps[2]) < 1e-6)
assert(taps[0].distanceTo(taps[1]) > 0.02)
console.log({ clearance, stroke, separation, jaw })
assert(stroke > 0.08 && jaw > 0.025 && separation > 0.04)
assert(clearance > 0.012)

// Deform the real two-weight meshes and hash overlapping triangle bounds.

w.scene.updateMatrixWorld()
function surface(actor) {
  const g = actor.o.geometry,
    { position: p, joints: j } = g.attributes
  const source = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i))
  const v = source.map((x) => x.clone()),
    q = new T.Vector3(),
    skin = () => {
      for (let i = 0; i < p.count; i++)
        v[i]
          .copy(source[i])
          .applyMatrix4(actor.b[j.getX(i)])
          .lerp(q.copy(source[i]).applyMatrix4(actor.b[j.getY(i)]), j.getZ(i) / 255)
          .applyMatrix4(actor.o.matrixWorld)
    }
  const tris = []
  const ids = g.index.array
  for (let k = 0; k < ids.length; k += 3) {
    const [a, b, c] = [ids[k], ids[k + 1], ids[k + 2]]
    // Include triangles touching the upper-body contact zone, even if the
    // first vertex lies outside it. Leave the lower legs to the footing test.
    if ([a, b, c].every((i) => source[i].y < 1.24) || [a, b, c].every((i) => source[i].x > -0.69))
      continue
    tris.push({ tri: new T.Triangle(v[a], v[b], v[c]), id: j.getX(a) + '-' + j.getY(a) })
  }
  return { skin, tris }
}
const bucket = (x) => Math.floor(x / 0.047)
function forCells(tri, fn) {
  const { a, b, c } = tri
  for (let x = bucket(Math.min(a.x, b.x, c.x)); x <= bucket(Math.max(a.x, b.x, c.x)); x++)
    for (let y = bucket(Math.min(a.y, b.y, c.y)); y <= bucket(Math.max(a.y, b.y, c.y)); y++)
      for (let z = bucket(Math.min(a.z, b.z, c.z)); z <= bucket(Math.max(a.z, b.z, c.z)); z++)
        fn(x + 100 * y + 10000 * z)
}
// Test all six finite edges. A nearest-vertex probe alone can give a
// small positive distance even when the two surfaces cross.
const d = new T.Vector3(),
  v = new T.Vector3(),
  ray = new T.Ray()
function cross(u, t) {
  for (const [a, b] of [
    [u.a, u.b],
    [u.b, u.c],
    [u.c, u.a],
  ]) {
    d.subVectors(b, a)
    if (!d.lengthSq()) continue
    ray.set(a, d)
    if (ray.intersectTriangle(t.a, t.b, t.c, false, v) && v.distanceToSquared(a) <= d.lengthSq())
      return true
  }
}
const human = surface(man),
  sow = surface(pig)
for (const t of Array.from({ length: 211 }, (_, i) => i * 0.1)) {
  for (const a of w.cast) a.update(a, t)
  sow.skin()
  human.skin()
  const grid = new Map()
  for (const item of human.tris)
    forCells(item.tri, (k) => {
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(item)
    })
  for (const item of sow.tris) {
    forCells(item.tri, (k) => {
      const arr = grid.get(k)
      if (arr)
        for (const other of arr)
          if (cross(item.tri, other.tri) || cross(other.tri, item.tri)) {
            assert.fail(`Debtor joints ${other.id} crossed pig joints ${item.id} at ${t}s`)
          }
    })
  }
}
console.log('211 upper-body contact poses clear')
