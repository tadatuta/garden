import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const soot = color(0x11100d)
const olive = color(0x4e4a2e)
const ochre = color(0xa19765)
const smooth = MathUtils.smoothstep
const eyeY = 0.527
const hinge = [0.044, 0.441, 0]

function skin(x, y, z, i) {
  const spot = Math.sin(83 * x + 53 * y) + Math.sin(107 * z - 79 * y) + Math.cos(122 * x + 46 * z)
  const grain = 0.19 * random(i, 42)
  return soot.clone().lerp(olive, 0.089 + grain + 0.49 * smooth(spot, -0.57, 1.47))
}

// Only the crown and outstretched arms break the surface at rest. The
// folded hind legs and broad feet are inferred from the frogs on the bank.
function body(m) {
  const n = m.world.cpu ? 16 : 28
  const rows = [
    [-0.104, 0.071, 0.003, 0.003],
    [-0.101, 0.081, 0.049, 0.065],
    [-0.094, 0.109, 0.073, 0.107],
    [-0.072, 0.147, 0.101, 0.126],
    [-0.053, 0.189, 0.124, 0.135],
    [-0.033, 0.229, 0.134, 0.144],
    [-0.016, 0.274, 0.128, 0.148],
    [-0.004, 0.313, 0.119, 0.144],
    [0.013, 0.354, 0.117, 0.132],
    [0.033, 0.392, 0.113, 0.115],
    [0.052, 0.438, 0.095, 0.106],
    [0.064, 0.466, 0.056, 0.077],
    [0.073, 0.493, 0.002, 0.002],
  ]
  const ring = (i, a) => {
    const [x, y, r, w] = rows[i]
    return [x + r * Math.cos(a), y, -w * Math.sin(a)]
  }
  const trunk = rings(m, rows.length, n, ring, (x, y, z, i) =>
    skin(x, y, z, i).lerp(ochre, 0.61 * smooth(x - 0.38 * y, -0.08, 0.02))
  )
  chain(trunk, n, [1, 2, 3], [0.32, 0.7, 0.94])
  for (const d of sides) {
    const line = rows.slice(3, 11).map((_, i) => ring(i + 3, d * (2.33 + 0.076 * Math.sin(i))))
    const ridge = m.curl(line, [0.001, 0.004, 0.008, 0.009, 0.009, 0.007, 0.005, 0.001], 0x5e583a, 19, 6)
    bind(ridge, 1, 2, (_, y) => smooth(y, 0.189, 0.371))
  }
}

function face(m) {
  const n = m.world.cpu ? 16 : 26
  const start = m.shapes.length
  sweep(
    m,
    [
      [-0.054, 0.423, 0, 0.007],
      [-0.04, 0.442, 0, 0.042, 0.076],
      [-0.005, 0.462, 0, 0.058, 0.105],
      [0.046, 0.472, 0, 0.066, 0.121],
      [0.094, 0.482, 0, 0.069, 0.132],
      [0.139, 0.486, 0, 0.062, 0.125],
      [0.181, 0.487, 0, 0.05, 0.107],
      [0.213, 0.486, 0, 0.037, 0.075],
      [0.233, 0.478, 0, 0.022, 0.046],
      [0.239, 0.475, 0, 0.001],
    ],
    skin,
    n
  )
  for (const d of sides) {
    const p = (x, y, z) => [x, y, d * z]
    m.oval(p(0.217, 0.505, 0.033), [0.008, 0.004, 0.006], 0x090806, [0, 0, -0.41], 10)
    m.oval(p(0.067, 0.48, 0.123), [0.026, 0.027, 0.006], 0x54452c, [], 15)
    m.oval(p(0.067, 0.48, 0.126), [0.02, 0.021, 0.005], 0x251f15, [], 14)
    m.curl(
      [
        p(0.029, 0.434, 0.095),
        p(0.09, 0.453, 0.12),
        p(0.158, 0.456, 0.106),
        p(0.218, 0.462, 0.063),
        p(0.236, 0.466, 0),
      ],
      [0.002, 0.007, 0.005, 0.003, 0.003],
      0x8e804b,
      17,
      6
    )
    m.oval(p(0.125, 0.523, 0.078), [0.055, 0.049, 0.055], skin, [], 18)
    m.curl(
      [p(0.045, 0.508, 0.097), p(0.106, 0.548, 0.122), p(0.155, 0.555, 0.104), p(0.19, 0.521, 0.066)],
      [0.003, 0.009, 0.007, 0.001],
      0x453e22,
      14,
      6
    )
    const iris = m.shapes.length
    const tilt = [0, 0.81 * d]
    m.oval(p(0.159, eyeY, 0.11), [0.028, 0.026, 0.013], 0x0e0e09, tilt, 17)
    m.oval(
      p(0.164, eyeY, 0.115),
      [0.024, 0.021, 0.012],
      (x, y, z, i) => ochre.clone().lerp(olive, 0.52 * random(i, 36)),
      tilt,
      17
    )
    m.oval(p(0.17, eyeY, 0.121), [0.021, 0.009, 0.007], 0x090906, tilt, 14)
    m.oval(p(0.177, eyeY + 0.007, 0.122), [0.005, 0.005, 0.003], 0xfff5cc, tilt, 9)
    assign(m, iris, 6)
  }
  m.oval([0.154, 0.451, 0], [0.081, 0.013, 0.097], 0x24130e, [0, 0, 0.11], 16)
  assign(m, start, 3)
  const jaw = sweep(
    m,
    [
      [0.028, 0.423, 0, 0.008],
      [0.077, 0.417, 0, 0.035, 0.117],
      [0.129, 0.422, 0, 0.034, 0.116],
      [0.183, 0.435, 0, 0.025, 0.092],
      [0.215, 0.446, 0, 0.016, 0.059],
      [0.233, 0.456, 0, 0.002],
    ],
    (x, y, z, i) => skin(x, y, z, i).lerp(ochre, 0.54 * smooth(x - 2 * y, -0.73, -0.66)),
    n
  )
  bind(jaw, 12)
  const sac = m.oval(
    [0.142, 0.38, 0],
    [0.075, 0.066, 0.094],
    (x, y, z, i) => {
      const stripe = Math.cos(14 * Math.atan2(z, x - 0.119))
      return skin(x, y, z, i).lerp(ochre, 0.31 + 0.12 * stripe + 0.19 * smooth(-y, -0.412, -0.336))
    },
    [],
    26
  )
  bind(sac, 13)
}

