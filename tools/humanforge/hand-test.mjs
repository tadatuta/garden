// Verify native patch indices, both detail levels and the strawberry pinch.
import assert from 'node:assert/strict'
import { Matrix4, Ray, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { detail, Forms } from '../../src/forms.js'
import { principal, supporting } from '../../src/world/cast.js'
import { berryHand } from '../../src/world/berryHand.js'
import { hand } from '../../src/world/extremities.js'
import { nativeDigitT } from '../../src/world/nativeHand.js'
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

function verify(g, donor) {
  const { index, side } = g.userData.nativeHand
  const [, uv, faces] = hands[donor][index]
  for (const attr of Object.values(g.attributes)) {
    assert.equal(attr.count, Buffer.from(uv, 'base64').length / 4)
    assert(attr.array.every(Number.isFinite))
  }
  if (index < 5) {
    assert.equal(nativeDigitT(g, 0), 0)
    assert.equal(nativeDigitT(g, g.attributes.position.count - 1), 1)
  }
  checkIndices(g, side, faces)
  foldCheck(g, () => true)(null, 'hand patch ' + index)
}
// The proximal cut of the thumb and the first wrist loop must sit
// beneath the skin when looking at the hand from the painted side.
function covered(base, skin) {
  const ray = new Ray(new Vector3(), new Vector3(0, 0, 1))
  const vertex = [new Vector3(), new Vector3(), new Vector3()]
  const hit = new Vector3()
  for (let i = 0; i < base.userData.nativeHand.rim; i++) {
    ray.origin.fromBufferAttribute(base.attributes.position, i)
    let hidden = false
    for (let j = 0; j < skin.index.count && !hidden; j += 3) {
      for (let k = 0; k < 3; k++)
        vertex[k].fromBufferAttribute(skin.attributes.position, skin.index.array[j + k])
      hidden = !!ray.intersectTriangle(...vertex, false, hit) && hit.z - ray.origin.z > 0.0005
    }
    assert(hidden, 'exposed hand rim')
  }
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
      assert.deepEqual(
        model.shapes.map((g) => g.userData.nativeHand.index),
        [5, 1, 2, 3, 4, 5, 0]
      )
      for (const g of model.shapes) verify(g, id)
    }
  }
  // Eve's left and right hand must each retain the webbing of the
  // female donor. In the mirrored hand only the winding changes.
  for (const side of [-1, 1]) {
    const model = new Study({ cpu }, 0, 0, 'Ева', 0, 0)
    model.form = principal(true)
    palm(model, [0, 0, 0], side < 0 ? 3.17 : 1.43, side, 0xeee6ce)
    assert.equal(model.shapes.length, 2)
    const g = model.shapes.at(-1)
    const { rim, base, lengths } = g.userData.nativeHand
    const [parts, , faces] = hands[1][6]
    assert.deepEqual([rim, base, ...lengths], parts)
    assert.equal(g.attributes.position.count, base + lengths.reduce((a, b) => a + b))
    assert(g.attributes.position.array.every(Number.isFinite))
    checkIndices(g, side, faces)
  }
  // Use the fruit as origin. Only thumb and index touch its skin.
  const sitter = new Forms()
  sitter.world = { cpu }
  sitter.form = principal(true)
  sitter.faces = [{ frame: new Matrix4(), h: 0 }]
  sitter.body = {}
  berryHand(sitter, [0.1395, -0.11295, 0.04606], 0xeee6ce)
  const parts = sitter.shapes.filter((g) => g.userData.nativeHand)
  for (const g of parts) verify(g, 1)
  const fingers = parts.filter((g) => g.userData.nativeHand.index < 5)
  assert.equal(fingers.length, 5)
  covered(parts[2], parts[0])
  covered(fingers[0], parts[1])
  foldCheck(mergeGeometries(fingers), () => true)(null, 'strawberry fingers')
  const point = new Vector3()
  for (const [i, g] of fingers.entries()) {
    const p = g.attributes.position
    let near = Infinity
    for (let j = 0; j < p.count; j++) near = Math.min(near, point.fromBufferAttribute(p, j).length())
    assert(i < 2 ? near > 0.0178 && near < 0.019 : near > 0.022)
  }
  console.log(cpu ? 'lite' : 'full', 'four source hands, open and closed, five fingers at the strawberry')
}
