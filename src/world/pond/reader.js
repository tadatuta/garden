import { nativeDigit } from '../nativeHand.js'
import { nativeSpan } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { cueSpeed } from '../events.js'
import * as T from 'three'
import { cuts } from '../../foley.js'
import { color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const sides = [-1, 1]
const elbows = [13, 14]
const soot = color(0x111316),
  slate = color(0x454844),
  pewter = color(0xa6a38a),
  shadow = color(0x302928)
const smooth = T.MathUtils.smoothstep
const period = 18.63,
  at = 6.23,
  pitch = 0.79

function cloth(x, y, z, i) {
  const nap = 0.065 * Math.sin(53 * x + 27 * y - 12 * z) + 0.083 * random(i, 65)
  return soot.clone().lerp(slate, 0.13 + nap + 0.083 * Math.cos(28 * z + x * 4))
}

// Trace the two sides of the profile from the nape down into the pond.
// The long hook in front of the book is the upper lobe of the caudal fin.
function body(m) {
  // In the shallow pool the submerged lobe has only 0.34 local units before the bed.
  const rows = [
    [-0.393, 0.96, -0.14, 0.96, 0.13],
    [-0.365, 0.81, -0.096, 0.83, 0.16],
    [-0.343, 0.678, -0.012, 0.704, 0.211],
    [-0.323, 0.544, 0.108, 0.54, 0.26],
    [-0.301, 0.383, 0.212, 0.368, 0.282],
    [-0.267, 0.195, 0.282, 0.204, 0.286],
    [-0.268, 0.086, 0.304, 0.045, 0.281],
    [-0.305, 0.042, 0.268, -0.024, 0.273],
    [-0.42, 0.033, 0.175, -0.052, 0.26],
    [-0.56, 0.039, -0.047, -0.083, 0.246],
    [-0.708, -0.006, -0.327, -0.115, 0.235],
    [-0.884, -0.021, -0.65, -0.122, 0.21],
    [-1.046, -0.041, -0.945, -0.137, 0.173],
    [-1.265, -0.059, -1.248, -0.135, 0.125],
    [-1.504, -0.065, -1.51, -0.125, 0.091],
    [-1.699, -0.067, -1.753, -0.12, 0.076],
    [-1.882, -0.061, -1.97, -0.095, 0.061],
    [-2.009, -0.041, -2.12, -0.072, 0.048],
    [-2.084, -0.01, -2.193, -0.041, 0.04],
    [-2.127, 0.09, -2.217, 0.026, 0.029],
    [-2.116, 0.24, -2.194, 0.224, 0.021],
    [-2.086, 0.36, -2.132, 0.371, 0.011],
    [-2.052, 0.453, -2.051, 0.454, 0.002],
  ]
  const n = m.world.cpu ? 20 : 36
  const fish = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, u, v, r] = rows[i]
      const s = 0.5 - 0.5 * Math.sin(a)
      return [mix(x, u, s), mix(y, v, s), r * Math.cos(a)]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / n)
      const fin = smooth(t, 14, 18)
      const streak = (0.5 + 0.5 * Math.cos((5 * TAU * i) / n - 0.4 * t)) ** 4
      const scale = 0.12 * random(i, 15) + 0.105 * Math.sin(y * 62 + x * 7)
      return soot
        .clone()
        .lerp(slate, 0.22 + scale + 0.2 * fin)
        .lerp(pewter, (0.017 + 0.08 * fin) * streak)
    }
  )
  chain(fish, n, [2, 5, 1, 3, 7], [0, 0.1, 0.31, 0.66, 0.87])
  // The dorsal spur folds back, and the lower caudal lobe sweeps down
  // from the same root as the hook. The shorter fins stay under the body.
  for (const [first, second, path] of [
    [
      1,
      3,
      [
        [-0.712, -0.031, 0, 0.018, 0.007],
        [-0.812, -0.027, 0, 0.048, 0.019],
        [-0.952, -0.024, 0, 0.047, 0.022],
        [-1.07, -0.02, 0, 0.032, 0.018],
        [-1.118, -0.009, 0, 0.014, 0.013],
        [-1.129, 0.046, 0, 0.002, 0.002],
      ],
    ],
    [
      3,
      7,
      [
        [-1.471, -0.106, 0, 0.045, 0.014],
        [-1.646, -0.113, 0, 0.065, 0.031],
        [-1.824, -0.131, 0, 0.079, 0.036],
        [-1.992, -0.16, 0, 0.068, 0.029],
        [-2.097, -0.194, 0, 0.042, 0.018],
        [-2.163, -0.225, 0, 0.02, 0.009],
        [-2.201, -0.242, 0, 0.002, 0.002],
      ],
    ],
    [
      1,
      3,
      [
        [-0.467, -0.097, 0, 0.054, 0.042],
        [-0.648, -0.127, 0, 0.087, 0.041],
        [-0.83, -0.152, 0, 0.056, 0.027],
        [-1.015, -0.176, 0, 0.036, 0.015],
        [-1.151, -0.203, 0, 0.002, 0.002],
      ],
    ],
    [
      1,
      1,
      [
        [-0.1, -0.079, 0.064, 0.057, 0.052],
        [-0.195, -0.112, 0.068, 0.085, 0.042],
        [-0.277, -0.153, 0.071, 0.062, 0.028],
        [-0.343, -0.19, 0.071, 0.031, 0.017],
        [-0.394, -0.218, 0.071, 0.002, 0.002],
      ],
    ],
  ]) {
    const detail = m.world.cpu ? 8 : 14
    const fin = sweep(m, path, cloth, detail)
    bind(fin, first, second, (_x, _y, _z, i) => smooth(i / detail, 0, path.length - 3))
  }
}

