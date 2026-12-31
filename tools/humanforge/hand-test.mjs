// Verify native patch indices, both detail levels and the strawberry pinch.
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { detail, Forms } from '../../src/forms.js'
import { principal, supporting } from '../../src/world/cast.js'
import { berryHand } from '../../src/world/berryHand.js'
import { hand } from '../../src/world/extremities.js'
import { hands } from '../../src/world/nativeHandData.js'
import { foldCheck } from '../lib/folds.mjs'

function verify(g, donor) {
  const { index, side } = g.userData.nativeHand
  const [, uv, faces] = hands[donor][index]
  for (const attr of Object.values(g.attributes)) {
    assert.equal(attr.count, Buffer.from(uv, 'base64').length / 4)
    assert(attr.array.every(Number.isFinite))
  }
  const tris = g.index.array.slice()
  if (side < 0)
    for (let j = 0; j < tris.length; j += 3) {
      const t = tris[j + 1]
      tris[j + 1] = tris[j + 2]
      tris[j + 2] = t
    }
  assert.equal(Buffer.from(tris.buffer).toString('base64'), faces)
  foldCheck(g, () => true)(null, 'hand patch ' + index)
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
