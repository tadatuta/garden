import { BoxGeometry } from 'three'
import { color, clamp, randomSeed } from '../paint.js'
import { Model } from './art.js'
import { X, Z, base } from './map.js'

// The dark opening between the amber house and the rose vessel has two
// rows of faces. Keep the lintel shallow to admit light from behind.
export function jarWindow(w) {
  const u = 1141,
    v = 750
  const m = new Model(w, u, v, 'Проём слева от розового сосуда')
  const x0 = X(u),
    y0 = base(u, v),
    z0 = Z(v)
  const point = (x, y, z) => [x - x0, y - y0, z - z0]
  const cap = (x) => 0.14 * Math.cos(x * 1.9) + 0.067 * Math.sin(4 * x)
  const rim = (x) => 4.01 - 0.091 * (x - 19.1) + 0.035 * Math.sin(2 * x)
  const jamb = (x, y, z) => {
    const mark = 0.069 * Math.cos(19 * x + 13 * y) + 0.031 * Math.sin(59 * x - 12 * y)
    return color(0x6b2819)
      .lerp(color(0xd87538), clamp(0.64 + mark + 0.17 * Math.cos(3.1 * x + 1.72 * y)))
      .multiplyScalar(z < 0 ? 0.54 : 1)
  }
  for (const [left, right, low, high] of [
    [17.11, 20.91, () => 0.22, (x) => 2.711 + 0.043 * Math.sin(2 * x - 1.45)],
    [17.11, 20.91, rim, (x) => 4.71 + cap(x)],
    [17.11, 17.96, () => 2.39, () => 4.38],
  ]) {
    const g = new BoxGeometry(right - left, 1, 0.13, Math.ceil(12 * (right - left)), 10, 1)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + (left + right) / 2
      const y = low(x) + (p.getY(i) + 0.5) * (high(x) - low(x))
      p.setXYZ(i, x - x0, y - y0, p.getZ(i) + 19.245 - z0)
    }
    g.computeVertexNormals()
    m.ink(g, jamb)
  }
  for (const [h, z, size, tint] of [
    [0, 19.327, 0.066, 0x8b3922],
    [0.1, 19.344, 0.062, 0xc26935],
    [-0.075, 19.318, 0.037, 0x562416],
  ]) {
    const knots = Array.from({ length: 10 }, (_, i) => {
      const x = 17.15 + 0.421 * i
      return point(x, rim(x) + h, z)
    })
    m.curl(
      knots,
      knots.map(() => size),
      tint,
      25,
      8
    )
  }
  const q = randomSeed(186)
  for (let i = 0; i < 30; i++) {
    const x = 17.12 + i * 0.128
    const h = 4.684 + cap(x)
    const moss = color(0x596123).multiplyScalar(q(0.42, 0.89))
    m.oval(point(x, h, 19.294), [0.149, q(0.097, 0.174), 0.138], () => moss, [], 11)
    for (let j = 0; j < (w.cpu ? 4 : 9); j++) {
      const tint = moss.clone().multiplyScalar(q(0.79, 1.57))
      m.oval(
        point(x + q(-0.107, 0.107), h + q(0.053, 0.139), 19.344 + q(-0.083, 0.057)),
        [0.024, 0.069, 0.037],
        () => tint,
        [q(-1, 1), j, q(-0.83, 0.83)],
        7
      )
    }
  }
  m.place()
  for (let i = 0; i <= 8; i++) w.block(17.21 + i * 0.44, 19.245, 0.17)
}
