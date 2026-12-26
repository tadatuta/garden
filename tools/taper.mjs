import * as T from 'three'
import { taper } from '../src/taper.js'
import assert from 'node:assert/strict'
function previous(path, rows, sides, radius) {
  const g = new T.TubeGeometry(path, rows, 1, sides)
  const p = g.attributes.position
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      centre = path.getPointAt(t),
      r = radius(t)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      p.setXYZ(k, ...new T.Vector3().fromBufferAttribute(p, k).lerp(centre, 1 - r))
    }
  }
  return g
}
const radius = (t) => 0.008 + (1 - t) * Math.sin(t * 3.14) * 0.2
const stroke = (i) =>
  new T.CatmullRomCurve3(
    Array.from(
      { length: 2 + (i % 6) },
      (_, j) => new T.Vector3(Math.sin(17 * i - 8 * j), j * 0.12, Math.cos(j * i * 0.9))
    )
  )
for (let i = 0; i < 50; i++) {
  const path = stroke(i),
    args = [path, 4 + (i % 27), 4 + (i % 7), radius]
  const a = previous(...args),
    b = taper(...args)
  for (const attr of ['normal', 'position'])
    assert.deepEqual(a.attributes[attr].array, b.attributes[attr].array)
  assert.deepEqual(a.index.array, b.index.array)
  assert.equal(b.parameters.radialSegments, args[2])
  assert.equal(b.parameters.tubularSegments, args[1])
  b.index.array[0] = 1
  assert.deepEqual(a.index.array, taper(...args).index.array)
}
console.log('50 curved stroke meshes identical')
if (process.argv.includes('--time'))
  for (const method of [previous, taper, previous, taper]) {
    let total = 0
    const start = process.cpuUsage()
    for (let i = 0; i < 3000; i++)
      total += method(stroke(i), 4 + (i % 27), 4 + (i % 7), radius).index.count
    console.log(method.name, total, process.cpuUsage(start).user / 1000)
  }
