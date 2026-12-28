import * as T from 'three'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { crushed } from './lobe.js'
import { rings, surfaceSampler } from './sculpt.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'

// Two opposed pinnae. +X points along the blade, +Z out of the nearer ear.
// The axis of the arrow runs through both bowls, not along the picture plane.
const u = 1474,
  v = 369,
  yaw = -0.56
const bell = (x, y = 0) => Math.exp(-x * x - y * y)
const ramp = T.MathUtils.smoothstep
const shaft = (z) => [0.305 - 0.046 * z, 3.55 - 0.246 * z, z]
const iron = 0x302520

// Traced from the helix down to the lobe in atlas tiles 77 and 93.
// Widths in the drawing are foreshortened. The section returns towards
// the blade on the other side and swells behind the concha.
const outline = [
  [0, 25, 25],
  [3, 3, 52],
  [14, -25, 93],
  [39, -62, 122],
  [83, -112, 139],
  [149, -169, 143],
  [228, -190, 150],
  [289, -191, 146],
  [333, -190, 139],
  [376, -188, 166],
  [445, -179, 171],
  [496, -155, 149],
  [534, -91, 98],
  [550, -26, 40],
  [554, 7, 7],
]
const guide = new T.CatmullRomCurve3(outline.map((p) => new T.Vector3(...p)))
function pinna(m, d, offset) {
  const near = d === 1,
    cpu = m.world.cpu
  const rows = cpu ? 68 : 119,
    n = cpu ? 76 : 134
  const sections = Array.from({ length: rows }, (_, i) => guide.getPoint(i / (rows - 1)))
  const tint = []
  const geo = rings(
    m,
    rows,
    n,
    (i, a) => {
      const { x: h, y: left, z: right } = sections[i]
      const x = (left + right) / 2 + (Math.sin(a) * d * (right - left)) / 2
      const e = Math.cos(a),
        centre = Math.sin((Math.PI * h) / 554)
      const rim = Math.sqrt(Math.max(0, centre)) * e
      const helix = bell((rim - 0.349) / 0.166) * ramp(h, 47, 206)
      const under = bell((rim - 0.554) / 0.076) * ramp(h, 72, 265)
      const concha = bell((x - 19) / 88, (h - 208) / 80)
      const canal = bell((x - 25) / 57, (h - 170) / 31)
      const shank = bell((h - 311 - 0.61 * x - 0.0019 * x * x) / 26, (x - 11) / 134)
      const shelf = bell((h - 278 - 0.61 * x - 0.0019 * x * x) / 13, (x - 49) / 85)
      const fork = bell((x + 78 - 0.31 * (h - 410)) / 26, (h - 390) / 95)
      const tragus = bell((x - 100 + 0.26 * (h - 208)) / 24, (h - 204) / 59)
      const notch = bell((x - 94) / 19, (h - 133) / 17)
      const lip = bell((h - 136 + 0.003 * x * x) / 35, (x + 8) / 104)
      const lobe = bell((x - 19) / 111, (h - 64) / 65)
      const fold = bell((x - 148) / 36, (h - 337) / 20)
      const roll = bell((x + 112) / 35, (h - 233) / 92)
      const depth = (0.49 + 0.056 * bell((h - 90) / 77)) * Math.pow(Math.abs(rim), 0.96)
      const relief =
        0.268 * helix -
        0.108 * under -
        0.344 * concha -
        0.253 * canal +
        0.267 * shank -
        0.078 * shelf +
        0.138 * fork +
        0.224 * tragus -
        0.135 * notch +
        0.223 * lip +
        0.137 * lobe -
        0.182 * fold +
        0.156 * roll
      // The rear counter-relief flattens against the forged tang. Preserve
      // the space occupied by the steel on both sides at every section.
      const cheek = 0.628 + 0.041 * Math.sin(h / 108) + (0.037 * x) / 165 + 0.091 * bell((h - 43) / 85)
      const width =
        e > 0
          ? cheek + depth + relief * ramp(rim, 0, 0.33)
          : Math.max(
              0.082,
              cheek -
                depth +
                0.144 * shank -
                0.125 * concha +
                0.087 * fork -
                0.106 * tragus -
                0.061 * helix
            )
      const z = d * width,
        y = h * 0.00752 + offset * (1 - ramp(h, 50, 256))
      const xx = x * 0.00844 + 0.026 * d * Math.sin(h / 90)
      const [cut, top] = shaft(z)
      const wound = bell((xx - cut) / 0.079, (y - top) / 0.083)
      const bleed =
        bell((xx - cut - 0.026 * Math.sin((top - y) * 6)) / 0.031) *
        ramp(top - y, -0.032, 0.06) *
        (1 - ramp(top - y, near && e > 0 ? 0.07 : 0.55, near && e > 0 ? 0.2 : 0.84))
      const front = ramp(e, -0.18, 0.18)
      const hollow =
        under * 0.53 + concha * 0.36 + canal * 0.57 + notch * 0.51 + fold * 0.78 + shelf * 0.39
      const shade =
        (1 - 0.44 * ramp(-e, 0.38, 1) * bell((h - 232) / 143)) *
        (1 + front * (0.21 * helix + 0.22 * shank + 0.19 * tragus + 0.17 * lip - hollow))
      const flush = 0.15 * bell((x - 84) / 42, (h - 65) / 64) + 0.14 * bell((rim - 0.17) / 0.14)
      const dye = color(near ? 0xe4c28b : 0xd4ad7c)
        .lerp(color(0xb85c42), flush)
        .multiplyScalar(
          shade * (0.95 + 0.061 * Math.sin(0.047 * x + 0.027 * h) + 0.037 * Math.cos(0.069 * h))
        )
        .lerp(color(0x661d0f), clamp(1.25 * wound + 0.92 * bleed))
      tint.push(dye)
      return [xx, y, z]
    },
    (_, __, ___, i) => tint[i]
  )
  // Pick up the ochre strokes of an unobstructed patch of the upper bowl.
  // No projected shaft or hood is baked into the back of the ear.
  const p = geo.attributes.position,
    art = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const [cut, top] = shaft(z)
    art.setXYZ(
      i,
      (1480 + 4 * x + 1.6 * z - 1376) / 424,
      1 - (280 - 1.81 * y + 0.72 * x) / 1024,
      0.17 * ramp(Math.abs(x - cut), 0.04, 0.14) * ramp(Math.abs(y - top), 0.064, 0.16)
    )
  }
  geo.setAttribute('art', art)
  return geo
}

