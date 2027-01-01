import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep
const ivory = color(0xfff6d6),
  smoke = color(0x798c8b),
  straw = color(0xcca341),
  black = color(0x141514)
// The bent bird in the 1200 px waders detail. The end of the spoon
// rests just beneath the surface. The shanks continue down to the bed.
const p = (u, v, z = 0) => [(570 - u) * 0.00485, 0.466 + (789 - v) * 0.0045, z * 0.00485]
const [reach, eye] = p(443, 697)
const hinge = p(434, 707)

function down(x, y, z, i) {
  const sun = smooth(y + 0.65 * x, 1.174, 1.703)
  const barb = Math.sin(114 * y + 57 * x + 16 * z + 2 * Math.sin(41 * x - 82 * z))
  return smoke
    .clone()
    .lerp(ivory, 0.14 + 0.86 * sun)
    .lerp(straw, sun * (0.19 + 0.156 * barb) * smooth(x, -0.32, 0.25))
    .multiplyScalar(0.922 + 0.14 * random(i, 18) + 0.042 * barb)
}

// Each rib runs from nape to throat, or mantle to keel. Keep the skin
// continuous through the tight reverse curve just behind the cheek.
function section([u, v, x, y, r, z = 0], a, d = 1, lift = 0) {
  const f = 0.5 - (0.5 + lift / Math.max(1, Math.hypot(u - x, v - y))) * Math.cos(a)
  return p(mix(u, x, f), mix(v, y, f), d * (z + (r + lift) * Math.sin(a)))
}

function rib(rows, u) {
  const i = Math.min(rows.length - 2, Math.floor(u)),
    t = u - i
  const l = rows[i],
    r = rows[i + 1]
  return l.map((v, k) => {
    const a = r[k] - (rows[i - 1] || l)[k],
      b = (rows[i + 2] || r)[k] - v
    return mix(v, r[k], t * t * (3 - 2 * t)) + 0.5 * t * (1 - t) * (a * (1 - t) - b * t)
  })
}

function body(m) {
  const rows = [
    [645, 570, 645, 570, 0],
    [626, 551, 622, 592, 19],
    [599, 541, 595, 618, 30],
    [569, 541, 563, 635, 37],
    [543, 547, 543, 641, 39],
    [514, 557, 533, 646, 36],
    [494, 570, 527, 655, 32],
    [478, 589, 524, 668, 29],
    [470, 609, 520, 679, 25],
    [467, 626, 513, 689, 22],
    [470, 645, 504, 697, 19],
    [476, 663, 495, 702, 16],
    [482, 676, 486, 703, 13],
    [483, 683, 478, 701, 11],
    [477, 685, 470, 699, 9],
    [467, 680, 462, 696, 9],
    [457, 677, 456, 697, 11],
    [448, 679, 449, 704, 13],
    [439, 684, 442, 709, 12],
    [431, 692, 434, 712, 10],
    [425, 702, 429, 719, 7],
    [423, 713, 424, 723, 4],
    [420, 725, 420, 725, 0],
  ]
  const n = m.world.cpu ? 28 : 48,
    step = m.world.cpu ? 2 : 3
  const skinRows = Array.from({ length: 22 * step + 1 }, (_, i) => rib(rows, i / step))
  const skin = rings(
    m,
    skinRows.length,
    n,
    (i, a) => section(skinRows[i], a),
    (x, y, z, i) => {
      const row = Math.floor(i / n) / step
      const light = smooth(Math.cos((TAU * i) / n), -0.5, 0.67)
      const shadow = pulse(row, 8, 11, 14, 16) * (1 - light)
      return down(x, y, z, i)
        .lerp(
          ivory,
          light * pulse(row, 6, 9, 11, 14) * 0.42 + smooth(row, 14, 19) * (0.18 + 0.76 * light)
        )
        .lerp(smoke, 0.23 * pulse(row, 7, 10, 13, 16))
        .lerp(black, 0.27 * shadow)
    }
  )
  chain(skin, n, [1, 2, 13, 3], [6 / 22, 10 / 22, 13 / 22, 16 / 22])
  // The throat ends in a few loose, backward curling wisps.
  for (const d of sides)
    for (let k = 0; k < 8; k++) {
      const f = k / 7
      const tuft = random(k, 23 + d)
      const points = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8,
          r = (0.009 + 0.008 * tuft) * Math.sin(t * Math.PI) ** 0.8 * (1 - 0.61 * t)
        return [
          ...p(
            mix(484 + 9 * f, 491 + 31 * f + 5 * tuft, t) - 2 * Math.sin(t * Math.PI),
            mix(657 - 20 * f, 701 - 25 * f + 11 * random(k, 17), t),
            d * (5 + 6 * f + 4 * Math.sin(t * Math.PI) + 3 * tuft * t)
          ),
          r,
          r * 1.37,
        ]
      })
      const plume = sweep(
        m,
        points,
        (_, y, z, i) => smoke.clone().lerp(ivory, 0.11 * random(i) + 0.16 * tuft),
        8
      )
      bind(plume, 2, 13, (_, y) => smooth(-y, -1.118, -0.936))
    }
  for (let k = -3; k <= 3; k++) {
    const z = k * 7
    const tail = sweep(
      m,
      [
        [...p(567, 578, z * 0.68), 0.023, 0.035],
        [...p(605, 562, z), 0.028, 0.031],
        [...p(633, 560, z * 1.16), 0.019, 0.028],
        [...p(657 - k * k, 564, z * 1.28), 0.012, 0.023],
        [...p(675 - k * k * 2, 580 - k * k * 0.75, z * 1.43), 0],
      ],
      down,
      10
    )
    bind(tail, 1, 11, (x) => smooth(-x, 0.07, 0.28))
  }
}

