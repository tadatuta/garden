import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep
const lead = color(0xfff6d7),
  ash = color(0x899697),
  ochre = color(0xc7a059),
  ink = color(0x312e27)
const reach = 0.49,
  eye = 1.4,
  hinge = [0.51, 1.348, 0]

function wash(x, y, z, i) {
  const streak = Math.sin(87 * (y - 0.52 * x) + 2 * Math.sin(28 * x + 7 * z))
  const gold = smooth(x, 0.04, 0.32) * pulse(y, 1.06, 1.18, 1.28, 1.42)
  return ash
    .clone()
    .lerp(lead, smooth(y - 0.27 * x, 0.721, 1.098))
    .lerp(ochre, gold * (0.23 + 0.19 * streak))
    .multiplyScalar(0.923 + 0.121 * random(i, 32) + 0.042 * streak)
}

// At (22, 452) the rounded shoulder ends in a narrow cleft behind the neck.
// Each row joins the back or nape to the keel or front of the throat.
function body(m) {
  const rows = [
    [-0.312, 0.832, -0.312, 0.832, 0],
    [-0.26, 0.967, -0.234, 0.778, 0.092],
    [-0.189, 1.093, -0.142, 0.742, 0.148],
    [-0.099, 1.211, -0.04, 0.734, 0.192],
    [-0.004, 1.293, 0.066, 0.755, 0.221],
    [0.099, 1.356, 0.167, 0.808, 0.229],
    [0.182, 1.371, 0.241, 0.883, 0.208],
    [0.242, 1.36, 0.309, 0.919, 0.179],
    [0.3, 1.32, 0.373, 0.895, 0.153],
    [0.34, 1.259, 0.425, 0.882, 0.142],
    [0.367, 1.189, 0.486, 0.899, 0.131],
    [0.383, 1.134, 0.532, 0.958, 0.116],
    [0.39, 1.113, 0.55, 1.027, 0.101],
    [0.396, 1.145, 0.544, 1.108, 0.084],
    [0.389, 1.2, 0.516, 1.181, 0.069],
    [0.376, 1.253, 0.485, 1.251, 0.057],
    [0.363, 1.306, 0.474, 1.302, 0.055],
    [0.362, 1.366, 0.478, 1.323, 0.062],
    [0.373, 1.42, 0.493, 1.332, 0.073],
    [0.401, 1.452, 0.51, 1.338, 0.08],
    [0.443, 1.467, 0.529, 1.344, 0.077],
    [0.493, 1.462, 0.551, 1.348, 0.061],
    [0.537, 1.443, 0.569, 1.351, 0.047],
    [0.576, 1.398, 0.592, 1.355, 0.026],
    [0.598, 1.376, 0.598, 1.376, 0],
  ]
  const n = m.world.cpu ? 24 : 40
  const g = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, u, v, r] = rows[i]
      const f = (1 - Math.cos(a)) / 2
      return [mix(x, u, f), mix(y, v, f), r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      const fold = pulse(row, 9, 11, 14, 17) * smooth(Math.cos((i * TAU) / n), 0.55, 0.94)
      const belly = pulse(x, -0.25, -0.03, 0.264, 0.412) * (1 - smooth(y - 0.44 * x, 0.706, 0.816))
      return wash(x, y, z, i).lerp(ink, Math.max(0.92 * fold, 0.73 * belly))
    }
  )
  chain(g, n, [1, 2, 3], [8 / 24, 14 / 24, 18 / 24])
  for (let k = -3; k <= 3; k++) {
    const z = 0.041 * k
    const feather = sweep(
      m,
      [
        [-0.096, 0.883, z * 0.4, 0.038],
        [-0.203, 0.816, z * 0.67, 0.046, 0.052],
        [-0.285, 0.745, z, 0.033, 0.046],
        [-0.352, 0.682, z * 1.07, 0.018, 0.031],
        [-0.411 + 0.003 * k * k, 0.639 + 0.005 * k * k, z * 1.19, 0.001],
      ],
      (_, y, z, i) => ash.clone().lerp(ink, 0.28 + 0.16 * Math.cos(i) - 0.04 * Math.abs(k)),
      10
    )
    bind(feather, 1, 11, (x) => smooth(-x, 0.18, 0.36))
  }
}