// The thin lower cutting edge has a single triangular nick. Two short
// shoulders separate the blue ground face from the polished spine.
function cutler(m) {
  const stations = [
    [-0.98, 1.87, 2.28, 0.073],
    [-0.22, 1.78, 2.48, 0.082],
    [0.48, 1.54, 2.62, 0.088],
    [0.86, 1.25, 2.72, 0.089],
    [1.25, 1.3, 2.82, 0.088],
    [1.64, 1.38, 2.94, 0.087],
    [2.29, 1.53, 3.12, 0.083],
    [2.48, 1.58, 3.17, 0.082],
    [2.6, 1.73, 3.2, 0.081],
    [2.66, 1.62, 3.22, 0.081],
    [3.11, 1.77, 3.33, 0.077],
    [3.81, 2.02, 3.48, 0.069],
    [4.43, 2.32, 3.57, 0.059],
    [5.02, 2.68, 3.64, 0.047],
    [5.6, 3.1, 3.68, 0.031],
    [6.07, 3.48, 3.68, 0.013],
    [6.26, 3.656, 3.66, 0.001],
  ]
  const face = [
    [0, 0],
    [0.023, 0.29],
    [0.122, 0.91],
    [0.24, 1],
    [0.7, 1],
    [0.86, 1],
    [0.868, 0.99],
    [0.974, 0.68],
    [1, 0.45],
  ]
  const contour = [
    ...face,
    ...face
      .slice(1)
      .reverse()
      .map(([j, d]) => [j, -d]),
  ]
  const pigment = [
    0xdbdbbf, 0xd9e0ca, 0xbacac3, 0xb7c8bf, 0x9daea7, 0x778783, 0xd3decc, 0xf2efd6, 0x83928c,
  ]
  const k = contour.length
  const g = rings(
    m,
    stations.length,
    k,
    (i, a) => {
      const [x, b, t, s] = stations[i],
        [v, d] = contour[Math.round((a * k) / (2 * Math.PI))]
      return [x, b + (t - b) * v, -d * s]
    },
    (x, y, z, i) => {
      const q = i % k
      return color(pigment[Math.min(q, k - q)]).multiplyScalar(
        (0.39 + 0.68 * ramp(x, 0.29, 2.22)) *
          (1 + 0.055 * Math.sin(6.8 * x - 2 * y) + 0.041 * Math.cos(3 * y + x * 0.58))
      )
    }
  )
  // The end of the tang is clamped in a dark wooden haft and its two
  // scales are riveted together in the cleft between the two ears.
  m.curl(
    [
      [-1.38, 1.924, 0],
      [-1.17, 2, 0],
      [-0.86, 2.067, 0],
      [-0.47, 2.107, 0],
      [-0.21, 2.134, 0],
    ],
    [0.044, 0.147, 0.178, 0.15, 0.133],
    0x422817,
    26,
    15
  )
  for (const x of [-1.09, -0.62]) {
    const h = 2.02 + 0.18 * (x + 1.1)
    m.rod([x, h, -0.173], [x, h, 0.173], 0.026, 0.026, 0xb18c54, 12)
  }
  // Same clean patch of blue steel on each cheek. The maker's mark is
  // only on the side Bosch showed. Map the polished bevel separately.
  m.wash(g, [1547, 285, 3.4, 6.2], 0.22)
  const b = 0.087
  const stroke = (points, width, ink, dz = 0) => {
    m.curl(
      points.map(([x, y]) => [x, y, b + dz]),
      points.map((_, i) => (i === 0 || i === points.length - 1 ? 0.002 : width)),
      ink,
      26,
      7
    )
  }
  for (const [offset, edge] of [
    [-0.012, 0xe0e2d1],
    [0, 0x2c3431],
  ]) {
    for (const line of [
      [
        [1.32, 2.22],
        [1.395, 2.17],
        [1.44, 2.07],
        [1.454, 1.98],
        [1.418, 1.91],
      ],
      [
        [1.394, 2.165],
        [1.47, 2.24],
        [1.551, 2.236],
        [1.58, 2.18],
        [1.56, 2.151],
        [1.535, 2.15],
        [1.445, 2.082],
        [1.562, 2.124],
        [1.6, 2.057],
        [1.56, 1.996],
        [1.492, 2.002],
        [1.451, 2.031],
      ],
    ])
      stroke(
        line.map(([x, y]) => [x, y + offset]),
        0.013,
        edge,
        offset === 0 ? 0.004 : 0
      )
  }
  return g
}

