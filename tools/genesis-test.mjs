import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Matrix4, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { rig, unpack } from '../src/genesis/soma.js'
import { createGroup } from '../src/genesis/group.js'
import { height } from '../src/world/map.js'
const file = await readFile('public/genesis/soma.bin')
const data = unpack(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
assert.equal(data.count, 18056)
assert.equal(data.slots, 11)
assert.equal(data.names.length, 110)
assert.equal(data.procedure.segments.length, 8)
assert.equal(data.index.length, 36108 * 3)
assert.equal(data.names.filter((n) => n.includes('Twist')).length, 32)
const reference = rig(data),
  output = data.points.slice()
reference.deform(data.points, output)
for (let i = 0; i < output.length; i++) assert.ok(Math.abs(output[i] - data.points[i]) < 0.0001)
for (let i = 0; i < data.weights.length; i += data.slots) {
  let sum = 0
  for (let k = i; k < i + data.slots; k++) {
    assert.ok(data.joints[k] < 110)
    sum += data.weights[k]
  }
  assert.ok(Math.abs(1 - sum) < 0.00001)
}
const identity = new Matrix4()
const scale = 8.4 / 635
const supports = [
  [110, 185],
  [205, 280],
  [430, 525],
  [565, 615],
  [752, 800],
  [805, 845],
  [870, 955],
]
const p = new Vector3()
for (const lite of [true, false]) {
  const group = createGroup(data, lite)
  const { actors } = group.userData
  assert.deepEqual(
    actors.map((a) => a.body.name),
    ['adam', 'creator', 'eve']
  )
  const first = actors.map((a) => a.skin.geometry.attributes.position.array.slice())
  group.scale.setScalar(scale)
  group.position.set(-53.6 - 512 * scale, 1 + 667 * scale, 28.8)
  group.updateMatrixWorld(true)
  for (const t of [0, 1.25, 3.8, 6.1, 8.3]) {
    group.userData.update(t)
    group.updateMatrixWorld(true)
    const gaps = supports.map(() => Infinity)
    const shapes = actors.map(({ skin, body, skeleton, helper }, id) => {
      assert.equal(skeleton.skeleton.bones.length, 110)
      assert.equal(helper.bones.length, 110)
      for (const [name, j] of Object.entries(skeleton.table)) {
        assert.ok(Math.abs(j.bone.quaternion.length() - 1) < 1e-6)
        assert.ok(j.point.distanceTo(p.setFromMatrixPosition(j.bone.matrixWorld)) < 1e-5, name)
        if (j.parent && !name.includes('Twist')) {
          const orig = j.rest.distanceTo(j.parent.rest)
          assert.ok(Math.abs(j.point.distanceTo(j.parent.point) - orig) < 0.0001, name)
        }
      }
      if (!t) assert.deepEqual(skin.geometry.attributes.position.array, first[id])
      const g = skin.geometry.clone().applyMatrix4(body.matrix)
      for (const i of new Set(g.index.array)) {
        p.fromBufferAttribute(g.attributes.position, i)
        const x = p.x,
          y = -p.y
        assert.ok(
          x > 40 && x < 1000 && y > 0 && y < 695 && Math.abs(p.z) < 330,
          body.name + ' vertex ' + p.toArray()
        )
        if (y < 470) continue
        const gap = 1 + (667 - y) * scale - height(-53.6 + (x - 512) * scale, 28.8 + p.z * scale)
        assert.ok(gap > -0.015, body.name + ' under turf ' + gap)
        for (const [index, [a, b]] of supports.entries())
          if (x >= a && x <= b) gaps[index] = Math.min(gaps[index], gap)
      }
      g.boundsTree = new MeshBVH(g, { indirect: true })
      return g
    })
    assert.ok(
      gaps.every((d) => d < 0.04),
      'missing support ' + gaps
    )
    for (let i = 0; i < 3; i++)
      for (let j = i; j < 3; j++) {
        const a = shapes[i],
          b = shapes[j]
        if (i === j) {
          if (lite) continue // Both profiles use the identical native skin.
          const hit = a.boundsTree.bvhcast(b.boundsTree, identity, {
            intersectsTriangles: (u, v, m, n) => {
              if (m >= n || u.points.some((p) => v.points.some((q) => q.equals(p)))) return false
              return u.intersectsTriangle(v)
            },
          })
          assert.ok(!hit, actors[i].body.name + ' self intersection at ' + t)
        } else {
          const near = {}
          a.boundsTree.closestPointToGeometry(b, identity, near, {})
          assert.ok(near.distance > 0.001, 'collision ' + [i, j, t])
          if (i === 1 && j === 2) assert.ok(near.distance < 2, 'wrist gap ' + near.distance)
        }
      }
    console.log(lite ? 'lite' : 'full', 't=' + t, 'OK')
  }
}
