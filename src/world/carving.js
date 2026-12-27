import * as T from 'three'
import { color, TAU, clamp } from '../paint.js'
import { radial } from '../forms.js'
import { rings } from './sculpt.js'

const rose = 0xe7947a,
  blush = 0xffc7a1,
  vermilion = 0xac493f,
  gilt = 0xc69445,
  umber = 0x4a2625,
  ivory = 0xf8deb1,
  lapis = 0x266286,
  navy = 0x122f42,
  sea = 0x6297a4

// Local frame parallel to the tangent of a curved wall.
function bay(theta, r, h = 0) {
  const c = Math.cos(theta),
    s = Math.sin(theta)
  return (u, y, z = 0) => [c * u + s * (r + z), h + y, c * (r + z) - s * u]
}
function mottled(hex, gain = 1) {
  const base = color(hex)
  return (x, y, z) =>
    base
      .clone()
      .multiplyScalar(
        gain *
          (0.956 +
            0.059 * Math.sin(3.3 * y + 2 * x + Math.sin(7.8 * z)) +
            0.038 * Math.cos(9 * x - 7 * z + 3 * y))
      )
}
// Through openings in bevelled stone. Keep the original corner normals
// on each side of the edge and index for merging with the other parts.
function relief(m, shape, depth, p, theta, pigment, bevel = 0.031) {
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    curveSegments: 9,
    bevelSize: bevel,
    bevelThickness: bevel,
  })
  g.translate(0, 0, -depth * 0.5)
    .rotateY(theta)
    .translate(...p)
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  return m.ink(g, pigment)
}
function lancet(width, height, x = 0, y = 0) {
  const h = height - width * 0.67,
    b = width / 2
  const hole = new T.Path()
  hole.moveTo(x - b, y)
  hole.lineTo(x - b, y + h)
  hole.bezierCurveTo(
    x - b,
    y + h + width * 0.33,
    x - width * 0.16,
    y + height - 0.19 * width,
    x,
    y + height
  )
  hole.bezierCurveTo(
    x + width * 0.16,
    y + height - 0.19 * width,
    x + b,
    y + h + width * 0.33,
    x + b,
    y + h
  )
  hole.lineTo(x + b, y)
  hole.closePath()
  return hole
}
function flower(m, frame, y, w, dye, petals = 6) {
  const path = Array.from({ length: petals * 7 + 1 }, (_, j) => {
    const a = (TAU * j) / (petals * 7),
      r = w * (0.735 + 0.237 * Math.cos(a * petals))
    return frame(Math.sin(a) * r, y + Math.cos(a) * r, 0.043)
  })
  m.curl(path, [w * 0.076, w * 0.076], dye, petals * 11, 6)
  m.oval(frame(0, y, 0.061), [w * 0.19, w * 0.19, w * 0.19], gilt, [], 11)
}

