import { MathUtils } from 'three'
import { cuts } from '../foley.js'
import { color, mix, TAU } from '../paint.js'
import { Model } from './art.js'
import { cueCycle, cueOffset, cueSpeed } from './events.js'
import { base, X } from './map.js'
import { assign, bind, chain, pivot, pulse } from './rig.js'
import { rings, surfaceSampler, sweep } from './sculpt.js'
import { alert, animateModel } from './wildlife.js'

// Pixel coordinates in atlas/14400-152, continuing into 153 at the tail.
// The origin is the middle of the two branches at (450, 570) in redTent.
const scale = 2.08
const pixel = (0.006 * 1040) / 920
const unit = pixel / scale
const ox = 240 + (450 * 920) / 1040
const oy = (570 * 920) / 1040 - 248
const p = (x, y, z = 0) => [(ox - x) * unit, (oy - y) * unit, z * unit]
const size = (...a) => a.map((v) => v * unit)
const berry = p(393, 356)
const eye = p(385, 245)
const throat = p(403, 259)
const wingOffset = p(578, 87, -93).map((v, i) => v - throat[i])
const smooth = MathUtils.smoothstep
export const cue = [14.2, 3.16]

// Sections through the crown, nape, breast and rump form one skin.
// The short neck is already flexed in the resting pose.
function mantle(m) {
  const rows = [
    [294, 209, 209, 0],
    [298, 186, 232, 24],
    [310, 166, 253, 44],
    [325, 150, 269, 56],
    [345, 132, 283, 65],
    [364, 115, 293, 69],
    [380, 105, 285, 71],
    [396, 93, 273, 72],
    [412, 80, 261, 73],
    [426, 72, 251, 74],
    [440, 62, 233, 75],
    [454, 52, 220, 78],
    [466, 45, 214, 83],
    [484, 35, 212, 88],
    [510, 22, 216, 94],
    [546, 8, 225, 99],
    [578, 2, 223, 99],
    [612, 0, 221, 96],
    [637, 0, 215, 91],
    [660, 3, 204, 82],
    [687, 7, 195, 71],
    [712, 12, 163, 58],
    [743, 22, 110, 42],
    [768, 36, 81, 28],
    [789, 52, 52, 0],
  ]
  const n = m.world.cpu ? 20 : 36
  const body = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [x, top, bottom, r] = rows[j]
      return p(x, mix(top, bottom, 0.5 - 0.5 * Math.cos(a)), -r * Math.sin(a))
    },
    (u, v, z) => {
      const x = ox - u / unit
      const y = oy - v / unit
      const cheek = smooth(x + 0.43 * y, 422, 493)
      const breast = smooth(x + 0.68 * y, 535, 610) * smooth(y, 27, 118)
      const hatching = Math.cos(0.46 * x - 0.15 * y + 21 * Math.abs(z))
      return color(0x7a4725)
        .lerp(color(0xc88f54), cheek)
        .lerp(color(0xf1e3bb), Math.max(cheek * smooth(y, 164, 254), breast))
        .multiplyScalar(0.97 + 0.055 * hatching)
    }
  )
  chain(body, n, [3, 2, 1], [9 / 24, 12 / 24, 15 / 24])
  return surfaceSampler(body, p(0, 285)[1], p(0, 149)[1])
}

function face(m, surface, d) {
  const start = m.shapes.length
  const depth = (x, y) => surface(...p(x, y))
  const [x, y] = eye
  const z = depth(385, 245)
  // Tilt the rim and iris with the cheek, including the unseen side.
  const tilt = Math.atan((depth(385, 241) - depth(385, 249)) / (8 * unit))
  const yaw = Math.atan((depth(381, 245) - depth(389, 245)) / (8 * unit))
  const disc = (r, h, offset, dye, tx = 0) => {
    const along = unit * offset * Math.cos(tilt)
    m.oval(
      [
        x - along * Math.sin(yaw) + unit * tx * Math.cos(yaw),
        y - unit * offset * Math.sin(tilt),
        d * (z + along * Math.cos(yaw) + unit * tx * Math.sin(yaw)),
      ],
      size(r, r, h),
      dye,
      [d * tilt, -d * yaw],
      tx ? 8 : 20
    )
  }
  disc(15.5, 6, -1, 0x22251e)
  disc(13.7, 6, 1, 0x75b9c6)
  disc(9, 4, 4.5, 0x2c7484)
  assign(m, start, 6)
  disc(6.2, 3.4, 6.2, 0x0c1516)
  disc(1.5, 1.4, 9.1, 0xfdf4da, 2.8)
  assign(m, start, 9)
  const line = (path, tint) => {
    const points = path.map(([a, b]) => p(a, b, (d * depth(a, b)) / unit))
    bind(
      m.curl(
        points,
        path.map((q) => q[2] * unit),
        tint,
        10,
        6
      ),
      3
    )
  }
  line(
    [
      [414, 254, 1],
      [418, 242, 4],
      [423, 231, 5],
      [428, 213, 0.3],
    ],
    0x302c20
  )
  for (let k = 0; k < (m.world.cpu ? 4 : 9); k++) {
    const u = 315 + 5.6 * k
    line(
      [
        [u, 174, 0.2],
        [u + 4, 201, 1.2],
        [u + 17, 225, 0.3],
      ],
      k % 2 ? 0xbb8245 : 0x85552a
    )
  }
}

