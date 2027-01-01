import * as T from 'three'
import { Forms } from '../forms.js'
import { color } from '../paint.js'

const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 })
export function shape(name, draw) {
  const forms = new Forms()
  draw(forms)
  const o = forms.mesh(mat)
  o.name = name
  const c = o.geometry.attributes.color,
    rgb = new T.Color()
  for (let i = 0; i < c.count; i++) {
    rgb.fromBufferAttribute(c, i).convertSRGBToLinear()
    c.setXYZ(i, rgb.r, rgb.g, rgb.b)
  }
  return o
}

// The stem and the fruit live in the same coordinate system as the hand.
// All dimensions below are metres, with the bottom of the object at zero.
export function cherry(m, x, y, z, r, colour = 0xc44b23) {
  const stain = (a, b, c) =>
    color(colour).multiplyScalar(0.91 + (0.13 * (b - y)) / r + 0.05 * Math.sin(81 * a - 43 * b + 67 * c))
  m.oval([x, y + r, z], [r, r, 0.97 * r], stain, [], 18)
  m.oval(
    [x - r * 0.32, y + 1.53 * r, z + 0.79 * r],
    [r * 0.12, r * 0.18, r * 0.039],
    0xffd996,
    [0, -0.28, -0.43],
    9
  )
  m.curl(
    [
      [x, y + 1.87 * r, z],
      [x + 0.18 * r, y + 2.81 * r, z - 0.07 * r],
      [x - 0.38 * r, y + 3.72 * r, z],
    ],
    [0.092 * r, 0.063 * r, 0.025 * r],
    0x4c491c,
    12,
    5
  )
}
export function bird(m, x, y, z, s, white = false, side = 1, long = false) {
  const plumage = white ? 0xf5efd5 : 0x202025,
    shadow = white ? 0xb2ac8b : 0x151924
  const p = (a, b, c) => [x + side * s * a, y + s * b, z + s * c]
  for (const d of [-1, 1]) {
    const foot = p(0.07, 0, 0.11 * d)
    m.rod(foot, p(-0.06, 0.34, 0.11 * d), s * 0.017, s * 0.028, 0x655128, 6)
    m.rod(foot, p(0.22, -0.002, 0.115 * d), s * 0.022, s * 0.005, 0x47341b, 5)
    m.rod(p(-0.22, 0.45, 0.063 * d), p(-0.96, 0.71, 0.11 * d), s * 0.105, s * 0.016, shadow, 8)
  }
  m.oval(p(0, 0.5, 0), [0.46 * s, 0.268 * s, 0.24 * s], plumage, [0, 0, -0.28 * side], 14)
  for (const d of [-1, 1])
    for (let j = 0; j < 5; j++) {
      m.oval(
        p(-0.17 - 0.015 * j, 0.45 + 0.044 * j, d * (0.19 + 0.012 * Math.sin(j))),
        [0.39 * s, 0.045 * s, 0.057 * s],
        j % 2 ? plumage : shadow,
        [0, 0, -0.4 * side],
        11
      )
    }
  const h = long ? 1.14 : 0.77
  m.curl(
    [p(0.26, 0.45, 0), p(0.36, 0.5, 0), p(0.23, h - 0.07, 0), p(0.33, h, 0)],
    [0.18 * s, 0.11 * s, 0.075 * s, 0.11 * s],
    plumage,
    14,
    8
  )
  m.oval(p(0.33, h, 0), [0.175 * s, 0.149 * s, 0.142 * s], plumage, [], 14)
  m.rod(
    p(0.425, h, 0),
    p(white ? 1.19 : 0.73, h - (white ? 0.17 : 0.07), 0),
    0.065 * s,
    0.004 * s,
    white ? 0x3c3630 : 0x9d7633,
    9
  )
  if (white)
    m.oval(p(1.15, h - 0.16, 0), [0.091 * s, 0.023 * s, 0.038 * s], 0x372f24, [0, 0, -0.19 * side], 12)
  for (const d of [-1, 1]) {
    m.oval(p(0.394, h + 0.038, 0.123 * d), [s * 0.035, s * 0.032, s * 0.017], 0xcd892c)
    m.oval(p(0.398, h + 0.038, 0.14 * d), [s * 0.023, s * 0.021, s * 0.013], 0x141012)
  }
}
export function crown(person, type, side = 1) {
  const o = shape(
    type === 'fruit' ? 'Вишня на голове' : type === 'egg' ? 'Яйцо' : 'Птица на волосах',
    (m) => {
      if (type === 'fruit') cherry(m, 0, 0, 0, 0.103)
      else if (type === 'egg') m.oval([0, 0.131, 0], [0.23, 0.14, 0.19], 0xfff5cc, [], 22)
      else bird(m, 0, 0, 0, type === 'egret' ? 0.36 : 0.37, type === 'egret', side, type === 'egret')
    }
  )
  o.position.set(0, 0.211, 0)
  o.scale.setScalar(person.userData.height / 2.14)
  o.position.y *= o.scale.x
  person.userData.attach('Head', o)
}
export function fish(m, scale = 1) {
  const shade = (x, y, z) =>
    color(y > 0 ? 0x396476 : 0xe6dcb2).multiplyScalar(
      0.79 + 0.16 * Math.sin(52 * x + 21 * y) + 0.13 * Math.cos(83 * y)
    )
  m.oval([0, 0, 0], [0.97 * scale, 0.215 * scale, 0.162 * scale], shade, [], 28)
  for (const d of [-1, 1]) {
    m.rod(
      [-0.77 * scale, 0, 0],
      [-1.17 * scale, d * 0.24 * scale, 0],
      0.07 * scale,
      0.05 * scale,
      0x445862,
      11
    )
    m.oval(
      [0.718 * scale, 0.025 * scale, d * 0.11 * scale],
      [0.052 * scale, 0.051 * scale, 0.018 * scale],
      0xdcad69
    )
    m.oval(
      [0.719 * scale, 0.031 * scale, d * 0.125 * scale],
      [0.034 * scale, 0.032 * scale, 0.013 * scale],
      0x151621
    )
    m.curl(
      [
        [0.49 * scale, 0.123 * scale, 0.102 * d * scale],
        [0.38 * scale, 0, 0.158 * d * scale],
        [0.52 * scale, -0.134 * scale, 0.093 * d * scale],
      ],
      [0.005, 0.015, 0.003],
      0x334545,
      14,
      5
    )
  }
}
