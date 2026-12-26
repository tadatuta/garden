import * as T from 'three'
import { clearHead } from '../footing.js'
import { cuts } from '../../foley.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const sides = [-1, 1]
const smooth = T.MathUtils.smoothstep
const soot = color(0x191817)
const slate = color(0x485759)
const pearlWhite = color(0xe4dcb6)
const brass = color(0x9c7d46)

function plumage(x, y, z, i) {
  const grain = 0.09 * Math.sin(61 * y - 17 * x + z * 13) + 0.16 * random(i, 54)
  const chin = smooth(x, 0.61, 0.74) * (1 - smooth(y, 1.35, 1.414))
  return soot
    .clone()
    .lerp(slate, 0.07 + grain + 0.21 * Math.abs(z))
    .lerp(brass, chin * 0.85)
}

// Keel and back in profile, then the half-breadth of each section.
// The last sections pass around the bend of the neck into the skull.
function mantle(m) {
  const rows = [
    [-0.588, 0.636, -0.588, 0.64, 0.003],
    [-0.535, 0.529, -0.523, 0.736, 0.116],
    [-0.424, 0.433, -0.403, 0.841, 0.189],
    [-0.268, 0.367, -0.255, 0.916, 0.242],
    [-0.088, 0.349, -0.124, 0.959, 0.268],
    [0.108, 0.363, 0.029, 0.969, 0.251],
    [0.269, 0.398, 0.124, 0.961, 0.215],
    [0.412, 0.486, 0.198, 0.951, 0.184],
    [0.507, 0.589, 0.238, 0.95, 0.164],
    [0.56, 0.719, 0.266, 0.979, 0.141],
    [0.563, 0.857, 0.295, 1.023, 0.121],
    [0.536, 0.999, 0.308, 1.076, 0.102],
    [0.507, 1.117, 0.321, 1.175, 0.086],
    [0.509, 1.213, 0.342, 1.279, 0.078],
    [0.547, 1.298, 0.39, 1.391, 0.077],
    [0.591, 1.344, 0.459, 1.475, 0.079],
    [0.638, 1.348, 0.517, 1.512, 0.091],
    [0.678, 1.341, 0.586, 1.556, 0.112],
    [0.754, 1.338, 0.67, 1.57, 0.124],
    [0.817, 1.348, 0.741, 1.561, 0.118],
    [0.845, 1.365, 0.794, 1.519, 0.089],
    [0.86, 1.392, 0.855, 1.473, 0.053],
    [0.879, 1.416, 0.878, 1.421, 0.002],
  ]
  const n = m.world.cpu ? 20 : 36
  const body = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, u, v, r] = rows[i]
      const t = 0.5 - 0.5 * Math.sin(a)
      return [mix(x, u, t), mix(y, v, t), r * Math.cos(a)]
    },
    plumage
  )
  chain(body, n, [1, 2, 3], [0.31, 0.55, 0.77])
}

function face(m) {
  const start = m.shapes.length
  for (const d of sides) {
    const p = (x, y, z) => [x, y, d * z]
    m.curl(
      [p(0.55, 1.459, 0.076), p(0.662, 1.504, 0.109), p(0.747, 1.497, 0.108), p(0.823, 1.46, 0.078)],
      [0.002, 0.009, 0.011, 0.001],
      0x554934,
      12,
      6
    )
    m.oval(p(0.741, 1.459, 0.115), [0.042, 0.036, 0.017], 0x14110c, [0, 0.24 * d], 16)
    const eye = m.shapes.length
    m.oval(p(0.743, 1.459, 0.124), [0.032, 0.03, 0.015], 0xb79551, [0, 0.24 * d], 16)
    m.oval(p(0.747, 1.46, 0.132), [0.021, 0.022, 0.011], 0x0d0c0b, [0, 0.24 * d], 15)
    m.oval(p(0.755, 1.471, 0.14), [0.006, 0.006, 0.005], 0xfff4c9, [], 9)
    assign(m, eye, 6)
    const crest = m.shapes.length
    for (let k = 0; k < 3; k++) {
      const z = 0.015 + k * 0.026
      m.curl(
        [
          p(0.704, 1.542, z),
          p(0.633, 1.571 - 0.006 * k, z),
          p(0.561, 1.581 - 0.01 * k, z),
          p(0.493 - 0.023 * k, 1.59 - 0.028 * k, z),
        ],
        [0.013, 0.017, 0.009, 0.0005],
        k === 1 ? 0x443c29 : 0x212321,
        10,
        5
      )
    }
    assign(m, crest, 14)
  }
  assign(m, start, 3)
}

