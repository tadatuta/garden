import assert from 'node:assert/strict'
import * as T from 'three'
import { locate, voices } from '../src/acoustics.js'
import { perform } from '../src/world/rig.js'
import { partition } from './mesh-contact.mjs'
import { tableCast } from './table-cast.mjs'
const { cpu, w, root, frame, skin } = tableCast()
const eye = root.localToWorld(new T.Vector3(0.3, 0.15, 6.9))
const at = new T.Vector3()
const group = w.cast.filter((a) => [172, 178, 181].includes(a.id))
assert.deepEqual(
  group.map((a) => a.id),
  [172, 178, 181]
)
const breath = voices(w).filter((s) => group.includes(s.actor))
assert.equal(breath.length, 3)
assert.deepEqual(
  breath.map((s) => s.cue),
  [
    [21, 17.8],
    [21, 7.8],
    [21, 7.14],
  ]
)
assert.equal(new Set(breath.map((s) => s.pitch)).size, 3)
for (const s of breath) assert.equal(s.bone, s.actor.b[s.actor.body.face.slot])
assert.equal(group[2].focusTarget, group[1])
assert.equal(group[1].focusTarget, group[0])
assert.equal(group[0].focusTarget.id, 188)

function pose(t) {
  for (const f of w.animate) f(t, eye)
  perform(w, t, eye)
  w.throwDie(t)
  w.scene.updateMatrixWorld()
}
pose(0)
const people = group.map((a) => [a.o, ...a.o.children].map((o) => skin(o)))
const byMesh = new Map()
const scenery = [
  w.scene.getObjectByName('Опрокинутый стол'),
  ...root.children,
  ...w.cast
    .filter((a) => [174, 175, 182, 185, 187, 188].includes(a.id))
    .flatMap((a) => [a.o, ...a.o.children]),
]
  .filter((o) => o.isMesh)
  .map((o) => {
    const s = skin(o)
    byMesh.set(o, s)
    return s
  })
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

const neighbour = w.cast.find((a) => a.id === 188)
const section = skin(neighbour.o)
const body = people[0][0]
const finger = group[0].o.geometry.attributes.joints
const elbow = neighbour.body.arms[0]
const hand = group[0].body.arms[1]
// Monitor the triangle edges behind each shoulder. A vertex assigned
// to the pelvis here can pull a short edge out by more than 20 cm.
const edges = []
for (const a of w.cast.filter((a) => [172, 175, 178, 181, 188].includes(a.id))) {
  const g = a.o.geometry,
    points = g.attributes.position
  const v = new T.Vector3(),
    u = new T.Vector3()
  const mesh = group.includes(a) ? people[group.indexOf(a)][0] : byMesh.get(a.o)
  assert(mesh)
  const index = g.index.array
  for (let k = 0; k < index.length; k += 3)
    for (let n = 0; n < 3; n++) {
      const i = index[k + n],
        j = index[k + ((n + 1) % 3)]
      if (i > j) continue
      v.fromBufferAttribute(points, i)
      if (Math.abs(v.x) < 0.09 || v.y < 1.19 || v.y > 1.51) continue
      u.fromBufferAttribute(points, j)
      edges.push([mesh.points[i], mesh.points[j], v.distanceTo(u) * a.o.scale.y])
    }
}
let stretch = 0
let closest = 1
const poses = [
  0, 0.39, 1.11, 2.3, 3.61, 5, 6.04, 6.32, 6.6, 6.94, 7.14, 7.42, 7.8, 8.02, 8.4, 9.3, 10.2, 11.3, 12.7,
  13.3, 14, 15.37, 15.9, 16.13, 16.54, 16.97, 17.1, 17.25, 17.42, 17.65, 17.8, 17.95, 18.12, 18.32, 18.67,
  19.1, 20.3, 21,
]
for (const t of poses) {
  pose(t)
  for (const s of [...people.flat(), ...scenery, ...layers.flat(), section]) s.skin()
  for (const [i, parts] of people.entries()) {
    const [head, arms, chest] = layers[i]
    clear(arms, head, t)
    clear(arms, chest, t)
    let low = Infinity
    for (const p of parts[0].points) low = Math.min(low, at.copy(p).applyMatrix4(frame).y)
    assert(Math.abs(low + [2.07, 1.306, 0.73][i]) < 0.005, 'foot ' + i + ' at ' + t)
    for (const a of parts) for (const b of [...scenery, ...people.slice(0, i).flat()]) clear(a, b, t)
  }
  for (const s of breath) {
    const { frame: local, h } = s.actor.body.face
    const expected = at
      .set(0, -0.49, 0.73)
      .multiplyScalar(h)
      .applyMatrix4(local)
      .applyMatrix4(s.bone)
      .applyMatrix4(s.actor.o.matrixWorld)
    assert(locate(s, q).distanceTo(expected) < 1e-5)
  }
  for (const [v, u, length] of edges) stretch = Math.max(stretch, v.distanceTo(u) - length)
  let reach = 1
  for (const [i, p] of body.points.entries())
    if (finger.getX(i) === hand.id + 2) reach = near(section.tree, p, reach)
  if (t === 17.8) assert(reach < 0.012, 'the gesture falls short of the elbow')
  closest = Math.min(closest, reach)
}
// At normal playback speed the target moves during a visitor glance.
// Check two full loops, including the fast withdrawal of the fingers.
const wrist = new T.Vector3(),
  bone = new T.Vector3(),
  joint = new T.Vector3()
const last = new T.Vector3()
const upper = new T.Line3()
const outward = new T.Vector3()
let step = 0
for (let i = 0; i <= 2520; i++) {
  const t = 21 + i / 60
  if (i === 900) eye.copy(root.localToWorld(new T.Vector3(-1.22, -0.2, 5.33)))
  pose(t)
  const self = group[0]
  // The shoulder socket sits inside the upper chest proxy. The arm
  // must leave it at the shoulder, even as the fingers draw back.
  upper.start.fromArray(hand.shoulder).applyMatrix4(self.b[hand.id])
  upper.end.fromArray(hand.elbow).applyMatrix4(self.b[hand.id])
  outward.subVectors(upper.start, self.shell[3].local)
  assert(outward.dot(upper.delta(bone)) > 0, 'elbow turns into chest at ' + t)
  wrist.fromArray(hand.wrist).applyMatrix4(self.b[hand.id + 2])
  bone.fromArray(hand.wrist).applyMatrix4(self.b[hand.id + 1])
  assert(wrist.distanceTo(bone) < 0.0001, 'wrist detached at ' + t)
  wrist.applyMatrix4(self.o.matrixWorld)
  joint.fromArray(elbow.elbow).applyMatrix4(neighbour.b[elbow.id]).applyMatrix4(neighbour.o.matrixWorld)
  assert(wrist.distanceTo(joint) > 0.229, 'too close to elbow at ' + t)
  if (i) step = Math.max(step, last.distanceTo(wrist))
  last.copy(wrist)
}
assert(step < 0.02, 'step at the wrist ' + step)
assert(stretch < 0.065, 'shoulder fold ' + stretch)
console.log({ cpu, poses: poses.length, tests, closest, step, stretch })