function arrow(m) {
  const oak = (x, y, z) => color(0x47331b).lerp(color(0xeacc83), ramp(y - shaft(z)[1], -0.004, 0.036))
  m.rod(shaft(3.93), shaft(-3.18), 0.032, 0.024, oak, 14)
  for (const z of [3.917, 3.79, 2.58, -3.09, -3.15])
    m.rod(shaft(z), shaft(z - 0.038), 0.035, 0.035, z > 0 ? 0xcba35b : iron, 14)
  const path = [-3.13, -3.22, -3.24, -3.48, -3.79]
  rings(
    m,
    path.length,
    4,
    (i, a) => {
      const [x, y, z] = shaft(path[i]),
        h = [0.036, 0.044, 0.086, 0.055, 0.001][i]
      return [x - h * 0.42 * Math.cos(a), y + h * Math.sin(a), z]
    },
    (x, y, z) => color(0x4f4b3f).lerp(color(0xe5e4c4), ramp(y - shaft(z)[1], -0.02, 0.026))
  )
  // Flattened vanes on the nock, white above and vermilion below.
  for (const sign of [-1, 1]) {
    const quill = [2.55, 2.73, 3.45, 3.66, 3.78, 3.85]
    rings(
      m,
      quill.length,
      8,
      (i, a) => {
        const z = quill[i],
          [x, y] = shaft(z),
          h = [0.007, 0.029, 0.066, 0.069, 0.054, 0.004][i]
        return [x + Math.cos(a) * 0.012, y + sign * (0.018 + h * (1 + Math.sin(a))), z]
      },
      (x, y, z) =>
        color(sign > 0 ? 0xded7af : 0xac4023).multiplyScalar(0.92 + 0.085 * Math.sin(111 * z - 121 * y))
    )
  }
}

export function earMachine(w) {
  const m = new Model(w, u, v, 'Нож между ушами')
  const base = (x, z) => [
    X(u) + x * Math.cos(yaw) + z * Math.sin(yaw),
    Z(v) - x * Math.sin(yaw) + z * Math.cos(yaw),
  ]
  const floor = (x, z) => terrainY(w.ground, ...base(x, z))
  const seat = floor(0.21, 0.73) + 0.208
  const far = floor(0.21, -0.73) - seat + 0.00185
  const nearBowl = pinna(m, 1, 0)
  const backBowl = pinna(m, -1, far)
  // One fine trail on the *inner* cheek of the second ear, visible
  // only through the opening. Use the same ray for both wounds.
  for (const shell of [nearBowl, backBowl]) {
    const sample = surfaceSampler(shell, 2.31, 4)
    let z = 0
    for (let i = 0; i < 8; i++) z = sample(...shaft(z).slice(0, 2), z)
    const [x, y] = shaft(z)
    const path = Array.from({ length: 16 }, (_, j) => {
      const d = j * (shell === nearBowl ? 0.015 : 0.061)
      const px = x + 0.023 * Math.sin(d * 6) + 0.042 * d
      return [px, y - d, sample(px, y - d, z) + 0.002]
    })
    m.curl(path, [0.021, 0.012, 0.009, 0.008, 0.017, 0.002], 0x823521, 41, 7)
  }
  cutler(m)
  arrow(m)
  const group = m.place(1, yaw, 0, seat)
  crushed(w, group, floor, nearBowl)
  for (const [x, z, r] of [
    [-1.64, 1.32, 0.59],
    [-0.95, 1.47, 0.51],
    [-0.32, 1.86, 0.57],
    [0.26, 1.81, 0.59],
    [0.77, 1.91, 0.35],
  ])
    w.block(...base(x, z), r)
  for (const side of [-1, 1])
    for (const x of [-1.06, -0.4, 0.33, 0.96]) w.block(...base(x, 0.75 * side), 0.685)
  for (let x = 0.6; x <= 3.15; x += 0.5) w.block(...base(x, 0), 0.34)
  w.animate.push((t) => {
    const pace = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 13)
    group.scale.y = 1 - 0.019 * pace
  })
  return group
}
