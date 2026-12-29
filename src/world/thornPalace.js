import { hoopRider, fruitBearer } from './thornFigures.js'
// Rightmost of the five gardens, atlas tiles 26,42,58,74 and 90.
// X(1206), Z(313) is the game anchorage. In the painting the tip of the
// red needle is at (1186,55), the foot of the blue rock at (1203,343).
import { Vector3, Group } from 'three'
import { Model } from './art.js'
import { blend, rings, sweep } from './sculpt.js'
import { clamp, color, TAU } from '../paint.js'
import { cueOffset } from './events.js'

const { sin, cos, abs } = Math
const pale = 0xf1e8ca,
  shadow = 0x102034,
  garnet = 0x81302d
const flake = (x, y, z) =>
  sin(x * 4 + y * 3.61 + z) * cos(y * 5 - z * 2) + 0.55 * sin(x * 9 - y + z * 3.1)

// Start deep in the mouth around the foremost spine, turn over the
// broken rim and close behind the rock. The opening is off the axis of
// the sphere. Its slope and the shape of the back are reconstructions.
function rock(m) {
  const n = m.world.cpu ? 72 : 112,
    steps = m.world.cpu ? 20 : 34
  const section = (j, t) => {
    const a = cos(t),
      b = -sin(t)
    const rim = 1 + 0.12 * sin(3 * t + 0.8) + 0.09 * sin(7 * t) + 0.042 * cos(11 * t)
    const angle = clamp((j - 6) / steps) * Math.PI
    const lobe =
      1 +
      0.036 * sin(5 * t + 1.7 * angle) +
      0.022 * cos(9 * t - 0.4 * angle) +
      0.015 * sin(14 * t + angle)
    const r = j < 6 ? [0, 0.62, 0.83, 0.91, 0.978, 1][j] : cos(angle)
    const f = sin(angle)
    const u = Math.max(r, 0)
    let x = 1.38 * u * u + a * (1.24 * rim * u * u + 5.25 * f * lobe)
    const y = 4.03 + 0.03 * u + b * (1.31 * rim * u * u + (b > 0 ? 5.03 : 5.55) * f * lobe)
    const depth = j < 6 ? [1.06, 1.3, 2.4, 3.53, 4.23, 4.46][j] : 4.53

    let z = r * (depth + u * (-0.38 * a + 0.095 * sin(4 * t))) + 0.21 * sin(t * 6 + angle) * f
    // Flare out below the water line, keeping the original swimming
    // clearance. A dark notch runs back under the low overhang.
    const foot = clamp((3.95 - y) * 0.78)
    const radius = Math.hypot(x, z)
    const round = 5.23 * Math.sqrt(clamp(1 - ((y - 4.03) / 5.56) ** 2))
    const roll = clamp((j - 6) / 3) * clamp((7.5 - y) * 0.6) * clamp((6 + steps - j) / 3)
    const flare =
      1 + roll * ((round * (1 + 0.054 * foot)) / Math.max(0.01, radius) - 1) * (0.62 + 0.34 * foot)
    const k = Math.min(flare, 4.81 / Math.max(0.01, radius) + (1 - foot) * 2.4)
    x *= k
    z *= k
    const cave = clamp((2.55 - y - 1.19 * abs(x + 1.41)) * 1.01)
    z -= Math.max(0, z) * cave * 0.59
    return [x, y, z]
  }
  const blue = (x, y, z, i) => {
    const glint = clamp(0.97 - Math.hypot(x + 0.27, y - 4.16, z - 4.65) * 0.7)
    const light = clamp(0.16 + y * 0.076 - x * 0.061 + flake(x, y, z) * 0.041)
    const shade = clamp((2.91 - y - 1.16 * abs(x + 1.41)) * 0.76) * clamp(z)
    const face = color(0x092842)
      .lerp(color(0x2e7498), light)
      .lerp(color(0xa0c4c9), light ** 5 * 0.64 + glint * 0.87)
      .lerp(color(0x0b1118), shade)
    return color(0x071421).lerp(face, clamp((i / n - 3.55) * 0.49))
  }
  rings(m, steps + 7, n, section, blue)
}

