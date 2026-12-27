import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { locate, bearing } from '../src/acoustics.js'
import { diceTable } from '../src/world/hell.js'
import { edge } from '../src/world/wagers/edge.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { surface, partition } from './mesh-contact.mjs'

const cpu = !process.argv.includes('--full')
detail(cpu)
const floor = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = floor.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  scene: new T.Scene(),
  ground: floor,
  flesh: { defines: { ARTICULATED: 1 }, uniforms: { bones: {} } },
  animate: [],
  paints: [],
  blocks: [],
  block(...p) {
    this.blocks.push(p)
  },
}
const table = diceTable(w)
const { root, point, left, right } = edge(w, table)
const frame = (t) => {
  for (const fn of w.animate) fn(t)
  w.scene.updateMatrixWorld()
}
frame(0)
const inverse = root.matrixWorld.clone().invert()
const q = new T.Vector3(),
  near = new T.Vector3()
const camera = new T.PerspectiveCamera()
camera.position.copy(root.localToWorld(new T.Vector3(-0.4, 2.2, 1.9)))
camera.lookAt(root.localToWorld(new T.Vector3(-0.4, 2.2, 0)))
const marks = []
w.cue = (key, object, emitter) => {
  assert.equal(object, emitter.object)
  const p = locate(emitter, q)
  const dir = bearing(camera, p, 9).side
  p.applyMatrix4(inverse)
  assert(p.y > 1.5 && p.y < 3 && p.z < 0.75 && p.z > -0.75, key)
  assert(Math.sign(dir) === Math.sign(p.x + 0.4))
  marks.push(key)
}
const snapshots = new Map()
root.traverse((o) => snapshots.set(o, o.matrixWorld.clone()))
for (let k = 1; k <= 1260; k++) {
  frame(k / 30)
  if (k % 630 === 0)
    for (const [o, original] of snapshots)
      assert(
        o.matrixWorld.elements.every((v, j) => Math.abs(v - original.elements[j]) < 1e-6),
        o.name
      )
}
const one = ['snuffle', 'prick', 'bristle', 'rasp', 'snuffle', 'prick', 'bristle', 'rasp']
for (const t of [42, 42, 0, 0, 63, 0]) frame(t)
assert.deepEqual(marks, [...one, ...one])
w.cue = null
const groups = [[], [], [], [], []]
function visit(o, i = 0) {
  if (o === root) i = 1
  if (o === point) i = 2
  if (o === left) i = 3
  if (o === right) i = 4
  if (o.isMesh) {
    let bones
    if (o.geometry.attributes.joints) {
      o.onBeforeRender(null, null, null, null, w.flesh)
      bones = w.flesh.uniforms.bones.value
      assert(bones)
    }
    const s = surface(o, bones)
    s.skin()
    s.test = partition(s)
    s.name = o.name
    groups[i].push(s)
  }
  for (const child of o.children) visit(child, i)
}
visit(table)
for (const v of groups[1][0].points) {
  const d = v.y - terrainY(floor, v.x, v.z)
  assert(d > -0.09)
  if (d < 0.1) assert(w.blocks.some(([x, z, r]) => Math.hypot(v.x - x, v.z - z) < r))
}
function gap(node, p, best) {
  if (node.bounds.distanceToPoint(p) > best) return best
  if (!node.items) return gap(node.lo, p, gap(node.hi, p, best))
  for (const { tri } of node.items) best = Math.min(best, tri.closestPointToPoint(p, near).distanceTo(p))
  return best
}
const samples = [
  0, 0.94, 1.07, 1.3, 1.8, 2.18, 2.6, 3.16, 3.8, 4.5, 5.8, 6.041, 6.24, 6.51, 7.4, 8.8, 9.51, 10.42, 11,
  12.691, 12.92, 13.2, 14.7, 15.891, 16.05, 16.34, 17.6, 17.84, 18.4, 19.8,
]
const envelope = new T.Box3(new T.Vector3(-1.55, -0.01, -0.64), new T.Vector3(1.26, 3.08, 0.65))
for (const v of groups[2][0].points) assert(envelope.containsPoint(q.copy(v).applyMatrix4(inverse)))
const feet = [0, 0],
  reach = [0, 0]
for (const t of samples) {
  frame(t)
  const touch = [0.1, 0.1]
  for (const i of [3, 4]) {
    let bottom = Infinity
    for (const b of groups[i]) {
      b.skin()
      for (const p of b.points) {
        q.copy(p).applyMatrix4(inverse)
        assert(envelope.containsPoint(q), b.name)
        bottom = Math.min(bottom, q.y)
        if (q.y < 0.05) assert(q.x > -1.426 && q.x < 0.786 && Math.abs(q.z) < 0.526, b.name)
        if (i === 4 && q.y > 2.066 && q.x > 0.51) {
          const hand = Number(q.y > 2.39)
          touch[hand] = gap(groups[2][0].tree, p, touch[hand])
        }
      }
      for (let j = 0; j < i; j++)
        for (const a of groups[j]) {
          const hit = a.test(b)
          if (hit) assert.fail([t, hit.a, hit.b, hit.point.applyMatrix4(inverse).toArray()].join(' '))
        }
    }
    assert(bottom >= -1e-6 && bottom < 0.003, bottom)
    feet[i - 3] = Math.max(feet[i - 3], bottom)
  }
  for (const i of [0, 1]) reach[i] = Math.max(reach[i], touch[i])
}
console.log({ cpu, feet, reach, one, poses: samples.length })
assert(reach.every((d) => d < 0.004))
