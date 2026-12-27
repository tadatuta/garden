import * as T from 'three'
import { Model } from '../src/world/art.js'
import { gryphon, redPassenger, angler, swingLine } from '../src/world/skyRiders.js'
import { detail } from '../src/forms.js'
import { husk } from '../src/world/fruits.js'
import { splitShell } from '../src/world/eggshell.js'
import assert from 'node:assert/strict'
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { scene: new T.Scene(), animate: [], paints: [] }
  const m = new Model(w, 512, 296, 'sky')
  const tail = gryphon(m)
  redPassenger(m, m.place(), tail)
  const a = new Model(w, 635, 226, 'fisher')
  const line = angler(a)
  swingLine(a, a.place(), line)
  const egg = new Model(w, 898, 689, 'egg')
  const surface = husk(
    egg,
    [0, 2.27, 0],
    [3.34, 3.2, 3.12],
    0xeee2c3,
    0.831,
    -0.34,
    [854, 639, 100, 107],
    0.18,
    true
  )
  const lining = egg.shapes.find((g) => g !== surface && g.type === 'SphereGeometry')
  const { color: dye, normal: inward } = lining.attributes
  const middle = ((surface.parameters.widthSegments + 1) * surface.parameters.heightSegments) / 2
  assert(dye.getX(middle) < dye.getX(0) * 0.6)
  assert(
    new T.Vector3()
      .fromBufferAttribute(inward, middle)
      .dot(new T.Vector3().fromBufferAttribute(surface.attributes.normal, middle)) < -0.99
  )
  const start = egg.shapes.length
  splitShell(egg, surface)
  // Evaluate the fractures against the deformed shell triangles, including the torn rim.
  const cracks = egg.shapes.slice(start).filter((g) => g.type === 'PlaneGeometry')
  assert.ok(cracks.length >= 17)
  const { position: p } = surface.attributes
  const triangle = new T.Triangle(),
    q = new T.Vector3(),
    pt = new T.Vector3()
  let max = 0,
    min = 1
  for (const crack of cracks) {
    const coords = crack.attributes.position
    for (let i = 0; i < coords.count; i += 9) {
      q.fromBufferAttribute(coords, i)
      let d = Infinity
      const index = surface.index
      for (let j = 0; j < index.count; j += 3) {
        triangle.setFromAttributeAndIndices(p, index.getX(j), index.getX(j + 1), index.getX(j + 2))
        d = Math.min(d, triangle.closestPointToPoint(q, pt).distanceTo(q))
      }
      min = Math.min(min, d)
      max = Math.max(max, d)
    }
  }

  assert.ok(min > 0.002 && max < 0.006)
  console.log(
    cpu ? 'lite' : 'full',
    cracks.length,
    'crack paths, offsets in mm',
    (min * 1000).toFixed(2),
    (max * 1000).toFixed(2)
  )
  egg.place()
  for (let i = 0; i < 120; i++) {
    for (const fn of w.animate) fn(i / 12)
    w.scene.updateMatrixWorld()
    w.scene.traverse((o) => {
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      if (i === 0 && o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
}
