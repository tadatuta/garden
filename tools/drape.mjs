import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { prince } from '../src/world/prince.js'
import { period, catches, plunges } from '../src/world/cycle.js'
import { partition, surface } from './mesh-contact.mjs'

// Split the rendered chair at the fabric atlas boundary. Keep the actual
// skin weights, including the roll over the knee and the mirror's motion.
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
const { chair, chairBones, mirrorMount } = w.judgement
function mesh(o, bones) {
  const s = surface(o, bones)
  s.skin()
  s.hit = partition(s)
  return s
}
const { art, position } = chair.geometry.attributes
function section(include) {
  const g = new T.BufferGeometry()
  const ids = [],
    used = new Map()
  const src = chair.geometry.index.array
  for (let i = 0; i < src.length; i += 3) {
    const a = src[i]
    if (!include(art.getX(a), position.getX(a))) continue
    for (let j = 0; j < 3; j++) {
      const id = src[i + j]
      if (!used.has(id)) used.set(id, used.size)
      ids.push(used.get(id))
    }
  }
  for (const name of ['position', 'joints']) {
    const from = chair.geometry.attributes[name]
    const to = new T.BufferAttribute(new Float32Array(used.size * 3), 3)
    for (const [a, b] of used) to.copyAt(b, from, a)
    g.setAttribute(name, to)
  }
  g.setIndex(ids)
  const part = new T.Mesh(g)
  part.matrixWorld.copy(chair.matrixWorld)
  assert(ids.length > 0)
  return mesh(part, chairBones)
}
const cloth = section((u) => u > 0.64)
const rest = section((u, x) => u <= 0.64 && x < -1.414)
const socket = mesh(mirrorMount)
const feet = mesh(mirrorMount.parent)
const arch = cloth.points.filter(
  (p) => p.distanceTo(chair.position.clone().add(new T.Vector3(-4.43, 1.872, 1.16))) < 0.105
)
assert(arch.length)
const floor = cloth.points.filter((p) => p.x < chair.position.x - 5.8)
assert(floor.length)
let clearance = 0
const q = new T.Vector3()
function frame(t) {
  for (const f of w.animate) f(t)
  w.scene.updateMatrixWorld()
  for (const s of [cloth, rest, socket]) s.skin()
  for (const [name, s] of [
    ['legs and chair', rest],
    ['socket', socket],
    ['hocks', feet],
  ]) {
    const hit = cloth.hit(s)
    assert(!hit, name + ' at ' + t + 's ' + hit?.point.sub(chair.position).toArray())
  }
  let gap = 1
  for (const p of arch)
    for (const { tri } of socket.tris) gap = Math.min(gap, tri.closestPointToPoint(p, q).distanceTo(p))
  clearance = Math.max(clearance, gap)
  assert(gap < 0.007, 'Cloth detached at ' + t + 's, gap ' + gap)
  for (const p of floor) assert(p.y > terrainY(ground, p.x, p.z) - 0.001)
}
for (let i = 0; i <= period * 2; i++) frame(i / 2)
for (const t of [catches[0], plunges[0].t, plunges[4].t, catches[1]]) {
  frame(t + 0.49)
  const sign = catches.includes(t) ? -1 : 1
  assert(sign * chairBones[9].elements[12] > 0.04)
  assert(Math.abs(chairBones[10].elements[12]) < 0.001)
  frame(t + 0.81)
  assert(sign * chairBones[10].elements[12] > 0.03)
}
console.log({ cpu, clearance, hem: floor.length })