// Three overlapping rows of quills wrap around the shoulder. Two
// outlying scapulars break the convex line of the painted back.
function wing(m, d) {
  const start = m.shapes.length
  const rows = [
    [476, 611, 476, 611, 0, 15],
    [485, 587, 493, 626, 12, 19],
    [503, 568, 516, 631, 17, 23],
    [526, 555, 542, 627, 19, 25],
    [552, 546, 569, 615, 18, 25],
    [577, 540, 595, 601, 16, 23],
    [600, 541, 619, 585, 12, 19],
    [624, 544, 639, 575, 8, 15],
    [643, 551, 653, 570, 5, 12],
    [669, 573, 669, 573, 0, 8],
  ]
  const lite = m.world.cpu
  const shell = Array.from({ length: 19 }, (_, i) => rib(rows, i / 2))
  // The shaded edge of the folded flight feathers rises toward the tail.
  const wingDown = (x, y, z, i) => {
    const edge =
      pulse(-x, -0.24, -0.16, 0.1, 0.255) * (1 - smooth(Math.abs(y - 1.27 + 0.57 * x), 0.014, 0.105))
    return down(x, y, z, i)
      .lerp(smoke, 0.46 * edge)
      .lerp(black, 0.08 * edge)
  }
  rings(m, shell.length, lite ? 20 : 32, (i, a) => section(shell[i], -d * a, d), wingDown)
  const n = lite ? 8 : 12,
    steps = lite ? 10 : 16
  for (let row = 0; row < 3; row++) {
    const count = [10, 9, 8][row]
    for (let k = 0; k < count; k++) {
      const f = k / (count - 1),
        seed = row * 11 + k
      const from = [3.32, 1.17, 0.16][row] + 0.48 * random(seed, 81)
      const to = [8.96 - 2.63 * f * f, 6.11 - 1.44 * f, 3.88 - 1.32 * f][row] - 0.51 * random(seed)
      const ribs = Array.from({ length: steps }, (_, j) => rib(rows, mix(from, to, j / (steps - 1))))
      const dark = row === 1 && k === count - 1
      rings(
        m,
        steps,
        n,
        (j, a) => {
          const t = j / (steps - 1)
          const arc = Math.sin(t * Math.PI) ** (row === 0 ? 0.7 : 0.51)
          const angle = 0.22 + [2.62, 2.06, 1.92][row] * f + 0.26 * arc - 0.37 * t
          const rise = (1.25 + row * 0.52 + 1.55 * Math.cos(a)) * arc
          return section(ribs[j], angle - d * (dark ? 0.142 : 0.23) * arc * Math.sin(a), d, rise)
        },
        (x, y, z, i) => {
          const gleam = Math.max(0, Math.cos((TAU * i) / n))
          return wingDown(x, y, z, i + seed)
            .lerp(black, dark ? 0.24 : 0)
            .multiplyScalar(0.87 + 0.102 * gleam + 0.078 * gleam ** 10 + 0.065 * random(seed, 17))
        }
      )
    }
  }
  for (const [u, v, h] of [
    [600, 526, 0],
    [655, 537, 1],
  ]) {
    sweep(
      m,
      Array.from({ length: 10 }, (_, i) => {
        const t = i / 9
        const width = (0.031 - 0.006 * h) * (1 - t * t)
        return [
          ...p(
            mix(496 + 31 * h, u, t),
            mix(587 - 9 * h, v, t) - 5 * Math.sin(t * Math.PI),
            d * (16 - 6 * t + 4 * h)
          ),
          width * 0.51,
          width,
        ]
      }),
      down,
      10
    )
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => smooth(-x, -0.056, 0.27))
}