// A sickle in silhouette. The lower mandible ends before the
// inward hook so that it can swing open without passing through the tip.
function bill(m) {
  const path = [
    [0.786, 1.419, 0.066, 0.066],
    [0.855, 1.424, 0.064, 0.06],
    [0.93, 1.412, 0.053, 0.048],
    [1.005, 1.383, 0.044, 0.041],
    [1.075, 1.339, 0.036, 0.036],
    [1.14, 1.277, 0.031, 0.031],
    [1.19, 1.203, 0.028, 0.028],
    [1.225, 1.123, 0.025, 0.026],
    [1.243, 1.041, 0.023, 0.025],
    [1.24, 0.97, 0.022, 0.023],
    [1.225, 0.913, 0.021, 0.021],
    [1.196, 0.865, 0.019, 0.016],
    [1.158, 0.836, 0.011, 0.009],
    [1.11, 0.819, 0.001, 0.001],
  ]
  const n = m.world.cpu ? 12 : 20
  for (const lower of [false, true]) {
    const rows = path.length - (lower ? 3 : 0)
    const shell = rings(
      m,
      rows,
      n,
      (i, a) => {
        const [x, y, h, r] = path[i]
        const before = path[Math.max(0, i - 1)],
          after = path[Math.min(path.length - 1, i + 1)]
        const angle = Math.atan2(after[1] - before[1], after[0] - before[0])
        const s = Math.sin(a)
        const thick = lower ? (i === rows - 1 ? 0.04 : 0.61) : 1
        const palate = lower ? s < 0 : s > 0 && i <= 10
        const height = h * s * thick * (palate ? 0.025 : 1)
        return [
          x + height * Math.sin(angle),
          y - height * Math.cos(angle),
          r * Math.cos(a) * (lower ? (i === rows - 1 ? 0.05 : 0.954) : 1),
        ]
      },
      (x, y, z, i) => {
        const edge = Math.abs(Math.sin((TAU * i) / n))
        const shine = 0.43 * pulse(edge, 0.2, 0.55, 0.63, 1) * smooth(y, 0.868, 1.34)
        return soot
          .clone()
          .lerp(lower ? brass : slate, 0.08 + shine)
          .lerp(brass, 0.77 * pulse(y, 0.818, 0.839, 0.86, 0.89))
      }
    )
    bind(shell, lower ? 12 : 3)
  }
  for (const d of sides) {
    bind(m.oval([0.899, 1.44, d * 0.051], [0.031, 0.008, 0.008], 0x0b0a08, [0, 0.16 * d, -0.17], 11), 3)
  }
}