function spur(m, root, tip, dark) {
  const side = dark ? 0x16415c : 0x5086a3
  const axis = new Vector3(...tip).sub(new Vector3(...root)).normalize()
  const up = new Vector3(0, 1, 0).addScaledVector(axis, -axis.y).normalize()
  const size = (t) => 0.34 * (1 - t) ** 0.72
  const at = (t, h = 0) => new Vector3(...blend(root, tip, t)).addScaledVector(up, h).toArray()
  const glaze = (x, y, z) => {
    const v = new Vector3(x, y, z).sub(new Vector3(...root))
    return color(shadow)
      .lerp(color(side), clamp(0.64 + 1.6 * v.dot(up)))
      .lerp(color(0xc3d3c7), clamp(v.dot(up) * 1.6))
  }
  sweep(
    m,
    [-0.22, 0, 0.34, 0.65, 0.86, 1].map((t) => [...at(t), size(t)]),
    glaze,
    m.world.cpu ? 8 : 14
  )
  // Two irregular rows of hard pale nodules along the ridges.
  const lateral = new Vector3().crossVectors(up, axis)
  const count = m.world.cpu ? 15 : 22
  for (let i = 0; i < count; i++) {
    const t = 0.152 + (0.81 * i) / count
    const p = new Vector3(...at(t, size(t) * 0.86)).addScaledVector(
      lateral,
      size(t) * (i % 2 ? 0.37 : -0.37)
    )
    const s = (1 - t * 0.81) * (0.147 + 0.024 * sin(23 * i))
    m.oval(p.toArray(), [s, s * 1.11, s], i % 3 ? glaze : 0x918979, [], 7)
    if (!m.world.cpu && i % 3 !== 2)
      m.oval(p.addScaledVector(up, s * 0.93).toArray(), [s * 0.46, s * 0.32, s * 0.49], pale, [], 5)
  }
  return (t) => at(t, size(t) * 0.86 + 0.14 * (1 - t * 0.81))
}

function spines(m) {
  const mist = (x, y, z) =>
    color(0x113557).lerp(
      color(0x76abc0),
      clamp(0.22 + 0.13 * (y - 5) - 0.105 * x + 0.058 * flake(x, y, z))
    )
  // Left socket is a raised flange, while the right spine grows from
  // the wall inside the cavity.
  for (const s of [1, -1]) {
    m.oval([-3.19, 5.04, s * 3.25], [1.39, 1.65, 1.17], mist, [0, -s * 0.71, 0], 26)
    m.oval([-3.71, 5.04, s * 3.91], [0.75, 1.54, 0.36], mist, [0, -s * 0.71, 0], 24)
    const perch = spur(m, [-3.72, 5.09, s * 3.94], [-9.45, 5.66, s * 6.45], false)
    if (s > 0) wader(m, perch(0.52), 1, false)
    const a = [s * 3.52, 7.11, -0.16],
      b = [s * 5.17, s > 0 ? 7.91 : 9.14, -0.27]
    m.rod(a, b, 0.42, 0.34, s > 0 ? 0x153754 : mist, 16)
    m.rod(b, blend(a, b, 1.63), 0.226, 0.003, shadow, 12)
  }
  const perch = spur(m, [0.42, 3.6, 1.69], [4.43, 5.36, 8.76], true)
  wader(m, perch(0.43), -1, false)
  wader(m, perch(0.67), -1, true)
  const right = spur(m, [4.38, 3.26, -0.19], [8.61, 3.17, -0.56], true)
  wader(m, right(0.38), 1, false)
  spur(m, [0.45, 4.36, -3.64], [4.6, 5.76, -8.09], true)
}

// The pale birds on the prongs have long folded necks and spatulate bills.
function wader(m, base, d, dark) {
  const p = (x, y, z = 0) => [base[0] + d * x, base[1] + y, base[2] + z]
  const body = dark ? 0x414341 : 0xd9d9bc,
    legs = dark ? 0x847a6a : 0x868574
  for (const s of [-1, 1]) {
    m.rod(p(-0.06 * s, -0.151, 0.035 * s), p(0.05 * s, 0.51, 0.056 * s), 0.017, 0.026, legs, 6)
    m.rod(p(-0.06 * s, -0.096, 0.035 * s), p(0.13 - 0.06 * s, -0.132, 0.035 * s), 0.023, 0.005, legs, 6)
  }
  m.oval(p(0, 0.62), [0.19, 0.36, 0.154], body, [0, 0, -d * 0.54], 12)
  m.oval(p(-0.07, 0.61, 0), [0.13, 0.36, 0.178], dark ? shadow : 0xa9b2a0, [0, 0, -d * 0.69], 10)
  const h = dark ? 0.81 : 1.17
  m.curl([p(0.08, 0.68), p(0.26, 0.88), p(0.28, h), p(0.43, h)], [0.11, 0.049, 0.052, 0.057], body, 14)
  m.oval(p(0.45, h), [0.105, 0.073, 0.075], body, [], 10)
  m.oval(p(0.487, h + 0.022, 0.059), [0.021, 0.021, 0.021], shadow, [], 6)
  m.oval(p(0.487, h + 0.022, -0.059), [0.021, 0.021, 0.021], shadow, [], 6)
  const end = p(0.96, h - (dark ? 0.395 : 0.08))
  m.rod(p(0.51, h), end, 0.026, 0.013, legs, 7)
  m.oval(end, [0.074, 0.029, 0.038], body, [0, 0, -d * (dark ? 0.7 : 0.23)], 8)
}

