import * as T from 'three'
import { TAU, color, randomSeed } from '../paint.js'

// A fluted lamina, from the socket to a rolled edge. Bending and twisting
// are independent. The central vein has its own strip of lighter pigment.
export function lamina(m, x, y, z, a, radius, rise, width, lift, curl, tint, petal, wind) {
  const rows = petal ? 6 : 8
  const cols = 5,
    pos = [],
    weights = [],
    indices = []
  const ca = Math.cos(a),
    sa = Math.sin(a)
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    const roll = curl * t,
      c = Math.cos(roll),
      s = Math.sin(roll)
    const at = petal ? t : t ** 1.28
    const cut = petal ? Math.sin(t * 1.971) * (0.74 + 0.25 * t) : Math.sin(t * Math.PI) ** 0.73
    for (let j = 0; j < cols; j++) {
      const k = j / 2 - 1
      const l = width * (k * cut + 0.14 * Math.sin(t * 4) * t)
      const h = width * (petal ? 0.46 * k * k : 0.18 - 0.42 * Math.abs(k)) * cut
      const forward = radius * at + (petal ? width * (0.22 - 0.53 * k * k) * t ** 3 : 0)
      const side = l * c - h * s
      pos.push(
        x + ca * forward - sa * side,
        y + rise * t + lift * Math.sin(t * Math.PI) + h * c + l * s,
        z + sa * forward + ca * side
      )
      weights.push(petal ? wind : wind * t * t)
      const v = i * cols + j
      if (i && j) indices.push(v - 1, v - cols - 1, v, v, v - cols - 1, v - cols)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const base = color(tint)
  m.ink(g, (_, y, z, i) => {
    const v = i % cols,
      t = Math.floor(i / cols) / rows
    return base
      .clone()
      .multiplyScalar((0.57 + 0.56 * t ** 0.59) * (v === 2 ? 1.159 : v === 0 ? 0.82 : 0.935))
  })
  g.setAttribute('wind', new T.Float32BufferAttribute(weights, 1))
}
export function herb(m, x, y, z, s, index) {
  const r = randomSeed(5723801 + index * 4127 + (x > 0 ? 9157 : 47))
  const green = [0x49613b, 0x687833, 0x3e6238, 0x588249]
  for (let j = 0; j < 8; j++) {
    const a = j * 2.399 + r(-0.39, 0.39),
      t = j / 8
    lamina(
      m,
      x,
      y,
      z,
      a,
      s * (0.18 + 0.73 * t),
      s * (1.26 - t) * r(0.63, 1.19),
      s * r(0.061, 0.145),
      s * (0.17 + t * 0.18),
      r(-1, 1),
      green[(j + index) % 4],
      false,
      0.055 * s
    )
  }
  if (index % 3 === 0) return
  const angle = r(0, TAU),
    dx = 0.29 * s * Math.sin(angle),
    dz = 0.29 * s * Math.cos(angle)
  const high = s * r(1.3, 1.96)
  const stalk = [
    [x, y, z],
    [x + 0.19 * dx, y + 0.53 * high, z + 0.17 * dz],
    [x + 0.79 * dx, y + 0.89 * high, z + 0.66 * dz],
    [x + dx, y + high, z + dz],
  ]
  const [a, b, c] = stalk[3],
    breeze = 0.107 * s
  m.curl(
    stalk,
    [0.029 * s, 0.018 * s, 0.012 * s, 0.018 * s],
    0x50632e,
    10,
    6,
    (v) => breeze * ((v - y) / high) ** 2
  )
  const red = index % 2 === 0
  const n = red ? 5 : 10
  for (let j = 0; j < n; j++) {
    const theta = angle + (TAU * j) / n
    const f = r(0.92, 1.07) * (0.126 + 0.084 * s)
    lamina(
      m,
      a,
      b,
      c,
      theta,
      f,
      (red ? 0.48 : 0.19) * f + f * 0.38 * Math.sin(theta + angle),
      f * (red ? 0.79 : 0.256),
      f * (red ? -0.13 : 0.19),
      r(-0.47, 0.47),
      red ? (j % 2 ? 0xc54127 : 0xe65529) : j % 2 ? 0xf3e5bc : 0xfff6df,
      true,
      breeze
    )
  }
  const size = 0.035 + 0.043 * s
  m.oval([a, b + 0.018, c], [size, size * 0.69, size], red ? 0x692f21 : 0xda8826, [], 11, breeze)
  for (let j = 0; j < 9; j++) {
    const v = j * 2.399,
      rad = size * Math.sqrt(j / 9)
    m.oval(
      [a + Math.cos(v) * rad, b + 0.018 + size * (0.71 - (0.17 * j) / 9), c + Math.sin(v) * rad],
      [0.011, 0.018, 0.013],
      j % 2 ? 0xffdd68 : 0xffb832,
      [],
      6,
      breeze
    )
  }
}