function wing(m, d) {
  const first = m.shapes.length
  const low = m.world.cpu
  function at(u, a, h = 0) {
    const arc = Math.sin(Math.PI * u)
    const r = arc ** 0.64 * (1.16 - 0.39 * u)
    return [
      0.345 - 0.732 * u,
      1.178 - 0.54 * u + 0.125 * arc + (0.2 * r + h) * Math.cos(a),
      d * (0.074 + 0.106 * arc + (0.111 * r + h) * Math.sin(a)),
    ]
  }
  const rows = low ? 16 : 25
  rings(m, rows, low ? 20 : 32, (i, a) => at(i / (rows - 1), -d * a), wash)
  // The long white scapulars overlap a blue-grey fan. Their dark lower
  // margin describes the bowed line across the painted wing.
  const n = low ? 8 : 12,
    length = low ? 10 : 16
  for (let layer = 0; layer < 3; layer++) {
    const count = [11, 8, 7][layer]
    for (let k = 0; k < count; k++) {
      const f = k / (count - 1),
        seed = k + 13 * layer
      const from = [0.23, 0.118, 0.032][layer] + 0.085 * f + 0.063 * random(seed, 9)
      const edge = layer === 1 && k === count - 1
      const to = edge
        ? 0.965
        : [0.987, 0.956, 0.536][layer] - [0.071, 0.077, 0.164][layer] * f - 0.046 * random(seed)
      const base = edge ? ink : layer ? lead : ash
      const shade = base.clone().lerp(layer ? ochre : ink, (layer === 2 ? 0.35 : 0.19) * random(seed, 4))
      rings(
        m,
        length,
        n,
        (j, a) => {
          const t = j / (length - 1)
          const vane = Math.sin(Math.PI * t) ** (layer === 2 ? 0.49 : 0.72)
          const angle =
            0.201 + (layer ? 1.63 : 2.74) * f + (0.77 - 0.42 * f) * t + (edge ? 0.35 : 0.19) * vane
          const lift = 0.009 * t - 0.008 + (-0.001 + 0.008 * layer + 0.017 * Math.cos(a)) * vane
          return at(mix(from, to, t), angle - d * (edge ? 0.114 : 0.198) * vane * Math.sin(a), lift)
        },
        (x, y, z, i) => {
          const ridge = Math.max(0, Math.cos((TAU * i) / n))
          const tip = smooth(-x, 0.082, 0.384)
          return shade
            .clone()
            .lerp(ash, edge ? 0.24 + 0.58 * tip : layer ? 0.57 * tip : 0)
            .multiplyScalar(0.765 + 0.156 * ridge + 0.09 * ridge ** 10 + 0.135 * random(seed, i))
        }
      )
    }
  }
  for (const g of m.shapes.slice(first))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => smooth(-x, -0.05, 0.31))
}

function plumes(m, d) {
  // Narrow blades down the throat, then longer, loose threads at the bib.
  const tips = [
    [0.626, 1.021, 0.018, 0.013],
    [0.608, 1.108, 0.009, 0.027],
    [0.585, 1.002, 0.014, 0.043],
    [0.576, 1.033, 0.008, 0.061],
    [0.542, 0.932, 0.012, 0.078],
    [0.54, 0.868, 0.005, 0.033],
    [0.514, 0.904, 0.009, 0.064],
    [0.484, 0.829, 0.004, 0.097],
    [0.423, 0.797, 0.005, 0.119],
  ]
  for (const [k, [x, y, r, depth]] of tips.entries()) {
    const high = k < 5
    const points = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9
      const arc = Math.sin(Math.PI * t)
      const breadth = r * (0.61 + 0.59 * arc) * (1 - 0.98 * t ** 2)
      return [
        mix(high ? 0.455 : x - 0.04, x, t) + (high ? 0.027 : 0.041) * arc,
        mix(high ? 1.279 + 0.017 * Math.sin(k * 4) : 1.097, y, t),
        d * depth * (0.62 + 0.47 * t + 0.17 * arc),
        breadth,
        1.46 * breadth,
      ]
    })
    const quill = sweep(
      m,
      points,
      (_, y, z, i) => {
        const stain = i % 8 < 4 ? 0.07 : 0.31
        return lead
          .clone()
          .lerp(ash, stain + smooth(-y, -1.19, -0.864) * 0.56)
          .lerp(ink, k === 3 ? 0.53 : 0)
      },
      8
    )
    bind(quill, high ? 2 : 1, 13, (_, y) => smooth(-y, high ? -1.21 : -1.067, -0.97))
  }
}

