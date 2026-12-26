import { Color, CatmullRomCurve3, Vector3 } from 'three'
import { color, randomSeed } from '../src/paint.js'
import { Forms, detail } from '../src/forms.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { StrokePath } from '../src/strokePath.js'
import { taper } from '../src/taper.js'
import assert from 'node:assert/strict'

const r = randomSeed(48)
const data = Array.from({ length: 125 }, (_, i) => {
  const points = Array.from({ length: 2 + (i % 12) }, () => new Vector3(r(-7, 7), r(-2, 2), r(-4, 4)))
  if (i % 3 === 0) points[1].copy(points[0])
  if (i % 5 === 0) points.at(-1).copy(points.at(-2)).addScalar(1e-11)
  return points
})
const radius = (t) => 0.001 + 0.039 * Math.sin(t * Math.PI)
for (const points of data) {
  const old = new CatmullRomCurve3(points)
  const stroke = new StrokePath(points)
  for (const steps of [200, 37])
    assert.deepEqual(Array.from(stroke.getLengths(steps)), old.getLengths(steps))
  for (const count of [5, 17, 30]) {
    const ref = taper(old, count, 7, radius)
    const geo = taper(stroke, count, 7, radius)
    for (const name of ['position', 'normal'])
      assert.deepEqual(geo.attributes[name].array, ref.attributes[name].array)
    ref.dispose()
    geo.dispose()
  }
}
console.log(data.length, 'paths, 375 meshes with identical positions and normals')
if (process.argv.includes('--time')) {
  for (const build of [CatmullRomCurve3, StrokePath]) {
    const start = process.cpuUsage()
    let sum = 0
    for (let i = 0; i < 12; i++) for (const points of data) sum += new build(points).getLength()
    console.log(build.name, process.cpuUsage(start).user / 1000, 'ms CPU', sum)
  }
}

// Validate the common sculpture path including rest-pose attributes and
// the transition through WebGL's 16-bit primitive restart sentinel.
for (let channel = 0; channel < 256; channel++) {
  const hex = (channel << 16) | ((255 - channel) << 8) | ((103 * channel) % 256)
  const ref = new Color(hex).convertLinearToSRGB()
  assert.deepEqual(color(hex), ref)
  color(hex).multiplyScalar(0.34)
  assert.deepEqual(color(hex), ref)
}
for (const small of [true, false]) {
  detail(small)
  for (const many of [false, true]) {
    const parts = new Forms()
    for (let i = 0; i < (many ? 1900 : 16); i++) {
      const at = [i * 0.015, 0.3, 0.1]
      if (i % 3 === 0) parts.oval(at, [0.03, 0.04, 0.012], 0x361747, [], 16)
      else if (i % 3 === 1)
        parts.curl([at, [0.3, 0.4, i], [0.4, 0.2, i]], [0.01, 0.006, 0.001], 0x104737, 12, 6)
      else parts.rod(at, [i, 0.5, 0], 0.11, 0.07, 0x6a4132)
    }
    const ref = mergeGeometries(parts.shapes)
    const merged = parts.mesh().geometry
    assert.deepEqual(merged.index.array, ref.index.array)
    assert.deepEqual(Object.keys(merged.attributes), Object.keys(ref.attributes))
    for (const name of Object.keys(ref.attributes)) {
      assert.deepEqual(merged.attributes[name].array, ref.attributes[name].array)
    }
    console.log(
      small ? 'lite' : 'full',
      merged.index.array.constructor.name,
      merged.attributes.position.count,
      'vertices'
    )
  }
}
