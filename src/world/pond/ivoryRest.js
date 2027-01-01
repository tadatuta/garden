import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep
// The bird below the two tall ones in the 1200 × 828 pond detail.
const p = (u, v, w = 0) => [(822 - u) * 0.0042, 1.47 + (446 - v) * 0.00577, w * 0.0042]
const [reach, eye] = p(748, 446)
const chalk = color(0xfaf6da),
  reed = color(0xc9af62),
  grey = color(0x899487),
  umber = color(0x524d38)

function plumage(x, y, z, i) {
  const light = smooth(y - 0.18 * x, 0.925, 1.297)
  const stroke = Math.sin(133 * x - 59 * y + 22 * z + 1.53 * Math.sin(23 * y + x))
  const gold = pulse(y, 0.94, 1.16, 1.29, 1.39) * smooth(x, -0.05, 0.115)
  return grey
    .clone()
    .lerp(chalk, light)
    .lerp(reed, gold * (0.3 + 0.21 * stroke))
    .multiplyScalar(0.919 + 0.125 * random(i, 34) + 0.061 * stroke)
}

function body(m) {
  // Each ring runs from the back to the breast. The two outlines turn
  // back under the cheek, leaving a pocket between neck and shoulder.
  const ribs = [
    [864, 580, 864, 580, 0],
    [860, 548, 841, 574, 17],
    [853, 516, 822, 569, 30],
    [842, 486, 810, 564, 40],
    [830, 465, 799, 556, 45],
    [815, 457, 787, 548, 48],
    [802, 456, 776, 543, 46],
    [787, 459, 766, 537, 40],
    [776, 466, 758, 531, 32],
    [769, 477, 750, 524, 26],
    [766, 489, 743, 517, 21],
    [763, 492, 739, 508, 17],
    [762, 487, 740, 497, 15],
    [762, 480, 743, 485, 12],
    [764, 473, 748, 474, 10],
    [766, 467, 752, 467, 9],
    [769, 460, 752, 463, 11],
    [773, 454, 748, 460, 13],
    [774, 446, 744, 458, 15],
    [772, 439, 740, 456, 16],
    [766, 434, 737, 455, 16],
    [758, 431, 734, 454, 15],
    [750, 432, 731, 454, 13],
    [741, 436, 726, 454, 10],
    [732, 441, 723, 454, 7],
    [725, 449, 725, 449, 0],
  ]
  const rows = ribs.flatMap((b, j) => {
    const c = ribs[j + 1]
    if (!c) return [b]
    const a = ribs[j - 1] ?? b,
      d = ribs[j + 2] ?? c
    return [b, b.map((v, k) => (9 * (v + c[k]) - a[k] - d[k]) / 16)]
  })
  const n = m.world.cpu ? 28 : 48
  const skin = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, u, v, r] = rows[i],
        f = (1 - Math.cos(a)) / 2
      return p(mix(x, u, f), mix(y, v, f), r * Math.sin(a))
    },
    (x, y, z, i) => {
      const back = Math.cos((i * TAU) / n)
      const row = Math.floor(i / n) / 2
      const crease = pulse(row, 8, 11, 14, 17) * smooth(back, -0.5, 0.91)
      const shade = pulse(row, 14, 17, 20, 23) * smooth(-back, 0, 1)
      return plumage(x, y, z, i).lerp(umber, 0.83 * crease + 0.59 * shade)
    }
  )
  chain(skin, n, [1, 2, 3], [0.34, 0.52, 0.7])
  for (let j = -3; j <= 3; j++) {
    const feather = sweep(
      m,
      [
        [...p(827, 533, j * 5), 0.031],
        [...p(856, 566, j * 5), 0.034, 0.027],
        [...p(873 - j * j, 587 - j * j, j * 5), 0.02, 0.021],
        [...p(887 - j * j, 606 - 1.25 * j * j, j * 5), 0.001],
      ],
      0x737c70,
      9
    )
    bind(feather, 1, 11, (_, y) => smooth(-y, -0.939, -0.694))
  }
}