// At the fruit the inner edges of the two mandibles are 31 pixels apart.
// The lower jaw can tighten against the skin, but never opens past it.
function bill(m) {
  for (const upper of [true, false]) {
    const rows = upper
      ? [
          [262, 361, 407, 21],
          [281, 362, 399, 18],
          [303, 364, 391, 14],
          [329, 366, 382, 10],
          [347, 367, 378, 7],
          [356, 368, 377.5, 6],
          [369, 369, 374, 3],
          [386, 369, 369, 0],
        ]
      : [
          [245, 398, 427, 17],
          [266, 400, 419, 14],
          [293, 401, 416, 10],
          [326, 405, 415, 8],
          [345, 407, 414, 6],
          [356, 408.5, 413, 4],
          [373, 411, 411, 0],
        ]
    const jaw = rings(
      m,
      rows.length,
      m.world.cpu ? 10 : 16,
      (j, a) => {
        const [y, left, right, r] = rows[j]
        return p(mix(left, right, 0.5 - 0.5 * Math.cos(a)), y, r * Math.sin(a))
      },
      (x, y, z) => {
        const t = smooth(oy - y / unit, 272, 365)
        return upper
          ? color(0xe5dec2)
              .lerp(color(0x546c73), t)
              .multiplyScalar(0.69 + 0.4 * smooth(Math.abs(z), 0, 0.028))
          : color(0xbb7745).lerp(color(0x69361f), 0.5 * t + 0.4 * smooth(x, p(415, 0)[0], p(405, 0)[0]))
      }
    )
    bind(jaw, upper ? 3 : 7)
  }
  bind(
    m.oval(
      berry,
      size(16, 18, 16),
      (_, y) => color(0x8e2819).lerp(color(0xe95226), smooth(y, berry[1] - 0.056, berry[1] + 0.047)),
      [],
      24
    ),
    3
  )
  bind(m.oval(p(389, 350, -14), size(2.8, 2, 1.8), 0xf19c65, [], 10), 3)
}

function foot(m, d) {
  const x = ox - (d * 28 * 920) / 1040
  const z = (d * 0.277) / pixel
  const bone = (dx, y, r) => [...p(x + dx, y, z), r * unit]
  const joint = sweep(
    m,
    [bone(-4, 149, 21), bone(18, 185, 12), bone(14, 208, 7), bone(4, 222, 5), bone(0, oy - 24, 6)],
    0x959985,
    10
  )
  bind(joint, 0, 1, (_, y) => smooth(y, 0.14, 0.27))
  for (const [length, angle] of [
    [-49, 0.5],
    [-33, 1.91],
    [-24, -1.74],
    [24, -1.22],
  ]) {
    const toe = (t, r, lift = 0) => {
      const radius = 19.46 + r - 1.4 + lift
      const bend = angle * t * t
      return [
        ...p(x + length * t, oy - radius * Math.cos(bend), z + d * radius * Math.sin(bend)),
        r * unit,
      ]
    }
    sweep(
      m,
      [toe(0, 5, 1), toe(0.3, 4), toe(0.54, 4.4), toe(0.72, 3.6), toe(0.86, 3.2, 1), toe(1, 0.4, 1.2)],
      (_x, _y, _z, i) => color(i >= 32 ? 0x493829 : 0xa6a998),
      8
    )
  }
}

function motion(a, t, visitor) {
  const { b, id } = a
  const cycle = cueCycle(t + 1.3, ...cue)
  const s = cueOffset(t, cue, 1.3) * 0.69 * cueSpeed(id, cycle)
  const rustle = cycle % 3 === 1
  const i = Math.floor(s * 20)
  const env = cuts.warble[2]
  const trill = rustle ? 0 : mix(env[i] ?? 0, env[i + 1] ?? 0, 20 * s - i)
  const fan = rustle ? pulse(s, -0.14, 0.19, 2.27, 3.07) * (0.65 + 0.35 * Math.sin(16 * s)) : 0
  const u = t % cue[0]
  const lift = pulse(u, 2.15, 3.32, 6.84, 8.65)
  const turn =
    0.26 * pulse(u, 1.57, 2.62, 4.19, 5.46) -
    0.19 * pulse(u, 8.73, 9.25, 10.54, 11.62) +
    (visitor ? 0.42 * alert(a, t, visitor) : 0)
  const breath = Math.sin((TAU * 6 * u) / cue[0])
  pivot(b[1], b[0], p(638, 205), 0, 0, 0.009 * breath + 0.017 * lift)
  pivot(b[2], b[1], p(504, 112), 0, 0.43 * turn, 0.091 * lift + 0.009 * breath)
  pivot(b[3], b[2], p(409, 182), 0.53 * turn, 0.57 * turn, 0.15 * lift + 0.026 * trill)
  for (const d of [-1, 1])
    pivot(b[d < 0 ? 4 : 5], b[1], p(489, 96, d * 73), -d * 0.09 * fan, d * 0.12 * fan, -0.095 * fan)
  const shut =
    0.95 *
    (pulse(u, 1.35, 1.43, 1.48, 1.66) +
      pulse(u, 7.3, 7.39, 7.43, 7.62) +
      pulse(u, 11, 11.09, 11.14, 11.33))
  b[6]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye[1] * shut, 0)
    .premultiply(b[3])
  pivot(b[7], b[3], p(407, 253), 0, 0, 0.008 * trill)
  // The scheduler alternates the trill with a wing rustle every third take.
  // Move its single source during the silence preceding that take.
  if (rustle) b[8].makeTranslation(...wingOffset).premultiply(b[4])
  else b[8].copy(b[3])
  const glance = pulse(u, 1.31, 1.57, 2.39, 3.05) - pulse(u, 8.51, 8.74, 9.1, 9.73)
  b[9].makeTranslation(1.7 * unit * glance, 0, 0).premultiply(b[6])
}