function hindLeg(m, d) {
  const start = m.shapes.length
  const p = (x, y, z) => [x, y, z * d]
  m.curl(
    [
      p(-0.145, 0.135, 0.079),
      p(-0.092, 0.153, 0.125),
      p(-0.013, 0.15, 0.16),
      p(0.043, 0.114, 0.176),
      p(0.068, 0.105, 0.175),
    ],
    [0.019, 0.073, 0.071, 0.045, 0.001],
    skin,
    15,
    14
  )
  m.curl(
    [
      p(0.06, 0.113, 0.17),
      p(0.044, 0.11, 0.176),
      p(0.005, 0.089, 0.189),
      p(-0.076, 0.073, 0.204),
      p(-0.158, 0.053, 0.196),
      p(-0.172, 0.048, 0.194),
    ],
    [0.006, 0.038, 0.043, 0.038, 0.025, 0.002],
    skin,
    15,
    12
  )
  m.oval(p(0.035, 0.112, 0.174), [0.043, 0.042, 0.041], skin, [], 12)
  for (const g of m.shapes.slice(start)) bind(g, 0, 1, (_, y) => smooth(y, 0.073, 0.194))
  m.oval(p(-0.158, 0.053, 0.196), [0.026, 0.025, 0.023], skin, [], 12)
  m.curl(
    [p(-0.158, 0.053, 0.196), p(-0.088, 0.041, 0.181), p(-0.006, 0.034, 0.182), p(0.029, 0.031, 0.19)],
    [0.022, 0.019, 0.021, 0.014],
    skin,
    12,
    10
  )
  // Keep the thin webs above the toe pads when the terrain slopes.
  rings(
    m,
    7,
    24,
    (i, a) => {
      const t = i / 6,
        k = Math.cos(a)
      const edge = 0.148 - 0.041 * k * k + 0.011 * Math.cos(4 * Math.PI * k)
      return p(
        mix(-0.015, edge, t),
        0.032 - 0.012 * t - d * Math.sin(a) * (0.014 - 0.011 * t),
        0.184 + (0.016 + 0.056 * t) * k + 0.022 * t
      )
    },
    skin
  )
  for (const k of [-2, -1, 0, 1, 2]) {
    const x = 0.206 - 0.015 * (k - 0.24) ** 2,
      z = 0.208 + 0.038 * k
    m.curl(
      [
        p(0.012, 0.03, 0.185 + 0.007 * k),
        p(0.052, 0.026, 0.19 + 0.021 * k),
        p(x - 0.034, 0.021, z - 0.009 * k),
        p(x, 0.021, z),
      ],
      [0.011, 0.009, 0.007, 0.003],
      skin,
      9,
      6
    )
    m.oval(p(x, 0.021, z), [0.012, 0.009, 0.009], 0x51492c, [], 8)
  }
}