function wing(m, d) {
  const start = m.shapes.length
  const lite = m.world.cpu
  function at(t, a, h = 0) {
    const bow = Math.sin(Math.PI * t),
      r = bow ** 0.62
    const shoulder = Math.sin(Math.PI * Math.sqrt(t))
    const u = 774 + 111 * t + 3 * bow + (34 * r * (0.4 + t) + h) * Math.cos(a)
    const v = 475 + 126 * t - 24 * shoulder - (34 * r * (1 - 0.65 * t) + h) * Math.cos(a)
    return p(u, v, d * (25 - 15 * t + 18 * shoulder + (25 * r + h) * Math.sin(a)))
  }
  const rows = lite ? 19 : 31
  rings(m, rows, lite ? 20 : 32, (i, a) => at(i / (rows - 1), -d * a), plumage)
  // Long grey flights, the broken dark edge below the scapulars and
  // two rows of warm, short coverts tucked into the high shoulder.
  const n = lite ? 8 : 12,
    length = lite ? 10 : 16
  for (const [row, count] of [11, 9, 8, 7].entries()) {
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1),
        seed = row * 11 + j
      const from = [0.31, 0.16, 0.064, 0.008][row] + 0.054 * random(seed, 7)
      const edge = row === 2 && j === 6
      const to =
        [0.996, 0.839, 0.593, 0.302][row] - 0.122 * f ** 2 - 0.078 * random(seed) + (edge ? 0.11 : 0)
      const stain = edge ? umber : row >= 2 ? reed : grey
      rings(
        m,
        length,
        n,
        (k, a) => {
          const s = k / (length - 1)
          const width = Math.sin(Math.PI * s) ** (row < 2 ? 0.69 : 0.48)
          const arc = 0.01 + 2.58 * f + (0.54 - 0.24 * f) * s + 0.16 * width
          const lift = width * (1.6 + 1.42 * row + 1.9 * Math.cos(a)) - 2.5 * (1 - s) ** 4
          return at(mix(from, to, s), arc - d * 0.246 * width * Math.sin(a), lift)
        },
        (x, y, z, i) => {
          const ridge = Math.cos((i * TAU) / n),
            tip = Math.floor(i / n) / (length - 1)
          const dark = edge ? 0.81 * pulse(tip, 0.18, 0.43, 0.76, 1) : 0.28 * random(seed, 34)
          return plumage(x, y, z, i)
            .lerp(stain, dark)
            .multiplyScalar(0.83 + 0.13 * ridge + 0.107 * ridge ** 12 - 0.09 * tip + 0.08 * random(seed))
        }
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (_, y) => smooth(-y, -1.086, -0.741))
}

function bib(m, d) {
  const tips = [
    [741, 536, 4],
    [744, 524, 9],
    [747, 541, 13],
    [749, 533, 17],
    [753, 548, 20],
    [759, 542, 24],
    [764, 551, 28],
    [770, 546, 33],
  ]
  for (const [k, [u, v, z]] of tips.entries()) {
    const points = Array.from({ length: 10 }, (_, j) => {
      const t = j / 9,
        arc = Math.sin(Math.PI * t)
      const r = (k % 3 === 0 ? 0.008 : 0.013) * (0.41 + 0.82 * arc) * (1 - t ** 3)
      const depth = z * (0.16 + 0.88 * t + 0.57 * arc)
      return [...p(mix(755 + k, u, t) - 7 * arc, mix(472 + 4 * k, v, t), d * depth), r, 1.34 * r]
    })
    const g = sweep(
      m,
      points,
      (x, y, z, i) => plumage(x, y, z, i).lerp(chalk, smooth(y, 0.91, 1.145) * (i % 8 < 4 ? 0.74 : 0.26)),
      8
    )
    bind(g, k < 4 ? 2 : 1, 13, (_, y) => smooth(-y, -1.245, -0.99))
  }
}