// A short cape, cut higher above the elbows. Fold the outer edge back
// underneath the shoulders so a low view also sees the lining.
function mantle(m) {
  const n = m.world.cpu ? 28 : 52
  const layers = [
    [0, 0.013],
    [0.08, 0.02],
    [0.246, 0.025],
    [0.47, 0.022],
    [0.68, 0.016],
    [0.85, 0.012],
    [0.955, 0.011],
    [0.977, 0.016],
    [0.995, 0.012],
    [1, 0.004],
    [0.993, -0.007],
    [0.951, -0.011],
    [0.72, -0.016],
    [0.47, -0.018],
    [0.22, -0.012],
    [0, 0.013],
  ]
  const cape = rings(
    m,
    layers.length,
    n,
    (i, a) => {
      const [s, border] = layers[i]
      const v = Math.sin(a)
      const drape = Math.sin(s * Math.PI)
      const crease = 0.014 * Math.cos(9 * a + 1.72 * s) + 0.009 * Math.sin(13 * a - 2 * s)
      const r = border + 0.051 * drape + s * crease
      const shoulder = s * Math.exp(-((v - 0.61) ** 2) * 5.9)
      return [
        mix(-0.25, -0.054, s) - (mix(0.184, 0.424, s) + r) * v - 0.049 * shoulder,
        mix(0.868, 0.246 + 0.263 * v, s) + s * crease + 0.049 * shoulder,
        (mix(0.165, 0.358, s) + r + 0.261 * shoulder) * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      return cloth(x, y, z, i)
        .lerp(pewter, j === 7 ? 0.148 : 0)
        .multiplyScalar(j > 9 ? 0.56 : 1)
    }
  )
  bind(cape, 5, 1, (x, y) => 1 - smooth(y, 0.015, 0.379))
}

function hood(m) {
  const start = m.shapes.length
  const n = m.world.cpu ? 24 : 44
  // Recess the face behind the projecting cloth at the brow.
  const rows = [
    [-0.413, 1.039, 0.167, 0.134],
    [-0.493, 1.041, 0.187, 0.173],
    [-0.499, 1.042, 0.198, 0.183],
    [-0.493, 1.044, 0.205, 0.189],
    [-0.445, 1.057, 0.217, 0.211],
    [-0.37, 1.064, 0.236, 0.23],
    [-0.261, 1.066, 0.244, 0.233],
    [-0.159, 1.056, 0.234, 0.203],
    [-0.084, 1.035, 0.214, 0.155],
    [-0.047, 1.006, 0.18, 0.088],
    [-0.032, 0.984, 0.097, 0.038],
    [-0.029, 0.974, 0.003, 0.002],
  ]
  rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, h, r] = rows[i]
      const sag = Math.sin(a)
      const fold = 0.007 * Math.sin(7 * a + 0.35 * i) * smooth(i, 1, 5)
      return [x + sag * (0.059 - 0.006 * i), y - (h + fold) * sag, (r + fold) * Math.cos(a)]
    },
    (x, y, z, i) => cloth(x, y, z, i).lerp(pewter, Math.floor(i / n) === 2 ? 0.155 : 0)
  )
  m.oval([-0.432, 1.022, 0], [0.117, 0.204, 0.165], 0x211f1f, [0, 0, 0.21], 24)
  for (const d of sides) {
    m.curl(
      [
        [-0.542, 1.089, d * 0.058],
        [-0.527, 1.122, d * 0.114],
        [-0.494, 1.112, d * 0.16],
      ],
      [0.004, 0.014, 0.002],
      0x4b4036,
      11,
      7
    )
  }
  assign(m, start, 2)
}

