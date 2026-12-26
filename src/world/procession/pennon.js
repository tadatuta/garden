import * as T from 'three'
import { Model, gold } from '../art.js'
import { color } from '../../paint.js'

// The black tail doubles back under the pennon in the panel. Build one
// continuous strip with a woven selvedge, a gilt spot and a pinned hoist.
export function pennon(w, guard) {
  const { u, v } = guard.actor
  const m = new Model(w, u, v, 'Чёрное знамя')
  const pin = new T.Vector3(0.3, 2, 0.325).applyQuaternion(guard.quaternion)
  const x = pin.x,
    z = pin.z,
    h = 2.97
  m.rod([x, 1.91, z], [x, h + 0.12, z], 0.018, 0.011, 0x604935)
  for (const y of [2.49, 2.89, 3.02]) m.ring([x, y, z], 0.024, 0.005, gold, undefined, 10)
  m.rod([x, 3.04, z], [x, 3.28, z], 0.035, 0.001, 0xb6a382)
  const rows = 14,
    n = w.cpu ? 42 : 76,
    cols = rows + 1
  const g = new T.BufferGeometry(),
    vertices = [],
    tris = []
  const black = color(0x191618),
    edge = color(0x655343),
    ochre = color(0xfed777)
  const dye = [],
    wind = []
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      t = f * 5.9,
      a = Math.max(0, t - 2.22)
    const length = f * 2.58
    const X = x + Math.min(1, t / 2.22) * 1.16 + 0.185 * Math.sin(a * 1.93)
    const Y = h - 0.274 - 0.54 * f - 0.115 * a - 0.073 * Math.sin(t - 0.53)
    const angle =
      a === 0 ? 0.21 : Math.atan2(0.206 + 0.073 * Math.cos(t - 0.53), 0.357 * Math.cos(a * 1.93))
    const width = 0.22 * (1 - f) ** 3 + 0.015 * (1 - f ** 8)
    for (let j = 0; j <= rows; j++) {
      const k = (2 * j) / rows - 1,
        offset = k * width
      vertices.push(
        X + offset * Math.sin(angle) * Math.min(1, 15 * f),
        Y + offset * Math.cos(angle),
        z + Math.sin(length * 6 + 0.67 * k) * Math.min(0.108, 2 * f)
      )
      const disc = Math.hypot((f - 0.081) * 3.09, offset)
      dye.push(...(disc < 0.068 ? ochre : j === 0 || j === rows ? edge : black).toArray())
      wind.push(0.105 * f)
      const q = i * cols + j
      if (i * j) tris.push(q - cols - 1, q - cols, q, q - cols - 1, q, q - 1)
    }
  }
  g.setIndex(tris)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(dye, 3))
  g.setAttribute('wind', new T.Float32BufferAttribute(wind, 1))
  g.computeVertexNormals()
  m.shapes.push(g)
  m.place(guard.scale.y, 0, 0, guard.position.y)
}
