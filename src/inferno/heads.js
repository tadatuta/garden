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
const gardenHair = material.clone()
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
// Cross sections of the crown in centimetres relative to SOMA's Head.
// Keep the front edge on the scalp and draw the fine highlights along
// the grain. The nape can fall away from it behind the ears.
const crown = new T.CatmullRomCurve3(
  [
    [0, 17.28, 0],
    [4.8, 15.9, 6.3],
    [7.69, 13, 8.91],
    [8.62, 10, 9.78],
    [8.72, 7, 9.89],
    [8.26, 3, 9.5],
    [7.64, -1, 8.7],
    [6.52, -4.2, 6.96],
  ].map((p) => new T.Vector3(...p))
)
function locks(m, tone, style, long, portrait, daylight) {
  const debtor = portrait === 'debtor',
    cropped = portrait === 'blind' || portrait === 'lover',
    curly = daylight && tone === hair.black,
    witness = portrait === 'witness'
  const stain = (x, y, z) =>
    color(tone).multiplyScalar(
      0.94 + 0.14 * cos(x * 3.1 + z * 2.7 + y * 0.46) + 0.092 * sin(5.81 * x - 4 * z)
    )
  const section = (a, t, rise = 0) => {
    const f = Math.max(0, cos(a))
    const end =
      0.97 -
      0.32 * f ** 0.4 -
      (long ? 0.4 : cropped ? 0.32 : 0.308) * f ** 2 +
      0.013 * cos(9 * a + style) +
      0.008 * sin(16 * a) +
      (witness ? 0.085 * cos(5 * a) * f ** 4 : daylight && long ? 0.035 * f ** 4 : 0)
    const { x, y, z } = crown.getPoint(end * t)
    const b = a + 0.041 * sin(7 * t + style) + 0.019 * cos(13 * t + a * 3)
    return [(x + rise) * sin(b), y + rise * 0.36, 0.69 + (z + rise) * cos(b)]
  }
  const n = 64,
    k = 16
  const geo = new T.PlaneGeometry(1, 1, n, k)
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++)
      geo.attributes.position.setXYZ(j * (n + 1) + i, ...section((2 * PI * i) / n, j / k))
  geo.computeVertexNormals()
  m.ink(geo, stain)
  if (witness) {
    // The witness in the grotto has a widow's peak and dark curls
    // falling beside both cheeks. Fan out from behind each ear.
    for (const d of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const theta = d * (1.19 + j * 0.194)
        const anchor = section(theta, 0.7, 0.08)
        const tress = Array.from({ length: 24 }, (_, i) => {
          const t = i / 23,
            wave = 2 * PI * t * (2.75 + 0.033 * j) + j * 1.44
          const r = 0.13 + 0.92 * t
          return [
            anchor[0] + d * (1.32 * sin(t * PI * 0.86) + r * cos(wave)),
            anchor[1] - t * (25 + 4 * sin(j * 1.59)) + 0.49 * sin(wave),
            anchor[2] - 0.63 * t + r * sin(wave),
          ]
        })
        const hue = color(tone).multiplyScalar(0.64 + 0.21 * sin(j * 1.41))
        m.curl(tress, [0.45, 0.89, 1.02, 0.98, 0.71, 0.01], () => hue, 36, 7)
        const edge = tress.map(([x, y, z], k) => [x + d * 0.25, y, z + 0.81 * sin((PI * k) / 23) ** 0.6])
        m.curl(edge, [0.01, 0.067, 0.049, 0.005], 0x71472b, 36, 4)
      }
  }
  for (let i = 0; i < 48; i++) {
    const a = (2 * PI * i) / 48
    const path = Array.from({ length: 12 }, (_, j) => section(a, j / 11, 0.048))
    const back = T.MathUtils.smoothstep(-cos(a), -0.56, 0.26)
    const length =
      back *
      (curly ? 0 : witness ? 21 : cropped ? 1 : long ? (daylight ? 11 : 17) : 2 + style * 1.7) *
      (1 + 0.13 * sin(17 * i))
    const tip = path.at(-1)
    if (curly) {
      for (let j = 1; j <= 4; j++) {
        const [x, y, z] = section(a + 0.04 * sin(i * 7 + j), 0.24 * j + 0.02 * sin(i + j * 3), 0.32)
        const r = 0.82 + 0.19 * sin(i * 4.85 + j)
        m.oval([x, y, z], [r, 1.16 * r, r], stain, [], 7)
      }
      continue
    }
    if (length > 1) {
      for (let j = 1; j <= 6; j++) {
        const t = j / 6
        path.push([
          tip[0] + t * (0.94 * sin(a) + (witness ? 1.14 : 0.66) * sin(i + t * (witness ? 14 : 6))),
          tip[1] - length * t,
          tip[2] - t * length * 0.16 + (witness ? 1.27 : 0.52) * sin(i + 11 * t) * t,
        ])
      }
    } else if (debtor && cos(a) > 0.68) {
      // Keep a separate sampling budget for the short, curved fringe.
      const tendril = Array.from({ length: 9 }, (_, j) => {
        const t = j / 8
        return [
          tip[0] - 0.64 * t + 0.39 * sin(5.6 * t),
          tip[1] - t * (1.35 + 0.64 * sin(23 * i)),
          tip[2] + 0.23 * sin(t * PI) + 0.78 * t,
        ]
      })
      m.curl(tendril, [0.096, 0.078, 0.055, 0.003], stain, 22, 6)
    }
    if (length > 1 && i % 2 === 0) m.curl(path, [0.02, 0.33, 1.17, 0.91, 0.035], stain, 21, 7)
    if (daylight && long && i % 3 !== 0) {
      const grain = Array.from({ length: 17 }, (_, j) =>
        section(a + 0.052 + 0.026 * sin(j * 0.35 + i), j / 16, 0.076)
      )
      const umber = color(tone).multiplyScalar(0.49 + 0.16 * cos(i * 0.74))
      m.curl(grain, [0.012, 0.071, 0.098, 0.02], () => umber, 18, 4)
    }
    const light = color(tone).multiplyScalar(i % 3 === 0 ? 1.55 : 1.24)
    m.curl(path, [0.009, 0.089, 0.13, debtor ? 0.088 : 0.026, 0.002], () => light, path.length + 2, 4)
  }
}
export function headdress(o, id, daylight = false) {
  const shade = ['debtor', 'blind'].includes(o.portrait)
    ? 'dark'
    : (o.hair ?? ['dark', 'black', 'auburn', 'gold', 'dark', 'bald'][id % 6])
  const hat = o.hat
  const key = [
    daylight,
    o.demon,
    hat,
    shade,
    o.portrait,
    o.female,
    id % 3,
    o.demon ? o.skin : hat ? o.cloth : 0,
  ].join('/')
  if (cache.has(key)) return cache.get(key).clone()
  const m = new Forms()
  if (o.demon) mask(m, o.demon, o.skin)
  else if (shade !== 'bald' && !['hood', 'helmet'].includes(hat))
    locks(
      m,
      daylight && shade === 'gold' ? 0xc49746 : (hair[shade] ?? hair.dark),
      id % 3,
      o.female,
      o.portrait,
      daylight
    )
  // The native lip rings separate with Jaw. Stop light passing through
  // the hollow mesh at the back of the mouth, behind both rims.
  if (o.jaw) m.oval([0, -2.79, 7.02], [2.46, 1.96, 1.02], 0x210f0c, [], 18)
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
  const mesh = m.mesh(daylight ? gardenHair : material)
  const c = mesh.geometry.attributes.color,
    p = new T.Color()
  for (let i = 0; i < c.count; i++) {
    p.fromBufferAttribute(c, i).convertSRGBToLinear()
    c.setXYZ(i, p.r, p.g, p.b)
  }
  cache.set(key, mesh)
  return mesh.clone()
}

