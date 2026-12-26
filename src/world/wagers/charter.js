import * as T from 'three'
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
  // Iron gall ink. Differentiate the heavy downstrokes, ascenders and
  // unfinished last line. All marks use the same surface as the sheet.
  for (let line = 0; line < 7; line++) {
    const u = 0.126 + line * 0.09
    for (let k = 0; k < 27 - (line % 3) - (line === 6 ? 13 : 0); k++) {
      const phase = 17 * k + 31 * line
      if (phase % 9 === 4 || phase % 11 === 0) continue
      const v = 0.026 + 0.032 * k
      const tint = phase % 4 === 0 ? 0x7b5842 : 0x413026
      const high = phase % 5 === 2 ? 0.038 : 0.02
      const end = leaf(u + 0.021, v + 0.012, 0.004)
      m.rod(leaf(u - high, v + 0.004, 0.004), end, 0.003, 0.006, tint, 4)
      if (phase % 4) m.rod(end, leaf(u + 0.008, v + 0.032, 0.004), 0.004, 0.002, tint, 4)
    }
  }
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