function face(m) {
  const start = m.shapes.length
  for (const d of sides) {
    const q = (u, v, z) => p(u, v, d * z)
    m.curl(
      [q(453, 692, 13), q(444, 697, 12), q(434, 706, 10), q(426, 714, 6)],
      [0.002, 0.011, 0.007, 0.002],
      0x69512a,
      14,
      7
    )
    const lid = m.shapes.length
    m.oval(q(443, 697, 12), [0.024, 0.019, 0.009], 0x473423, [0, 0, -0.62], 14)
    m.oval(q(443, 697, 13), [0.017, 0.015, 0.009], 0xbc8331, [], 14)
    m.oval(q(442.5, 697, 14), [0.013, 0.012, 0.008], 0x19150f, [], 14)
    m.oval(q(442, 696, 15.5), [0.0034, 0.0034, 0.002], 0xfff7de, [], 8)
    assign(m, lid, 6)
    m.oval(q(419, 726, 4.1), [0.014, 0.003, 0.004], 0x171a19, [0, 0, -0.98], 12)
  }
  // Upper and lower shells share a flat seam. The narrow shaft flares
  // into a shallow oval spoon with a fine reflection along the rim.
  const bill = [
    [434, 707, 4, 3, 6],
    [426, 718, 5, 3, 6],
    [419, 727, 4.2, 2, 4.6],
    [411, 740, 3.1, 1.6, 3.9],
    [400, 757, 3.2, 1.9, 4.7],
    [396, 763, 3.3, 2.1, 6.3],
    [393, 768, 4.7, 2.8, 9.1],
    [389, 774, 6.2, 4.1, 11.7],
    [385, 780, 6.9, 4.6, 12.2],
    [382, 784, 5.8, 4.2, 9.8],
    [380, 787, 3.5, 2.6, 6.3],
    [379, 789, 0, 0, 0],
  ]
  const n = m.world.cpu ? 20 : 36
  for (const lower of [false, true]) {
    const half = rings(
      m,
      bill.length,
      n,
      (i, a) => {
        const [u, v, top, bottom, r] = bill[i]
        const h = lower ? bottom * Math.min(0, Math.cos(a)) : top * Math.max(0, Math.cos(a))
        return p(u - 0.84 * h, v - 0.55 * h, r * Math.sin(a) * (lower ? 0.96 : 1))
      },
      (x, y, z, i) => {
        const row = Math.floor(i / n),
          side = Math.cos((TAU * i) / n) * (lower ? -1 : 1)
        if (side < 0.001) return color(0x211a18)
        const glint = Math.max(0, 1 - Math.abs(side - 0.42) * 4)
        return black
          .clone()
          .lerp(smoke, 0.29 * glint + 0.07 * random(i))
          .lerp(ivory, (lower ? 0.93 : 0.75) * (1 - smooth(row, 1, lower ? 4 : 2)))
      }
    )
    bind(half, lower ? 12 : 3)
  }
  assign(m, start, 3)
}

function leg(m, d) {
  const x = -0.124 + d * 0.074,
    z = d * 0.103,
    foot = x + 0.315 + 0.043 * d
  const n = m.world.cpu ? 12 : 20
  const g = sweep(
    m,
    [
      [x + 0.349, 1.278, z * 0.62, 0.066],
      [x + 0.286, 1.204, z * 0.84, 0.047],
      [x + 0.219, 1.143, z, 0.028],
      [x + 0.183, 1.109, z, 0.018],
      [x + 0.121, 1.054, z, 0.016],
      [x + 0.034, 0.98, z, 0.019],
      [x, 0.956, z, 0.026],
      [x - 0.003, 0.94, z, 0.024],
      [x + 0.003, 0.915, z, 0.016],
      [mix(x, foot, 0.16), 0.803, z * 1.04, 0.013],
      [mix(x, foot, 0.51), 0.48, z * 1.1, 0.011],
      [mix(x, foot, 0.8), 0.228, z * 1.16, 0.013],
      [foot, 0.034, z * 1.19, 0.019],
    ],
    (u, y, v, i) =>
      color(0x755d40)
        .lerp(ivory, 0.34 + 0.36 * Math.sin((i * TAU) / n) + 0.25 * random(i))
        .lerp(down(u, y, v, i), smooth(y, 1.102, 1.142))
        .lerp(smoke, 1 - smooth(y, 0.34, 0.79)),
    n
  )
  bind(g, 0, 1, (_, y) => smooth(y, 0.98, 1.18))
  const toes = [
    [0, 0.017, 0.034],
    [0.32, 0.013],
    [0.61, 0.01],
    [0.82, 0.009],
    [1, 0],
  ]
  for (const k of [-1, 0, 1, 2]) {
    const dx = k === 2 ? -0.078 : 0.19 - 0.035 * k * k
    const dz = d * (k === 2 ? 0.029 : 0.076 * k + 0.011)
    bind(
      rings(
        m,
        toes.length,
        8,
        (i, a) => {
          const [t, r, h = 0.012 + r] = toes[i]
          const offset = (r * Math.sin(a)) / Math.hypot(dx, dz)
          return [foot + t * dx - offset * dz, h + r * Math.cos(a), z * 1.19 + t * dz + offset * dx]
        },
        (_, y, z, i) => color(i < 24 ? 0x8d805f : 0x524a39)
      ),
      0
    )
  }
}

