// Verify native patch indices, both detail levels and the strawberry pinch.
import assert from 'node:assert/strict'
import { Matrix4, Triangle, Vector3 } from 'three'
import { detail, Forms } from '../../src/forms.js'
import { principal, supporting } from '../../src/world/cast.js'
import { berryHand, berryWrist } from '../../src/world/berryHand.js'
import { hand } from '../../src/world/extremities.js'
import { Study } from '../../src/world/art.js'
import { palm } from '../../src/world/sitters.js'
import { hands } from '../../src/world/nativeHandData.js'
import { foldCheck } from '../lib/folds.mjs'

function checkIndices(g, side, faces) {
  const tris = g.index.array.slice()
  if (side < 0)
    for (let j = 0; j < tris.length; j += 3) {
      const t = tris[j + 1]
      tris[j + 1] = tris[j + 2]
      tris[j + 2] = t
    }
  assert.equal(Buffer.from(tris.buffer).toString('base64'), faces)
}

// The only free edges must form the oriented wrist. No internal cuts
// between the thumb and palm, along the nail bed or between fingers.
function joined(g) {
  const { rim, base, lengths, side, high } = g.userData.nativeHand
  const { index } = hands[Number(high)]
  checkIndices(g, side, index)
  const n = base + lengths.reduce((a, b) => a + b)
  assert.equal(n, high ? 2859 : 718)
  assert.equal(lengths.length, 5)
  for (const a of Object.values(g.attributes)) {
    assert.equal(a.count, n)
    assert(a.array.every(Number.isFinite))
  }
  const edges = new Map()
  const ids = g.index.array
  for (let k = 0; k < ids.length; k++) {
    const i = ids[k],
      j = ids[k % 3 === 2 ? k - 2 : k + 1]
    assert(i < n && j < n && i !== j)
    assert(!edges.has(i * n + j))
    if (!edges.delete(j * n + i)) edges.set(i * n + j, [i, j])
  }
  assert.equal(edges.size, rim)
  for (const [a, b] of edges.values()) assert(a < rim && b === (a + rim + side) % rim)
  foldCheck(g, () => true)(null, 'SOMA-X hand')
}

for (const cpu of [true, false]) {
  detail(cpu)
  for (const [id, form] of [principal(), principal(true), supporting(), supporting(true)].entries()) {
    for (const [bent, side] of [
      [false, 1],
      [true, -1],
    ]) {
      const model = new Forms()
      model.world = { cpu }
      model.form = form
      hand(model, [0, 0, 0], [0, 1, 0], side, 0xeee6ce, bent)
      assert.equal(model.shapes.length, 1)
      joined(model.shapes[0])
    }
  }
  for (const side of [-1, 1])
    for (const feminine of [true, false]) {
      const model = new Study({ cpu }, 0, 0, 'Сотворение', 0, 0)
      model.form = principal(feminine)
      palm(model, [0, 0, 0], side < 0 ? 3.17 : 1.43, side, 0xeee6ce, feminine ? 'relax' : 'rest')
      assert.equal(model.shapes.length, 1)
      joined(model.shapes[0])
    }
  // Use the fruit as origin. Only thumb and index touch its skin.
  const sitter = new Forms()
  sitter.world = { cpu }
  sitter.form = principal(true)
  sitter.faces = [{ frame: new Matrix4(), h: 0 }]
  sitter.body = {}
  berryHand(sitter, berryWrist(sitter), 0xeee6ce)
  const parts = sitter.shapes.filter((g) => g.userData.nativeHand)
  assert.equal(parts.length, 1)
  const [grip] = parts
  joined(grip)
  const { base, lengths, high, side } = grip.userData.nativeHand
  assert.equal(high, !cpu)
  assert.equal(side, -1)
  const point = new Vector3()
  const p = grip.attributes.position
  let first = base
  const contacts = []
  // Check the actual face of the distal pad as well as its vertices.
  // Scale the pinched ellipsoid to a unit sphere. At most 0.4 mm of the
  // soft skin may flatten against the fruit in the contact region.
  const { position: fruit } = sitter.shapes[1].attributes
  const radii = new Vector3()
  for (let i = 0; i < fruit.count; i++) radii.max(point.fromBufferAttribute(fruit, i))
  const origin = new Vector3()
  const triangle = new Triangle()
  const index = grip.index.array
  for (const [i, count] of lengths.entries()) {
    let near = Infinity,
      at = 0
    for (let j = 0; j < count; j++) {
      const d = point.fromBufferAttribute(p, first + j).length()
      if (d < near) {
        near = d
        at = j
      }
    }
    if (i < 2) {
      assert(near > 0.0178 && near < 0.019)
      assert(at > 0.8 * count, 'contact above the fingertip')
      contacts.push(point.fromBufferAttribute(p, first + at).clone())
      let reach = Infinity
      for (let j = 0; j < index.length; j += 3) {
        if (index[j] < first || index[j] >= first + count) continue
        triangle.a.fromBufferAttribute(p, index[j]).divide(radii)
        triangle.b.fromBufferAttribute(p, index[j + 1]).divide(radii)
        triangle.c.fromBufferAttribute(p, index[j + 2]).divide(radii)
        triangle.closestPointToPoint(origin, point)
        reach = Math.min(reach, point.length())
      }
      assert(reach > 0.979 && reach < 1, 'fruit contact ' + reach)
    } else assert(near > 0.022)
    first += count
  }
  assert(contacts[0].y < -0.015 && contacts[1].y > 0.009)
  assert(contacts[0].distanceTo(contacts[1]) > 0.032, 'pads do not oppose each other')
  console.log(cpu ? 'lite' : 'full', 'SOMA-X hands, open and closed, five fingers at the strawberry')
}