function colonnade(m) {
  const columns = [
    [-2.16, 0.55],
    [-1.33, -1.16],
    [-0.62, 1.65],
    [1.73, 1.25],
    [2.29, -0.07],
    [1.4, -1.42],
  ]
  for (const [x, z] of columns) {
    const r = x === -0.62 ? 0.456 : 0.403
    m.lathe(
      [x, 0, z],
      [
        [0, 7.38],
        [r * 1.13, 7.42],
        [r * 1.17, 8.51],
        [r, 9.86],
        [r * 1.04, 11.48],
        [r * 1.14, 11.79],
        [r * 0.97, 12.34],
        [0, 12.36],
      ],
      (a, y, b) =>
        color(0x746657).lerp(
          color(pale),
          clamp(0.62 - 0.48 * (a - x) + 0.54 * (b - z) + 0.078 * flake(a, y, b))
        ),
      18
    )
  }
}

function rose(x, y, z) {
  const glint = clamp(0.37 + 0.18 * abs(z) - 0.26 * cos(3 * x - y) + 0.055 * flake(x, y, z))
  return color(0x9b403e)
    .lerp(color(0xe29091), glint)
    .lerp(color(0xffd7bf), glint ** 3 * 0.71)
}

// An open shell built up in two overlapping scales. The saw teeth on
// the right are continuations of both lips, not a separate fringe.
function hull(m) {
  const n = m.world.cpu ? 80 : 120
  for (let layer = 0; layer < 2; layer++) {
    rings(
      m,
      11,
      n,
      (j, t) => {
        const x = sin(t),
          z = cos(t)
        const teeth = clamp(x * 1.72) * (0.5 + 0.5 * cos(t * 40))
        const [r, h] = [
          [0, 0],
          [0.58, 0.07],
          [0.73, 0.26],
          [0.91, 0.71],
          [0.97, 1.27],
          [1, 1.9],
          [0.998, 1.96],
          [0.938, 1.85],
          [0.86, 1.29],
          [0.59, 0.46],
          [0, 0.42],
        ][j]
        const edge = clamp((h - 1.14) * 1.18)
        const width = (4.21 + layer * 0.39 + 0.41 * x) * r + edge * teeth * 0.54
        const wave = 0.22 * sin(5 * t - 0.5 * layer) + 0.23 * cos(t * 7 + layer)
        return [
          x * width,
          11.29 + layer * 1.03 + h + r * (1.07 * x * x + 0.35 * wave) + edge * (wave + teeth * 0.24),
          z * (2.78 + 0.18 * layer) * r * (1 + 0.08 * sin(4 * t)) + 0.23 * x * r,
        ]
      },
      (x, y, z, i) => {
        const row = i / n
        return rose(x, y, z)
          .lerp(color(0x8a322e), row >= 7 ? 0.37 : clamp(1.6 - row) * 0.36)
          .lerp(color(0xffe6ce), row >= 5 && row < 7 ? 0.6 : 0)
      }
    )
  }
  for (const d of [-1, 1]) {
    // A curled ear overlaps the left end of each lip.
    sweep(
      m,
      [
        [-3.21, 12.31, d * 1.03, 0.18],
        [-3.6, 13.47, d * 1.52, 0.82, 0.29],
        [-3.54, 14.2, d * 1.29, 1.04, 0.4],
        [-2.99, 15.42, d * 0.99, 0.73, 0.26],
        [-2.03, 16.38, d * 0.74, 0.04, 0.04],
      ],
      rose,
      12
    )
    m.curl(
      [
        [-3.46, 14.2, d * 1.55],
        [-3.8, 13.66, d * 1.83],
        [-3.25, 13.29, d * 2.03],
        [-2.75, 13.66, d * 2.2],
        [-3.05, 13.91, d * 2.16],
      ],
      [0.52, 0.51, 0.32, 0.22, 0.033],
      rose,
      24,
      12
    )
    const spur = [-0.37, 13.56, d * 2.77]
    m.rod(spur, [2.26, 14.04, d * 3.95], 0.138, 0.017, rose, 12)
    for (let i = 1; i <= 6; i++) {
      const a = blend(spur, [2.26, 14.04, d * 3.95], i / 8)
      m.rod(a, [a[0] + 0.13, a[1] + (i % 2 ? 0.25 : -0.19), a[2] + d * 0.12], 0.056, 0.004, garnet, 7)
    }
    const thorns = [
      [
        [-2.82, 12.62, d * 0.86],
        [-4.85, 10.12, d * 1.65],
      ],
      [
        [0.66, 12.26, d * 1.89],
        [2.73, 9.71, d * 2.87],
      ],
    ]
    for (const [a, b] of thorns) {
      m.rod(a, b, 0.147, 0.006, a[0] < 0 ? garnet : rose)
      for (let j = 1; j < 7; j++) {
        const p = blend(a, b, j / 8)
        m.rod(p, [p[0] + (j % 2 ? 0.245 : -0.245), p[1] - 0.1, p[2] + d * 0.21], 0.045, 0, garnet, 6)
      }
    }
    // Split fan above the upper edge.
    for (let j = 0; j < 6; j++) {
      const a = [2.36 + 0.25 * j, 13.03 + 0.171 * j, d * (1.41 - 0.13 * j)]
      m.curl(
        [
          a,
          [a[0] + 0.76, 15.17 + j * 0.08, a[2]],
          [a[0] + 1.1 + j * 0.14, 16.56 - j * 0.11, a[2] + d * 0.23],
        ],
        [0.29, 0.23, 0.001],
        rose,
        10,
        9
      )
    }
  }
  // A hollow trumpet, with a thorn pointing down from its elbow.
  const fork = [-4.65, 15.16, 0.86]
  m.curl(
    [[-3.33, 14.22, 0.6], [-3.84, 14.38, 0.86], fork, [-4.99, 15.62, 0.97]],
    [0.46, 0.37, 0.21, 0.19],
    rose,
    18,
    12
  )
  m.rod(fork, [-4.53, 10.39, 1.12], 0.164, 0.006, rose)
  m.rod(fork, [-2.72, 15.31, 1.42], 0.151, 0.054, rose)
  for (let j = 0; j < 6; j++)
    m.rod([-4.58, 14.31 - j * 0.55, 1], [-4.8, 14.12 - j * 0.55, 1.05], 0.08, 0.009, garnet, 7)
  for (const [a, b, r] of [
    [[-4.86, 15.47, 0.91], [-5.49, 16.28, 1.09], 0.33],
    [[-1.38, 12.72, 1.34], [-1.94, 15.64, 2.12], 0.49],
  ]) {
    // Preserve a single section frame as the wall turns back inside.
    const axis = new Vector3(...b).sub(new Vector3(...a)).normalize()
    const side = new Vector3(axis.y, -axis.x, 0).normalize()
    const normal = new Vector3().crossVectors(side, axis)
    const profile = [
      [0, 0.62],
      [0.53, 0.83],
      [1, 1],
      [1, 0.82],
      [0.6, 0.65],
      [0, 0],
    ]
    rings(
      m,
      profile.length,
      16,
      (j, t) => {
        const [position, width] = profile[j]
        return new Vector3(...blend(a, b, position))
          .addScaledVector(side, width * r * sin(t))
          .addScaledVector(normal, width * r * cos(t))
          .toArray()
      },
      (x, y, z, i) => (i >= 3 * 16 ? color(garnet) : rose(x, y, z))
    )
  }
}