function leg(m, d) {
  const x = 0.04 * d,
    z = 0.087 * d
  const shank = sweep(
    m,
    [
      [x + 0.028, 0.916, 0.72 * z, 0.056],
      [x + 0.014, 0.801, z, 0.04],
      [x + 0.007, 0.739, z, 0.024],
      [x, 0.664, z, 0.015],
      [x - 0.004, 0.55, z, 0.013],
      [x - 0.007, 0.492, z, 0.017],
      [x - 0.006, 0.47, z, 0.016],
      [x, 0.431, z, 0.011],
      [x + 0.004, 0.202, 1.06 * z, 0.011],
      [x + 0.01, 0.037, 1.1 * z, 0.018],
    ],
    (u, y, v, i) =>
      chalk
        .clone()
        .lerp(
          umber,
          0.23 + 0.41 * smooth(u - x, -0.015, 0.012) + 0.18 * random(i) - 0.16 * smooth(y, 0.33, 0.59)
        ),
    m.world.cpu ? 10 : 16
  )
  bind(shank, 0, 1, (_, y) => smooth(y, 0.55, 0.814))
  for (const k of [-1, 0, 1, 2]) {
    const dx = k === 2 ? -0.082 : 0.192 - 0.042 * k * k
    const dz = d * (k === 2 ? 0.014 : 0.074 * k + 0.012)
    const toe = rings(
      m,
      6,
      8,
      (i, a) => {
        const t = [0, 0.24, 0.56, 0.74, 0.85, 1][i]
        const r = [0.019, 0.014, 0.01, 0.012, 0.009, 0][i],
          w = (r * Math.sin(a)) / Math.hypot(dx, dz)
        return [x + 0.01 + dx * t - dz * w, 0.012 + r * (1 + Math.cos(a)), z * 1.1 + dz * t + dx * w]
      },
      (_, y, z, i) => color(i < 32 ? 0xa08a60 : 0x503e2d)
    )
    bind(toe, 0)
  }
}

function face(m) {
  const start = m.shapes.length
  for (const d of sides) {
    m.curl(
      [p(764, 455, 12 * d), p(750, 452, 15 * d), p(739, 451, 13 * d), p(725, 452, 9 * d)],
      [0.001, 0.006, 0.009, 0.001],
      0x746641,
      16,
      6
    )
    m.oval(p(745, 446, d * 15), [0.044, 0.021, 0.008], 0xa68e45, [0, d * 0.19, -0.15], 16)
    m.oval(p(716, 451, d * 8.8), [0.019, 0.003, 0.002], 0x776643, [0, d * 0.08, -0.32], 12)
    const lid = m.shapes.length
    m.oval(p(748, 446, d * 16.7), [0.025, 0.014, 0.007], 0x533916, [0, d * 0.11, -0.15], 16)
    m.oval(p(747, 446, d * 17.9), [0.018, 0.011, 0.006], 0x1f1b13, [0, d * 0.11, -0.12], 16)
    m.oval(p(746, 445, d * 19.3), [0.003, 0.002, 0.002], 0xf4e9c0, [], 9)
    assign(m, lid, 6)
  }
  assign(m, start, 3)
  const bill = [
    [742, 450, 8, 5, 12],
    [728, 451, 8, 4, 10],
    [715, 454, 6, 3, 9],
    [697, 460, 4, 2, 7],
    [676, 467, 3, 2, 5],
    [658, 472, 2, 1, 4],
    [644, 475, 2, 1, 2],
    [635, 476, 0, 0, 0],
  ]
  const n = m.world.cpu ? 16 : 24
  for (const lower of [false, true]) {
    const half = rings(
      m,
      bill.length,
      n,
      (i, a) => {
        const [u, v, h, depth, w] = bill[i]
        const rise = lower ? depth * Math.min(0, Math.cos(a)) : h * Math.max(0, Math.cos(a))
        return p(u, v - rise, w * Math.sin(a) * (lower ? 0.96 : 1))
      },
      (x, y, z, i) => {
        const ridge = Math.cos((i * TAU) / n) * (lower ? -1 : 1)
        const dye = ridge < 0.01 ? umber : lower ? grey : chalk
        return dye.clone().lerp(grey, 0.13 + 0.58 * smooth(x, 0.47, 0.78))
      }
    )
    bind(half, lower ? 12 : 3)
  }
}

