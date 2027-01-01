import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { color, mix, TAU } from '../../paint.js'
import { calls } from '../calls.js'
import { Model } from '../art.js'
import { alert, animateModel } from '../wildlife.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const smooth = MathUtils.smoothstep
const sides = [-1, 1]

// From the ridge of the back to the submerged keel. Every wing feather
// follows the same section as the body under it, including when diving.
function plumage(m, p, white) {
  const { hull, curl, back, breast, wing, stripe, flecks } = p
  function section(x, a, lift = 0, d = 1) {
    let i = 1
    while (i + 1 < hull.length && hull[i][0] < x) i++
    const l = hull[i - 1],
      r = hull[i],
      f = (x - l[0]) / (r[0] - l[0])
    const high = mix(l[1], r[1], f),
      low = mix(l[2], r[2], f)
    return [
      x,
      mix(low, high, 0.5 + 0.5 * Math.cos(a)) + lift * Math.cos(a),
      d * (mix(l[3], r[3], f) + lift) * Math.sin(a),
    ]
  }
  const n = m.world.cpu ? 14 : 24
  bind(
    rings(
      m,
      hull.length,
      n,
      (i, a) => section(hull[i][0], a),
      (x, y, z, i) =>
        color(breast)
          .lerp(color(back), smooth(y, 0.007, 0.137))
          .multiplyScalar(0.96 + 0.107 * random(i, 52) + 0.042 * Math.sin(246 * x + z * 79))
    ),
    1
  )
  const end = hull[0]
  for (const d of sides) {
    const base = m.shapes.length
    const count = m.world.cpu ? 8 : 13
    for (let j = 0; j < count; ++j) {
      const f = j / (count - 1),
        angle = 0.156 + 1.53 * f
      const from = Math.max(end[0] + 0.006, -0.356 + 0.201 * f * f),
        to = 0.076 - 0.101 * (1 - f) ** 2
      const n = m.world.cpu ? 6 : 9
      const pen = j === count - 2 || (white && j === 1)
      rings(
        m,
        9,
        n,
        (i, a) => {
          const t = i / 8
          const span = 0.28 * Math.sin(t * Math.PI) ** 0.7
          return section(
            mix(from, to, t),
            angle + 0.295 * (t - 0.5) + span * Math.cos(a),
            0.006 + 0.009 * span + 0.0032 * Math.sin(a),
            d
          )
        },
        (x, y, z, i) =>
          color(wing)
            .lerp(color(stripe), pen && x < -0.132 && x > -0.245 ? 0.75 : 0.12 * random(j, 4))
            .multiplyScalar(0.79 + 0.31 * Math.sin(((i % n) * TAU) / n) ** 2 + 0.13 * random(i, j))
      )
    }
    for (let j = 0; j < flecks; j++) {
      const x = -0.239 + 0.182 * random(j, 5),
        a = 0.83 + 0.76 * random(j, 13)
      const line = [0, 0.01, 0.03].map((delta) => section(x + delta, a + delta * 3, 0.013, d))
      m.curl(line, [0.0004, 0.003, 0.0002], stripe, 5, 4)
    }
    assign(m, base, d < 0 ? 4 : 5)
    const start = m.shapes.length
    for (let k = 0; k < 3; k++) {
      const z = d * (0.01 + k * 0.017)
      sweep(
        m,
        [
          [end[0] + 0.129, 0.101, z, 0.014, 0.029],
          [end[0] + 0.046, end[1], z, 0.01, 0.02],
          [end[0], end[1] + 0.55 * curl, z * 0.91, 0.007, 0.015],
          [end[0] - 0.023, end[1] + curl * (1 - k * 0.21), z, 0.001, 0.001],
        ],
        white && k === 2 ? stripe : back,
        7
      )
    }
    assign(m, start, 11)
  }
}

