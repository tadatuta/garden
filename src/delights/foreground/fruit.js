import * as T from 'three'
import { Forms } from '../../forms.js'
import { color, TAU } from '../../paint.js'
import { bramble } from '../../world/fruits.js'

const { cos, sin } = Math
const stem = 0x4a5222,
  ochre = 0xb69445
const varnish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71, side: T.DoubleSide })
const paint = new T.Color()
export function attach(owner, joint, name, model, centre) {
  const mesh = model.mesh(varnish)
  const c = mesh.geometry.attributes.color
  for (let j = 0; j < c.count; j++) {
    paint.fromBufferAttribute(c, j).convertSRGBToLinear()
    c.setXYZ(j, paint.r, paint.g, paint.b)
  }
  mesh.name = name
  mesh.position.copy(centre)
  owner.userData.attach(joint, new T.Group()).attach(mesh)
  return mesh
}
function leaf(m, x, y, z, a, r) {
  const v = (d, h) => [x + d * cos(a) * r, y + h * r, z + d * sin(a) * r]
  m.curl(
    [v(0, 0), v(0.44, 0.18), v(0.8, 0.1), v(1, -0.18)],
    [0.02 * r, 0.149 * r, 0.104 * r, 0.001],
    stem,
    12,
    5
  )
  m.curl(
    [v(0, 0.04), v(0.4, 0.33), v(0.71, 0.23), v(1, -0.18)],
    [0.013 * r, 0.024 * r, 0.009 * r, 0.001],
    ochre,
    12,
    4
  )
}
function stone(m, x, y, z, r, tint = 0xb52c15) {
  m.oval(
    [x, y, z],
    [r, r * 0.986, r],
    (u, v, w) =>
      color(tint).multiplyScalar(
        0.84 + (0.27 * (v - y)) / r + (0.09 * (w - z)) / r + 0.06 * cos(u * 25 + v * 8)
      ),
    [],
    23
  )
  m.oval(
    [x - 0.275 * r, y + 0.53 * r, z + 0.79 * r],
    [0.09 * r, 0.129 * r, 0.028 * r],
    0xffdab0,
    [-0.51, -0.26, -0.5],
    12
  )
  m.oval([x, y + r * 0.987, z], [0.135 * r, 0.042 * r, 0.142 * r], 0x561e12, [], 11)
}
export function palm(g, side = 'Left') {
  const joint = (n) => g.userData.joint(side + 'Hand' + n)
  return joint('Middle2').lerp(joint('MiddleEnd'), 0.5)
}
export function cherry(g, side, r = 0.134, dye) {
  const m = new Forms()
  stone(m, 0, r * 0.85, 0, r, dye)
  m.curl(
    [
      [0, r * 1.8, 0],
      [0.12 * r, 2.64 * r, 0],
      [0.83 * r, 3.19 * r, 0],
    ],
    [r * 0.054, r * 0.04, 0.001],
    stem,
    10,
    5
  )
  attach(g, side + 'Hand', 'Вишня между пальцами', m, palm(g, side))
}
export function pair(g, single = false) {
  const m = new Forms()
  const r = g.userData.height * 0.043
  for (const d of single ? [0] : [-1, 1]) {
    const x = d * 1.01 * r
    stone(m, x, r, 0, r)
    m.curl(
      [
        [x, 1.96 * r, 0],
        [x * 0.88, 2.81 * r, 0],
        [0, 4.8 * r, 0.24 * r],
      ],
      [0.069 * r, 0.05 * r, 0.03 * r],
      stem,
      12,
      5
    )
  }
  leaf(m, 0, 4.8 * r, 0.24 * r, 2.75, 2.1 * r)
  leaf(m, 0, 4.8 * r, 0.24 * r, -0.4, 1.4 * r)
  attach(
    g,
    'Head',
    'Венец из вишен',
    m,
    g.userData.joint('Head').add(new T.Vector3(0, g.userData.height * 0.091, 0))
  )
}
export function flower(g, side = 'Left', tint = 0x264f84) {
  const m = new Forms()
  const a = palm(g, side),
    b = g.userData.height * 0.087
  m.rod([0, -0.49 * b, 0], [0, b, 0], 0.012, 0.018, stem, 7)
  for (let i = 0; i < 5; i++) {
    const v = (i * TAU) / 5
    m.oval(
      [0.32 * b * sin(v), b + 0.32 * b * cos(v), 0],
      [b * 0.165, b * 0.32, b * 0.056],
      i % 2 ? tint : color(tint).multiplyScalar(1.18),
      [0.1, 0.16, -v],
      13
    )
  }
  m.oval([0, b, 0.05 * b], [0.13 * b, 0.12 * b, 0.088 * b], 0xffc766)
  leaf(m, 0, 0.3 * b, 0, 0.54, 0.94 * b)
  leaf(m, 0, -0.07 * b, 0, 2.81, 0.68 * b)
  attach(g, side + 'Hand', 'Цветок с пятью лепестками', m, a)
}
export function cluster(g, side, r = 0.75) {
  const m = new Forms()
  bramble(m, 0, r * 1.1, 0, r, 0x224872, 56)
  leaf(m, 0, 2.18 * r, 0, 1.25, 0.87 * r)
  leaf(m, 0, 2.18 * r, 0, 2.66, 0.65 * r)
  m.curl(
    [
      [0, 2.09 * r, 0],
      [0, 2.48 * r, 0],
      [-0.44 * r, 2.68 * r, 0.12 * r],
    ],
    [0.07 * r, 0.04 * r, 0.001],
    ochre,
    12,
    5
  )
  attach(g, side + 'Hand', 'Синяя гроздь', m, palm(g, side))
}
export function knapsack(g) {
  const m = new Forms()
  m.oval([0, 0, 0], [0.85, 0.95, 0.73], 0xb52c17, [], 26)
  for (let i = 0; i < 111; i++) {
    const a = 2.399 * i,
      v = 1 - (2 * (i + 0.5)) / 111,
      b = Math.sqrt(1 - v * v)
    m.oval([0.853 * b * sin(a), 0.951 * v, 0.733 * b * cos(a)], [0.017, 0.034, 0.016], 0xd89c41, [], 8)
  }
  for (let i = 0; i < 12; i++) {
    leaf(m, 0, 0.93, 0, i * 2.4, 0.56)
    const a = i * 2.4,
      c = 0.78 * cos(a),
      s = 0.48 * sin(a)
    m.curl(
      [
        [0.7 * c, -0.43, 0.7 * s],
        [0.93 * c, -0.81, 0.87 * s],
        [1.07 * c, -1.35, 1.47 * s],
      ],
      [0.02, 0.017, 0.002],
      0x76221b,
      10,
      4
    )
  }
  const p = g.userData.joint('Chest').add(new T.Vector3(0, 0.12, -0.86).applyQuaternion(g.quaternion))
  attach(g, 'Chest', 'Земляничная ноша', m, p)
}
export function pear(g) {
  const m = new Forms()
  m.lathe(
    [0, 0, 0],
    [
      [0, 0],
      [0.31, 0.1],
      [0.55, 0.44],
      [0.61, 0.82],
      [0.51, 1.1],
      [0.21, 1.53],
      [0.081, 1.72],
      [0, 1.74],
    ],
    (x, y, z) => color(0xc99848).lerp(color(0xaa4126), 0.5 + 0.45 * x),
    33
  )
  for (let i = 0; i < 27; i++) {
    const a = i * 2.4,
      h = 0.29 + 0.116 * (i % 10),
      r = 0.62 - 0.69 * (h - 0.76) ** 2
    for (let j = 0; j < 4; j++) {
      const t = (TAU * j) / 4,
        dx = 0.054 * cos(t)
      m.oval(
        [r * sin(a) + dx * cos(a), h + 0.058 * sin(t), r * cos(a) - dx * sin(a)],
        [0.041, 0.065, 0.042],
        0x215576,
        [0, a, t - 1.57],
        9
      )
    }
    m.oval([r * sin(a), h, r * cos(a)], [0.028, 0.028, 0.028], 0xf8c875)
  }
  m.curl(
    [
      [0, 1.7, 0],
      [0, 1.98, 0],
      [-0.29, 2.04, 0],
    ],
    [0.086, 0.047, 0.003],
    0x76301e,
    12,
    6
  )
  attach(g, 'RightHand', 'Груша с синими цветами', m, palm(g, 'Right'))
}