function bill(m) {
  // Each row is a section through both plates. A narrow dark lip follows
  // the broad spoon tip, which curls up at the very end.
  const rows = [
    [-0.412, 0.936, 0.116, 0.126],
    [-0.485, 0.93, 0.123, 0.117],
    [-0.551, 0.904, 0.098, 0.085],
    [-0.635, 0.877, 0.08, 0.067],
    [-0.72, 0.864, 0.084, 0.061],
    [-0.786, 0.861, 0.099, 0.06],
    [-0.828, 0.865, 0.088, 0.064],
    [-0.848, 0.877, 0.053, 0.048],
    [-0.856, 0.889, 0.024, 0.022],
    [-0.859, 0.893, 0.001, 0.001],
  ]
  const n = m.world.cpu ? 16 : 28
  const ridgeLight = color(0xcfc8ad)
  for (const lower of [false, true]) {
    const jaw = rings(
      m,
      rows.length,
      n,
      (i, a) => {
        const [x, y, r, h] = rows[i]
        const s = Math.sin(a)
        const inside = lower ? s > 0 : s < 0
        return [
          x,
          y + (lower ? -0.001 : 0.001) + (inside ? 0 : h * s * (lower ? 0.75 : 1)),
          r * Math.cos(a) * (lower ? 0.968 : 1),
        ]
      },
      (x, y, z, i) => {
        const a = (TAU * i) / n,
          v = Math.sin(a)
        if (lower ? v >= 0 : v <= 0) return color(0x241919)
        const crown = Math.max(0, v)
        const light = crown ** 4 * (1 - smooth(-x, 0.58, 0.85))
        const lip = (1 - Math.abs(v)) ** 4
        return shadow
          .clone()
          .lerp(pewter, (lower ? 0.13 : 0.19 + 0.26 * crown) + 0.041 * random(i, 27))
          .lerp(ridgeLight, 0.81 * light)
          .lerp(soot, 0.31 * lip)
      }
    )
    bind(jaw, lower ? 12 : 2)
  }
  for (const d of sides)
    bind(m.oval([-0.614, 0.946, d * 0.043], [0.027, 0.005, 0.012], 0x221b18, [0, 0, 0.43], 12), 2)
}

