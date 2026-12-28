import * as T from 'three'
import { Model, ink, brown } from './art.js'
import { color } from '../paint.js'
import { Z } from './map.js'

// The sail sits in the gap between the procession and the far quay.
// Keep the full rolling hull outside the arch stones and below the far bank.
export function harbourBoat(w) {
  const v = 206
  const b = new Model(w, 1515, v, 'Красный парус')
  const point = (t, s) => [
    3.86 * t - 1.99,
    -0.17 + 0.524 * s * s + (0.49 + 0.12 * s * s) * (2 * t - 1) ** 4,
    0.48 * Math.sin(Math.PI * t) ** 0.67 * s,
  ]
  const hull = new T.PlaneGeometry(1, 1, 24, 12)
  for (let j = 0; j <= 12; j++)
    for (let i = 0; i <= 24; i++) hull.attributes.position.setXYZ(j * 25 + i, ...point(i / 24, j / 6 - 1))
  hull.computeVertexNormals()
  b.ink(hull, ink)
  // Plank and gunwale follow the flare of the ribs, fore and aft.
  for (const side of [-1, 1])
    for (const s of [0.76, 1]) {
      const edge = Array.from({ length: 13 }, (_, i) => point(i / 12, side * s))
      b.curl(edge, [0.03, 0.041, 0.03], s === 1 ? 0x754025 : 0x433226, 30, 6)
    }
  for (const t of [0.31, 0.52, 0.68])
    b.box([point(t, 0)[0], 0.222, 0], [0.196, 0.056, 1.8 * point(t, 1)[2]], brown)
  b.rod([0, -0.12, 0], [0.98, 4.31, 0], 0.062, 0.019, brown)
  // A double-sided surface follows the billow and taper of the red cloth.
  const sail = (u, t) => [
    (0.69 + 2.65 * t) * 0.22 - u * (1.75 - 0.47 * t),
    0.69 + 2.65 * t + 0.21 * u - 0.23 * u * t - 0.13 * Math.sin(Math.PI * u),
    0.058 * u +
      Math.sin(Math.PI * u) * (0.22 + 0.13 * Math.sin(Math.PI * t) + 0.013 * Math.sin(23 * u + 4 * t)),
  ]
  const cloth = new T.PlaneGeometry(1, 1, 20, 12)
  for (let j = 0; j <= 12; j++)
    for (let i = 0; i <= 20; i++) cloth.attributes.position.setXYZ(j * 21 + i, ...sail(i / 20, j / 12))
  cloth.computeVertexNormals()
  b.ink(cloth, (x, y, z) =>
    color(0xac4626).multiplyScalar(0.71 + 0.72 * z + 0.067 * Math.sin(27 * x - 6 * y))
  )
  for (const t of [0, 1])
    b.curl(
      Array.from({ length: 11 }, (_, i) => sail(i / 10, t)),
      [0.031, 0.022],
      brown,
      20,
      6
    )
  b.rod(sail(1, 1), [0.89, 3.94, 0], 0.012, 0.012, ink, 5)
  b.rod(sail(1, 0), point(0, 0), 0.015, 0.015, ink, 5)
  b.rod([0.89, 3.94, 0], point(1, 0), 0.015, 0.015, ink, 5)
  const skiff = b.place(0.8, -0.063, 0, 0)
  w.animate.push((t) => {
    skiff.rotation.x = 0.057 * Math.sin(t * 1.46)
    skiff.rotation.z = 0.032 * Math.sin(t * 1.01 + 2.31)
    skiff.position.y = 0.024 * Math.sin(2.91 * t)
    skiff.position.z = Z(v) + 0.08 * Math.cos(t * 0.46)
  })
}

// Stepped, fire-blackened quay fronts. The round light on the left bank
// is set into both ends of the loft, below a broken hoisting beam.
export function quayGable(m, b, d, h, mill) {
  const brick = 0x231b1c,
    char = 0x16141a
  for (const sign of [-1, 1]) {
    const z = sign * (d + 0.04)
    for (const side of [-1, 1]) {
      m.box([side * (b - 0.054), h / 2, z], [0.123, h, 0.143], char)
      for (let y = 0.29; y < h; y += 0.67)
        m.box([side * (b - 0.052), y, z], [0.185, 0.155, 0.181], 0x392527)
    }
    m.box([0, h, z], [b * 2.08, 0.13, 0.2], 0x453228)
  }
  const step = 0.43 * b
  const n = mill ? 5 : 4
  for (let i = 0; i < n; i++) {
    const width = b * (2 - i * 0.32)
    const y = h + i * step
    m.box([0, y + step / 2, 0], [width, step, d * 2], brick)
    for (const sign of [-1, 1]) {
      const z = sign * (d + 0.08)
      m.box([0, y + step / 2, z], [width + 0.09, step, 0.17], char)
      for (const side of [-1, 1]) {
        const x = (side * (width - 0.23 * b)) / 2
        m.box([x, y + step, z], [0.37 * b, 0.085, 0.32], 0x423432)
      }
    }
  }
  for (const sign of [-1, 1]) {
    const z = sign * (d + 0.175)
    const y = h + 0.726 * b
    if (mill) {
      m.luminous(m.oval([0, y, z], [0.401 * b, 0.401 * b, 0.035], 0xf9ce70, [], 20))
      m.ring([0, y, z], 0.44 * b, 0.064 * b, 0x54402c, [0, 0, 0], 24)
      m.rod(
        [-0.18 * b, y - 0.4 * b, z + sign * 0.054],
        [0, y + 0.4 * b, z + sign * 0.054],
        0.033,
        0.027,
        char
      )
    } else {
      for (const x of [-0.25 * b, 0.25 * b]) {
        m.box([x, y, z], [0.206 * b, 0.55 * b, 0.046], 0x0e1012)
        m.box([x, y - 0.27 * b, z], [0.315 * b, 0.087, 0.14], 0x4a3027)
      }
    }
  }
  const y = h + n * step
  const z = d * 0.61
  m.box([0, y, 0], [0.88 * b, 0.13, 2 * d + 0.41], char)
  if (mill) {
    m.rod([-0.28, y, z], [0.64, y + 1.71, z], 0.074, 0.045, char)
    m.rod([0.64, y + 1.71, z], [0.72, y + 1.26, z], 0.014, 0.01, char)
    return
  }
  m.rod([0, y, z], [0, y + 1.95, z], 0.092, 0.067, char)
  m.rod([0.27, y + 1.02, z], [-2.16, y + 1.13, z], 0.074, 0.059, char)
  m.rod([0, y + 0.15, z], [-1.32, y + 1.085, z], 0.043, 0.047, char)
  m.curl(
    [
      [-2.07, y + 1.14, z],
      [-1.31, y + 1.27, z],
      [-0.61, y + 1.52, z],
      [0, y + 1.91, z],
    ],
    [0.016, 0.014, 0.014, 0.016],
    char,
    18,
    5
  )
}
