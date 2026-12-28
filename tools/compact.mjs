import assert from 'node:assert/strict'
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, StaticDrawUsage } from 'three'
import { compact } from '../src/world/compact.js'

const near = Uint32Array.of(4, 0, 1)
const far = Uint32Array.of(1, 0, 2)
const g = new BufferGeometry()
const position = new BufferAttribute(
  Float32Array.from({ length: 15 }, (_, n) => n * 0.012345),
  3
)
g.setAttribute('position', position)
for (const [name, value] of [
  ['normal', [-0.6, 0.8, 0]],
  ['color', [1.23, 0.25, 0]],
  ['art', [0.33, 0.61, -2]],
  ['wind', [-0.002]],
])
  g.setAttribute(name, new BufferAttribute(Float32Array.from(Array(5).fill(value).flat()), value.length))
g.setAttribute(
  'joints',
  new BufferAttribute(
    Uint8Array.from({ length: 15 }, (_, i) => i + 1),
    3
  )
)
const levels = [near, near, far]
position.setUsage(DynamicDrawUsage)
assert.equal(compact(g, levels), null)
assert.equal(g.attributes.position, position)
const mesh = g.clone()
position.setUsage(StaticDrawUsage)
g.addGroup(0, 3, 0)
assert.equal(compact(g, levels), null)
g.clearGroups()
assert.throws(() => compact(g, [Uint16Array.of(5, 0, 2)]), RangeError)
const [a, b, c] = compact(g, levels)
assert.equal(a, b)
assert.deepEqual(a, Uint16Array.of(0, 1, 2))
assert.deepEqual(c, Uint16Array.of(2, 1, 3))
assert.deepEqual(near, Uint32Array.of(4, 0, 1))
assert.equal(g.attributes.position.count, 4)
for (const [i, id] of [4, 0, 1, 2].entries()) {
  for (const [name, attr] of Object.entries(g.attributes)) {
    const source = mesh.attributes[name]
    const tolerance = name === 'normal' ? 0.004 : name === 'position' || name === 'joints' ? 0 : 0.001
    for (let k = 0; k < attr.itemSize; k++)
      assert(Math.abs(attr.getComponent(i, k) - source.getComponent(id, k)) <= tolerance, name)
  }
}
console.log('Phone levels share their vertex union and preserve positions, joints, normals and pigment.')