// The rose palace is open below the balcony. Four faces share a
// perforated parapet, with individual ribs below the vault.
export function roseVault(m) {
  for (const d of [-1, 1])
    for (const e of [-1, 1]) {
      const x = 3 * d,
        z = 1.84 * e
      for (const [h, r] of [
        [0.28, 1.524],
        [0.46, 1.41],
        [4.39, 0.88],
        [4.59, 0.93],
        [4.89, 1.081],
        [5.073, 1.167],
      ]) {
        m.ring([x, h, z], r, 0.064, h === 4.59 ? gilt : blush, undefined, 37)
      }
      radial(10, (u, v, a, j) => {
        const path = [
          [1.41, 0.31],
          [1.167, 1.39],
          [0.951, 2.26],
          [0.857, 3.13],
          [0.856, 4.31],
          [1.066, 4.92],
        ].map(([r, h]) => [x + u * r, h, z + v * r])
        m.curl(path, [0.11, 0.047, 0.034, 0.061, 0.074, 0.134], j % 2 ? 0xae5550 : 0xe3a182, 22, 8)
        m.oval(
          [x + u * 1.002, 4.76, z + v * 1.002],
          [0.116, 0.27, 0.112],
          j % 2 ? rose : blush,
          [0, a, -0.12],
          13
        )
      })
      // Ribs meet at the carved boss beneath the gallery.
      m.curl(
        [
          [x, 3.21, z],
          [x * 0.85, 4.15, z * 0.85],
          [x * 0.63, 4.79, z * 0.63],
          [0, 5.253, 0],
        ],
        [0.104, 0.211, 0.126, 0.16],
        blush,
        29,
        11
      )
    }
  m.oval([0, 5.21, 0], [0.58, 0.48, 0.58], vermilion, [], 24)
  m.ring([0, 5.08, 0], 0.549, 0.057, gilt)
  radial(11, (x, z) => m.oval([x * 0.366, 4.987, z * 0.366], [0.158, 0.194, 0.158], rose, [], 11))
  // Deck, recessed frieze, narrow weathering and coping, each with
  // real thickness visible from directly underneath.
  for (const [h, w, t, c] of [
    [5.26, 8.28, 0.218, 0xa55145],
    [5.427, 8.63, 0.133, blush],
    [5.572, 8.37, 0.164, rose],
    [6.986, 8.36, 0.141, 0x8b3e30],
    [7.108, 8.74, 0.149, blush],
    [7.22, 8.63, 0.087, vermilion],
  ]) {
    const d = w - 2.72
    const outline = new T.Shape()
    const bevel = 0.275
    outline.moveTo(-w / 2 + bevel, -d / 2)
    for (const [x, y] of [
      [w / 2 - bevel, -d / 2],
      [w / 2, -d / 2 + bevel],
      [w / 2, d / 2 - bevel],
      [w / 2 - bevel, d / 2],
      [-w / 2 + bevel, d / 2],
      [-w / 2, d / 2 - bevel],
      [-w / 2, -d / 2 + bevel],
    ])
      outline.lineTo(x, y)
    outline.closePath()
    relief(m, outline, t, [0, 0, 0], 0, mottled(c), 0.024)
      .rotateX(-Math.PI / 2)
      .translate(0, h, 0)
  }
  for (let j = 0; j < 4; j++) {
    const width = j % 2 ? 5.39 : 8.12,
      count = j % 2 ? 5 : 7
    const angle = (j * Math.PI) / 2,
      r = j % 2 ? 3.948 : 2.602
    const wall = new T.Shape()
    wall.moveTo(-width / 2, 0)
    wall.lineTo(width / 2, 0)
    wall.lineTo(width / 2, 1.328)
    wall.lineTo(-width / 2, 1.328)
    wall.closePath()
    const frame = bay(angle, r, 5.636)
    for (let i = 0; i < count; i++) {
      const x = ((i - (count - 1) / 2) * width) / count
      wall.holes.push(lancet(0.77, 1.077, x, 0.089))
      const path = lancet(0.842, 1.139)
        .getPoints(9)
        .slice(0, -1)
        .map((p) => frame(x + p.x, p.y + 0.079, 0.181))
      m.curl(path, [0.042, 0.036, 0.054, 0.036, 0.042], i % 2 ? blush : ivory, 32, 7)
      for (const d of [-1, 1]) {
        const scroll = [
          [-0.396, 0.664],
          [-0.357, 0.844],
          [-0.249, 0.907],
          [-0.111, 0.873],
          [0, 0.688],
        ]
        m.curl(
          scroll.map(([u, v]) => frame(x + d * u, v, 0.098)),
          [0.051, 0.041, 0.032, 0.022, 0.018],
          rose,
          14,
          6
        )
        m.rod(
          frame(x + 0.411 * d, 0.111, 0.166),
          frame(x + 0.411 * d, 0.696, 0.166),
          0.045,
          0.028,
          vermilion,
          9
        )
      }
      m.rod(frame(x, 0.097, 0.091), frame(x, 0.699, 0.091), 0.035, 0.024, gilt, 9)
      m.oval(frame(x, 0.677, 0.115), [0.062, 0.076, 0.056], ivory, [], 11)
      const crest = frame(x + (width / count) * 0.5, 1.04, 0.153)
      m.oval(crest, [0.097, 0.125, 0.097], vermilion, [], 12)
      if (i === Math.floor(count / 2)) flower(m, bay(angle, r + 0.116, 5.642), 0.367, 0.202, blush)
    }
    relief(m, wall, 0.27, frame(0, 0), angle, mottled(rose), 0.03)
    // A pair of lancet arches spring from the columns below.
    const span = j % 2 ? 1.83 : 3.01
    for (const d of [-1, 1]) {
      const curve = [
        [span, 3.138],
        [span * 0.78, 4.12],
        [span * 0.457, 4.742],
        [0, 5.128],
      ]
      for (const [dy, w, pigment] of [
        [0, 0.193, vermilion],
        [0.062, 0.132, rose],
        [0.095, 0.059, ivory],
      ]) {
        m.curl(
          curve.map(([u, y]) => frame(d * u, y - 5.636 + dy, -0.516 + w * 0.6 + dy * 2)),
          [w * 1.23, w, w * 0.84, w],
          pigment,
          24,
          10
        )
      }
    }
  }
  radial(8, (x, z, a, i) => {
    const f = bay(a, 2.2, 7.32)
    m.lathe(
      f(0, 0),
      [
        [0.38, 0],
        [0.49, 0.125],
        [0.318, 0.369],
        [0.176, 1.686],
        [0.259, 2.364],
        [0.421, 2.54],
        [0.231, 2.66],
        [0, 2.76],
      ],
      mottled(i % 2 ? blush : rose),
      20
    )
    m.ring(f(0, 2.322), 0.304, 0.047, gilt)
    m.curl(
      [
        f(-0.92, 1.887, -0.21),
        f(-0.681, 2.37, -0.134),
        f(0, 2.855),
        f(0.681, 2.37, -0.134),
        f(0.92, 1.887, -0.21),
      ],
      [0.074, 0.126, 0.154, 0.126, 0.074],
      rose,
      27,
      9
    )
    m.curl(
      [f(0, 2.642), f(0, 3.953, -0.51), f(0.271, 5.621, -1.172), f(0, 6.703, -1.45)],
      [0.28, 0.183, 0.082, 0.03],
      i % 2 ? blush : vermilion,
      26,
      9
    )
  })
  m.lathe(
    [0, 0, 0],
    [
      [0, 7.242],
      [1.571, 7.262],
      [1.241, 8.199],
      [1.053, 9.233],
      [1.813, 9.772],
      [2.537, 9.975],
      [2.484, 10.169],
      [2.21, 10.329],
      [1.531, 11.069],
      [0.857, 12.831],
      [0.357, 14.181],
      [0, 14.29],
    ],
    mottled(0x9a423d),
    47
  )
  for (const [y, r] of [
    [7.486, 1.54],
    [9.934, 2.554],
    [10.231, 2.392],
    [12.689, 1.025],
  ])
    m.ring([0, y, 0], r, 0.071, blush)
  for (const side of [-1, 1]) {
    for (const j of [-1, 1]) {
      const line = [
        [3.552, 6.9, 1.461],
        [2.862, 10.19, 1.366],
        [1.276, 14.787, 0.54],
        [1.714, 16.17, 0],
      ]
      for (let n = -1; n <= 1; n++)
        m.curl(
          line.map(([x, y, z]) => [
            side * (x + z * n * 0.36),
            y,
            j * (z * (1 - 0.065 * Math.abs(n)) + 0.08),
          ]),
          [0.156, 0.103, 0.055, 0.011],
          n === 0 ? blush : vermilion,
          31,
          8
        )
    }
    for (let i = 0; i < 12; i++) {
      const t = i / 12,
        x = 3.79 + 3.18 * t,
        y = 8.538 + 6.212 * t
      m.curl(
        [
          [x * side, y, 0.221],
          [(x + 0.349) * side, y + 0.248, 0.274],
          [(x + 0.578) * side, y + 0.822, 0.331],
        ],
        [0.121, 0.084, 0.004],
        i % 2 ? blush : vermilion,
        11,
        6
      )
    }
  }
}