function head(m, p, white) {
  const {
    eye: [x, y],
    head,
    breast,
    bill: [length, breadth, slope],
    beak,
  } = p
  const n = m.world.cpu ? 12 : 21
  const path = [
    [0.081, 0.015, 0.026, 0.058],
    [0.114, 0.059, 0.097, 0.085],
    [0.129, 0.109, 0.083, 0.072],
    [mix(0.126, x, 0.76), mix(0.109, y - 0.037, 0.57), 0.055, 0.055],
    [x - 0.028, y - 0.037, 0.06, 0.062],
    [x - 0.01, y - 0.012, 0.082, 0.068],
    [x - 0.015, y + 0.018, 0.075, 0.064],
    [x - 0.019, y + 0.04, 0.054, 0.046],
    [x - 0.019, y + 0.054, 0.029, 0.03],
    [x - 0.019, y + 0.058, 0.002, 0.002],
  ]
  const neck = rings(
    m,
    path.length,
    n,
    (i, a) => {
      const [px, py, r, b] = path[i]
      return [px + r * Math.cos(a), py, -b * Math.sin(a)]
    },
    (px, py, z, i) => {
      const t = Math.floor(i / n)
      const pigment = white && t === 3 ? p.stripe : breast
      return color(pigment)
        .lerp(color(head), t >= 4 ? 1 : t === 3 && white ? 0 : 0.12 * t)
        .multiplyScalar(0.86 + 0.26 * random(i, 3) + 0.09 * Math.sin(177 * z))
    }
  )
  chain(neck, n, [1, 2, 3], [0.11, 0.32, 0.53])
  const start = m.shapes.length
  const hinge = [x + 0.029, y - 0.026, 0]
  for (const d of sides) {
    const pt = (dx, dy, z) => [x + 0.018 + dx, y + dy, d * z]
    m.oval(pt(0, 0, 0.062), [0.014, 0.012, 0.008], 0xc69343, [], 12)
    const first = m.shapes.length
    m.oval(pt(0, 0, 0.065), [0.012, 0.011, 0.007], 0x150e09, [], 12)
    m.oval(pt(0.003, 0.004, 0.072), [0.0034, 0.003, 0.0019], 0xffefbb, [], 7)
    assign(m, first, 6)
  }
  const tip = [hinge[0] + length, hinge[1] + slope * length, 0]
  for (const upper of [true, false]) {
    const rows = [
      [0, 0.027, 0.83],
      [0.28, 0.029, 1],
      [0.48, 0.017, 0.83],
      [0.72, 0.014, 0.88],
      [0.89, 0.014, 1],
      [0.98, 0.009, 0.68],
      [1, 0.002, 0.17],
    ]
    const jaw = rings(
      m,
      rows.length,
      n,
      (i, a) => {
        const [f, r, b] = rows[i]
        const high = r * (upper ? 1 : 0.49)
        return [
          hinge[0] + length * f,
          hinge[1] + slope * length * f + 0.5 * high * ((upper ? 1 : -1) + Math.cos(a)),
          Math.sin(a) * breadth * b,
        ]
      },
      (xx, yy, z, i) => color(beak).multiplyScalar(0.75 + 0.27 * +upper + 0.27 * random(i, 75))
    )
    bind(jaw, upper ? 3 : 12)
  }
  assign(m, start, 3)
  return { hinge, tip }
}

function foot(m, d) {
  const start = m.shapes.length
  const z = 0.079 * d
  sweep(
    m,
    [
      [-0.044, -0.033, z, 0.029],
      [-0.071, -0.066, z, 0.019],
      [-0.098, -0.11, z, 0.008],
      [-0.11, -0.137, z, 0.009],
    ],
    0x926138,
    7
  )
  for (let k = -1; k <= 1; k++)
    sweep(
      m,
      [
        [-0.106, -0.13, z, 0.01, 0.014],
        [-0.134, -0.157, z + 0.021 * k, 0.006, 0.022],
        [-0.17, -0.163, z + 0.037 * k, 0.004, 0.016],
        [-0.183, -0.16, z + 0.046 * k, 0.001, 0.002],
      ],
      k ? 0x744025 : 0xa9622c,
      6
    )
  assign(m, start, d < 0 ? 13 : 14)
}

