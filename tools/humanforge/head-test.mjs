// Run with node tools/humanforge/head-test.mjs. No reference files or WebGL context required.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { detail } from '../../src/forms.js'
import { Model } from '../../src/world/art.js'
import { principal, supporting } from '../../src/world/cast.js'
import { head as high, headLow as low } from '../../src/world/nativeHeadData.js'
import { portrait, settleRims } from '../../src/world/portrait.js'
import { surfaceSampler } from '../../src/world/sculpt.js'

function shell(g, data) {
  const { position, normal } = g.attributes
  const triangles = g.index.array
  const metadata = g.userData.nativeHead
  assert.equal(metadata.missed, 0)
  assert.equal(metadata.originalTriangles, data.original)
  assert.equal(Buffer.from(triangles.buffer).toString('base64'), data.faces)
  assert.equal(6 * position.count, Buffer.from(data.vertices, 'base64').length)
  for (const attr of Object.values(g.attributes)) {
    assert.equal(attr.count, position.count)
    assert(attr.array.every(Number.isFinite))
  }

  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  const boundary = new Set()
  for (let i = 0; i < triangles.length; i += 3) {
    a.fromBufferAttribute(position, triangles[i])
    b.fromBufferAttribute(position, triangles[i + 1])
    c.fromBufferAttribute(position, triangles[i + 2])
    assert(a.dot(b.cross(c)) > 1e-8, 'inward or collapsed triangle')
    for (let j = 0; j < 3; j++) {
      const u = triangles[i + j],
        v = triangles[i + ((j + 1) % 3)]
      const edge = u * position.count + v
      assert(!boundary.has(edge))
      if (!boundary.delete(v * position.count + u)) boundary.add(edge)
    }
  }
  assert.equal(boundary.size, 0, 'open skin')
  assert.equal(position.count - triangles.length / 6, 2)
  for (let j = 0; j < normal.count; j++)
    assert(Math.abs(a.fromBufferAttribute(normal, j).length() - 1) < 1e-4)
  // Sample the finished geometry in the regions used by the blink and mouth rigs.
  const z = surfaceSampler(g, -0.57, 0.14)
  for (const [x, y] of [
    [-0.26, 0.04],
    [0.26, 0.04],
    [0, -0.24],
    [0, -0.5],
  ])
    assert(z(x, y, 0) > 0.35)
  assert(z(0, -0.24, 0) > z(0, -0.5, 0))
  // The eye and lip strips are anchored by a barycentric hit on the
  // outer face. A triangle on the back of the skull must never win.
  return [
    [0, -0.27],
    [0, -0.51],
    [-0.26, 0.04],
    [0.26, 0.04],
    [-0.38, -0.19],
    [0.38, -0.19],
  ].map(([x, y]) => {
    const hit = {}
    const depth = z(x, y, null, hit)
    assert(depth > 0.35)
    const { a, b, c, l, k } = hit
    for (const [axis, expected] of [
      [0, x],
      [1, y],
      [2, depth],
    ]) {
      const value =
        (1 - l - k) * position.getComponent(a, axis) +
        l * position.getComponent(b, axis) +
        k * position.getComponent(c, axis)
      assert(Math.abs(value - expected) < 1e-6)
    }
    return depth
  })
}

for (const [data, vertices, triangles] of [
  [high, 4237, 8284],
  [low, 1058, 2016],
]) {
  assert.equal(data.original, triangles)
  assert.equal(Buffer.from(data.vertices, 'base64').length, 6 * (vertices + 4))
}

let count = 0
for (const cpu of [true, false]) {
  detail(cpu)
  const reference = []
  for (const [form, data, kinds, eden] of [
    [principal(), high, [1, 3, 4, 5]],
    [principal(true), high, [0, 2]],
    [supporting(), low, [1, 3, 4, 5]],
    [supporting(true), low, [0, 2]],
    [principal(), high, [0, 1], true],
    [principal(true), high, [2], true],
  ]) {
    for (const k of kinds) {
      const m = new Model({ cpu }, 1057, 772, 'portrait')
      portrait(m, [0, 0, 0], k, [0, 0, 0], { size: 1, form, eden, hero: eden })
      const head = m.shapes[0]
      const depths = shell(head, data)
      if (eden) {
        assert(head.attributes.art)
        settleRims(m.shapes, m.faces[0])
      } else if (form.hero) {
        reference[k] = depths
      } else {
        for (const [i, d] of depths.entries())
          assert(Math.abs(d - reference[k][i]) < 0.006, 'LOD displaced landmark')
      }
      const { slot } = m.faces[0]
      const bones = new Set()
      for (const part of m.shapes) {
        assert(part.attributes.normal.array.every(Number.isFinite))
        assert(part.attributes.color.array.every(Number.isFinite))
        const joints = part.attributes.joints
        assert.equal(joints.count, part.attributes.position.count)
        bones.add(joints.getX(0) - slot)
        bones.add(joints.getY(0) - slot)
      }
      for (let i = 1; i <= 8; i++) assert(bones.has(i), 'missing face joint ' + i)
      count++
    }
  }
}
console.log('Checked', count, 'native portraits on both detail levels')