// The coverts follow the same arched surface as the arm. A pearl near
// the end of each longer vane forms the dotted border on the folded wing.
function wing(m, d) {
  const start = m.shapes.length
  const low = m.world.cpu
  function at(u, theta, lift = 0) {
    const r = Math.sin(Math.PI * u) ** 0.59 * (1.21 - 0.51 * u)
    return [
      0.394 - 1.058 * u,
      0.771 - 0.21 * u + 0.052 * Math.sin(u * Math.PI) + (0.212 * r + lift) * Math.cos(theta),
      d * (0.13 + 0.05 * Math.sin(u * Math.PI) + (0.132 * r + lift) * Math.sin(theta)),
    ]
  }
  const rows = low ? 13 : 21
  rings(m, rows, low ? 16 : 28, (i, a) => at((i + 0.001) / (rows - 0.998), -d * a), plumage)
  const n = low ? 8 : 12,
    length = low ? 9 : 13
  for (let layer = 0; layer < 3; layer++) {
    const count = 10 - layer
    for (let k = 0; k < count; k++) {
      const u = k / (count - 1),
        seed = k + layer * 11
      const root = 0.293 - 0.117 * layer + 0.063 * u
      const tip = 0.975 - 0.227 * layer - 0.145 * u + 0.022 * random(seed, 54)
      const pearl = layer === 1 ? 0.53 + 0.41 * random(seed, 29) : layer ? 0.124 : 0.24
      const dye = soot.clone().lerp(k % 3 ? slate : brass, 0.061 + 0.24 * random(seed, 37))
      rings(
        m,
        length,
        n,
        (i, a) => {
          const t = i / (length - 1)
          const arc = Math.sin(3.136 * t + 0.002) ** 0.64
          const angle = 0.253 + 2.63 * u + t * (0.54 - 0.77 * u) - 0.204 * d * Math.sin(a) * arc
          const lift = (0.007 + 0.006 * layer + 0.014 * Math.cos(a)) * arc + 0.006 * t
          return at(mix(root, tip, t), angle, lift)
        },
        (x, y, z, i) => {
          const t = Math.floor(i / n) / (length - 1)
          const crest = Math.max(0, Math.cos((TAU * i) / n))
          const line = crest ** 11
          const accent = random(seed, 72) * pulse(t, 0.38, 0.51, 0.532, 0.67)
          const spot = pearl * pulse(t, 0.723, 0.82, 0.862, 0.984) * crest ** 7
          return dye
            .clone()
            .multiplyScalar(0.73 + 0.29 * crest + 0.43 * line + 0.23 * (random(i, seed) - 0.5))
            .lerp(pearlWhite, spot + 0.29 * accent * line)
        }
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => smooth(-x, 0.05, 0.516))
}

function tail(m) {
  for (const d of sides) {
    for (let i = 0; i < 4; i++) {
      const z = d * (0.026 + 0.041 * i)
      const x = -0.96 + 0.079 * i,
        y = 0.391 + 0.044 * i
      const g = sweep(
        m,
        [
          [-0.322, 0.68, z * 0.34, 0.012, 0.027],
          [-0.475, 0.667, z * 0.71, 0.038, 0.046],
          [-0.611, 0.638 - i * 0.01, z, 0.029, 0.04],
          [mix(-0.611, x, 0.61), mix(0.638, y, 0.44), z * 1.08, 0.018, 0.029],
          [x, y, z * 1.12, 0.002, 0.002],
        ],
        plumage,
        m.world.cpu ? 7 : 12
      )
      bind(g, 1, 13, (x) => smooth(-x, 0.41, 0.62))
    }
  }
}

function feet(m) {
  for (const d of sides) {
    const leg = sweep(
      m,
      [
        [0.012, 0.535, d * 0.094, 0.074],
        [0.043, 0.409, d * 0.104, 0.058],
        [0.068, 0.324, d * 0.117, 0.027],
        [0.069, 0.296, d * 0.119, 0.033],
        [0.058, 0.268, d * 0.121, 0.021],
        [-0.014, 0.079, d * 0.131, 0.014],
        [-0.025, 0.043, d * 0.133, 0.019],
      ],
      (x, y, z, i) =>
        y > 0.335 ? plumage(x, y, z, i) : soot.clone().lerp(brass, 0.19 + 0.11 * Math.sin(137 * y)),
      m.world.cpu ? 8 : 14
    )
    bind(leg, 0, 1, (_, y) => smooth(y, 0.282, 0.496))
    m.oval([-0.025, 0.039, 0.133 * d], [0.029, 0.027, 0.026], 0x413425, [], 12)
    for (const k of [-1, 0, 1, 2]) {
      const dx = k === 2 ? -0.108 : 0.206 - 0.034 * k * k
      const dz = k === 2 ? 0.035 : 0.079 * k + 0.012
      const p = (t, y, r) => [-0.025 + t * dx, y, d * (0.133 + t * dz), r]
      sweep(
        m,
        [
          p(0, 0.042, 0.017),
          p(0.35, 0.028, 0.012),
          p(0.69, 0.025, 0.013),
          p(0.77, 0.023, 0.011),
          p(0.89, 0.023, 0.008),
          p(1, 0.013, 0.001),
        ],
        (x, y, z, i) => soot.clone().lerp(brass, i < 32 ? 0.21 : 0.39),
        8
      )
    }
  }
}

export function darkHeron(m) {
  m.shapes.length = 0
  mantle(m)
  face(m)
  bill(m)
  for (const d of sides) wing(m, d)
  tail(m)
  feet(m)
  const period = 17.63,
    at = 3.19,
    pitch = 0.93
  const nod = new T.Matrix4()
  return {
    voice: ['croak', 8.8, 0.139, period, pitch, 'crow'],
    voicePoint: [0.829, 1.419, 0],
    voiceCue: [period, at],
    update(a, t) {
      const { id, b, phase } = a
      const cycle = Math.floor(t / period)
      const s = ((t % period) - at) * pitch * (0.975 + 0.05 * random(id, cycle))
      const [, duration, curve] = cycle % 3 === 1 ? cuts.crow : cuts.croak
      const sample = s * 20,
        k = Math.floor(sample)
      const call = mix(curve[k] ?? 0, curve[k + 1] ?? 0, sample - k)
      const listen = pulse(s, -0.78, -0.06, duration - 0.28, duration + 0.68)
      const still = pulse(t % period, 8.08, 9.41, 11.83, 12.55)
      const breath = Math.sin(2.47 * t + phase)
      const turn = drift(t, id, 54, 2.61)
      // Counter-rotate the skull to aim the hooked tip at the bank
      // as the breast pitches forward.
      const axis = b[3].elements
      const dip = Math.atan2(-axis[1], axis[5])
      const aim = smooth(dip, 0.32, 1.24)
      pivot(
        nod,
        b[0],
        [0.563, 1.346, 0],
        0.093 * turn,
        0.15 * turn,
        mix(0.119 * listen + 0.048 * call - 0.081 * still, dip - 0.735, aim),
        0,
        0.007 * listen
      )
      b[3].multiply(nod)
      clearHead(a)
      const shut = 0.947 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.459 * shut, 0)
        .premultiply(b[3])
      pivot(b[12], b[3], [0.794, 1.419, 0], 0, 0, -0.158 * call)
      pivot(
        b[13],
        b[1],
        [-0.411, 0.672, 0],
        0.054 * breath,
        -0.189 * turn,
        0.046 * breath + 0.134 * listen
      )
      pivot(b[14], b[3], [0.682, 1.544, 0], 0, 0, -0.12 * listen - 0.127 * call + 0.048 * breath)
    },
  }
}
