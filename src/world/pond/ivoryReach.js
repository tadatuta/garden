import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep
// Far bank, measured on a 1060 px enlargement of the 382 × 392 detail at
// (810, 95). Each section joins the painted outline of the back to the
// underside and gives the half breadth and lateral offset.
const point = (u, v, z = 0) => [(814 - u) * 0.0018, 1.85 + (162 - v) * 0.00195, z * 0.0018]
const [eyeX, eyeY] = point(388, 162)
const hinge = point(372, 166)
// Interpolate both silhouettes with the same parameter. The quills can
// then follow the wing exactly, including the curved shoulder.
function span(rows, u) {
  const i = Math.min(rows.length - 2, Math.floor(u)),
    t = u - i
  const l = rows[i],
    r = rows[i + 1]
  return l.map((v, k) => {
    const a = r[k] - (rows[i - 1] || l)[k]
    const b = (rows[i + 2] || r)[k] - v
    return mix(v, r[k], t * t * (3 - 2 * t)) + 0.5 * t * (1 - t) * (a * (1 - t) - b * t)
  })
}
function section([u, v, x, y, width, z = 0], a, d = 1, lift = 0) {
  const f = 0.5 - (0.5 + lift / Math.max(1, Math.hypot(x - u, y - v))) * Math.cos(a)
  return point(mix(u, x, f), mix(v, y, f), d * (z + (width + lift) * Math.sin(a)))
}

function profile(m) {
  // The throat, nape and head share the same skin. The small reverse
  // curve below the skull stays visible as the long neck straightens.
  const ribs = [
    [889, 746, 889, 746, 0],
    [878, 683, 815, 727, 49],
    [856, 610, 771, 731, 72],
    [828, 551, 723, 703, 91],
    [789, 502, 670, 655, 104],
    [742, 465, 634, 606, 102],
    [680, 439, 601, 542, 83],
    [626, 420, 570, 486, 59],
    [591, 394, 550, 442, 38],
    [558, 354, 533, 393, 30],
    [535, 318, 520, 351, 26],
    [509, 281, 491, 302, 22],
    [483, 246, 464, 265, 21],
    [467, 205, 434, 230, 23],
    [444, 172, 409, 207, 27],
    [425, 148, 385, 190, 31],
    [404, 134, 366, 176, 30],
    [378, 128, 349, 162, 26],
    [354, 123, 329, 151, 20],
    [345, 127, 335, 145, 11],
    [335, 138, 335, 138, 0],
  ]
  const n = m.world.cpu ? 28 : 52
  const step = m.world.cpu ? 2 : 4
  const rows = Array.from({ length: (ribs.length - 1) * step + 1 }, (_, i) => span(ribs, i / step))
  const skin = rings(
    m,
    rows.length,
    n,
    (j, a) => section(rows[j], a),
    (x, y, z, i) => {
      const light = 0.5 + 0.5 * Math.cos((i * 2 * Math.PI) / n)
      const streak = Math.sin(151 * x - 83 * y + 12 * z + 1.6 * Math.sin(68 * z + 19 * y))
      const fleck = Math.sin(57 * x + 28 * z + 19 * y) * streak
      return color(0x879a98)
        .lerp(color(0xfff5d6), smooth(light, 0.02, 0.63) * 0.78 + 0.2 * smooth(y, 1.18, 1.76))
        .lerp(color(0xbd9936), 0.21 * Math.max(0, fleck))
        .multiplyScalar(0.94 + 0.12 * random(i, 33) + 0.043 * streak)
    }
  )
  chain(skin, n, [1, 2, 13, 3], [0.32, 0.476, 0.644, 0.75])
}