// A hollow ceramic globe revolved about the axis through the opening.
// The rim, throat and shaded back wall are real geometry. Rotate the
// whole profile downwards to place the entrance near the waterline.
export function globe(m, eden) {
  const r = eden ? 2.57 : 3.77,
    h = eden ? 3.79 : 1.86,
    pitch = eden ? -0.046 : 0.41
  const axis = new T.Vector3(1, 0, 0)
  const theta = Math.asin((eden ? 0.934 : 1.031) / r)
  const map = (u, v, z) =>
    new T.Vector3(u, v, z)
      .applyAxisAngle(axis, pitch)
      .add(new T.Vector3(0, h, 0))
      .toArray()
  const point = (t, a, f = 1) =>
    map(r * f * Math.sin(t) * Math.cos(a), r * f * Math.sin(t) * Math.sin(a), r * f * Math.cos(t))
  const tint = eden ? rose : lapis,
    shade = eden ? vermilion : navy
  rings(
    m,
    61,
    112,
    (j, a) => point(theta + ((Math.PI - theta - 0.001) * j) / 60, a),
    (x, y, z) => {
      const mineral =
        Math.cos(3 * x - y + Math.sin(8 * z)) * 0.043 + Math.sin(4.1 * z + 2.76 * x + 3.6 * y) * 0.037
      return color(tint)
        .lerp(color(eden ? blush : sea), 0.24 * clamp(y / (h + r)))
        .multiplyScalar(0.796 + mineral + 0.282 * clamp((y - h + r) / (2 * r)))
    }
  )
  const mouth = r * Math.sin(theta),
    edge = r * Math.cos(theta)
  const profile = [
    [mouth, edge],
    [mouth * 0.991, edge - 0.13],
    [mouth * 0.87, edge - 0.26],
    [mouth * 0.88, edge - 0.672],
    [mouth * 0.97, edge - 0.831],
    [mouth * 0.901, edge - 1.231],
    [0.001, edge - 1.36],
  ]
  rings(
    m,
    profile.length,
    64,
    (i, a) => map(profile[i][0] * Math.cos(a), profile[i][0] * Math.sin(a), profile[i][1]),
    (x, y, z, i) => color(shade).multiplyScalar(0.649 - 0.067 * Math.floor(i / 64))
  )
  for (const [offset, depth, w, c] of [
    [0.095, -0.034, 0.099, shade],
    [0.071, 0.016, 0.051, eden ? blush : gilt],
    [-0.026, -0.063, 0.039, eden ? vermilion : sea],
    [-0.124, -0.261, 0.031, gilt],
  ]) {
    m.ring(map(0, 0, edge + depth), mouth + offset, w, c, [pitch, 0, 0], 68)
  }
  radial(23, (x, y, a, i) => {
    const f = mouth + 0.173
    m.oval(
      map(x * f, y * f, edge - 0.026),
      [0.052, 0.054, 0.052],
      i % 2 ? gilt : eden ? ivory : sea,
      [],
      9
    )
  })
  if (eden) {
    radial(15, (x, z, a, i) => {
      const path = [-0.901, -0.616, -0.074, 0.389, 0.861].map((t) => [
        x * r * Math.cos(t),
        h + r * Math.sin(t),
        z * r * Math.cos(t),
      ])
      if (i > 1 && i < 14) m.curl(path, [0.008, 0.019, 0.023, 0.029, 0.005], 0xbc6454, 27, 6)
    })
  } else {
    // Hairline crazing beneath a small projecting gilt gallery.
    for (let i = 0; i < 13; i++) {
      const a = (i * TAU) / 13,
        phi = (t, j = 0) => a + 0.063 * Math.sin(i * 34.11 + t * 9.8) + j
      const p = Array.from({ length: 12 }, (_, k) =>
        point(theta + 0.049 + 0.203 * k, phi(0.203 * k), 1.0014)
      )
      m.curl(p, [0.002, 0.009, 0.012, 0.008, 0.001], 0x193956, 46, 5)
      const k = 3 + (i % 4)
      m.curl(
        [
          p[k],
          point(theta + 0.161 + 0.203 * k, phi(0.203 * k, 0.121), 1.003),
          point(theta + 0.07 + 0.203 * k, phi(0.203 * k, 0.251), 1.003),
        ],
        [0.012, 0.007, 0.001],
        navy,
        17,
        5
      )
    }
    m.lathe(
      [0, 0, 0],
      [
        [3.71, 1.138],
        [3.763, 1.261],
        [3.941, 1.317],
        [4.086, 1.428],
        [4.075, 1.583],
        [3.764, 1.601],
      ],
      mottled(0xb78a41),
      112
    )
    m.ring([0, 1.529, 0], 4.083, 0.038, ivory, undefined, 101)
    radial(32, (x, z, a, i) => {
      const f = bay(a, 4.081, 1.39)
      m.oval(f(0, 0), [0.058, 0.066, 0.058], i % 2 ? navy : ivory, [], 10)
      if (i % 2 === 1)
        m.curl(
          [f(0, 0.06, -0.039), f(0, -0.131, -0.126), f(0, -0.262, -0.299), f(0, -0.466, -0.471)],
          [0.093, 0.086, 0.041, 0.017],
          gilt,
          14,
          7
        )
    })
  }
}
export function crown(m, eden) {
  const r = eden ? 3.982 : 1.32,
    y = eden ? 6.131 : 9.886
  const shell = eden ? rose : lapis,
    carve = eden ? vermilion : navy,
    rim = eden ? blush : ivory
  radial(eden ? 28 : 14, (x, z, a, i) => {
    const f = bay(a, r, y),
      s = eden ? 1 : 0.65
    m.oval(f(0, 0, 0.013), [s * 0.087, s * 0.104, s * 0.083], gilt, [], 11)
    const path = [
      [-0.326, -0.099, -0.047],
      [-0.257, -0.231, -0.074],
      [0, -0.346, -0.104],
      [0.257, -0.231, -0.074],
      [0.326, -0.099, -0.047],
    ]
    m.curl(
      path.map(([x, y, z]) => f(x * s, y * s, z)),
      [0.021, 0.044, 0.052, 0.044, 0.021],
      rim,
      17,
      6
    )
    m.oval(f(0, -0.345 * s, -0.086), [s * 0.054, s * 0.113, s * 0.059], i % 2 ? carve : gilt, [], 10)
  })
  for (const [h, d] of eden
    ? [
        [6.05, 4.02],
        [6.231, 4],
        [7.232, 1.078],
        [10.07, 0.647],
        [14.856, 0.574],
        [16.23, 0.544],
      ]
    : [
        [5.592, 1.188],
        [5.931, 1.002],
        [9.341, 1.018],
        [9.565, 1.176],
        [9.966, 1.359],
        [11.889, 0.733],
        [14.414, 1.034],
      ]) {
    m.ring([0, h, 0], d, 0.044, carve, undefined, 58)
    m.ring([0, h + 0.048, 0], d + 0.021, 0.023, gilt, undefined, 58)
  }
  radial(eden ? 10 : 14, (x, z, a, i) => {
    const p = bay(a, 0)
    if (!eden) {
      m.curl(
        [
          [0, 5.061, 1.961],
          [0, 5.35, 1.435],
          [0, 5.896, 1.01],
          [0, 9.453, 1.012],
          [0, 9.754, 1.361],
        ].map((v) => p(...v)),
        [0.053, 0.086, 0.057, 0.041, 0.077],
        i % 2 ? sea : navy,
        33,
        7
      )
      m.oval(p(0, 9.248, 1.001), [0.084, 0.279, 0.071], gilt, [0, a, 0], 11)
      m.oval(p(0, 6.229, 1.02), [0.067, 0.178, 0.071], gilt, [0, a, 0], 11)
    } else {
      m.curl(
        [p(0, 6.483, 3.791), p(0.152, 7.356, 2.873), p(0.181, 8.81, 2.649), p(0, 10.029, 2.617)],
        [0.093, 0.052, 0.041, 0.017],
        vermilion,
        24,
        8
      )
      for (let k = 0; k < 7; k++) {
        const t = k / 6,
          offset = 2.727 - 0.748 * t
        m.curl(
          [
            p(0, 9.091 + 1.67 * t, offset - 0.229),
            p(0.111, 9.228 + 1.67 * t, offset),
            p(0.221, 9.427 + 1.67 * t, offset + 0.134),
          ],
          [0.08, 0.056, 0.001],
          k % 2 ? gilt : blush,
          11,
          7
        )
      }
    }
    m.curl(
      [
        p(0, 14.45, eden ? 0.644 : 0.815),
        p(0.188, 15.859, 0.812),
        p(0.171, 16.932, 0.403),
        p(0, 17.34, 0.129),
      ],
      [0.064, 0.021, 0.017, 0.006],
      i % 2 ? shell : gilt,
      24,
      7
    )
  })
}
export function pavilion(m, type, h) {
  const stone = [rose, blush, 0xa5b9ac][type]
  radial(8, (x, z, a, i) => {
    const frame = bay(a, 1.879, h)
    const path = lancet(1.071, 2.794)
      .getPoints(12)
      .slice(0, -1)
      .map((p) => frame(p.x, p.y + 1.024, p.y * 0.009))
    m.curl(path, [0.114, 0.099, 0.111, 0.099, 0.114], i % 2 ? stone : gilt, 48, 9)
    m.oval(frame(0, 2.406), [0.412, 0.981, 0.124], type === 2 ? navy : umber, [0, a, 0], 18)
    flower(m, bay(a, 2.005, h), 2.936, 0.294, stone)
    const blade = [
      frame(0.582, 0.211, 0.176),
      frame(0.641, 2.12, 0.108),
      frame(0.589, 3.482, 0.216),
      frame(0.42, 4.813, 0.01),
      frame(0.186, 5.72, -0.811),
    ]
    m.curl(blade, [0.109, 0.091, 0.083, 0.072, 0.021], stone, 31, 8)
    m.oval(frame(0.628, 3.683, 0.164), [0.129, 0.234, 0.13], gilt, [], 11)
  })
  for (const [y, r] of [
    [0.489, 2.171],
    [0.614, 2.135],
    [3.716, 1.997],
    [4.013, 1.913],
    [5.114, 1.317],
    [6.432, 0.521],
  ])
    m.ring([0, h + y, 0], r, 0.054, gilt, undefined, 47)
}