function legs(m, d) {
  const x = -0.016 + 0.048 * d,
    z = 0.098 * d
  const leg = sweep(
    m,
    [
      [x + 0.036, 0.853, z * 0.78, 0.061],
      [x + 0.012, 0.767, z, 0.045],
      [x, 0.712, z, 0.023],
      [x - 0.006, 0.644, z, 0.016],
      [x - 0.009, 0.58, z, 0.015],
      [x - 0.009, 0.559, z, 0.019],
      [x - 0.007, 0.542, z, 0.013],
      [x + 0.013, 0.361, z * 1.06, 0.011],
      [x + 0.03, 0.182, z * 1.13, 0.012],
      [x + 0.048, 0.039, z * 1.25, 0.018],
    ],
    (u, y, v, i) => {
      const shade = smooth(x + 0.045 - u - 0.087 * y, -0.014, 0.017)
      const dark = smooth(y, 0.505, 0.65) * (d > 0 ? 0.55 : 0.12)
      return lead.clone().lerp(ink, Math.min(0.92, 0.14 + 0.49 * shade + dark + 0.085 * random(i)))
    },
    m.world.cpu ? 10 : 16
  )
  bind(leg, 0, 1, (_, y) => smooth(y, 0.53, 0.76))
  for (const k of [-1, 0, 1, 2]) {
    const dx = k === 2 ? -0.09 : 0.19 - 0.038 * k * k
    const dz = k === 2 ? -0.017 : k * 0.077
    const p = (t, y, r) => [x + 0.048 + t * dx, y, 1.25 * z + dz * t, r]
    bind(
      sweep(
        m,
        [
          p(0, 0.04, 0.016),
          p(0.36, 0.027, 0.012),
          p(0.67, 0.022, 0.01),
          p(0.8, 0.022, 0.01),
          p(1, 0.012, 0),
        ],
        (_, y, z, i) => color(i < 32 ? 0xaa8c63 : 0x574c36),
        8
      ),
      0
    )
  }
}

function face(m) {
  const start = m.shapes.length
  for (const d of sides) {
    const p = (x, y, z) => [x, y, z * d]
    m.curl(
      [p(0.411, 1.374, 0.061), p(0.451, 1.358, 0.071), p(0.489, 1.344, 0.048), p(0.536, 1.349, 0.043)],
      [0.001, 0.005, 0.008, 0.003],
      0x5d543a,
      12,
      5
    )
    m.oval(p(0.504, 1.406, 0.073), [0.043, 0.019, 0.009], 0xc9aa63, [0, 0.29 * d, -0.17], 13)
    const lid = m.shapes.length
    m.oval(p(reach, eye, 0.079), [0.021, 0.016, 0.009], 0x785423, [0, 0.18 * d], 15)
    m.oval(p(reach, eye, 0.084), [0.015, 0.012, 0.008], 0x19140e, [0, 0.18 * d], 15)
    m.oval(p(0.495, 1.404, 0.091), [0.003, 0.003, 0.002], 0xfff7d6, [], 8)
    assign(m, lid, 6)
    m.oval(p(0.611, 1.376, 0.027), [0.021, 0.004, 0.004], 0x746548, [0, 0.08 * d, -0.2], 10)
  }
  assign(m, start, 3)
  // A shallow curve with a fine ink seam between the two ivory edges.
  const bill = [
    [0.5, 1.35, 0.039, 0.044],
    [0.551, 1.355, 0.048, 0.046],
    [0.612, 1.353, 0.037, 0.034],
    [0.723, 1.33, 0.023, 0.025],
    [0.841, 1.298, 0.019, 0.019],
    [0.964, 1.258, 0.014, 0.014],
    [1.068, 1.221, 0.01, 0.009],
    [1.138, 1.194, 0.005, 0.004],
    [1.155, 1.186, 0, 0],
  ]
  const n = m.world.cpu ? 12 : 20
  for (const lower of [false, true]) {
    const g = rings(
      m,
      bill.length,
      n,
      (i, a) => {
        const [x, y, h, r] = bill[i]
        const top = Math.cos(a)
        const rise = lower ? Math.min(0, top * 0.53) : Math.max(0, top)
        return [x, y + h * rise, r * Math.sin(a) * (lower ? 0.96 : 1)]
      },
      (x, y, z, i) => {
        const top = Math.cos((TAU * i) / n) * (lower ? -1 : 1)
        if (top < 0.001) return ink.clone().lerp(ash, smooth(x, 0.5, 0.88))
        return lead.clone().lerp(ash, 0.26 + 0.48 * smooth(x, 0.75, 1.15) + (lower ? 0.21 : 0))
      }
    )
    bind(g, lower ? 12 : 3)
  }
}

