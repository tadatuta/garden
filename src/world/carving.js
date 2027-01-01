import * as T from 'three'
import { color, clamp } from '../paint.js'
import { radial } from '../forms.js'
import { rings } from './sculpt.js'

const rose = 0xe7947a,
  blush = 0xffc7a1,
  vermilion = 0xac493f,
  gilt = 0xc69445,
  ivory = 0xf8deb1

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
// A hollow ceramic globe revolved about the axis through the opening.
// The rim, throat and shaded back wall are real geometry. Here the
// opening faces the owl at the source. The river globe has its own profile.
export function globe(m) {
  const r = 2.57,
    h = 3.79,
    pitch = -0.046
  const axis = new T.Vector3(1, 0, 0)
  const theta = Math.asin(0.934 / r)
  const map = (u, v, z) =>
    new T.Vector3(u, v, z)
      .applyAxisAngle(axis, pitch)
      .add(new T.Vector3(0, h, 0))
      .toArray()
  const point = (t, a, f = 1) =>
    map(r * f * Math.sin(t) * Math.cos(a), r * f * Math.sin(t) * Math.sin(a), r * f * Math.cos(t))
  const tint = rose,
    shade = vermilion
  rings(
    m,
    61,
    112,
    (j, a) => point(theta + ((Math.PI - theta - 0.001) * j) / 60, a),
    (x, y, z) => {
      const mineral =
        Math.cos(3 * x - y + Math.sin(8 * z)) * 0.043 + Math.sin(4.1 * z + 2.76 * x + 3.6 * y) * 0.037
      return color(tint)
        .lerp(color(blush), 0.24 * clamp(y / (h + r)))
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
    [0.071, 0.016, 0.051, blush],
    [-0.026, -0.063, 0.039, vermilion],
    [-0.124, -0.261, 0.031, gilt],
  ]) {
    m.ring(map(0, 0, edge + depth), mouth + offset, w, c, [pitch, 0, 0], 68)
  }
  radial(23, (x, y, a, i) => {
    const f = mouth + 0.173
    m.oval(map(x * f, y * f, edge - 0.026), [0.052, 0.054, 0.052], i % 2 ? gilt : ivory, [], 9)
  })

  radial(15, (x, z, a, i) => {
    const path = [-0.901, -0.616, -0.074, 0.389, 0.861].map((t) => [
      x * r * Math.cos(t),
      h + r * Math.sin(t),
      z * r * Math.cos(t),
    ])
    if (i > 1 && i < 14) m.curl(path, [0.008, 0.019, 0.023, 0.029, 0.005], 0xbc6454, 27, 6)
  })
}
// The bowl fits inside the diameter of the globe. The two pods outside
// it grow from the shoulders, leaving daylight on either side of the stem.
export function crown(m) {
  const body = mottled(0xe9aa92)
  const hollow = mottled(0x974436)
  const base = [0, 0, 0]
  m.lathe(
    base,
    [
      [0, 6.06],
      [0.48, 6.16],
      [0.55, 6.33],
      [1.19, 6.46],
      [1.82, 6.78],
      [2.08, 7.23],
      [2.11, 7.57],
      [1.99, 7.55],
      [1.78, 7.18],
      [1.41, 6.97],
      [0.66, 6.87],
      [0, 6.87],
    ],
    body,
    64
  )
  m.lathe(
    base,
    [
      [0, 6.76],
      [0.54, 6.76],
      [0.55, 7.23],
      [1.19, 7.77],
      [1.46, 8.59],
      [1.31, 9.33],
      [0.86, 10.22],
      [0.67, 11.82],
      [0.61, 15.16],
      [0.46, 16.05],
      [0.13, 16.48],
      [0.8, 16.68],
      [0.81, 16.83],
      [0.25, 16.93],
      [0.62, 18.17],
      [0.42, 19.47],
      [0.19, 20.11],
      [0.33, 20.93],
      [0.11, 22.64],
      [0.015, 23.57],
      [0, 23.57],
    ],
    body,
    52
  )
  m.ring([0, 7.52, 0], 2.06, 0.065, blush)
  m.ring([0, 16.71, 0], 0.806, 0.062, vermilion)
  radial(8, (x, z, a, i) => {
    const p = bay(a, 0)
    const petal = i % 2 ? mottled(rose) : body
    // Curl the tips back over the open bowl. The raised vein is on
    // the outside of each petal, including the ones facing away.
    m.curl(
      [p(0, 6.66, 1.43), p(0, 7.08, 1.99), p(0, 7.99, 2.09), p(0, 7.81, 1.78), p(0, 7.58, 1.94)],
      [0.17, 0.134, 0.074, 0.052, 0.012],
      petal,
      26
    )
    m.curl(
      [p(0, 7.42, 0.62), p(0, 8.57, 1.27), p(0, 9.49, 1.24), p(0, 11.59, 1.04), p(0, 13.94, 1.05)],
      [0.23, 0.41, 0.28, 0.097, 0.018],
      petal,
      32,
      11
    )
    m.curl(
      [p(0, 7.82, 1.21), p(0, 8.69, 1.66), p(0, 9.49, 1.5), p(0, 11.21, 1.15)],
      [0.022, 0.046, 0.038, 0.004],
      hollow,
      23
    )
    m.oval(p(0, 13.91, 1.05), [0.098, 0.114, 0.098], ivory, [], 10)
    m.curl(
      [p(0, 16.9, 0.24), p(0, 17.37, 0.91), p(0, 17.87, 1.12), p(0, 18.4, 1.73)],
      [0.139, 0.252, 0.18, 0.008],
      petal
    )
    m.curl(
      [
        p(0, 17.61, 0.53),
        p(0.31, 18.52, 0.74),
        p(0.22, 19.38, 0.66),
        p(0, 19.43, 0.49),
        p(0, 19.1, 0.63),
      ],
      [0.116, 0.104, 0.06, 0.047, 0.006],
      i % 2 ? blush : vermilion,
      23
    )
    if (i % 2)
      m.curl([p(0, 20.13, 0.16), p(0, 20.46, 0.65), p(0, 21.14, 0.86)], [0.084, 0.063, 0.006], rose)
  })
  for (const side of [-1, 1]) {
    const p = (r, h, d = 0) => [side * r, h, d]
    m.curl(
      [p(2.16, 4.01), p(3.18, 4.73), p(3.64, 5.57), p(3.6, 6.25)],
      [0.28, 0.21, 0.17, 0.116],
      body,
      22
    )
    m.curl(
      [p(2.37, 4.21), p(3.49, 4.95), p(4.63, 4.98), p(5.31, 4.59)],
      [0.143, 0.117, 0.08, 0.005],
      rose
    )
    m.oval(p(3.61, 6.12), [0.95, 0.157, 0.82], body)
    m.oval(p(3.62, 6.92), [0.71, 0.84, 0.64], side < 0 ? body : rose)
    m.curl(
      [p(3.74, 6.76), p(3.48, 8.12), p(2.89, 10.04), p(2.16, 10.26), p(1.45, 9.65)],
      [0.48, 0.31, 0.12, 0.076, 0.009],
      body,
      28
    )
    radial(7, (x, z, a, i) => {
      m.curl(
        [
          p(3.61, 6.14),
          p(3.62 + 0.695 * x, 6.9, 0.631 * z),
          p(3.46 + 0.38 * x, 7.7, 0.356 * z),
          p(3.1, 9.53),
        ],
        [0.029, 0.053, 0.046, 0.009],
        i % 2 ? blush : vermilion
      )
      if (side > 0)
        for (let j = 0; j < 4; j++) {
          const y = 6.85 + j * 0.45
          const r = 3.64 - 0.18 * j
          const d = 0.55 - 0.072 * j
          m.rod(
            p(r + x * d, y, z * d),
            p(r + x * (d + 0.29), y + 0.32, z * (d + 0.29)),
            0.094,
            0.005,
            hollow
          )
        }
    })
  }
  // The upper pair pour through the ends of the branching stem.
  const jets = []
  radial(10, (x, z, a, i) => {
    const p = (r, y) => [x * r, y, z * r]
    if (i === 2 || i === 8) {
      m.curl(
        [p(0.47, 11.53), p(1.44, 11.94), p(2.05, 12.39), p(2.57, 12.31)],
        [0.168, 0.14, 0.106, 0.12],
        body
      )
      m.curl([p(1.36, 11.92), p(1.87, 12.9), p(1.63, 13.42)], [0.108, 0.083, 0.007], rose)
      m.oval(p(2.45, 12.31), [0.28, 0.401, 0.28], body)
      jets.push([x, z, 2.71, 6.16, 12.31, 0.061])
    } else if (i % 3 === 1) {
      m.curl(
        [p(1.98, 4.49), p(3.01, 4.96), p(3.46, 5.91), p(4.13, 6.12)],
        [0.24, 0.167, 0.135, 0.172],
        body
      )
      jets.push([x, z, 4.32, 5.29, 6.12, 0.094])
    }
  })
  return jets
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
// Two connected touches of yellow on the lip at the east end of the span.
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