export function spoonbill(m) {
  body(m)
  face(m)
  for (const d of sides) {
    wing(m, d)
    leg(m, d)
  }
  const period = 19.23,
    at = 6.19,
    pitch = 0.83
  return {
    eye,
    reach,
    billTip: p(379, 789),
    voice: ['croak', 9.7, 0.126, period, pitch],
    voicePoint: p(422, 723),
    voiceCue: [period, at],
    update(a, t, viewer) {
      const { b, id, phase } = a
      const u = t % period
      const s = (u - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const i = Math.floor(20 * s),
        env = calls.croak.samples
      const note = mix(env[i] ?? 0, env[i + 1] ?? 0, 20 * s - i)
      const lift = pulse(s, -1.22, -0.51, 0.72, 1.56) + 0.84 * pulse(u, 13.17, 13.72, 14.17, 15.15)
      const swallow = pulse(s, -0.76, -0.47, -0.41, -0.03) + pulse(u, 13.55, 13.84, 13.96, 14.33)
      // Let the spoon clear the water before canting it to check the catch.
      // The eye narrows during that pause and opens again after swallowing.
      const clear = smooth(lift, 0.43, 0.72)
      const first = pulse(s, -0.98, -0.68, -0.55, -0.24)
      const second = pulse(u, 13.34, 13.67, 13.79, 14.05)
      const inspect = clear * (first + second)
      const cant = clear * (first - second)
      const recover = clear * (pulse(s, -0.2, 0.05, 0.37, 0.82) + pulse(u, 14.04, 14.28, 14.53, 14.91))
      const breath = Math.sin(2.214 * t + phase)
      const wave = 2.83 * t + 0.64 * Math.sin(0.79 * t)
      const look = (viewer ? alert(a, t, viewer) : 0) + 0.243 * drift(t, id, 32, 1.97, 0.184)
      const feeding = 1 - lift
      const heading = feeding * 0.104 * Math.sin(0.705 * t) + lift * look
      const lead = Math.sin(wave + 0.2)
      const turn = heading + feeding * 0.54 * Math.sin(wave)
      const headTurn = heading + feeding * 0.54 * lead
      // The bill leads the neck and closes slightly at each reversal.
      // The two blades close again as the bird raises its head.
      pivot(b[1], b[0], p(547, 633), 0, 0.08 * turn, 0.046 * lift + 0.006 * breath, 0, 0.004 * breath)
      pivot(b[2], b[1], p(500, 624), 0, 0.28 * turn, 0.255 * lift + 0.018 * Math.sin(wave * 2))
      pivot(b[13], b[2], p(496, 687), 0, 0.32 * turn, 0.298 * lift - 0.052 * swallow)
      pivot(
        b[3],
        b[13],
        p(457, 687),
        0.108 * headTurn + 0.1 * cant,
        0.49 * headTurn + 0.13 * cant,
        0.391 * lift +
          0.347 * swallow +
          0.104 * note +
          0.031 * Math.sin(wave + 1.12) -
          0.084 * inspect +
          0.056 * recover
      )
      const shut = 0.963 * Math.max(blink(t, id), swallow, 0.34 * inspect)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eye * shut, 0)
        .premultiply(b[3])
      const gap = mix(0.025, 0.009, lead ** 2) * (1 - smooth(lift, 0, 0.24))
      pivot(b[12], b[3], hinge, 0, 0, -gap - 0.126 * note - 0.041 * swallow)
      pivot(b[11], b[1], p(602, 562), 0, -0.186 * turn, 0.057 * breath + 0.096 * lift)
      for (const d of sides) {
        const root = d < 0 ? 4 : 5
        const rouse = pulse(u + 0.071 * d, 7.03, 7.42, 7.61, 8.41)
        const fan = 0.016 + 0.012 * breath + 0.029 * lift + 0.085 * rouse
        pivot(b[root], b[1], p(506, 596, d * 22), -d * 0.4 * fan, d * fan, -0.53 * fan)
        pivot(b[d < 0 ? 7 : 8], b[root], p(579, 566, d * 26), 0, d * 0.5 * fan, -0.046 * rouse)
      }
    },
  }
}