function ivory(x, y, z) {
  const dusk = clamp(0.69 - 0.16 * x + 0.19 * z + 0.059 * flake(x, y, z))
  const vein = abs(sin(3.95 * x + y * 2.52 + z + 0.7 * sin(y * 3)) + cos(y * 2.21 - 3 * z))
  return color(0x695948)
    .lerp(color(0xf4e7c5), dusk)
    .lerp(color(0x407e97), clamp((0.39 - vein) * 2.36))
    .lerp(color(0xd27962), clamp(0.45 * (y - 19.53)))
}

function mast(m) {
  // The marbled shaft bears a pair of tapered drops on its left and
  // a curled blade running across the top, just below the russet ball.
  const n = m.world.cpu ? 21 : 39
  const drum = m.lathe(
    [0.04, 0, 0],
    [
      [0, 12.61],
      [1.56, 12.61],
      [1.42, 14.22],
      [1.29, 15.05],
      [1.31, 17.22],
      [1.21, 18.7],
      [1.01, 19.54],
      [0, 19.54],
    ],
    ivory,
    n
  )
  m.wash(drum, [1182, 135, 29, 36], 0.29)
  m.lathe(
    [0.17, 0, 0],
    [
      [0.92, 18.96],
      [0.93, 19.97],
      [0.82, 20.1],
      [0, 20.13],
    ],
    0x946547,
    n
  )
  m.oval(
    [0.26, 20.47, 0],
    [0.625, 0.598, 0.625],
    (x, y, z) => color(0x82382a).lerp(color(0xefbea0), clamp(0.29 - x + 0.4 * z + 0.13 * flake(x, y, z))),
    [],
    22
  )
  for (const d of [-1, 1]) {
    sweep(
      m,
      [
        [1.69, 14.28, d * 0.62, 0.04],
        [1.82, 14.63, d * 0.64, 0.67],
        [1.96, 15.55, d * 0.68, 0.84],
        [1.87, 16.35, d * 0.72, 0.61],
        [1.96, 16.79, d * 0.76, 0.016],
      ],
      ivory,
      n
    )
    m.rod([1.96, 16.61, d * 0.76], [1.97, 17.19, d * 0.76], 0.17, 0, shadow)
    m.rod([2.44, 15.97, d * 0.79], [2.97, 16.24, d * 0.83], 0.148, 0, shadow)
    const blade = [-0.51, 14.21, d * 1.23],
      tip = [-0.53, 17.75, d * 1.47]
    m.rod(blade, tip, 0.647, 0.021, ivory, n)
    // Narrow blue inclusions in the spearhead. Both zigzags lie
    // directly on the taper, disappearing into the porcelain near the tip.
    for (const sign of [-1, 1]) {
      const points = []
      for (let j = 0; j < 31; j++) {
        const t = 0.04 + 0.025 * j
        const a = sign * (1.14 * sin(t * 8.9 + 0.5) + 0.093 * sin(36 * t))
        const [x, y, z] = blend(blade, tip, t)
        const radius = 0.642 - 0.626 * t
        points.push([x + sin(a) * radius, y - 0.068 * cos(a) * radius, z + d * cos(a) * radius])
      }
      m.curl(
        points,
        points.map((_, i) => 0.037 - 0.0008 * i),
        0x49879e,
        34,
        5
      )
    }
    m.rod([0.6, 15.67, d * 1.02], [2.59, 16.13, d * 1.91], 0.53, 0.023, ivory, n)
  }
  const arch = [
    [-3.69, 16.56, 0.22],
    [-2.62, 18.34, 0.8],
    [-0.88, 19.42, 1.07],
    [1.32, 19.27, 1.06],
    [2.47, 18.87, 0.86],
    [3.17, 18.48, 0.75],
  ]
  for (let j = -2; j <= 2; j++) {
    const strip = arch.map(([x, y, z], i) => [
      x,
      y + j * 0.118 * (i === 0 || i === 5 ? 0.083 : 1),
      z - 0.057 * abs(j),
    ])
    m.curl(strip, [0.003, 0.092, 0.145, 0.13, 0.101, 0.004], j % 2 ? rose : 0xeac3ad, 32, 9)
  }
  for (const [x, y, z, r] of [
    [-1.33, 22.66, 1.31, 0.55],
    [-0.55, 21.35, 1.72, 0.46],
  ]) {
    const foot = x < -1 ? 17.32 : 18.61
    m.lathe(
      [x, 0, z],
      [
        [0, foot],
        [r * 0.72, foot + 0.12],
        [r, foot + 0.53],
        [r * 0.97, foot + 1.04],
        [r * 0.53, y - 1.04],
        [r * 0.46, y],
        [0, y + 0.15],
      ],
      ivory,
      n
    )
    m.lathe(
      [x, 0, z],
      [
        [0, y - 0.12],
        [r * 0.47, y - 0.04],
        [r * 0.71, y + 0.26],
        [r * 0.5, y + 0.71],
        [0, y + 1.1],
      ],
      0xb64e37,
      n
    )
  }
  m.rod([-1.33, 23.15, 1.31], [-1.218, 26.59, 1.13], 0.158, 0.001, garnet)
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6
    for (let k = 0; k < 4; k++) {
      const r = 0.38 - 0.039 * k
      m.oval(
        [-1.33 + sin(a) * r, 22.84 + 0.203 * k, 1.31 + cos(a) * r],
        [0.072, 0.074, 0.072],
        0xb24733,
        [],
        7
      )
    }
  }
}

