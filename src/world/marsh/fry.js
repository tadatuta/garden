import { MathUtils } from 'three'
import { color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { animateModel } from '../wildlife.js'
import { assign, bind, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep

// The six tiny ochre forms at the margin have a fish's taper and
// little projections like legs. Here the paired fins double as paddles.
// The profiles are in millimetres. All motion takes place before scaling.
export function fry(w, profile, u, v, size, yaw) {
  const {
    body,
    back,
    side,
    belly,
    fin,
    barbels,
    flecks,
    finLength,
    tail,
    dorsal,
    tilt,
    rise,
    period,
    at,
    tailHz,
  } = profile
  const m = new Model(w, u, v, profile.name)
  const [root, h, r] = body[0],
    [snout, mouth] = body.at(-1)
  const n = w.cpu ? 12 : 20
  const flank = rings(
    m,
    body.length,
    n,
    (i, a) => {
      const [x, y, b, d] = body[i]
      return [x, y + b * Math.cos(a), d * Math.sin(a)]
    },
    (x, y, z, i) => {
      const row = body[Math.floor(i / n)]
      const k = (y - row[1]) / row[2]
      const scale = 0.96 + 0.11 * random(i, 591) + 0.053 * Math.sin(x * 1.81 + Math.abs(z) * 0.79)
      return color(belly)
        .lerp(color(side), smooth(k, -0.81, -0.19))
        .lerp(color(back), smooth(k, 0.12, 0.81))
        .multiplyScalar(scale)
    }
  )
  bind(flank, 1, 2, (x) => smooth(-x, 9, -root))
  // Split caudal membrane with radial bronze threads.
  const [length, height, split] = tail
  const web = rings(
    m,
    6,
    n,
    (i, a) => {
      const t = i / 5,
        f = Math.cos(a)
      return [
        root - t * (length - split * (1 - f * f)),
        h + f * mix(r * 0.81, height, t),
        Math.sin(a) * (1.8 + 3 * (1 - t) ** 2),
      ]
    },
    (x, y, z, i) => color(fin).multiplyScalar(0.88 + 0.33 * Math.sin(8 * i) ** 2)
  )
  bind(web, 2, 6, (x) => smooth(root - x, 0, length * 0.77))
  const [crest, cy, depth, width] = body.reduce((a, b) => (a[2] > b[2] ? a : b))
  const top = cy + depth
  bind(
    sweep(
      m,
      [
        [crest - 27, top - 1, 0, 0.5, 1],
        [crest - 15, top + dorsal * 0.14, 0, dorsal * 0.87, 2],
        [crest + 7, top - 3, 0, 2, 1],
      ],
      fin,
      8
    ),
    1
  )
  const eye = body.at(-3)
  for (const d of sides) {
    const start = m.shapes.length,
      [x, y, b, z] = eye
    const lens = Math.min(4, b * 0.39)
    m.oval([x, y + b * 0.27, d * z], [lens * 1.18, lens, 1.75], 0xc69746, [], 10)
    m.oval([x + 0.4, y + b * 0.27, d * (z + 1.2)], [lens * 0.76, lens * 0.82, 1.16], 0x16100f, [], 9)
    m.oval([x + 0.7, y + b * 0.27 + 0.8, d * (z + 2.18)], [0.76, 0.68, 0.48], 0xffedb6, [], 7)
    // A narrow operculum behind each eye, opening before the jump.
    const gill = sweep(
      m,
      [
        [x - 9, y + b * 0.6, d * z * 0.82, 0.38],
        [x - 6, y, d * (z + 0.25), 1.47],
        [x - 8, y - b * 0.55, d * z * 0.9, 0.42],
      ],
      fin,
      7
    )
    bind(gill, d < 0 ? 7 : 8)
    if (barbels)
      m.curl(
        [
          [snout - 4, mouth - 1, d * 2],
          [snout + barbels * 0.57, mouth - 3, d * 6],
          [snout + barbels * 0.81, mouth - barbels * 0.5, d * 11],
        ],
        [1.1, 0.78, 0.18],
        fin,
        9,
        5
      )
    assign(m, start, 3)
    const paddle = sweep(
      m,
      [
        [crest + 14, cy - 2, d * width * 0.64, 3, 3],
        [crest + 7, cy - 5, d * (width + 3), 5, 2.1],
        [crest - finLength * 0.37, cy - finLength * 0.55, d * (width + finLength * 0.45), 4, 1.2],
        [crest - finLength * 0.54, cy - finLength * 0.72, d * (width + finLength * 0.55), 0.6, 0.3],
      ],
      fin,
      7
    )
    bind(paddle, d < 0 ? 4 : 5)
    for (let i = 0; i < flecks; i++) {
      const [xx, yy, rr, ww] = body[1 + (i % (body.length - 4))]
      const f = 0.23 + 0.57 * random(i, 2)
      m.oval(
        [xx, yy + f * rr, d * ww * Math.sqrt(1 - f * f)],
        [1.53, 0.71, 0.8],
        i % 3 ? 0xb88349 : 0xe3c98d,
        [0, 0, 0.44],
        6
      )
    }
  }
  assign(m, 0, 1)
  animateModel(
    m,
    ({ b, phase }, t) => {
      const local = ((t + period * 1.5 - at) % period) - period * 0.5
      const leap = pulse(local, -0.63, -0.32, -0.28, 0.02)
      const breath = Math.cos(t * 4.4 + phase)
      const wave = t * TAU * tailHz + phase
      const thrust = 0.32 + 0.68 * pulse(local, -0.96, -0.57, 0.03, 0.46)
      const lift = -7 + 4 * breath + (rise + 7) * leap - 8 * pulse(local, 0.02, 0.19, 0.31, 0.76)
      const angle = tilt * (0.25 + 0.75 * leap) - 0.27 * pulse(local, -0.27, 0.03, 0.08, 0.45)
      pivot(
        b[1],
        b[0],
        [0, 0, 0],
        0.092 * breath,
        0.097 * Math.sin(wave) * thrust,
        angle,
        13 * Math.sin(1.86 * t + phase),
        lift
      )
      pivot(b[2], b[1], [-16, 0, 0], 0, 0.29 * thrust * Math.sin(wave - 0.73))
      pivot(b[6], b[2], [root, h, 0], 0, 0.51 * thrust * Math.sin(wave - 1.91))
      b[3].copy(b[1])
      for (const d of sides) {
        pivot(
          b[d < 0 ? 7 : 8],
          b[1],
          [eye[0] - 6, eye[1], d * eye[3]],
          0,
          d * (0.087 * (1 + breath) + 0.19 * thrust),
          0,
          0,
          0,
          d * (0.23 + 0.49 * breath + 0.6 * thrust)
        )
        pivot(
          b[d < 0 ? 4 : 5],
          b[1],
          [crest + 13, cy, d * width],
          d * (0.21 + 0.19 * Math.cos(wave)),
          d * 0.36 * Math.sin(wave),
          0.19 * Math.cos(wave)
        )
      }
    },
    {
      beast: {
        kind: 'fry',
        reach: eye[0],
        eye: eye[1],
        voiceJoint: 3,
        voicePoint: [snout, mouth, 0],
        voice: [profile.sound, 3.1, 0.031, period, profile.pitch],
        voiceCue: [period, at],
        skip: { period, at, scale: size },
      },
    }
  )
  m.place(0.001 * size, yaw, 0, 0)
}
