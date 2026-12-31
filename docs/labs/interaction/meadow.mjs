import * as T from 'three'
import { Forms } from '../../../src/forms.js'
import { color, fb, randomSeed, TAU } from '../../../src/paint.js'
import { herb } from '../../../src/world/botany.js'
import { ground, radius } from './exchange.mjs'
import { vertices, triangles } from './study.mjs'

export function apple() {
  const f = new Forms()
  const g = f.oval(
    [0, 0, 0],
    [radius, radius, radius],
    (x, y, z) => color(0xb32822).lerp(color(0xf19142), Math.max(0, y * 4 + x * 2 + z * 0.7)),
    [],
    40
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i)),
      h = p.getY(i)
    if (h > 0) p.setY(i, h - 0.015 * Math.exp((-r * r) / 0.00043))
  }
  g.computeVertexNormals()
  f.curl(
    [
      [0, 0.084, 0],
      [0.004, 0.121, 0],
      [0.024, 0.154, 0.005],
      [0.05, 0.17, 0.009],
    ],
    [0.006, 0.005, 0.004, 0.002],
    0x543526
  )
  for (const s of [-1, 1]) {
    f.oval(
      [0.019 + s * 0.045, 0.144, 0.002],
      [0.058, 0.006, 0.021],
      s < 0 ? 0x416638 : 0x5e7d39,
      [0.3, s * 0.32, s * 0.35],
      16
    )
    f.rod(
      [0.017, 0.15, 0.018],
      [0.018 + s * 0.092, 0.15 + s * 0.032, 0.017 - s * 0.014],
      0.0018,
      0.0006,
      0x9b9d47
    )
  }
  return f.mesh()
}
function spire(f, x, y, z, s) {
  const pink = 0xcc7977,
    pale = 0xf1ba93,
    red = 0x8b4347,
    blue = 0x467490
  const local = (a, b, c) => [x + a * s, y + b * s, z + c * s]
  for (let k = 0; k < 5; k++)
    f.oval(
      local(0, k * 0.21, 0),
      [(1.13 - 0.1 * k) * s, 0.21 * s, (1.13 - 0.1 * k) * s],
      k % 2 ? blue : pink,
      [],
      18
    )
  f.ring(local(0, 1.42, 0), s * 0.59, s * 0.19, pink, [0, 0, 0])
  f.ring(local(0, 1.42, 0.07), s * 0.5, s * 0.093, red, [0, 0, 0])
  for (const side of [-1, 1]) {
    f.curl(
      [
        local(0.38 * side, 0.44, 0),
        local(side, 1.27, 0),
        local(0.43 * side, 2.08, 0),
        local(0.35 * side, 2.8, 0),
        local(0.68 * side, 3.39, 0),
      ],
      [0.28 * s, 0.15 * s, 0.17 * s, 0.091 * s, 0.001 * s],
      pink
    )
    for (let j = 0; j < 5; j++) {
      const t = 0.1 * j
      f.rod(
        local((0.53 + t) * side, 1.85 - t, 0),
        local((0.58 + t * 2) * side, 2.32 - t, 0),
        s * 0.071,
        0.004,
        pale
      )
    }
    f.curl(
      [
        local(0.2 * side, 2.49, 0),
        local(1.37 * side, 2.09, 0),
        local(1.58 * side, 1.16, 0),
        local(1.82 * side, 1.55, 0),
      ],
      [0.14 * s, 0.084 * s, 0.045 * s, 0.004],
      pink
    )
  }
  f.rod(local(0, 1.98, 0), local(0, 4.42, 0), s * 0.36, 0.004, pink, 18)
  for (let i = 0; i < 9; i++)
    f.ring(local(0, 2.14 + i * 0.19, 0), (0.34 - i * 0.028) * s, 0.057 * s, i % 2 ? pink : pale)
  f.oval(local(0, 3.89, 0), [0.17 * s, 0.28 * s, 0.17 * s], blue)
}
export function meadow(lite) {
  const f = new Forms(),
    r = randomSeed(123456)
  // Use the very same triangulation as the impact surface in the close field.
  const lawn = (x, y, z) =>
    color(0x798638).lerp(
      color(0xc0b750),
      0.46 + 0.26 * fb(x * 0.69, z * 0.78) + 0.145 * fb(x * 5, z * 4) + 0.053 * fb(x * 32, z * 34)
    )
  const center = new T.BufferGeometry()
  center.setAttribute('position', new T.BufferAttribute(vertices, 3))
  center.setIndex(triangles)
  center.computeVertexNormals()
  f.ink(center, lawn)
  for (const side of [-1, 1]) {
    const coast = new T.PlaneGeometry(52, 23, 105, 46).rotateX(-Math.PI / 2).translate(0, 0, side * 15.5)
    const edge = new T.PlaneGeometry(22, 8, 45, 16).rotateX(-Math.PI / 2).translate(side * 16, 0, 0)
    for (const land of [coast, edge]) {
      const pos = land.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          z = pos.getZ(i)
        pos.setY(i, ground(x, z))
      }
      land.computeVertexNormals()
      f.ink(land, lawn)
    }
  }
  for (let i = 0; i < 116; i++) {
    const x = r(-54, 54),
      z = r(-42, -24),
      h = r(3, 8)
    f.oval([x, -0.4, z], [r(2, 6), h, r(2, 6)], i % 3 ? 0x50748a : 0x619793, [0, 0, r(-0.86, 0.86)], 10)
  }
  spire(f, 0.65, 0.34, -19, 2.21)
  spire(f, 12, 0.54, -16, 1.68)
  spire(f, -16, 0.49, -14, 1.26)
  for (let i = 0; i < 35; i++) {
    const a = (TAU * i) / 35,
      rho = r(8, 22)
    const x = Math.sin(a) * rho,
      z = Math.cos(a) * rho
    if (z < -6 && Math.abs(x) < 6) continue
    const y = ground(x, z),
      h = r(1.12, 4.25)
    f.rod([x, y - 0.3, z], [x + 0.11, y + h, z], h * 0.047, 0.03, 0x5a4531)
    for (let k = 0; k < 20; k++) {
      const b = k * 2.4,
        q = h * r(0.026, 0.25),
        dx = q * Math.sin(b),
        dz = q * Math.cos(b)
      const top = y + h * (1.12 + r(-0.29, 0.19)) - q * 0.79
      if (k % 3 === 0) f.rod([x + 0.045, y + 0.56 * h, z], [x + dx, top, z + dz], 0.054, 0.015, 0x51412d)
      f.oval(
        [x + dx, top, z + dz],
        [h * 0.19, h * r(0.19, 0.38), h * 0.17],
        [0x28493b, 0x355336, 0x3d613c, 0x61702e, 0x666d37][k % 5],
        [0, 0, dx * 0.25],
        8,
        0.018
      )
    }
  }
  for (let j = 0; j < (lite ? 83 : 138); j++) {
    const x = r(-5.5, 5.5),
      z = r(-4.8, 3.4)
    if (z > -0.53 && z < 1.12 && x > -2.2 && x < 1.3) continue
    herb(f, x, ground(x, z) - 0.026, z, r(0.095, 0.34), j)
  }
  for (let i = 0; i < (lite ? 1000 : 3200); i++) {
    const x = r(-5, 5),
      z = r(-4, 3),
      s = r(0.018, 0.093),
      y = ground(x, z) - 0.012
    if (z > -0.38 && z < 0.65 && Math.abs(x) < 1.8) continue
    f.rod([x, y, z], [x + s * 0.38, y + s, z + s * 0.31], 0.007, 0.0002, i % 2 ? 0x687634 : 0xb4ac48, 3)
  }
  // Broken bands of reflected light on the lake beyond the bank.
  f.box([0, 0.023, -10], [24, 0.018, 10], 0x7eaaa2)
  for (let i = 0; i < 480; i++) {
    const x = r(-9, 9),
      z = r(-15, -5)
    f.oval([x, 0.041, z], [r(0.063, 0.53), 0.006, r(0.008, 0.044)], i % 3 ? 0xa7bcb0 : 0x588c94, [], 6)
  }
  return f.mesh()
}