function wing(m, d) {
  const start = m.shapes.length
  const rows = [
    [972, 825, 972, 825, 0, 24],
    [962, 781, 934, 813, 18, 35],
    [936, 734, 909, 790, 25, 46],
    [916, 679, 869, 751, 39, 56],
    [884, 618, 821, 718, 52, 63],
    [862, 568, 778, 688, 61, 66],
    [827, 525, 748, 646, 68, 68],
    [783, 498, 724, 598, 67, 69],
    [740, 475, 698, 550, 57, 66],
    [694, 464, 669, 511, 42, 57],
    [653, 473, 653, 473, 0, 51],
  ]
  const smoke = color(0x83918c)
  const step = m.world.cpu ? 2 : 4
  const shell = Array.from({ length: (rows.length - 1) * step + 1 }, (_, i) => span(rows, i / step))
  rings(
    m,
    shell.length,
    m.world.cpu ? 16 : 28,
    (i, a) => section(shell[i], d * a, d),
    (x, y, z, i) =>
      smoke
        .clone()
        .lerp(color(0xe5d7b1), smooth(y - x * 0.4, 0.76, 1.13))
        .multiplyScalar(0.85 + 0.19 * random(i))
  )
  // Primaries converge on the point above the reeds. Each shorter row
  // turns around the leading edge, overlapping the dark ends underneath.
  const n = m.world.cpu ? 8 : 15
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 8; k++) {
      const f = k / 7,
        seed = 8 * row + k
      const from = [6.6, 8.68, 9.77][row] - 0.48 * f
      const to = [0.03 + 2.32 * f * f, 3.21 + 1.61 * f, 6.03 + 0.78 * f][row] + 0.52 * random(seed, 42)
      const tint = [0xf1e5bc, 0xfff4d3, 0xdbca8c, 0xf8edce, 0xe3dec4][seed % 5]
      const ribs = Array.from({ length: n }, (_, j) => span(rows, mix(from, to, j / (n - 1))))
      rings(
        m,
        n,
        8,
        (j, a) => {
          const t = j / (n - 1)
          const vane = Math.sin(t * Math.PI) ** (row === 0 ? 0.71 : 0.51)
          const arc = 0.25 + f * 2.36 + t * (0.58 - 0.41 * f) + d * 0.281 * vane * Math.sin(a)
          return section(ribs[j], arc, d, vane * (4.2 + 2 * row + 4.3 * Math.cos(a)))
        },
        (x, y, z, i) => {
          const t = Math.floor(i / 8) / (n - 1)
          const gleam = i % 8 === 0 ? 0.116 : i % 4 === 2 ? -0.057 : 0
          return smoke
            .clone()
            .lerp(color(tint), smooth(y - x * 0.38, 0.719, 1.077))
            .multiplyScalar(0.99 + gleam - 0.1 * t * t + 0.088 * Math.sin(67 * y + k + 28 * z))
        }
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (_, y) => smooth(-y, -1.009, -0.731))
}

function face(m) {
  const first = m.shapes.length
  // A long white wedge with an umber seam. Both sides of the gape
  // share a flat cutting surface all the way to the pale tip.
  const bill = [
    [373, 165, 29, 14, 22],
    [342, 148, 25, 11, 23],
    [317, 136, 15, 9, 18],
    [272, 126, 12, 8, 14],
    [227, 115, 9, 6, 11],
    [177, 99, 8, 6, 8],
    [126, 82, 5, 4, 5],
    [96, 74, 1, 1, 0],
  ]
  for (const lower of [false, true]) {
    const n = m.world.cpu ? 16 : 24
    const half = rings(
      m,
      bill.length,
      n,
      (i, a) => {
        const [u, v, top, bottom, w] = bill[i]
        const h = lower ? Math.min(0, Math.cos(a)) * bottom : Math.max(0, Math.cos(a)) * top
        return point(u + (lower ? 2 : 0), v - h, Math.sin(a) * w * (lower ? 0.93 : 1))
      },
      (x, y, z, i) => {
        const [, line] = bill[Math.floor(i / n)]
        if (Math.abs(y - point(0, line)[1]) < 0.001)
          return color(0x684933).lerp(color(0xddd9b7), smooth(x, 1.04, 1.28))
        return color(lower ? 0xc2baa2 : 0xe6dfc3).lerp(color(0xfff3d4), smooth(x, 0.96, 1.28))
      }
    )
    bind(half, lower ? 12 : 3)
  }
  bind(
    sweep(
      m,
      [
        [...point(363, 156), 0.009, 0.022],
        [...point(316, 137), 0.008, 0.019],
        [...point(259, 126), 0.004, 0.012],
        [...point(221, 115), 0.001, 0.002],
      ],
      0x98523b,
      8
    ),
    12
  )
  for (const d of sides) {
    m.oval(point(314, 127, d * 16), [0.019, 0.003, 0.003], 0x736345, [0, d * 0.1, 0.22], 10)
    m.curl(
      [
        point(415, 175, d * 29),
        point(388, 173, d * 29),
        point(365, 162, d * 23),
        point(336, 145, d * 21),
      ],
      [0.001, 0.004, 0.005, 0.001],
      0x89754a,
      12,
      6
    )
    const start = m.shapes.length
    m.oval(point(388, 162, d * 30), [0.027, 0.016, 0.007], 0x513b21, [0, 0.08 * d, 0.295], 16)
    m.oval(point(388, 162, d * 32), [0.018, 0.014, 0.006], 0xaa7830, [], 14)
    m.oval(point(386, 161, d * 34), [0.013, 0.012, 0.005], 0x151610, [], 13)
    m.oval(point(383, 158, d * 36), [0.0035, 0.003, 0.002], 0xfff4d3, [], 8)
    assign(m, start, 6)
  }
  assign(m, first, 3)
}

