// Exercise the populated centre against the live carousel and terrain.
// Keep the BVHs in bind-local coordinates and refit only overlapping poses.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshBVH } from 'three-mesh-bvh'
import * as T from 'three'
import { triptych } from '../src/world/index.js'
import { levelCache } from './level-cache.mjs'
import { delights } from '../src/delights/index.js'
import { unpack } from '../src/genesis/soma.js'

const cpu = process.argv[2] === 'lite'
const { cache } = await levelCache(cpu)
const w = triptych(null, cpu, undefined, cache)
const data = unpack(readFileSync('public/genesis/soma.bin').buffer)
const { actors, views } = await delights(w, data)
console.log(
  cpu ? 'lite' : 'full',
  actors.length,
  'central figures,',
  Object.keys(views).length,
  'destinations'
)
assert.equal(w.herd.length, 55)
assert.equal(actors.filter((a) => a.spec.saddle).length, w.herd.length)
assert.ok(actors.length >= 400)
for (const k of [
  'garden',
  'oval',
  'cavalcade',
  'bathers',
  'hoop',
  'acrobat',
  'droplet',
  'fieldberry',
  'witness',
  'pointer',
  'carrier',
  'swimmers',
  'ivoryboat',
  'reachwater',
]) {
  const { x, y, z, yaw, pitch } = views[k]
  assert.ok([x, y, z, yaw, pitch].every(Number.isFinite), k)
}
function surface(a) {
  const g = cpu ? a.low : a.high()
  assert.equal(Object.keys(a.actor.table).length, 110)
  const start = g.attributes.position
  const end = g.morphAttributes.position[0]
  assert.ok(start.array.every(Number.isFinite) && end.array.every(Number.isFinite), a.spec.name)
  const box = new T.Box3().setFromBufferAttribute(start).union(new T.Box3().setFromBufferAttribute(end))
  const model = new T.BufferGeometry()
  model.setIndex(g.index)
  let bvh, at
  return {
    a,
    box: new T.Box3(),
    place() {
      this.box.copy(box).applyMatrix4(a.body.matrixWorld)
    },
    tree() {
      const t = a.body.morphTargetInfluences[0]
      if (at === t) return bvh
      at = t
      if (!bvh) model.setAttribute('position', start.clone())
      const p = model.attributes.position.array
      for (let i = 0; i < p.length; i++) p[i] = start.array[i] + (end.array[i] - start.array[i]) * t
      if (bvh) bvh.refit()
      else bvh = new MeshBVH(model, { indirect: true })
      return bvh
    },
  }
}
// Mirror the two-weight vertex deformation on the CPU so the seat,
// neck and swinging legs are tested at the same instant as the rider.
function mountSurface(animal) {
  const { position, joints } = animal.geometry.attributes
  const bones = animal.actor.b
  const geometry = new T.BufferGeometry()
  geometry.setIndex(animal.geometry.index)
  const posed = position.clone()
  geometry.setAttribute('position', posed)
  const p = new T.Vector3(),
    q = new T.Vector3()
  let tree
  return () => {
    for (let j = 0; j < position.count; j++) {
      p.fromBufferAttribute(position, j)
      q.copy(p).applyMatrix4(bones[joints.getY(j)])
      p.applyMatrix4(bones[joints.getX(j)]).lerp(q, joints.getZ(j) / 255)
      posed.setXYZ(j, p.x, p.y, p.z)
    }
    if (tree) tree.refit()
    else tree = new MeshBVH(geometry, { indirect: true })
    return tree
  }
}
const mounts = w.herd.map((group) => mountSurface(group.children[0]))
const people = actors.map(surface)
const transform = new T.Matrix4()
const intersections = new Set()
const contact = { intersectsTriangles: (a, b) => a.intersectsTriangle(b) }
const eye = new T.Vector3(0, 6, 1)
// Check the actual deforming surface against the carried object, in
// body coordinates. A missed intersection alone could mean a floating prop.
const tests = [
  ['Девушка на лугу', 'Вишня у губ девушки', 0.024],
  ['Купальщица · 1', 'Вишня над прудом', 0.021],
  ['Купальщица · 1', 'Павлин над вишней', 0.018],
  ['Несущий землянику', 'Земляника у дерева', 0.035],
  ['С синей сливой', 'Слива', 0.033],
  ['В голубой чаше', 'Синий плод в заводи'],
  ['Сидящий с вишней', 'Сорванная вишня', 0.026],
  ['Дотянувшийся до ветки', 'Сорванная вишня', 0.022],
]
const props = tests.map(([name, item, distance]) => {
  const p = people.find((p) => p.a.spec.name === name)
  const o = p.a.g.getObjectByName(item) ?? w.scene.getObjectByName(item)
  assert.ok(o?.isMesh, item)
  return { p, o, distance, tree: new MeshBVH(o.geometry, { indirect: true }) }
})
const vertex = new T.Vector3()
function supported(p, o, limit) {
  const position = o.geometry.attributes.position
  const max = limit / p.a.body.matrixWorld.getMaxScaleOnAxis()
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i).applyMatrix4(transform)
    if (p.tree().closestPointToPoint(vertex, {}, max, max)) return true
  }
  return false
}
const duration = 1 / 0.0107
for (const time of [0, 0.08, duration * 0.13, duration * 0.34, duration * 0.63, duration * 0.87]) {
  for (const f of w.animate) f(time, eye)
  w.perform(time, eye)
  w.followHerd()
  w.scene.updateMatrixWorld(true)
  for (const { p, o, distance, tree } of props) {
    transform.copy(p.a.body.matrixWorld).invert().multiply(o.matrixWorld)
    const key = p.a.spec.name + ' / ' + o.name + ' at ' + time
    if (p.tree().bvhcast(tree, transform, contact)) intersections.add(key)
    if (distance) assert.ok(supported(p, o, distance), 'lost support ' + key)
  }
  for (const p of people) p.place()
  for (const [i, p] of people.entries()) {
    const body = p.a.body
    if (p.a.spec.saddle) {
      const animal = w.herd[i].children[0]
      const seat = animal.matrixWorld.clone().multiply(animal.actor.b[1])
      assert.deepEqual(p.a.g.parent.matrixWorld.elements, seat.elements)
      transform.copy(body.matrixWorld).invert().multiply(animal.matrixWorld)
      if (p.tree().bvhcast(mounts[i](), transform, contact))
        intersections.add(p.a.spec.name + ' / ' + animal.name + ' at ' + time)
    }
    for (let j = 0; j < i; j++) {
      const q = people[j]
      if (!p.box.intersectsBox(q.box)) continue
      transform.copy(body.matrixWorld).invert().multiply(q.a.body.matrixWorld)
      if (p.tree().bvhcast(q.tree(), transform, contact))
        intersections.add(p.a.spec.name + ' / ' + q.a.spec.name)
    }
  }
}
assert.deepEqual([...intersections], [])