export function ivoryRest(m) {
  body(m)
  for (const d of sides) {
    wing(m, d)
    bib(m, d)
    leg(m, d)
  }
  face(m)
  const period = 18.71,
    at = 9.38,
    pitch = 1.23
  return {
    eye,
    reach,
    voice: ['warble', 8.6, 0.119, period, pitch],
    voiceCue: [period, at],
    voicePoint: p(724, 452),
    update(a, t, viewer) {
      const { id, b, phase } = a
      const u = t % period
      const s = (u - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = s * 20,
        i = Math.floor(frame),
        env = calls.warble.samples
      const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const lift = pulse(s, -0.73, 0.04, 2.77, 3.68)
      const glance = viewer ? alert(a, t, viewer) : 0
      // The eyelids sag before the neck settles into the bib. The bird
      // opens its eyes before turning towards the other wader's calls.
      const resting = 1 - Math.abs(glance)
      const drowse = pulse(u, 0.74, 2.23, 3.68, 4.64) * resting
      const tuck = pulse(u, 1.16, 2.69, 4.02, 5.18) * resting
      const listen = pulse(u, 6.57, 6.97, 8.37, 9.18) * (1 - Math.abs(glance))
      // Keep the bill on the far side of the feeding bird's tail. A
      // visitor on the near bank gets a sidelong look.
      const turn = Math.min(
        -0.065,
        glance - 0.66 * listen - 0.154 + 0.208 * drift(t, id, 34, 2.35, 0.159)
      )
      const breath = Math.sin(2.04 * t + phase)
      pivot(b[1], b[0], p(822, 564), 0, 0.09 * turn, 0.032 * lift - 0.029 * tuck, 0, 0.006 * breath)
      pivot(
        b[2],
        b[1],
        p(760, 503),
        0,
        0.19 * turn,
        0.089 * tuck - 0.065 * lift,
        0,
        0.069 * lift - 0.047 * tuck + 0.028 * listen
      )
      pivot(
        b[3],
        b[2],
        p(759, 458),
        0.19 * listen,
        0.84 * turn,
        0.338 * lift + 0.042 * call - 0.27 * tuck + 0.137 * listen + 0.033 * drift(t, id, 9, 1.52)
      )
      const open = Math.max(lift, listen, Math.abs(glance))
      const shut = Math.max(0.95 * blink(t, id), 0.2 + 0.7 * drowse - 0.14 * open)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eye * shut, 0)
        .premultiply(b[3])
      pivot(b[12], b[3], p(742, 450), 0, 0, -0.153 * call)
      pivot(b[13], b[1], p(759, 492), 0, 0, 0.09 * lift + 0.081 * call + 0.045 * breath)
      pivot(b[11], b[1], p(848, 558), 0, -0.111 * turn, 0.026 * breath)
      for (const d of sides) {
        const root = d < 0 ? 4 : 5
        const shake = pulse(u + 0.132 * d, 14.3, 14.68, 14.89, 15.76)
        const fold = (0.118 + 0.041 * Math.sin(t * 19)) * shake + 0.044 * tuck + 0.012 * breath
        pivot(b[root], b[1], p(784, 479, 31 * d), -0.34 * d * fold, d * fold, -0.5 * fold)
        pivot(b[d < 0 ? 7 : 8], b[root], p(841, 526, d * 39), 0, 0.56 * d * fold, -0.037 * shake)
      }
    },
  }
}