// The long golden falls in the pool pass behind the shoulder blades.
// The first section follows Head, the ends follow the spine. Build both
// poses in bind centimetres to use the same breath as the body.
export function mantle(spec, unit, start, joints, origin) {
  const tone = spec.hair === 'auburn' ? 0xa76632 : 0xc49746
  function fall(end) {
    const m = new Forms()
    const at = (bone, x, y, z) => {
      const from = start[bone],
        to = joints[bone]
      return new T.Vector3(x, y, z)
        .applyQuaternion(end ? to.delta : from.q)
        .add(end ? to.point.clone().sub(origin) : from.p.clone().divideScalar(unit))
        .toArray()
    }
    for (let i = 0; i < 23; i++) {
      const f = (i - 11) / 11,
        wave = sin(i * 7.3)
      const angle = 1.23 * f
      const spread = f * (10.6 + 0.56 * wave)
      const path = [
        at('Head', 7.4 * sin(angle), 5, 0.3 - 8.7 * cos(angle)),
        at('Head', 8.6 * sin(angle), 0, 0.3 - 9.6 * cos(angle)),
        at('Neck1', spread * 0.92, 1, -8.2 - 2.6 * cos(angle)),
        at('Chest', spread + 0.66 * wave, 1, -12.7 + 0.38 * wave),
        at('Spine2', spread - 0.47 * wave, -3, -14 + 0.87 * wave),
        at('Spine1', spread + wave, -4, -13.6 + 0.46 * wave),
        at('Hips', spread + wave * 1.3, 4 + 7 * f * f + 4 * wave, -15.2),
      ]
      const strand = color(tone).multiplyScalar(0.88 + 0.14 * wave)
      m.curl(path, [0.53, 1.26, 1.42, 1.27, 1.13, 0.84, 0.012], () => strand, 27, 6)
      const light = color(i % 3 ? 0xe1b665 : 0xf9df94)
      m.curl(
        path.map(([x, y, z], k) => [x, y, z - [0.4, 1, 1.32, 1.13, 1, 0.68, 0][k]]),
        [0.02, 0.094, 0.148, 0.087, 0.022, 0.003],
        () => light,
        29,
        4
      )
    }
    return m.mesh(gardenHair).geometry
  }
  const geo = fall(false)
  geo.morphAttributes.position = [fall(true).attributes.position]
  const c = geo.attributes.color,
    ink = new T.Color()
  for (let i = 0; i < c.count; i++) {
    ink.fromBufferAttribute(c, i).convertSRGBToLinear()
    c.setXYZ(i, ink.r, ink.g, ink.b)
  }
  const mesh = new T.Mesh(geo, gardenHair)
  mesh.name = 'Пряди за плечами'
  mesh.scale.setScalar(unit)
  return mesh
}