function arm(m, d) {
  const left = d > 0
  const shoulder = [0.019, 0.335, d * 0.107]
  const elbow = left ? [-0.017, 0.394, 0.241] : [0.054, 0.345, -0.269]
  const wrist = left ? [0.081, 0.558, 0.333] : [0.115, 0.539, -0.32]
  const [x, y, z] = wrist
  const [upper, lower, palm, tips] = left ? [5, 8, 10, 15] : [4, 7, 9, 14]
  const n = m.world.cpu ? 9 : 15
  const limb = sweep(
    m,
    [
      [...shoulder, 0.049],
      [0.017, 0.341, d * 0.15, 0.062],
      left ? [-0.004, 0.366, 0.193, 0.052] : [0.031, 0.327, -0.213, 0.054],
      [...elbow, 0.039],
      left ? [-0.02, 0.428, 0.282, 0.042] : [0.077, 0.394, -0.305, 0.044],
      left ? [0.002, 0.469, 0.314, 0.046] : [0.097, 0.459, -0.315, 0.046],
      [x - 0.025, y - 0.029, z - 0.005 * d, 0.034],
      [...wrist, 0.029],
      [x + 0.015, y + 0.043, z, 0.046, 0.022],
      [x + 0.021, y + 0.069, z, 0.036, 0.008],
    ],
    skin,
    n,
    [1, 0, 0]
  )
  chain(limb, n, [upper, lower, palm], [0.196, 0.487, 0.876])
  // The two outer pairs overlap in the left silhouette. Three separate
  // points show on the opposite side, above the nearly vertical forearm.
  const digits = left
    ? [
        [-0.049, 0.154],
        [-0.019, 0.198],
        [0.051, 0.154],
        [0.067, 0.112],
      ]
    : [
        [-0.047, 0.139],
        [-0.006, 0.163],
        [0.034, 0.149],
        [0.071, 0.104],
      ]
  const knuckles = [x + 0.014, y + 0.055, z]
  const begin = m.shapes.length
  for (const [i, [spread, length]] of digits.entries()) {
    const side = (i - 1.5) * 0.021
    const end = [x + 0.045 + side, y + length, z + spread * d]
    m.curl(
      [
        [x + 0.011, y + 0.032, z + 0.49 * side * d],
        [x + 0.017, y + 0.062, z + side * d],
        [x + 0.026, y + 0.74 * length, z + 0.86 * spread * d],
        end,
      ],
      [0.015, 0.016, 0.011, 0.006],
      skin,
      11,
      8
    )
    m.oval(end, [0.009, 0.012, 0.009], 0x3c3726, [], 9)
  }
  for (const g of m.shapes.slice(begin)) bind(g, palm, tips, (_, h) => smooth(h, y + 0.039, y + 0.078))
  return (b, t, phase, rise, dip) => {
    const wave = Math.sin(2.96 * t + phase + 0.93 * d)
    const reach = pulse((t + phase + 1.7 * d) % 5.46, 0.31, 0.91, 1.25, 2.19)
    pivot(b[upper], b[2], shoulder, d * (0.06 * wave + 0.32 * dip - 0.21 * rise), d * 0.17 * reach, 0)
    pivot(b[lower], b[upper], elbow, d * (0.35 * reach - 0.21 * dip), 0, -0.19 * wave - 0.31 * reach)
    pivot(
      b[palm],
      b[lower],
      wrist,
      d * (0.15 * wave - 0.18 * reach),
      d * 0.24 * wave,
      0.18 * reach + 0.23 * rise
    )
    pivot(b[tips], b[palm], knuckles, 0, 0, -0.28 * reach - 0.14 * Math.sin(t * 3.8 + d))
  }
}

export function springInk(m) {
  body(m)
  face(m)
  for (const d of sides) hindLeg(m, d)
  const gestures = sides.map((d) => arm(m, d))
  const period = 13.88,
    at = 2.71,
    pitch = 1.065
  return {
    reach: 0.159,
    eye: eyeY,
    voice: ['croak', 7.3, 0.153, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.203, 0.416, 0],
    update(a, t, eye) {
      const { id, b, phase } = a
      const s = ((t % period) - at) * pitch * (0.975 + 0.05 * random(id, Math.floor(t / period)))
      const frame = s * 20,
        i = Math.floor(frame),
        env = cuts.croak[2]
      const note = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const rise = pulse(s, -0.44, 0.084, 0.43, 1.12)
      const dip = pulse((t + phase) % 6.53, 1.9, 2.54, 2.92, 3.79) * (1 - rise)
      const breath = Math.sin(3.91 * t + phase)
      const turn = 0.33 * drift(t, id, 79, 1.914, 0.17) + (eye ? alert(a, t, eye) : 0)
      const tilt = drift(t, id, 81, 1.371, 0.21)
      pivot(
        b[1],
        b[0],
        [-0.071, 0.145, 0],
        0.033 * tilt,
        0.066 * turn,
        0.101 * rise - 0.179 * dip,
        0,
        0.007 * breath + 0.025 * rise - 0.032 * dip
      )
      pivot(b[2], b[1], [0.002, 0.312, 0], 0.042 * breath, 0.14 * turn, 0.081 * rise - 0.052 * dip)
      pivot(
        b[3],
        b[2],
        [0.021, 0.424, 0],
        0.084 * tilt,
        0.59 * turn,
        0.171 * rise + 0.042 * note + 0.104 * tilt
      )
      const shut = 0.936 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eyeY * shut, 0)
        .premultiply(b[3])
      pivot(b[12], b[3], hinge, 0, 0, -0.062 * note - 0.009 * breath)
      // Inflate from the floor of the mouth, keeping the upper rim fixed.
      const swell = 0.047 * breath + 0.23 * rise + 0.54 * note
      b[13]
        .makeScale(1 + 0.72 * swell, 1 + swell, 1 + 0.48 * swell)
        .setPosition(-0.076 * swell, -0.438 * swell, 0)
        .premultiply(b[12])
      for (const gesture of gestures) gesture(b, t, phase, rise, dip)
    },
  }
}
