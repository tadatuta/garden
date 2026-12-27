import assert from 'node:assert/strict'
import * as T from 'three'
import { locate, voices } from '../src/acoustics.js'
import { perform } from '../src/world/rig.js'
import { partition } from './mesh-contact.mjs'
import { tableCast } from './table-cast.mjs'
const { cpu, w, root, frame, skin } = tableCast()
const eye = root.localToWorld(new T.Vector3(0.3, 0.15, 6.9))
const at = new T.Vector3()
const group = w.cast.filter((a) => [175, 187, 188].includes(a.id))
assert.deepEqual(
  group.map((a) => a.id),
  [175, 187, 188]
)
const knife = w.scene.getObjectByName('Меч у повязки')
assert.equal(knife.parent, group[2].o)
const marks = []
w.cue = (key, object, emitter) => {
  if (key !== 'quillon') return
  assert.equal(object, knife)
  locate(emitter, at).applyMatrix4(knife.matrixWorld.clone().invert())
  assert(at.distanceTo(new T.Vector3(0.468, 0.092, 0)) < 1e-6)
  marks.push(now)
}
const breath = voices(w).filter((s) => group.includes(s.actor))
assert.equal(breath.length, 3)
for (const s of breath) assert.equal(s.bone, s.actor.b[s.actor.body.face.slot])
let now
function pose(t) {
  now = t
  for (const f of w.animate) f(t, eye)
  perform(w, t, eye)
  w.throwDie(t)
  w.scene.updateMatrixWorld()
}
pose(0)
const people = group.map((a) => [a.o, ...a.o.children].map((o) => skin(o)))
const scenery = [
  w.scene.getObjectByName('Опрокинутый стол'),
  ...root.children,
  ...w.cast.filter((a) => [174, 182, 185].includes(a.id)).flatMap((a) => [a.o, ...a.o.children]),
]
  .filter((o) => o.isMesh)
  .map((o) => skin(o))
const [body, linen, sword] = people[2]
const board = skin(root.getObjectByName('Зарубки под пальцами'))
function region(person, src, select) {
  const g = group[person].o.geometry
  const j = g.attributes.joints
  const tris = src.tris.filter((tr, i) => select(j.getX(g.index.getX(3 * i))))
  assert(tris.length > 0)
  const part = { tris, skin() {} }
  part.test = partition(part)
  return part
}
const face = (n) => n >= 3 && n <= 12
const forearm = (n) => [14, 15, 17, 18].includes(n)
const torso = (n) => n <= 2
const layers = people.map(([s], i) => [face, forearm, torso].map((f) => region(i, s, f)))
const q = new T.Vector3()
function near(node, p, best) {
  if (node.bounds.distanceToPoint(p) >= best) return best
  if (!node.items) return near(node.lo, p, near(node.hi, p, best))
  for (const { tri } of node.items) best = Math.min(best, tri.closestPointToPoint(p, q).distanceTo(p))
  return best
}
let tests = 0
function clear(a, b, t) {
  tests++
  const hit = a.test(b)
  if (hit) assert.fail(t + ' ' + hit.a + ' / ' + hit.b + ' at ' + hit.point.applyMatrix4(frame).toArray())
}
const poses = [
  0, 0.9, 1.3, 2.16, 3.7, 4.5, 5.7, 6.04, 7.9, 8.2, 8.56, 8.77, 9.05, 9.34, 9.63, 10.2, 11.4, 12.7, 13.44,
  14.2, 15, 15.24, 15.38, 15.52, 15.68, 15.89, 16.4, 16.92, 17.7, 18.9, 19.5, 20.72, 21,
]
const gaps = [0, 0, 0]
for (const t of poses) {
  pose(t)
  for (const s of [...people.flat(), ...scenery, ...layers.flat()]) s.skin()
  for (const [i, parts] of people.entries()) {
    const [head, arms, chest] = layers[i]
    clear(arms, head, t)
    clear(arms, chest, t)
    let low = Infinity
    for (const p of parts[0].points) low = Math.min(low, at.copy(p).applyMatrix4(frame).y)
    assert(Math.abs(low + [1.51, 1.97, 2.263][i]) < 0.005, 'foot ' + i + ' at ' + t)
    for (const a of parts) for (const b of [...scenery, ...people.slice(0, i).flat()]) clear(a, b, t)
  }
  clear(sword, body, t)
  clear(sword, linen, t)
  clear(layers[2][1], linen, t)
  let grip = 1,
    cheek = 1,
    steel = 1
  const j = group[2].o.geometry.attributes.joints
  for (const [i, p] of body.points.entries()) {
    if (j.getX(i) === 18) grip = near(board.tree, p, grip)
    if (j.getX(i) === 15) cheek = near(linen.tree, p, cheek)
  }
  for (const p of sword.points) steel = near(board.tree, p, steel)
  for (const [i, d] of [grip, cheek, steel].entries()) {
    assert(d < 0.005, 'support ' + i + ' at ' + t + ' gap ' + d)
    gaps[i] = Math.max(gaps[i], d)
  }
}
for (let i = 1; i <= 630; i++) pose(21 + i / 30)
for (const t of [42, 42, 0, 0, 63]) pose(t)
assert.deepEqual(marks, [15.68, 21 + Math.ceil(15.656 * 30) / 30])
console.log({ cpu, poses: poses.length, tests, gaps, marks })