function parakeet(m, base, d) {
  const p = (x, y, z = 0) => [base[0] + d * x, base[1] + y, base[2] + z]
  for (const s of [-1, 1]) {
    m.rod(p(0.02 * s, -0.092, 0.035 * s), p(0.04 * s, 0.246, 0.053 * s), 0.018, 0.025, 0x5a4d28, 6)
    m.rod(p(0.02 * s, 0.032, 0.035 * s), p(0.1 + 0.02 * s, -0.045, 0.035 * s), 0.023, 0.007, 0x625639, 6)
  }
  m.oval(p(0, 0.42), [0.22, 0.425, 0.181], 0xbabc48, [0, 0, -d * 0.38], 12)
  for (const s of [-1, 1]) {
    m.oval(
      p(-0.11, 0.399, s * 0.12),
      [0.133, 0.412, 0.067],
      s < 0 ? 0x375436 : 0x58692d,
      [0, 0, -d * 0.47],
      12
    )
    m.rod(
      p(-0.121, 0.26, s * 0.041),
      p(-0.59, -1.19, s * 0.047),
      0.072,
      0,
      s < 0 ? 0xbcac41 : 0x4d5828,
      7
    )
  }
  m.oval(p(0.173, 0.811), [0.154, 0.174, 0.14], 0x878f38, [], 12)
  for (const s of [-1, 1]) m.oval(p(0.236, 0.832, s * 0.117), [0.025, 0.025, 0.025], shadow, [], 6)
  m.curl([p(0.279, 0.79), p(0.391, 0.758), p(0.39, 0.687)], [0.067, 0.043, 0.002], 0x5f4827, 8, 6)
}

