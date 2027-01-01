import * as T from 'three'
import { Forms } from '../forms.js'
import { color } from '../paint.js'
const { sin, cos, PI } = Math
const hair = { auburn: 0x743823, dark: 0x452818, gold: 0xb77b34, gray: 0x9a8973, black: 0x231e1a }
const brass = 0xc2954d,
  iron = 0x434040,
  soot = 0x181514,
  milk = 0xf3d99e
const cache = new Map()
const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79, side: T.DoubleSide })
function mask(m, kind, fur) {
  const bird = kind === 'bird',
    frog = kind === 'frog',
    hare = kind === 'hare',
    pig = kind === 'pig'
  const long = bird ? 19 : frog ? 9 : hare ? 10 : pig ? 14 : 16
  const skin = (x, y, z) =>
    color(fur).multiplyScalar(0.86 + 0.18 * cos(3 * x + y * 0.25 - z * 0.87) + 0.13 * sin(4 * z + x))
  m.oval([0, -6, -1], [7, 7.4, 7.6], skin, [], 15)
  m.oval([0, 4, -0.4], [frog ? 11 : 8.7, 10, 9.1], skin, [], 19)
  m.oval([0, 1, 6], [frog ? 10 : 6.1, 4.6, 6.4], skin, [0.11, 0, 0], 16)
  if (bird) {
    m.curl(
      [
        [0, 5, 5],
        [0, 4, 11],
        [0, 2, long],
        [0, -2, long + 3],
        [0, -4, long + 2],
      ],
      [5, 3.8, 1.8, 1.1, 0.08],
      0xd29339,
      16,
      10
    )
    m.rod([0, -0.8, 7], [0, -1, long], 3, 0.21, 0x9c5924, 10)
  } else if (frog) {
    m.oval([0, 1, 8], [10, 1.95, 4.8], 0x471b1b, [], 16)
    m.oval([0, -1.8, 6], [9.1, 2.13, 6.45], skin, [], 16)
    m.curl(
      [
        [-9, 0.5, 9],
        [-5, -0.45, 12],
        [0, -0.7, 13],
        [5, -0.45, 12],
        [9, 0.5, 9],
      ],
      [0.2, 0.73, 0.94, 0.73, 0.2],
      0x993f29,
      14,
      6
    )
  } else {
    m.rod([0, 2, 4], [0, 1, long], 6, pig ? 3.9 : 2, skin, 16)
    m.oval([0, 1, long], [pig ? 4.6 : 2.8, pig ? 3.3 : 1.9, 1.8], pig ? 0xc78476 : soot, [], 13)
    m.oval([0, -1.7, 9], [4, 1.85, long - 8], 0x461c18, [0.18, 0, 0], 14)
    m.rod([0, -2.4, 5], [0, -3.1, long - 1], 3.87, 1.48, skin, 13)
  }
  for (const d of [-1, 1]) {
    const x = d * (frog ? 6.7 : 5.2)
    m.oval([x, 6.8, 6], [3.4, 3.6, 3.6], skin, [], 12)
    m.oval([x, 6.44, 8.5], [2.5, 2.1, 1.6], soot, [], 13)
    m.oval([x, 6.25, 9.3], [2, 1.63, 1.09], brass, [], 12)
    m.oval([x - 0.4, 6.2, 10.19], [0.89, 1.34, 0.47], soot, [], 10)
    m.oval([x - 0.68, 6.89, 10.59], [0.33, 0.34, 0.15], milk, [], 8)
    if (bird || frog) continue
    if (pig) m.oval([d * 1.77, 1, long + 1.62], [0.74, 1.04, 0.4], 0x592928)
    if (kind === 'horns') {
      m.curl(
        [
          [d * 4, 10, -1],
          [d * 9, 16, -4],
          [d * 8, 20, -6],
          [d * 6, 23, -1],
        ],
        [3.4, 1.95, 1.1, 0.04],
        milk,
        17,
        9
      )
    } else {
      const length = hare ? 16 : pig ? 5 : kind === 'rat' ? 4 : 7
      const ang = -d * (hare ? 0.2 : 0.51)
      m.oval([d * 7, 9 + length * 0.69, -1], [3.8, length, 2.3], skin, [-0.16, 0, ang], 14)
      m.oval([d * 7, 9 + length * 0.69, 0.34], [2.4, length * 0.82, 1.1], 0x87463b, [-0.16, 0, ang], 12)
    }
    if (!pig) m.rod([d * 2.8, 0.13, long - 3], [d * 2.5, -3.3, long - 3], 0.75, 0.07, milk, 7)
    if (hare || kind === 'rat')
      for (let i = 0; i < 4; i++)
        m.rod([d * 2.3, 0.5, long - 1], [d * (9 + i), i * 1.5 - 3, long + 1], 0.135, 0.018, 0xb28e62, 4)
  }
}
function locks(m, tone, style, long) {
  const stain = (x, y, z) =>
    color(tone).multiplyScalar(0.96 + 0.17 * cos(4 * x + z * 0.8 + y * 0.4) + 0.13 * sin(2 * y - 3 * z))
  // The hairline recedes towards the temples. The nape is tucked under
  // the occiput; individual ochre strokes pick out the turn of each lock.
  m.oval([0, 8.9, -0.28], [8.87, 8.46, 10.72], stain, [-0.31, 0, 0], 20)
  for (let i = 0; i < 24; i++) {
    const a = (i - 11.5) * 0.257,
      d = sin(a),
      z = cos(a)
    const f = Math.max(0, z)
    const length = long ? 15 : style === 0 ? 2 : style === 1 ? 6 : 4
    const drop = 7.4 + (length + 10) * (1 - f ** 3) + 1.24 * sin(i * 6.9)
    const path = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        phi = Math.min(1.48, t * drop * 0.123)
      const wave = sin(11 * t + i * 0.8) * 0.42
      path.push([
        d * (8.81 + wave) * sin(phi) + 0.64 * cos(7 * t) * t,
        17.45 - t * drop,
        -0.94 + z * (10.2 + 2.76 * f + wave) * sin(phi) - Math.max(0, t * drop - 14) * 0.22,
      ])
    }
    if (f > 0.75) path.splice(10)
    m.curl(path, [0.4, 1.45, 1.55, 1.1, 0.08], stain, 14, 6)
    if (i % 2 === 0)
      m.curl(
        path.map(([x, y, w]) => [x + 1.36 * d, y + 0.26, w + 1.22 * z]),
        [0.04, 0.21, 0.135, 0.02],
        color(tone).multiplyScalar(1.91).getHex(T.LinearSRGBColorSpace),
        12,
        4
      )
  }
}
export function headdress(o, id) {
  const shade = o.hair ?? ['dark', 'black', 'auburn', 'gold', 'dark', 'bald'][id % 6]
  const hat = o.hat
  const key = [o.demon, hat, shade, o.female, id % 3, o.demon ? o.skin : hat ? o.cloth : 0].join('/')
  if (cache.has(key)) return cache.get(key).clone()
  const m = new Forms()
  if (o.demon) mask(m, o.demon, o.skin)
  else if (shade !== 'bald' && !['hood', 'helmet'].includes(hat))
    locks(m, hair[shade] ?? hair.dark, id % 3, o.female)
  if (hat === 'helmet' || hat === 'cap') {
    const metal = hat === 'helmet'
    const dye = metal ? iron : (o.cloth ?? 0x9c3828)
    m.oval([0, 9, -2], [10, metal ? 9 : 8, 11], dye, [], 19)
    m.oval([0, 9, -2], [metal ? 13 : 11, 1.03, metal ? 14 : 12], dye, [], 21)
    m.ring([0, 9, -2], metal ? 12.92 : 11, 0.35, brass, undefined, 26)
    if (metal) {
      m.rod([0, 15, -2], [0, 21, -4], 3.7, 0.24, iron, 12)
      m.rod([0, 9, 9], [0, 1, 11], 1, 0.5, brass, 7)
      for (let i = 0; i < 12; i++)
        m.oval([10.4 * sin(i * 0.52), 10, 11.1 * cos(i * 0.52) - 2], [0.47, 0.46, 0.47], brass, [], 7)
    }
  } else if (hat === 'hood') {
    const dye = o.cloth ?? 0x573f37
    m.oval([0, 6, -5.9], [10.86, 13.89, 9.9], dye, [], 18)
    m.curl(
      [
        [0, 11, -3],
        [0, 19, -5],
        [2, 24, -9],
        [4, 21, -17],
      ],
      [9, 5, 2, 0.25],
      dye,
      14,
      10
    )
    for (const d of [-1, 1])
      m.curl(
        [
          [0, 12, 6],
          [d * 7, 9, 4],
          [d * 9, 0, 2],
          [d * 9, -9, -1],
        ],
        [2.7, 2, 2.6, 3.6],
        dye,
        14,
        8
      )
  } else if (hat === 'blindfold') {
    m.oval([0, 5, -0.8], [9, 2.3, 10.9], 0xe9dbb9, [0, 0, 0.1], 19)
    m.curl(
      [
        [-8, 5, -4],
        [-12, 4, -6],
        [-13, -2, -7],
        [-16, -4, -5],
      ],
      [2, 1.5, 1, 0.3],
      milk,
      10,
      6
    )
  } else if (hat === 'crown') {
    m.ring([0, 11, -2], 10, 1.4, brass, undefined, 26)
    for (let k = 0; k < 9; k++)
      m.rod(
        [10 * sin(k * 0.698), 11, 10 * cos(k * 0.698) - 2],
        [11 * sin(k * 0.698), 17, 11 * cos(k * 0.698) - 2],
        1.31,
        0.12,
        brass,
        7
      )
  }
  if (!m.shapes.length) return new T.Group()
  const mesh = m.mesh(material)
  const c = mesh.geometry.attributes.color,
    p = new T.Color()
  for (let i = 0; i < c.count; i++) {
    p.fromBufferAttribute(c, i).convertSRGBToLinear()
    c.setXYZ(i, p.r, p.g, p.b)
  }
  cache.set(key, mesh)
  return mesh.clone()
}
