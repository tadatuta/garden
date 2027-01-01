// Check all native strips without loading the world or requiring the GLBs.
import assert from 'node:assert/strict'
import { BufferAttribute } from 'three'
import { Forms } from '../../src/forms.js'
import { rings } from '../../src/world/sculpt.js'
import { principal, supporting } from '../../src/world/cast.js'
import { deferSpan, nativeSpan } from '../../src/world/nativeSpan.js'

function verify(g, sides, height) {
  const { position: p, normal: q, joints } = g.attributes
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, p.count)
    assert(a.array.every(Number.isFinite))
  }
  let low = 0,
    high = 0
  for (let i = 0; i < p.count; i++) {
    assert(p.getX(i) * q.getX(i) + p.getZ(i) * q.getZ(i) > 0, 'inverted vertex')
    if (p.getY(i) === 0) low++
    if (p.getY(i) === height) high++
    for (const bone of [joints.getX(i), joints.getY(i)]) assert(bone === 3 || bone === 27)
  }
  assert.equal(low, sides)
  assert.equal(high, sides)
  // Every internal edge must appear in opposite directions. A hanging
  // midpoint introduced by edge refinement would leave an extra rim.
  const edges = new Set()
  const t = g.index.array
  for (let j = 0; j < t.length; j += 3)
    for (let k = 0; k < 3; k++) {
      const a = t[j + k],
        b = t[j + ((k + 1) % 3)]
      assert(a < p.count && b < p.count && a !== b)
      if (!edges.delete(b * p.count + a)) {
        assert(!edges.has(a * p.count + b))
        edges.add(a * p.count + b)
      }
    }
  assert.equal(edges.size, 2 * sides)
  for (const key of edges) {
    const y = p.getY(Math.floor(key / p.count))
    assert(y === 0 || y === height)
    assert.equal(y, p.getY(key % p.count))
  }
  assert.equal(t.length / 3, 2 * p.count - 2 * sides)
}

let tested = 0
for (const form of [supporting(), supporting(true), principal(), principal(true)]) {
  for (const part of [0, 2, 4, 5, 6, 7, 8, 9, 10]) {
    for (const [n, h] of [
      [8, 6],
      [18, 16],
      [32, 30],
      [40, 23],
    ]) {
      const m = new Forms()
      const g = rings(m, h + 1, n, (j, a) => [Math.sin(a), j, Math.cos(a)], 0xe8d6b7)
      const attr = new BufferAttribute(new Uint8Array(3 * n * (h + 1)), 3)
      for (let i = 0; i < attr.count; i++)
        attr.setXYZ(i, 3, 27, Math.round((255 * Math.floor(i / n)) / h))
      g.setAttribute('joints', attr)
      if (h === 23 && (part < 4 || part === 10)) {
        deferSpan(g, form, part, n, 0, 18, 10)
        assert.equal(g.attributes.position.count, n * (h + 1))
        verify(m.mesh().geometry, n, h)
      } else {
        nativeSpan(g, form, part, n, h === 16 ? 1 : 0, h, null, 0.175)
        verify(g, n, h)
      }
      assert.equal(g.userData.nativeSpan.family, form.family)
      assert(g.userData.nativeSpan.sourceTriangles > 0)
      // Source relief survives the fit even on a perfectly round guide.
      const p = g.attributes.position
      let crest = 0
      for (let i = 0; i < p.count; i++) crest = Math.max(crest, Math.hypot(p.getX(i), p.getZ(i)) - 1)
      assert(crest > 0.001, 'lost the radial relief of a SOMA strip')
      tested++
    }
  }
}
console.log(tested, 'native skin strips, oriented edges and welded rims')
