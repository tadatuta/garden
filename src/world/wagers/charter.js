import * as T from 'three'
import { randomSeed } from '../../paint.js'
import { Model, ivory } from '../art.js'
import { terrainY } from '../grove.js'
import { base, X, Z } from '../map.js'

// Follow the near thigh in three stretches: the flat of the knee,
// the round turn over the outside and the free, fluted lower edge.
function leaf(u, v, relief = 0) {
  const x = -2.047 + 0.671 * u,
    top = 1.45 + 0.014 * u
  const q = Math.min(1, Math.max(0, (v - 0.16) / 0.311))
  const a = (q * Math.PI) / 2
  const fall = Math.max(0, v - 0.471)
  const flutes = 0.008 * Math.sin(14 * u - 2 * v) + 0.005 * Math.sin(29 * u + v * 4)
  const r = 0.204 + relief + flutes * (0.25 + fall * 1.66)
  return [
    x + 0.034 * fall - 0.021 * q,
    top - 0.204 + r * Math.cos(a) - fall * (0.995 - 0.102 * u) + 0.009 * fall * Math.sin(u * 17),
    0.352 +
      Math.min(0, v - 0.16) +
      r * Math.sin(a) +
      fall * (0.074 + 0.12 * (1 - u) ** 4 + 0.086 * u ** 4),
  ]
}
// Pseudo-text in iron gall: broken Gothic minims, hairline joins,
// alternating short ascenders and wide bowls. One ribbon mesh per
// sheet, so ink lies flat instead of casting the shadows of a relief.
function lettering(m) {
  const pen = randomSeed(1416),
    points = [],
    indices = [],
    ink = []
  const stroke = (path, dye) => {
    const start = points.length / 3
    for (let i = 0; i < path.length; i++) {
      const [x, y, w] = path[i]
      for (const side of [-1, 1]) {
        points.push(...leaf(x - 0.58 * w * side, y + 0.72 * w * side, 0.00175))
        ink.push(dye)
      }
      const k = start + 2 * i
      if (i) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  for (let i = 0; i < 7; i++) {
    const limit = i === 6 ? 0.504 : pen(0.842, 0.929)
    let next = pen(0.047, 0.081)
    const base = 0.142 + i * 0.095
    while (next < limit) {
      const count = Math.floor(pen(3, 10))
      const dye = pen(0.61, 1.35)
      for (let j = 0; j < count && next < limit; j++) {
        const u = base + 0.006 * Math.sin(next * 21 + i) + pen(-0.003, 0.003)
        const advance = pen(0.012, 0.025),
          v = next
        const h = pen(0.023, 0.041),
          w = pen(0.0024, 0.0066),
          shape = pen()
        const tall = shape < 0.19 || (i === 0 && j === 0)
        const drop = shape > 0.875
        const top = u - h - (tall ? 0.026 : 0)
        const foot = drop ? u + 0.027 : u
        stroke(
          [
            [top + 0.003, v - 0.003, 0.001],
            [top, v + 0.002, w],
            [u - 0.009, v + 0.005, w * 0.75],
            [foot, v + 0.009, w],
            [foot - 0.004, v + 0.014, 0.001],
          ],
          dye
        )
        if (shape > 0.42 && shape < 0.76) {
          stroke(
            [
              [u - h, v, 0.002],
              [u - h - 0.004, v + 0.011, w * 0.66],
              [u - h * 0.51, v + 0.018, w * 0.62],
              [u - 0.002, v + 0.014, 0.001],
            ],
            dye
          )
        } else if (tall || drop) {
          stroke(
            [
              [u - 0.018, v - 0.002, 0.001],
              [u - 0.024, v + 0.018, 0.002],
            ],
            dye
          )
        } else if (shape < 0.34) {
          stroke(
            [
              [top - 0.012, v, 0.002],
              [top - 0.01, v + 0.004, w * 0.5],
            ],
            dye
          )
        }
        next += advance
      }
      next += pen(0.018, 0.044)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  // Keep each nib facing away from the paper through a valley or arch.
  const p = g.attributes.position
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone()
  for (let j = 0; j < indices.length; j += 3) {
    a.fromBufferAttribute(p, indices[j])
    b.fromBufferAttribute(p, indices[j + 1]).sub(a)
    c.fromBufferAttribute(p, indices[j + 2]).sub(a)
    b.cross(c)
    if (b.y + b.z < 0) [indices[j], indices[j + 1]] = [indices[j + 1], indices[j]]
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  const ochre = new T.Color(0x573e2c)
  m.ink(g, (x, y, z, i) => ochre.clone().multiplyScalar(ink[i]))
}
function parchment(m) {
  const across = 27,
    down = 35
  const g = new T.PlaneGeometry(1, 1, across, down)
  const p = g.attributes.position
  for (let j = 0; j <= down; j++)
    for (let i = 0; i <= across; i++) {
      p.setXYZ(j * (across + 1) + i, ...leaf(i / across, j / down))
    }
  g.computeVertexNormals()
  m.ink(g, 0xeadcb9)
  for (const edge of [0, 1]) {
    const path = Array.from({ length: 20 }, (_, j) => leaf(edge, j / 19))
    m.curl(
      path,
      path.map(() => 0.004),
      0xcbaf7f,
      30,
      4
    )
  }
  lettering(m)
  for (const [i, v] of [0.34, 0.636].entries()) {
    const pin = leaf(0.967, v, 0.003)
    const [x, y, z] = pin
    const cx = x + 0.209,
      cy = y - 0.048,
      cz = z + 0.058
    for (const side of [-1, 1]) {
      m.curl(
        [leaf(0.94, v + 0.029 * side, 0.005), [x + 0.06, y + 0.021 * side, z + 0.015], [cx, cy, cz]],
        [0.009, 0.008, 0.006],
        ivory,
        7,
        6
      )
    }
    m.oval([cx, cy, cz], [0.075, 0.072, 0.021], 0xa73620, [0.04, 0, i * 0.65], 16)
    m.ring([cx, cy, cz + 0.014], 0.054, 0.007, 0xc54b33, [0, 0, 0], 21)
    for (const s of [-1, 1])
      m.oval([cx + s * 0.014, cy, cz + 0.021], [0.011, 0.033, 0.004], 0x7d271d, [0, 0, 0.45 * s], 8)
  }
}
export function charter(w) {
  const m = new Model(w, 1742, 949, 'Грамота с двумя печатями')
  parchment(m)
  m.box([-1.391, 0.875, 0.026], [0.73, 0.11, 0.702], 0x613825)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = -1.391 + 0.261 * a,
        z = 0.026 + 0.246 * b
      const y = terrainY(w.ground, X(1742) + x, Z(949) + z) - base(1742, 949)
      m.rod([x, y - 0.028, z], [x, 0.83, z], 0.043, 0.068, 0x4f2d23, 9)
      m.oval([x, 0.745, z], [0.077, 0.043, 0.077], 0x77513a, [], 10)
    }
  return m.place()
}