function eye(m, d) {
  const centre = [-0.516, 1.071, d * 0.108]
  const yaw = d === 1 ? -0.96 : -Math.PI + 0.96
  const globe = d < 0 ? 8 : 9,
    lid = globe + 2
  const frame = new T.Matrix4().makeRotationY(yaw).setPosition(...centre)
  const inverse = frame.clone().invert()
  const radius = 0.04,
    n = m.world.cpu ? 14 : 24
  const start = m.shapes.length
  const bands = [
    [3.14, 0x171517],
    [2.04, 0x231e19],
    [1.38, 0x544736],
    [1.08, 0xa49266],
    [0.87, 0xb5935e],
    [0.69, 0x925f34],
    [0.63, 0x190f0a],
    [0.48, 0x140f0e],
    [0.22, 0x100f0e],
    [0.001, 0x100e0b],
  ]
  rings(
    m,
    bands.length,
    n,
    (i, a) => {
      const t = bands[i][0],
        r = radius * Math.sin(t)
      return [r * Math.cos(a), r * Math.sin(a), radius * Math.cos(t)]
    },
    (x, y, z, i) => color(bands[Math.floor(i / n)][1]).multiplyScalar(0.87 + 0.25 * random(i, 17))
  )
  m.oval([0.008 * d, 0.013, 0.036], [0.0049, 0.0049, 0.0023], 0xfff3cc, [], 10)
  assign(m, start, globe)
  // Rotate a thin segment of the sphere down over the cornea. The
  // pupil can follow the line of script without deforming the eyelid.
  for (const upper of [false, true]) {
    const r = radius + 0.003,
      sign = upper ? 1 : -1
    const cover = rings(
      m,
      8,
      n,
      (i, a) => {
        const t = (1.57 * i) / 7
        return [
          r * Math.cos(t) * Math.cos(a),
          sign * r * Math.sin(t),
          -sign * r * Math.cos(t) * Math.sin(a),
        ]
      },
      (x, y, z, i) => cloth(x, y, z, i).lerp(pewter, i < n ? 0.23 : 0.035)
    )
    if (!upper) cover.rotateX(0.56)
    bind(cover, upper ? lid : 2)
  }
  for (let i = start; i < m.shapes.length; i++) m.shapes[i].applyMatrix4(frame)
  function rotate(mat, head, turn, dip) {
    mat.makeRotationY(turn).multiply(rot.makeRotationX(dip))
    mat.multiply(inverse).premultiply(frame).premultiply(head)
  }
  const rot = new T.Matrix4()
  return (b, scan, dip, close) => {
    rotate(b[globe], b[2], scan - 0.39 * d, dip)
    rotate(b[lid], b[2], 0, 1.24 * close - 0.68)
  }
}

// u runs from head to foot of the folio, v crosses the gutter. The
// binding, ink and both hands are all shaped on this same curved surface.
function folio(u, v, h = 0) {
  const spread = Math.min(Math.abs(v), 0.31)
  const curve = h + spread * (0.59 - 0.91 * spread)
  return [-0.883 + 0.8 * u + 0.6 * curve, 0.377 - 0.6 * u + 0.8 * curve, v]
}
function shapeToBook(g) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...folio(p.getX(i), p.getZ(i), p.getY(i)))
  g.computeVertexNormals()
}
function book(m) {
  const leather = color(0x483129)
  const gold = color(0xcfac69)
  const paper = color(0xf3e3ba)
  const n = m.world.cpu ? 16 : 28
  // The end grain and the gilding are part of the two solid volumes.
  for (const cover of [true, false]) {
    const g = cover
      ? new T.BoxGeometry(0.53, 0.023, 0.62, 8, 2, n).translate(0, -0.0625, 0)
      : new T.BoxGeometry(0.504, 0.051, 0.586, 7, 8, n).translate(0, -0.0255, 0)
    m.ink(g, (u, h, v, i) => {
      const grain = random(i, 44)
      if (cover) {
        const border = Math.max(Math.abs(u) / 0.265, Math.abs(v) / 0.31)
        return leather.clone().lerp(gold, (border > 0.999 ? 0.38 : 0.05) + 0.086 * grain)
      }
      const face = smooth(h, -0.002, 0)
      const shade = smooth(Math.abs(v), 0, 0.143)
      return gold
        .clone()
        .lerp(paper, 0.3 + 0.52 * face + 0.14 * grain)
        .multiplyScalar(mix(0.87 + 0.14 * Math.cos(480 * h), 0.69 + 0.33 * shade, face))
    })
    shapeToBook(g)
  }
  // Pen strokes in small uneven clusters. Leave the fore-edge free
  // where the projecting thumbs come to rest.
  for (const d of sides) {
    for (let k = 0; k < 9; k++) {
      const u = (k - 4) * 0.049
      const long = k === 8 ? 3 : 5
      for (let j = 0; j < long; j++) {
        const a = 0.037 + 0.037 * j
        const end = a + 0.018 + 0.016 * random(k + 9 * j, 17 + d)
        const r = 0.003 + 0.002 * random(k + j * 3, d)
        m.curl(
          [folio(u, d * a), folio(u + 0.001, d * mix(a, end, 0.6)), folio(u, d * end)],
          [r, r * 1.34, r * 0.5],
          k === 0 || (j === 0 && k === 4) ? 0x923620 : 0x604536,
          4,
          4
        )
      }
    }
    for (const k of [-1, 1]) {
      const u = k * 0.231
      m.curl(
        Array.from({ length: 9 }, (_, i) => folio(u, d * (0.022 + i * 0.03), -0.074)),
        [0.001, 0.003, 0.003, 0.001],
        0xa97a38,
        12,
        4
      )
    }
  }
}