function leg(m, d) {
  const x = 0.03 * d,
    z = 0.078 * d
  const shank = sweep(
    m,
    [
      [x + 0.048, 0.915, 0.65 * z, 0.061],
      [x + 0.018, 0.816, 0.81 * z, 0.053],
      [x + 0.008, 0.741, z, 0.031],
      [x, 0.706, z, 0.019],
      [x - 0.006, 0.55, z, 0.014],
      [x - 0.01, 0.412, z, 0.017],
      [x - 0.012, 0.389, z, 0.023],
      [x - 0.011, 0.376, z, 0.019],
      [x, 0.174, 1.1 * z, 0.012],
      [x + 0.009, 0.036, 1.13 * z, 0.018],
    ],
    (_, y, z, i) =>
      color(0x776343).lerp(color(0xe2dabc), smooth(y, 0.27, 0.719) * (0.8 + 0.2 * Math.sin(i))),
    m.world.cpu ? 8 : 14
  )
  bind(shank, 0, 1, (_, y) => smooth(y, 0.544, 0.802))
  // The lower edge of each toe lies on the same sole before fitPads
  // brings it to the local height of the pond bed.
  const joints = [
    [0, 0.016, 0.037],
    [0.29, 0.012],
    [0.69, 0.011],
    [0.82, 0.009],
    [1, 0.001],
  ]
  for (const k of [-1, 0, 1, 2]) {
    const dx = k === 2 ? -0.091 : 0.193 - 0.039 * k * k
    const dz = d * (k === 2 ? 0.027 : 0.074 * k + 0.013)
    rings(
      m,
      joints.length,
      8,
      (i, a) => {
        const [t, r, h = 0.012 + r] = joints[i]
        const side = (r * Math.sin(a)) / Math.hypot(dx, dz)
        return [x + 0.009 + t * dx - side * dz, h + r * Math.cos(a), 1.13 * z + t * dz + side * dx]
      },
      (_, y, z, i) => color(i < 24 ? 0x91764b : 0x4a3929)
    )
  }
}

export function ivoryReach(m) {
  profile(m)
  face(m)
  for (const d of sides) {
    wing(m, d)
    leg(m, d)
  }
  const period = 18.71,
    at = 6.35,
    pitch = 1.16
  return {
    eye: eyeY,
    reach: eyeX,
    billTip: point(96, 74),
    voice: ['crow', 10.7, 0.136, period, pitch],
    voiceCue: [period, at],
    voicePoint: point(301, 131),
    update(a, t, eye) {
      const { id, b, phase } = a
      const u = t % period,
        s = (u - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const i = Math.floor(s * 20),
        env = calls.crow.samples
      const call = mix(env[i] ?? 0, env[i + 1] ?? 0, s * 20 - i)
      const lift = pulse(s, -0.62, 0.03, 1.99, 2.86)
      const sight = pulse(u, 11.86, 12.44, 14.41, 15.92)
      const peer = pulse(u, 12.16, 12.94, 14.41, 16.15)
      const settle = pulse(u, 2.57, 2.97, 3.21, 3.97)
      const breath = Math.sin(t * 1.96 + phase)
      const look = 0.31 * drift(t, id, 93, 2.61, 0.182) + (eye ? alert(a, t, eye) : 0)
      const rock = 0.047 * drift(t, id, 41, 4.12)
      pivot(b[1], b[0], [0, 0.795, 0], 0, 0.075 * look, 0.011 * breath - 0.012 * peer, 0, 0.006 * breath)
      // The bill inclines first. Then the lower neck reaches forward while
      // the nape opens, keeping the head sighting along the bank.
      pivot(b[2], b[1], [0.412, 1.302, 0], 0, 0.15 * look, rock + 0.084 * lift - 0.108 * peer)
      pivot(b[13], b[2], [0.563, 1.597, 0], 0, 0.27 * look, -rock + 0.073 * peer + 0.038 * call)
      pivot(
        b[3],
        b[13],
        [0.706, 1.806, 0],
        0.134 * look,
        0.52 * look,
        0.052 * drift(t, id, 92, 1.823, 0.16) - 0.103 * sight + 0.044 * lift + 0.049 * call
      )
      const shut = 0.955 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eyeY * shut, 0)
        .premultiply(b[3])
      pivot(b[12], b[3], hinge, 0, 0, -0.164 * call)
      for (const d of sides) {
        const wing = d < 0 ? 4 : 5
        const fold = settle * (0.11 + 0.057 * Math.sin(16 * t + d * 0.4)) + 0.012 * breath
        pivot(b[wing], b[1], [0.218, 1.183, 0.101 * d], -0.28 * d * fold, d * fold, -0.45 * fold)
        pivot(b[d < 0 ? 7 : 8], b[wing], [0, 0.92, 0.167 * d], 0, d * 0.4 * fold, -0.013 * breath)
      }
    },
  }
}