export function duck(w, p, u, v, s, yaw, rest = 0, white = false) {
  const m = new Model(w, u, v, p.name)
  const {
    eye: [x, y],
    pitch,
    voice,
    at,
    period,
    reach,
    stroke,
  } = p
  plumage(m, p, white)
  const { hinge, tip } = head(m, p, white)
  for (const d of sides) foot(m, d)
  const paddle = { period: stroke, first: 0.27 + 0.7 * random(u, v), point: [-0.208, 0.015, 0.112] }
  const call = voice === 'mallard'
  animateModel(
    m,
    (a, t, eye) => {
      const { b, phase, id } = a
      const q = t % period
      const time = ((q - at + period * 1.5) % period) - period * 0.5
      const sample = time * 20 * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = Math.floor(sample),
        env = call ? calls.mallard.samples : []
      const note = mix(env[frame] ?? 0, env[frame + 1] ?? 0, sample - frame)
      const speak = pulse(time, -1.12, -0.15, 1.79, 2.61)
      // Long feeding dives have a slow roll onto the bill, then a quicker
      // recovery. Stagger the pickup. Interleave it with the voice.
      const span = period * 0.5
      const r = (t + phase + 0.47 * span) % span
      const dip =
        Math.max(
          rest * (1 - pulse(r, 0.03, 1.41, span - 2.03, span - 0.71)),
          reach * pulse(r, 0.04, 1.15, 2.17, 3.17)
        ) *
        (1 - speak)
      const beat = (TAU * (t - paddle.first)) / stroke
      // The pupil picks up the visitor first. The neck follows only
      // after the bird is clear of its feeding dive.
      const glance = eye ? alert(a, t, eye) : 0
      const turn = (0.42 * drift(t, id, 46, 3.7) + (eye ? alert(a, t - 0.155, eye) : 0)) * (1 - dip)
      pivot(
        b[1],
        b[0],
        [0, 0, 0],
        0.037 * Math.sin(beat),
        0.118 * drift(t, id, 304, 3.3),
        -0.46 * dip + 0.024 * speak,
        0.027 * Math.sin(0.5 * beat + phase),
        0.005 * Math.sin(2 * beat) + 0.0032 * speak * Math.sin(3 * time)
      )
      pivot(b[2], b[1], [0.115, 0.084, 0], 0, 0.25 * turn, -0.49 * dip + 0.14 * speak)
      pivot(
        b[3],
        b[2],
        [x - 0.021, y - 0.051, 0],
        0.071 * Math.sin(t * 1.624 + phase),
        0.61 * turn,
        -0.57 * dip + 0.174 * speak + 0.077 * drift(t, id, 39, 1.34, phase)
      )
      pivot(b[12], b[3], hinge, 0, 0, -0.31 * note * +call - 0.085 * pulse(r, 2.3, 2.59, 2.8, 3.2))
      const shut = 0.97 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0.0023 * glance * (1 - dip), y * shut - 0.0013 * pulse(r, 0.04, 0.44, 1.1, 1.6), 0)
        .premultiply(b[3])
      pivot(b[11], b[1], [-0.243, 0.117, 0], 0, 0.09 * Math.sin(8 * t) * speak, -0.167 * dip)
      for (const d of sides) {
        const fan = 0.024 + (!call ? note * 0.23 : 0.025 * speak)
        pivot(b[d < 0 ? 4 : 5], b[1], [0.071, 0.087, d * 0.076], -d * fan * 0.37, d * fan, -0.33 * fan)
        const kick = beat + (d < 0 ? Math.PI : 0)
        pivot(
          b[d < 0 ? 13 : 14],
          b[1],
          [-0.06, -0.041, 0.079 * d],
          0.15 * d,
          d * 0.152,
          0.39 * Math.sin(kick) - 0.28
        )
      }
    },
    {
      beast: {
        kind: 'duck',
        eye: y,
        reach: x,
        paddle,
        billTip: tip,
        chestSize: 0.58,
        voicePoint: call ? hinge : [-0.093, 0.139, 0],
        voiceJoint: call ? 3 : 1,
        voiceCue: [period, at],
        voice: [voice, 6.75, call ? 0.085 : 0.055, period, pitch],
      },
    }
  )
  m.place(s, yaw, 0, 0)
}
