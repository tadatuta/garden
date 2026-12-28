import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import horn from '../src/world/scenes/throne.js'
import { prince } from '../src/world/prince.js'
import { contactPad } from '../src/world/abyss/crook.js'
import { period, catches } from '../src/world/cycle.js'
import { partition, surface } from './mesh-contact.mjs'

// Split by palette, leaving the two pivot hubs out of the collision
// set. Include the captive, the moving jaw and the arm carrying the load.
const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  paints: [],
  animate: [],
  after: [],
  block() {},
  uniforms: { sink: { value: new T.Vector3() }, soulHem: { value: 0 }, arrival: { value: 1 } },
}
prince(w, 1718, 835)
horn(w)
for (const f of w.after) f()
w.scene.updateMatrixWorld()
const { chair, chairBones, head } = w.judgement
function mesh(o, bones) {
  const s = surface(o, bones)
  s.skin()
  s.hit = partition(s)
  return s
}
const actor = w.cast.find((a) => a.o === head)
function section(o, include) {
  const { joints, position } = o.geometry.attributes
  const g = new T.BufferGeometry()
  const ids = [],
    used = new Map()
  const src = o.geometry.index.array
  for (let i = 0; i < src.length; i += 3) {
    const a = src[i]
    if (!include(joints.getX(a), position.getX(a), position.getY(a), joints.getY(a))) continue
    for (let j = 0; j < 3; j++) {
      const id = src[i + j]
      if (!used.has(id)) used.set(id, used.size)
      ids.push(used.get(id))
    }
  }
  for (const name of ['position', 'joints']) {
    const from = o.geometry.attributes[name]
    const to = new T.BufferAttribute(new Float32Array(used.size * 3), 3)
    for (const [a, b] of used) to.copyAt(b, from, a)
    g.setAttribute(name, to)
  }
  g.setIndex(ids)
  const part = new T.Mesh(g)
  part.matrixWorld = o.matrixWorld
  assert(ids.length > 0)
  return mesh(part, o === head ? actor.b : chairBones)
}
// A collision at the lip can last less than a 30 Hz frame. Test the
// head, neck and both arms against the exposed roof of the beak, the
// entire lower mandible and the tongue on both approaches.
const shelter = section(head, (id) => id === 18)
const gape = section(head, (id, x, y, other) => id === 19 || (id === 0 && other === 0 && x < -0.891))
for (const [start, end] of [
  [11.15, 12.48],
  [23.1, 26.1],
]) {
  for (let i = 0; i <= Math.ceil((end - start) * 60); i++) {
    const t = start + i / 60
    for (const f of w.animate) f(t)
    actor.update(actor, t)
    w.scene.updateMatrixWorld()
    shelter.skin()
    gape.skin()
    const hit = gape.hit(shelter)
    assert(!hit, 'Beak collision at ' + t + 's ' + JSON.stringify(hit))
  }
}
const bail = section(head, (id, x, y) => id === 17 && y < 0.686)
const face = section(head, (id, x, y) => id !== 17 && (y < 0.753 || id >= 16))
// The hand is in the captive's local frame, so never select it by
// bind height. The elbow and upper arm are in the chair frame.
const body = section(chair, (id, x, y) => id < 16 && y > 8.43 && x < 0.55)
const carrying = section(chair, (id) => id === 16 || id === 17)
const lap = section(chair, (id, x, y) => id < 12 && y > 7.93 && x < 0)
const pad = new T.Vector3()
const closest = new T.Vector3()
const grab = new Set()
const brass = mesh(w.judgement.horn)
const bell = surface(
  w.judgement.horn,
  undefined,
  (a, b, c) =>
    // Only the little ring and the knot intentionally touch the palm.
    Math.min(a.x, b.x, c.x) < 1.104 || Math.max(a.y, b.y, c.y) < -0.37
)
bell.hit = partition(bell)
const captive = section(head, (id) => id === 16 || id === 18 || (id >= 22 && id <= 30))

// Measure the two fans in head space. A nod alone should not count
// towards the downward movement of the unsupported vane ends.
const tips = [[], []]
const { position, joints } = head.geometry.attributes
for (let i = 0; i < position.count; i++) {
  if (joints.getX(i) !== 0 || joints.getY(i) !== 31 || joints.getZ(i) <= 102) continue
  const v = new T.Vector3().fromBufferAttribute(position, i)
  if (v.x < -0.95 && v.y > 0.18) tips[Number(v.z > 0)].push({ v, w: joints.getZ(i) / 255 })
}
assert(tips.every((side) => side.length > 80))
const end = new T.Vector3()
const taps = []
const pin = new T.Vector3(0.227 + 0.123 * Math.sin(0.681), 0.727 + 0.123 * Math.cos(0.681), 0.803)
w.pitSound = (_x, _z, kind) => {
  if (kind === 'iron') taps.push(w.judgement.pose.t)
}
const samples = Array.from({ length: period * 30 + 1 }, (_, i) => i / 30)
samples.push(...catches)
for (const t of samples.sort((a, b) => a - b)) {
  for (const f of w.animate) f(t)
  actor.update(actor, t)
  w.scene.updateMatrixWorld()
  for (const s of [bail, face, body, carrying, lap, brass, bell, captive]) s.skin()
  for (const [left, right] of [
    [brass, captive],
    [brass, lap],
    [bell, carrying],
  ]) {
    const hit = left.hit(right)
    assert(!hit, 'Horn collision at ' + t + 's ' + JSON.stringify(hit))
  }
  assert(pin.clone().applyMatrix4(actor.b[17]).distanceTo(pin) < 1e-7)
  for (const s of [face, body, carrying]) {
    const hit = bail.hit(s)
    assert(!hit, 'Bail collision at ' + t + 's ' + JSON.stringify(hit))
  }
  for (const s of [face, lap]) {
    const hit = carrying.hit(s)
    assert(!hit, 'Feeding arm collision at ' + t + 's ' + JSON.stringify(hit))
  }
  if (t === 0 || catches.includes(t)) {
    pad.fromArray(contactPad).applyMatrix4(chairBones[16]).applyMatrix4(chair.matrixWorld)
    let gap = Infinity
    for (const { tri } of face.tris)
      gap = Math.min(gap, tri.closestPointToPoint(pad, closest).distanceTo(pad))
    assert(gap < 0.007, 'Captive missed the palm at ' + t + 's, gap ' + gap)
    grab.add(t)
  }
  if (taps.at(-1) === w.judgement.pose.t) {
    assert(actor.b[17].elements[1] > 0.056)
    for (const side of tips) {
      let fall = 0
      for (const { v, w } of side) {
        end.copy(v).applyMatrix4(actor.b[31])
        fall = Math.max(fall, (v.y - end.y) * w)
      }
      assert(fall > 0.05 && fall < 0.16, 'Cheek fan travel at ' + t + 's ' + fall)
    }
  }
  if (t < 4 || t > 28) {
    assert(actor.b[17].equals(actor.b[0]))
    assert(actor.b[31].equals(actor.b[0]))
  }
}
assert.equal(grab.size, 3)
console.log({ cpu, taps, grab })
assert.equal(taps.length, 2)