function arm(m, d) {
  const z = d * 0.241
  const elbow = elbows[d > 0 ? 1 : 0]
  const ivory = color(0xd0c6a4)
  const skin = (x, y, z, i) =>
    shadow.clone().lerp(pewter, 0.28 + 0.137 * Math.sin(12 * x - 7 * y) + 0.14 * random(i, 6))

  const n = m.world.cpu ? 16 : 24
  const path = [
    [-0.245, 0.63, d * 0.194, 0.071, 0.065],
    [-0.288, 0.559, d * 0.251, 0.094, 0.078],
    [-0.321, 0.466, d * 0.269, 0.092, 0.078],
    [-0.357, 0.356, d * 0.316, 0.082, 0.072],
    [-0.394, 0.261, d * 0.352, 0.072, 0.066],
    [-0.443, 0.203, d * 0.355, 0.075, 0.073],
    [-0.488, 0.18, d * 0.347, 0.078, 0.073],
    [-0.559, 0.168, d * 0.334, 0.073, 0.078],
    [-0.66, 0.165, d * 0.297, 0.059, 0.068],
    [-0.723, 0.17, d * 0.261, 0.05, 0.061],
    [...folio(0.18, z, -0.167), 0.049, 0.062],
  ]
  const palm = [
    [0.134, -0.139, 0.054, 0.075],
    [0.082, -0.118, 0.042, 0.078],
    [0.047, -0.108, 0.029, 0.073],
    [0.023, -0.104, 0.013, 0.059],
    [0.019, -0.104, 0.001, 0.045],
  ]
  // Carry a single surface around the elbow and into the palm. The
  // breadth of each hand follows the curve of the binding.
  const limb = rings(
    m,
    path.length + palm.length,
    n,
    (i, a) => {
      if (i >= path.length) {
        const [u, h, r, width] = palm[i - path.length]
        return folio(u, z + width * Math.cos(a), h + r * Math.sin(a))
      }
      const [x, y, v, r, width] = path[i]
      const prev = path[i - 1] ?? path[i]
      const next = path[i + 1] ?? folio(0.134, z, -0.139)
      const angle = Math.atan2(next[1] - prev[1], next[0] - prev[0])
      const flexors = pulse(i, 4, 6, 7, 9)
      const tendon = pulse(i, 6, 8, 9, 10)
      const across = d * Math.cos(a)
      const ridge = Math.max(0, Math.cos(a - (Math.PI / 2 - d * 0.38))) ** 6
      const step = (r + 0.006 * tendon * ridge) * Math.sin(a)
      return [
        x + step * Math.sin(angle),
        y - step * Math.cos(angle),
        v + (width + 0.009 * flexors * Math.max(0, across)) * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      const a = (TAU * (i % n)) / n
      const lit = Math.max(0, Math.sin(a + d * 0.31))
      const ridge = Math.max(0, Math.cos(a - (Math.PI / 2 - d * 0.38))) ** 6
      const exposed = pulse(row, 2, 5, 8, 11)
      const stroke = 0.86 + 0.14 * Math.cos(117 * z + 16 * y)
      return skin(x, y, z, i)
        .lerp(pewter, 0.46 * lit ** 2)
        .lerp(ivory, 0.63 * exposed * ridge * stroke)
        .multiplyScalar(0.7 + 0.39 * lit)
    }
  )
  bind(
    limb,
    5,
    elbow,
    (x, y, z, i) => 1 - smooth(y, 0.229, 0.479) * (1 - smooth(Math.floor(i / n), 4, 6))
  )
  // Let the elbow yield slightly while the wrist and both hands follow the binding.
  const joints = limb.attributes.joints
  for (let i = 6 * n; i < joints.count; i++)
    joints.setXYZ(i, elbow, 4, Math.round(255 * smooth(Math.floor(i / n), 6, 10)))
  nativeSpan(limb, supporting(), 0, n, 0, path.length - 1, 6)
  // The four fingers support the underside of the board at h = -0.074.
  const digits = m.shapes.length
  for (let i = 0; i < 4; i++) {
    const v = d * (0.181 + i * 0.038)
    const u = [-0.084, -0.121, -0.136, -0.112][i]
    const s = 0.01 * d * (i - 1.5)
    sweep(
      m,
      [
        [0.074, -0.105, v, 0.011, 0.011],
        [0.038, -0.096, v, 0.022, 0.018],
        [-0.018, -0.096, v + s * 0.36, 0.021, 0.016],
        [u + 0.05, -0.091, v + s * 0.75, 0.017, 0.016],
        [u + 0.021, -0.088, v + s, 0.014, 0.014],
        [u + 0.009, -0.086, v + s, 0.012, 0.013],
        [u, -0.086, v + s, 0.002, 0.002],
      ],
      skin,
      10
    )
    nativeDigit(m.shapes.at(-1), supporting(), 10, 4 - i)
  }
  sweep(
    m,
    [
      [0.143, -0.141, 0.271 * d, 0.027, 0.031],
      [0.135, -0.122, 0.315 * d, 0.032, 0.032],
      [0.126, -0.092, 0.344 * d, 0.029, 0.025],
      [0.105, -0.041, 0.354 * d, 0.023, 0.021],
      [0.083, 0.001, 0.341 * d, 0.022, 0.021],
      [0.061, 0.021, 0.313 * d, 0.022, 0.018],
      [0.047, 0.021, 0.282 * d, 0.021, 0.017],
      [0.029, 0.01555, 0.257 * d, 0.018, 0.014],
      [0.021, 0.016, 0.246 * d, 0.012, 0.01],
      [0.018, 0.016, 0.24 * d, 0.002, 0.002],
    ],
    (x, y, z, i) => skin(x, y, z, i).lerp(pewter, smooth(y, -0.08, 0.023) * 0.72),
    12,
    [1, 0, 0]
  )
  nativeDigit(m.shapes.at(-1), supporting(), 12, 0)
  for (const g of m.shapes.slice(digits)) shapeToBook(g)
}

export function reader(w) {
  const m = new Model(w, 387, 947, 'Читатель в чёрной воде')
  body(m)
  mantle(m)
  hood(m)
  bill(m)
  const eyes = sides.map((d) => eye(m, d))
  const held = m.shapes.length
  book(m)
  for (const d of sides) arm(m, d)
  assign(m, held, 4)

  animateModel(
    m,
    ({ id, b, phase, noticedAt }, t) => {
      const cycle = Math.floor(t / period)
      const time = ((t % period) - at) * pitch * cueSpeed(id, cycle)
      const [, duration, curve] = cycle % 3 === 1 ? cuts.mallard : cuts.croak
      const sample = time * 20,
        i = Math.floor(sample)
      const call = mix(curve[i] ?? 0, curve[i + 1] ?? 0, sample - i)
      const look = Math.max(
        pulse(time, -0.88, -0.029, duration, duration + 1.23),
        pulse(t - (noticedAt ?? -20), 0, 0.51, 1.27, 2.11)
      )
      const inhale = 0.5 + 0.5 * Math.sin(1.927 * t + phase)
      const breath = 0.71 * inhale + 0.29 * pulse(time, -1, -0.15, 0.07, 0.61)
      // Brief fixations along a line followed by a fast return to the margin.
      const line = t / 1.37,
        f = line - Math.floor(line)
      const hesitation = 2 * random(Math.floor(line) + id, 76) - 1
      const progress = f + 0.13 * hesitation * Math.sin(Math.PI * f)
      const read = [-0.11, -0.041, 0.032, 0.119, 0.22]
      const step = Math.min(3, Math.floor(progress * 4))
      const track = mix(read[step], read[step + 1], smooth(4 * progress - step, 0.08, 0.47))
      const scan = mix(track, -0.11, smooth(progress, 0.9, 1))
      const page = Math.cos((TAU * line) / 18)
      const tilt = drift(t, id, 24, 2.69)
      pivot(
        b[1],
        b[0],
        [0.08, 0, 0],
        0.012 * Math.sin(t * 0.83),
        0.023 * Math.sin(t * 0.64),
        0.008 * Math.sin(0.98 * t),
        0,
        0.012 * Math.sin(1.09 * t)
      )
      b[5]
        .makeScale(1 + 0.035 * breath, 1 + 0.026 * breath, 1 + 0.037 * breath)
        .setPosition(0.002 * breath, -0.004 * breath, 0)
        .premultiply(b[1])
      pivot(
        b[2],
        b[5],
        [-0.27, 0.872, 0],
        0.05 * tilt,
        0.12 * page + 0.22 * look * tilt,
        0.104 - 0.26 * look - 0.042 * call + 0.037 * Math.sin(2.1 * line)
      )
      pivot(b[12], b[2], [-0.421, 0.936, 0], 0, 0, 0.148 * call)
      for (const follow of eyes)
        follow(b, (scan + 0.097 * page) * (1 - look), 0.413 - 0.39 * look, blink(t, id))
      pivot(
        b[4],
        b[1],
        [-0.459, 0.186, 0],
        0.025 * Math.sin(t * 0.946),
        0.03 * page,
        0.057 * look - 0.035 * breath
      )
      for (const [i, joint] of elbows.entries()) {
        const side = sides[i]
        const settle = (t + phase + i * 0.71) % (4.23 + 1.18 * i)
        const shift = pulse(settle, 0.38, 0.72, 0.93, 1.53)
        b[joint].makeTranslation(0, 0.004 * shift, side * 0.006 * shift).premultiply(b[4])
      }
      pivot(b[3], b[1], [-0.638, -0.113, 0], 0, 0.121 * Math.sin(1.57 * t), 0.011 * Math.cos(1.413 * t))
      pivot(
        b[7],
        b[3],
        [-1.702, -0.329, 0],
        0.119 * Math.sin(1.57 * t - 1.64),
        0.214 * Math.sin(1.57 * t - 1.12),
        0.052 * Math.sin(t - 0.91)
      )
    },
    {
      beast: {
        kind: 'reader',
        fin: { bone: 7, tip: [-2.147, 0.002, 0], width: 0.83 },
        eye: 1.071,
        reach: -0.516,
        voiceJoint: 2,
        voicePoint: [-0.748, 0.863, 0],
        voice: ['croak', 10.9, 0.169, period, pitch, 'mallard'],
        voiceCue: [period, at],
      },
    }
  )
  m.place(1.414, 0.104, 0.72, 0)
}