export function ivoryWatch(m) {
  body(m)
  for (const d of sides) {
    wing(m, d)
    plumes(m, d)
    legs(m, d)
  }
  face(m)
  const period = 18.41,
    at = 4.67,
    pitch = 0.87
  return {
    reach,
    eye,
    voice: ['warble', 10.7, 0.155, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.581, 1.354, 0],
    update(a, t, viewer) {
      const { b, id, phase } = a
      const u = t % period
      const s = (u - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = s * 20,
        i = Math.floor(frame),
        env = calls.warble.samples
      const note = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const sing = pulse(s, -0.65, 0.13, 2.7, 3.52)
      const glance = viewer ? alert(a, t, viewer) : 0
      const attention = 1 - Math.abs(glance)
      const watch = attention * pulse(u, 10.25, 11.36, 13.07, 14.51)
      const follow = attention * pulse(u, 10.54, 11.71, 12.85, 14.18)
      const turn = glance + 0.24 * drift(t, id, 39, 2.17, 0.151)
      const breath = Math.sin(t * 2.23 + phase)
      // The head dips first to watch the water. The neck follows partway
      // and settles back into the fold before the bill rises.
      pivot(b[1], b[0], [0, 0.784, 0], 0, 0.084 * turn, 0.058 * sing - 0.047 * follow, 0, 0.007 * breath)
      pivot(
        b[2],
        b[1],
        [0.407, 1.051, 0],
        0,
        0.191 * turn - 0.052 * follow,
        -0.15 * follow - 0.133 * sing,
        0.046 * sing,
        0.083 * sing
      )
      pivot(
        b[3],
        b[2],
        [0.427, 1.326, 0],
        0.13 * turn + 0.11 * watch,
        0.702 * turn - 0.18 * watch,
        0.294 * sing + 0.056 * note - 0.165 * watch + 0.036 * drift(t, id, 40, 1.69, 0.19)
      )
      const shut = 0.96 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eye * shut, 0)
        .premultiply(b[3])
      pivot(b[12], b[3], hinge, 0, 0, -0.168 * note)
      pivot(b[11], b[1], [-0.233, 0.778, 0], 0, -0.154 * turn, 0.047 * breath - 0.158 * sing)
      pivot(b[13], b[1], [0.469, 1.101, 0], 0.073 * turn, 0, 0.145 * sing + 0.102 * note + 0.047 * breath)
      for (const d of sides) {
        const root = d < 0 ? 4 : 5
        const shrug = pulse(u + 0.1 * d, 8.31, 8.69, 8.81, 9.64)
        const fan = 0.014 + 0.012 * breath + 0.049 * sing + 0.136 * shrug
        pivot(b[root], b[1], [0.243, 1.13, 0.13 * d], -d * 0.4 * fan, d * fan, -0.51 * fan)
        pivot(b[d < 0 ? 7 : 8], b[root], [-0.082, 0.984, d * 0.23], 0, 0.125 * d * shrug, 0.034 * shrug)
      }
    },
  }
}
