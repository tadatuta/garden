import * as T from 'three'
import { randomSeed } from '../../paint.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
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
    x + 0.034 * fall - 0.021 * q + 0.0021 * Math.sin(v * 29 + 9 * u),
    top -
      0.204 +
      r * Math.cos(a) -
      fall * (0.995 - 0.102 * u) +
      0.009 * fall * Math.sin(u * 17) +
      0.073 * fall * (u - 0.5),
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
  // Four long broken runs, then two short ones near the top fold.
  // No legible words on the panel.
  for (const [i, limit] of [0.873, 0.851, 0.862, 0.837, 0.176, 0.169].entries()) {
    let next = pen(0.047, 0.081)
    const base = 0.164 + i * 0.099 + (i > 3 ? 0.069 : 0)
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
  const ochre = new T.Color(0x45362c)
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
  m.ink(g, (x, y, z) => {
    const thread =
      Math.sin(x * 349 + 2 * Math.sin(78 * y + 43 * z)) + 0.63 * Math.sin(359 * (z - y) + 6 * x)
    const fold = Math.exp(-(((z - 0.54) / 0.043) ** 2))
    return new T.Color(0xf1e4c9).multiplyScalar(
      0.94 + 0.061 * thread + 0.09 * fold + 0.047 * Math.cos(15 * x + 3 * y)
    )
  })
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
  const hole = leaf(0.632, 0.589, 0.004)
  m.oval(hole, [0.011, 0.008, 0.002], 0x554532, [], 10)
}

// Each narrow strip passes behind its wax disc and reappears at the
// far edge. Both strips swing about the punctures, with a short delay.
function seals(w, paper) {
  const tags = [0.34, 0.636].map((v, i) => {
    const pin = leaf(0.962, v, 0.004)
    const m = new Model(w, 1742, 949, i ? 'Нижняя печать' : 'Верхняя печать')
    const cx = 0.19 + 0.018 * i,
      cy = -0.069 - 0.014 * i,
      cz = 0.071
    for (const d of [-1, 1]) {
      const r = d * 0.006
      m.curl(
        [
          [0, r, 0],
          [0.072, r - 0.017, 0.027],
          [cx, cy + r, cz - 0.016],
          [cx + 0.089, cy - 0.034 + r, cz - 0.01],
        ],
        [0.006, 0.007, 0.007, 0.004],
        ivory,
        12,
        6
      )
    }
    const wax = (x, y, z) =>
      new T.Color(0xca4021).multiplyScalar(
        0.85 + 0.11 * Math.sin(x * 274 - y * 97) + 0.09 * Math.sin(y * 172 + z * 179)
      )
    m.oval([cx, cy - 0.003, cz - 0.008], [0.076, 0.074, 0.024], 0x672d18, [0.05, 0, 0.32], 20)
    m.oval([cx, cy, cz + 0.003], [0.074, 0.071, 0.022], wax, [0.053, 0, 0.33 * i], 26)
    m.ring([cx, cy, cz + 0.012], 0.061, 0.005, 0xc34126, [0, 0, 0], 26)
    return mount(m, paper, pin)
  })
  const move = (seconds) => {
    for (const [i, tag] of tags.entries()) {
      const t = (seconds + 21 - 0.119 * i) % 21
      const sway = pulse(t, 2.73, 3.17, 3.27, 4.31) + 0.56 * pulse(t, 13.53, 14.42, 14.71, 15.63)
      tag.rotation.z = -0.081 * sway + 0.027 * pulse(t, 3.52, 4.06, 4.27, 5.36)
      tag.rotation.y = -0.077 * sway
    }
  }
  move(0)
  w.animate.push(move)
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
  const page = m.place()
  seals(w, page)
  return page
}