// In the firelight use broad relief and broken outlines. Continuous
// courses and corner quoins catch the light above the narrow streets.
export function masonry(m, b, d, h, tower) {
  const lintel = 0x59342a,
    mortar = 0x291f22,
    iron = 0x171720
  if (tower) {
    for (const y of [0.41, h * 0.51, h - 0.656, h - 0.12]) {
      const radius = b * (y < h - 1 ? 0.994 : 1.091)
      m.ring([0, y, 0], radius, 0.063, lintel, undefined, 32)
      m.ring([0, y + 0.12, 0], radius, 0.053, mortar, undefined, 32)
    }
    radial(12, (x, z, a, i) => {
      const f = bay(a, b * 0.996, h - 0.59)
      m.box(f(0, 0), [0.208, 0.48, 0.277], mortar, [0, a, 0])
      m.curl(
        [f(0, -0.726, -0.094), f(0, -0.235, 0.017), f(0, -0.098, 0.24)],
        [0.026, 0.056, 0.08],
        lintel,
        9,
        5
      )
      if (i % 3 === 0) {
        m.rod(f(0, -h + 0.27), f(0, -0.1), 0.181, 0.123, iron, 8)
        m.rod(f(0, 0), f(0, 1.283), 0.117, 0.01, iron, 8)
      }
    })
  } else {
    for (const j of [-1, 1]) {
      const frame = (x, y, z) => [x, y, j * (d + z)]
      for (const i of [-1, 1]) {
        m.box(frame(i * b, h * 0.5, 0), [0.128, h, 0.149], iron)
        m.rod(
          frame(0, h + 1.068 * b, 0.177),
          frame(i * b * 1.081, h - 0.08, 0.177),
          0.076,
          0.107,
          lintel,
          7
        )
        m.rod(
          frame(i * b * 0.952, h - 0.45, 0.054),
          frame(i * b * 0.475, h + 0.002, 0.061),
          0.063,
          0.073,
          iron,
          7
        )
        for (let k = 0.37; k < h; k += 0.79) m.box(frame(i * b, k, 0.006), [0.216, 0.19, 0.21], mortar)
      }
      m.oval(frame(0, h + b * 0.424, 0.044), [0.213 * b, 0.219 * b, 0.056], iron, [], 13)
      m.ring(frame(0, h + b * 0.424, 0.082), 0.22 * b, 0.022, lintel, [0, 0, 0], 16)
      for (let y = 1.848; y < h - 0.29; y += 1.69)
        m.box(frame(0, y, 0.04), [2.044 * b, 0.084, 0.077], lintel)
      m.box(frame(0, h, 0.034), [2.17 * b, 0.108, 0.176], mortar)
    }
    m.rod([0, h + 1.12 * b, -d - 0.251], [0, h + 1.12 * b, d + 0.251], 0.098, 0.098, iron)
  }
}
// Two connected touches of yellow on the lip below the last rider.
// Keep the light in the chipped stone, including around its upper edge.
function firelitCap(m, x, i) {
  const nx = m.world.cpu ? 24 : 48
  const block = new T.BoxGeometry(0.593, 0.178, 0.131, nx, nx / 3, 4).translate(x, 1.47, 0.94)
  const rock = mottled(0x382c29)
  const yellow = color(0xffe693),
    rust = color(0xcd7735)
  const patch = (a, b) => Math.exp(-a * a - b * b)
  m.ink(block, (u, y, z) => {
    const chip = Math.sin(127 * u + 49 * y) * Math.cos(184 * y - 51 * z)
    const v = y + 0.009 * chip
    const fleck =
      i === 14
        ? patch((u - 3.23) / 0.048, (v - 1.511) / 0.029) + patch((u - 3.295) / 0.04, (v - 1.518) / 0.049)
        : 0.41 * patch((u - 5.253) / 0.024, (v - 1.427) / 0.081) +
          0.19 * patch((u - 5.064) / 0.043, (v - 1.499) / 0.029)
    const glow = clamp((1 + chip * 0.31) * fleck * clamp((z - 0.92) * 16))
    return rock(u, y, z)
      .lerp(rust, Math.sqrt(glow))
      .lerp(yellow, clamp(glow * 1.7))
      .multiplyScalar(1 + glow * 0.43)
  })
}

