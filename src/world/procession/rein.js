import { DynamicDrawUsage, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { rings } from '../sculpt.js'

// The back of the animal and the closed hand are both in shadow.
// Run just one narrow leather line along the hidden cheek. Bend it
// around the shoulder and solve the sag for a fixed length of leather.
export function farRein(w, root, bit, fist, length = 0.758, u = 1462) {
  const clasp = new Model(w, u - 2, 214, 'Петля у угла рта')
  clasp.rod([0, 0, 0.017], [0, 0, -0.012], 0.006, 0.008, 0x32221b, 10)
  clasp.ring([0, 0, -0.012], 0.014, 0.003, 0x8c6742, [0, 0, 0], 22)
  const buckle = mount(clasp, bit, [0, 0, 0])
  const first = new Vector3(),
    last = new Vector3(),
    p = new Vector3()
  const count = w.cpu ? 17 : 31,
    sides = w.cpu ? 6 : 10
  const path = Array.from({ length: count }, () => new Vector3())
  const tangent = new Vector3(),
    width = new Vector3(),
    depth = new Vector3()
  function fit(dip) {
    let length = 0
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1),
        bend = 4 * u * (1 - u)
      const at = path[i].lerpVectors(first, last, u)
      at.y -= dip * bend
      at.z -= (0.133 - 0.092 * u) * bend
      if (i) length += at.distanceTo(path[i - 1])
    }
    return length
  }
  function settle() {
    root.worldToLocal(buckle.localToWorld(first.set(0.0135, 0, -0.012)))
    root.worldToLocal(fist.getWorldPosition(last))
    let lo = 0.007,
      hi = 0.216
    for (let k = 0; k < 10; k++) {
      const mid = (lo + hi) * 0.5
      if (fit(mid) > length) hi = mid
      else lo = mid
    }
    return fit((lo + hi) * 0.5)
  }
  function step(i) {
    tangent.subVectors(path[Math.min(count - 1, i + 1)], path[Math.max(0, i - 1)]).normalize()
    width.set(-tangent.y, tangent.x, 0).normalize()
    depth.crossVectors(width, tangent)
  }
  const section = (i, a) =>
    p
      .copy(path[i])
      .addScaledVector(width, 0.0073 * Math.sin(a))
      .addScaledVector(depth, 0.0031 * Math.cos(a))
  settle()
  const m = new Model(w, u, 215, 'Повод дальней руки')
  rings(
    m,
    count,
    sides,
    (i, a) => {
      if (!a) step(i)
      return section(i, a).toArray()
    },
    (x, y, z, i) =>
      color(0x37231b).lerp(color(0x986e47), 0.41 * Math.abs(Math.sin((TAU * i) / sides)) ** 7)
  )
  const line = mount(m, root, [0, 0, 0])
  const g = line.geometry
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.12
  const vertices = g.attributes.position.setUsage(DynamicDrawUsage)
  w.animate.push(() => {
    settle()
    for (let i = 0; i < count; i++) {
      step(i)
      for (let j = 0; j < sides; j++) {
        const pt = section(i, (TAU * j) / sides)
        vertices.setXYZ(i * sides + j, pt.x, pt.y, pt.z)
      }
    }
    vertices.needsUpdate = true
    g.computeVertexNormals()
  })
  return { line, buckle, path }
}
