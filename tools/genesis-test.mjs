import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Matrix4, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { rig, unpack } from '../src/genesis/soma.js'
import { tableau } from '../src/genesis/poses.js'
import { blessing, period } from '../src/genesis/gesture.js'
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
// A fixed segment length alone cannot detect a sideways knee or a twisted
// wrist. Inspect both planes throughout the movement, including the return.
assert.equal(blessing(0), 0)
assert.equal(blessing(5), 1)
assert.equal(blessing(period), 0)
for (const role of ['adam', 'creator', 'eve']) {
  const actor = rig(data)
  const j = actor.table
  const line = (a, b) => j[b].point.clone().sub(j[a].point).normalize()
  let initialHand, initialHead
  for (let frame = 0; frame <= period * 10; frame++) {
    const t = frame / 10
    tableau(role, actor, t)
    if (!frame) {
      initialHand = j.RightHand.point.clone()
      initialHead = j.Head.delta.clone()
    }
    if (t === 5 && role === 'creator') assert.ok(j.RightHand.point.y - initialHand.y > 1)
    if (t === 6 && role !== 'creator') assert.ok(initialHead.angleTo(j.Head.delta) > 0.04)
    for (const side of ['Left', 'Right']) {
      const hand = side + 'Hand'
      const forearm = line(side + 'ForeArm', hand)
      const fingers = line(hand, hand + 'Middle2')
      const radial = line(hand + 'Pinky2', hand + 'Index2')
        .projectOnPlane(fingers)
        .normalize()
      const lateral = Math.abs(Math.asin(forearm.dot(radial)))
      const holding = role === 'creator' && side === 'Left'
      assert.ok(lateral < (holding ? 0.23 : 0.52), role + ' ' + hand + ' deviation at ' + t)
      assert.ok(forearm.angleTo(fingers) < 1.18, role + ' ' + hand + ' bend at ' + t)
      if (role === 'creator') continue
      const thigh = line(side + 'Leg', side + 'Shin')
      const calf = line(side + 'Shin', side + 'Foot')
      const front = new Vector3(0, 0, 1)
        .applyQuaternion(j[side + 'Leg'].delta)
        .projectOnPlane(thigh)
        .normalize()
      assert.ok(Math.abs(calf.dot(thigh.clone().cross(front))) < 1e-5, role + ' lateral knee bend')
      assert.ok(calf.dot(front) < 0 && calf.angleTo(thigh) < 1.3, role + ' knee flexion')
    }
  }
}
const identity = new Matrix4()
// In the frontal projection the left thumb can appear to touch the thigh
// while floating well in front of it. Isolate both surfaces by bind region.
const thigh = [],
  fingers = []
for (let i = 0; i < data.index.length; i += 3) {
  const k = data.index[i] * 3
  const [x, y] = [data.points[k], data.points[k + 1]]
  const region = x > 50 ? fingers : x > 0 && x < 24 && y > 48 && y < 93 ? thigh : null
  region?.push(data.index[i], data.index[i + 1], data.index[i + 2])
}
function checkRestingHand(geometry) {
  const part = (index) => {
    const surface = geometry.clone().setIndex(index)
    surface.boundsTree = new MeshBVH(surface, { indirect: true })
    return surface
  }
  const gap = {}
  part(thigh).boundsTree.closestPointToGeometry(part(fingers), identity, gap, {}, 0, 1)
  assert.ok(gap.distance > 0 && gap.distance < 1, 'Adam’s resting hand')
}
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
  for (const t of [0, 1.25, 3.8, 5, 6.1, 8.3, 16.5]) {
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
      if (!lite && id === 0) checkRestingHand(g)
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
          if (i === 1 && j === 2) assert.ok(near.distance < 0.6, 'wrist gap ' + near.distance)
        }
      }
    console.log(lite ? 'lite' : 'full', 't=' + t, 'OK')
  }
}