// One dark bridge in the right panel. The silvery edge only catches
// the light on the right-hand return, near the waterline.
export function ashlar(m) {
  const arch = new T.Shape()
  arch.moveTo(-5.415, -0.55)
  arch.lineTo(-5.415, 1.516)
  arch.lineTo(5.415, 1.516)
  arch.lineTo(5.415, -0.55)
  arch.lineTo(1.5, -0.55)
  arch.absellipse(0, 0, 1.5, 1.078, 0, Math.PI, false)
  arch.lineTo(-1.5, -0.55)
  arch.closePath()
  relief(
    m,
    arch,
    1.818,
    [0, 0, 0],
    0,
    (x, y, z) => {
      const wet = clamp(0.9 - y * 2.8)
      const inner = clamp((0.953 - Math.abs(z)) * 2) * clamp(1.82 - Math.abs(x))
      return color(0x1f1a19).lerp(color(0x683320), inner * 0.66 + wet * 0.19)
    },
    0.002
  )
  // A single flat wearing course under every foot, with recessed joints
  // on the outside faces only. The bottom row continues below the water.
  const slab = new T.BoxGeometry(10.83, 0.066, 1.846, 92, 1, 14).translate(0, 1.532, 0)
  m.ink(slab, (x, y, z) => {
    const grain = Math.sin(19 * x - 21 * z + 1.3 * Math.cos(24 * z)) + 0.67 * Math.cos(31 * z + 5 * x)
    const wear = Math.exp(-3.8 * z * z)
    return color(0x382d29).multiplyScalar(0.67 + 0.36 * wear + 0.079 * grain)
  })
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 17; i++) {
      const a = (i * Math.PI) / 17 + 0.004,
        b = ((i + 1) * Math.PI) / 17 - 0.004
      const stone = new T.Shape()
      const corner = (t, r) => [Math.cos(t) * (1.48 + r), Math.sin(t) * (1.055 + r)]
      const outer = i === 8 ? 0.291 : 0.209 + 0.015 * Math.cos(i * 21)
      stone.moveTo(...corner(a, 0))
      stone.lineTo(...corner(a, outer))
      stone.lineTo(...corner(b, outer))
      stone.lineTo(...corner(b, 0))
      stone.closePath()
      const rim = i < 6 ? 0.88 - i * 0.14 : i === 16 ? 0.21 : 0
      relief(
        m,
        stone,
        0.099,
        [0, 0, 0.932 * sign],
        0,
        (x, y, z) => {
          const r = Math.hypot(x / 1.48, y / 1.055)
          const glint = clamp(1.1 - (r - 1) * 8.3) * rim
          return color(i % 3 ? 0x362c27 : 0x433433).lerp(color(0xffebb1), Math.sqrt(glint))
        },
        0.007
      )
    }
    for (let row = 0; row < 6; row++) {
      const y = 1.244 - 0.29 * row
      const start = row === 0 ? 1.047 : row === 1 ? 1.435 : 1.694
      for (const side of [-1, 1]) {
        const n = 6 + (row % 2)
        const seam = (i) =>
          start +
          ((5.411 - start) * i) / n +
          (i === 0 || i === n ? 0 : 0.085 * Math.sin(51 * row + 25 * i))
        for (let i = 0; i < n; i++) {
          const a = seam(i),
            b = seam(i + 1)
          const hue = color([0x302420, 0x2b2420, 0x251d1d, 0x362824][(row * 3 + i) % 4])
          const face = 0.928 + 0.012 * Math.sin(i * 41 + row * 32)
          m.box([side * (a + b) * 0.5, y, sign * face], [b - a - 0.009, 0.282, 0.071], (x, h, z) =>
            hue
              .clone()
              .multiplyScalar(0.76 + 0.15 * Math.sin(x * 76 + h * 29 + z) + 0.24 * clamp(h - 0.13))
          )
          if ((i + row * 2) % 3 === 1) {
            const x = side * (a + 0.076)
            m.curl(
              [
                [x, y + 0.114, sign * (face + 0.036)],
                [x + side * 0.05, y + 0.12, sign * (face + 0.038)],
                [x + side * 0.114, y + 0.125, sign * (face + 0.035)],
              ],
              [0.002, 0.008, 0.001],
              row === 4 ? 0xaf7737 : 0x5b4533,
              6,
              5
            )
          }
        }
      }
    }
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * 0.601
      if (sign > 0 && (i === 14 || i === 17)) firelitCap(m, x, i)
      else m.box([x, 1.47, sign * 0.94], [0.593, 0.178, 0.131], mottled(i % 5 ? 0x382c29 : 0x43332a))
    }
  }
}
