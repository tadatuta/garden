import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { prince } from '../src/world/prince.js'
import { period } from '../src/world/cycle.js'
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
    if (!include(joints.getX(a), position.getX(a), position.getY(a))) continue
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
const bail = section(head, (id, x, y) => id === 17 && y < 0.686)
const face = section(head, (id, x, y) => id !== 17 && (y < 0.753 || id >= 16))
const body = section(chair, (id, x, y) => y > 8.43 && x < 0.55)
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
for (let i = 0; i <= period * 30; i++) {
  const t = i / 30
  for (const f of w.animate) f(t)
  actor.update(actor, t)
  w.scene.updateMatrixWorld()
  for (const s of [bail, face, body]) s.skin()
  assert(pin.clone().applyMatrix4(actor.b[17]).distanceTo(pin) < 1e-7)
  for (const s of [face, body]) {
    const hit = bail.hit(s)
    assert(!hit, 'Bail collision at ' + t + 's ' + JSON.stringify(hit))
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
console.log({ cpu, taps })
assert.equal(taps.length, 2)