export function jay(w) {
  const m = new Model(w, 974, 655, 'Птица с красной ягодой')
  const surface = mantle(m)
  for (const d of [-1, 1]) {
    face(m, surface, d)
    foot(m, d)
    wing(m, d)
  }
  bill(m)
  animateModel(m, motion, {
    beast: { kind: 'bird', reach: eye[0], eye: eye[1], voicePoint: throat, voiceJoint: 8, voiceCue: cue },
  })
  const o = m.place(scale, Math.PI, 0, base(997, 661) + 0.006 * (1510 - 570))
  o.position.x = X(997) + 0.006 * (450 - 624)
  return (out) => out.fromArray(berry).applyMatrix4(o.actor.b[3]).applyMatrix4(o.matrixWorld)
}

function wing(m, d) {
  const start = m.shapes.length
  const rows = [
    [439, 106, 106, 57, 0],
    [460, 64, 141, 64, 23],
    [493, 38, 158, 70, 32],
    [533, 15, 160, 76, 38],
    [572, 2, 155, 78, 40],
    [612, 1, 145, 79, 38],
    [650, 1, 134, 76, 33],
    [685, 3, 119, 70, 27],
    [720, 5, 95, 61, 24],
    [758, 10, 65, 47, 19],
    [793, 31, 31, 36, 0],
  ]
  const cover = rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 28,
    (j, a) => {
      const [x, top, bottom, z, r] = rows[j]
      return p(x, mix(top, bottom, 0.5 - 0.5 * Math.cos(a)), d * z - r * Math.sin(a))
    },
    (u, v) => {
      const x = ox - u / unit
      const y = oy - v / unit
      return color(0xb8783e)
        .lerp(color(0x7d4624), smooth(y, 70, 152))
        .lerp(color(0x181b1b), smooth(x + 0.55 * y, 625, 677))
        .multiplyScalar(0.97 + 0.07 * Math.sin(0.089 * x + 0.21 * y))
    }
  )
  for (let k = 0; k < 3; k++) {
    const q = (x, y, z, r, breadth) => [...p(x, y, d * z), ...size(r, breadth)]
    bind(
      sweep(
        m,
        [
          q(680, 81, 10 + k * 12, 13, 9),
          q(777, 58, 8 + k * 16, 28, 11),
          q(898, 39, 8 + k * 17, 23 - k, 12),
          q(977 - k * 7, 15 + k * 6, 8 + k * 16, 17, 10),
          q(986 - k * 7, 14 + k * 6, 8 + k * 16, 0, 0),
        ],
        k === 1 ? 0x131515 : 0x202421,
        10
      ),
      1
    )
  }
  bars(m, cover, d)
  assign(m, start, d < 0 ? 4 : 5)
}

function bars(m, cover, d) {
  const side = d < 0 ? cover.clone() : cover
  if (d < 0) side.scale(1, 1, -1)
  const depth = surfaceSampler(side, p(0, 165)[1], p(0, 36)[1])
  for (const row of [0, 1]) {
    const count = m.world.cpu ? 26 : 52
    rings(
      m,
      count + 1,
      8,
      (j, a) => {
        const t = j / count
        const breadth = Math.sin(Math.PI * t) ** 0.63
        const x = 540 + 196 * t
        const y = 151 - 100 * t + 16 * breadth + ((row ? 5 : -5) - 5.9 * Math.cos(a)) * breadth
        const [u, v] = p(x, y)
        return [u, v, d * (depth(u, v, 64 * unit) + 1.2 * unit) - unit * 3 * Math.sin(a) * breadth]
      },
      (_x, _y, _z, i) => {
        const j = Math.floor(i / 8) % (count / 13)
        if (i % 8 === (row ? 0 : 4)) return color(0x131d21)
        if (j === row) return color(0x0b2231)
        return color(j === 3 ? 0xb5dada : row ? 0x65bcdc : 0x4a9cb9)
      }
    )
  }
}