function hangingRing(m) {
  // The spar crosses the opening at its upper edge. Use its own axis
  // for the swing, so the weight always bears on the same contact.
  const anchor = new Vector3(-1.33, 20.41, 1.47)
  const mount = new Group()
  mount.rotation.set(-0.285, -0.631, 0, 'YXZ')
  const along = (t) => new Vector3(0, 0, t).applyQuaternion(mount.quaternion).add(anchor)
  const pivot = along(2.62)
  m.rod(anchor.toArray(), along(7.47).toArray(), 0.11, 0.012, rose, 14)
  const feet = along(4.16)
  feet.y += 0.052
  parakeet(m, feet.toArray(), 1)
  const w = m.world
  const hoop = new Model(w, 1206, 313, 'Синее кольцо на наклонном древке')
  const radius = 1.188,
    tube = 0.107
  const y = tube + 0.075 - radius
  hoop.ring(
    [0, y, 0],
    radius,
    tube,
    (x, y, z) => color(0x123349).lerp(color(0x448991), clamp(0.44 + 0.38 * y + z * 5)),
    [0, 0, 0],
    64
  )
  hoop.ring([0, y, 0.093], radius, 0.021, 0x87bbc0, [0, 0, 0], 64)
  const ring = hoop.place(1, 0, 0, 0)
  ring.position.set(0, 0, 0)
  mount.add(ring)
  hoopRider(w, ring)
  mount.position.copy(pivot)
  const cue = [14.4, 3.84]
  ring.userData.foley = {
    key: 'rivers/thorn-hoop',
    profile: ['creak', 6.75, 0.052, cue[0], 1.22],
    point: [0, 0.075, 0],
    cue,
  }
  w.animate.push((t) => {
    const dt = cueOffset(t, cue, cue[0] / 2)
    ring.rotation.z = 0.122 * cos((dt * TAU) / 2.4) * (0.12 + 0.88 * Math.exp(-0.29 * dt * dt))
  })
  return mount
}

export function thornPalace(w) {
  const m = new Model(w, 1206, 313, 'Сфера с шипами')
  rock(m)
  spines(m)
  colonnade(m)
  hull(m)
  mast(m)
  fruitBearer(m)
  parakeet(m, [0.97, 13.91, 3.38], -1)
  parakeet(m, [2.51, 19.12, 0.86], 1)
  const mount = hangingRing(m)
  // The dark lower lobes disappear into the bank. Seat the entire
  // assembly together, including the hoop pivot and its local sound.
  m.place(0.9, 0, 4.19 * 1.15, -1.28).add(mount)
}
