import { cueSpeed } from '../events.js'
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { calls } from '../calls.js'
import { color, mix } from '../../paint.js'
import { clearHead } from '../footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const ink = 0x1a1713
const ivory = 0xffefbd
const red = 0xd94520
const sides = [-1, 1]

// The barred plume springs from the middle of the mantle, above a second,
// short set of brown feathers pointing almost to the ground.
function plume(m) {
  const curve = new CatmullRomCurve3(
    [
      [0.03, 0.65, 0],
      [0.008, 0.86, 0],
      [-0.074, 1.217, 0.022],
      [-0.186, 1.453, 0.054],
      [-0.37, 1.637, 0.065],
      [-0.654, 1.697, 0.05],
      [-0.838, 1.649, 0.02],
      [-0.894, 1.527, 0],
      [-0.851, 1.434, -0.016],
      [-0.807, 1.415, -0.02],
      [-0.782, 1.429, -0.02],
    ].map((p) => new Vector3(...p))
  )
  const rows = m.world.cpu ? 82 : 121
  const count = m.world.cpu ? 8 : 12
  const axis = curve.getSpacedPoints(rows - 1)
  const normals = axis.map((_, i) => {
    const { x, y } = curve.getTangentAt(i / (rows - 1))
    return [-y, x]
  })
  const vane = rings(
    m,
    rows,
    count,
    (j, a) => {
      const t = j / (rows - 1)
      const edge = Math.cos(a)
      const width = 0.067 * pulse(t, 0.045, 0.23, 0.29, 0.77) + 0.019 * pulse(t, 0.07, 0.28, 0.67, 1)
      const span = width * edge * (1 + 0.14 * edge)
      const depth = 0.0005 + 0.004 * (1 - MathUtils.smoothstep(t, 0.83, 1)) + 0.105 * width
      const p = axis[j],
        [x, y] = normals[j]
      return [p.x + span * x, p.y + span * y, p.z + Math.sin(a) * depth + 0.035 * edge * width]
    },
    (_, __, ___, i) => {
      const t = Math.floor(i / count) / (rows - 1)
      const u = Math.cos(((i % count) * Math.PI * 2) / count)
      const bars = 14.8 * t + 0.11 * Math.sin(t * 23) - 0.24 * u + 0.1 * u * u
      const stripe = Math.abs(Math.sin(Math.PI * bars))
      const dark = 1 - MathUtils.smoothstep(stripe, 0.1, 0.48)
      const ochre = color(0xb18449).lerp(color(0x4c361e), Math.abs(u) * 0.37 + 0.56 * t)
      ochre.lerp(color(ink), dark * (0.93 - 0.4 * MathUtils.smoothstep(t, 0.66, 0.92)))
      return ochre
        .lerp(color(ivory), 1 - MathUtils.smoothstep(t, 0.052, 0.105))
        .multiplyScalar(0.92 + 0.16 * random(i, 82))
    }
  )
  chain(vane, count, [13, 14, 15], [0.13, 0.49, 0.81])
  const spine = sweep(
    m,
    axis.map((p, i) => {
      const taper = 1 - i / (rows - 1)
      return [p.x, p.y, p.z, 0.0004 + 0.0049 * taper, 0.0004 + 0.0058 * taper]
    }),
    (_, __, ___, i) =>
      color(ivory).lerp(
        color(0x654b26),
        MathUtils.smoothstep(Math.floor(i / 6) / (rows - 1), 0.05, 0.13)
      ),
    6
  )
  chain(spine, 6, [13, 14, 15], [0.13, 0.49, 0.81])
}

function body(m) {
  const start = m.shapes.length
  const rows = [
    [-0.427, 0.346, 0.007, 0.007],
    [-0.36, 0.385, 0.148, 0.157],
    [-0.23, 0.43, 0.236, 0.215],
    [-0.069, 0.448, 0.266, 0.244],
    [0.083, 0.453, 0.276, 0.248],
    [0.224, 0.413, 0.244, 0.223],
    [0.317, 0.375, 0.221, 0.201],
    [0.374, 0.352, 0.202, 0.183],
    [0.427, 0.349, 0.188, 0.167],
    [0.477, 0.348, 0.161, 0.141],
    [0.517, 0.351, 0.119, 0.105],
    [0.544, 0.359, 0.068, 0.059],
    [0.554, 0.365, 0.003, 0.003],
  ]
  rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 24,
    (i, a) => {
      const [x, y, h, r] = rows[i]
      return [x, y + h * Math.cos(a), r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const pale = color(ivory).lerp(color(0xacd1be), MathUtils.smoothstep(x, 0.065, 0.46))
      const flecks = MathUtils.smoothstep(random(i, 42), 0.76, 1)
      const breast = MathUtils.smoothstep(x, 0.18, 0.4) * (1 - MathUtils.smoothstep(y, 0.33, 0.47))
      return pale
        .lerp(
          color(0x33555a),
          MathUtils.smoothstep(x, 0.24, 0.48) * MathUtils.smoothstep(y, 0.265, 0.385)
        )
        .lerp(
          color(0x9e632b),
          MathUtils.smoothstep(y, 0.35, 0.6) * (1 - MathUtils.smoothstep(x, 0.19, 0.37))
        )
        .lerp(color(0xfff1cc), 0.75 * flecks * breast)
        .multiplyScalar(0.83 + 0.27 * random(i, 37))
    }
  )
  for (let k = -3; k <= 3; k++) {
    const z = k * 0.056
    sweep(
      m,
      [
        [-0.144, 0.432, z, 0.048, 0.041],
        [-0.313, 0.372, z, 0.114, 0.052],
        [-0.46, 0.264, z * 0.94, 0.103, 0.047],
        [-0.58, 0.15, z * 0.71, 0.054, 0.031],
        [-0.638 + 0.009 * k * k, 0.082 + 0.008 * k * k, z * 0.51, 0.003],
      ],
      (_, y, __, i) => color(i % 4 ? 0x573018 : 0x975b29).multiplyScalar(0.64 + y),
      8
    )
  }
  assign(m, start, 1)
}

function wing(m, d) {
  const start = m.shapes.length
  const back = color(0xbf7a31),
    tip = color(0x311b10)
  const wing = rings(
    m,
    19,
    m.world.cpu ? 16 : 28,
    (i, a) => {
      const u = i / 18
      const dome = Math.sqrt(Math.max(0.0001, 1 - (2 * u - 1) ** 2))
      const x = 0.422 * (2 * u - 1)
      return [
        x,
        0.397 + 0.248 * u - 0.085 * u * u + 0.225 * dome * Math.cos(a),
        0.106 * dome * Math.sin(a),
      ]
    },
    (_, y, __, i) =>
      tip
        .clone()
        .lerp(back, MathUtils.smoothstep(y, 0.27, 0.721))
        .multiplyScalar(0.86 + 0.27 * random(i, 2))
  )
  const surface = surfaceSampler(wing, 0.23, 0.75)
  const onWing = (x, y) => [x, y, d * (surface(x, y, 0) + 0.2)]
  // Pale crescents wrap around the black eyespots in a single curved row.
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4,
      x = u * 0.312,
      y = 0.631 + 0.027 * u - 0.09 * u * u
    const s = 0.94 - 0.23 * u * u
    m.oval(onWing(x, y), [0.013 * s, 0.021 * s, 0.012], ink, [0, 0, -0.11], 8)
    const curve = []
    for (let j = 0; j < 6; j++) {
      const a = -1.24 + j * 0.58
      curve.push(onWing(x - 0.046 * s * Math.cos(a), y + 0.068 * s * Math.sin(a)))
    }
    m.curl(curve, [0.001, 0.006, 0.009, 0.005, 0.001], 0xffdc8a, 8, 5)
  }
  // Alternating tiers of smaller coverts, with a gilded edge to each vane.
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) / 3,
        x = 0.265 * u + 0.04 * row,
        y = 0.422 + 0.083 * row + 0.048 * u - 0.048 * u * u
      const p = onWing(x, y)
      m.oval(
        p,
        [0.054, 0.073, 0.016],
        (_, y, __, k) => color(k % 5 ? 0x8e521f : 0xecbb59).multiplyScalar(0.41 + y),
        [0, 0, -0.34],
        9
      )
    }
  wing.translate(0, 0, 0.196 * d)
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => MathUtils.smoothstep(-x, 0.04, 0.39))
}

function feet(m, d) {
  const x = -0.043 - 0.056 * d,
    z = 0.132 * d
  const leg = sweep(
    m,
    [
      [x + 0.035, 0.325, z, 0.064],
      [x - 0.023, 0.211, z, 0.047],
      [x - 0.029, 0.172, z, 0.029],
      [x, 0.048, z, 0.016],
      [x + 0.006, 0.035, z, 0.019],
    ],
    (_, y, __, i) => color(i % 4 === 0 ? 0x595240 : 0x221e18),
    8
  )
  bind(leg, 0, 1, (_, y) => MathUtils.smoothstep(y, 0.13, 0.307))
  for (const k of [-1, 0, 1, 2]) {
    const tip = k === 2 ? -0.086 : 0.169 - 0.044 * k * k
    const side = k === 2 ? 0 : k * 0.086
    m.curl(
      [
        [x, 0.038, z],
        [x + tip * 0.52, 0.028, z + side * 0.58],
        [x + tip * 0.84, 0.023, z + side],
        [x + tip, 0.013, z + side],
      ],
      [0.016, 0.013, 0.008, 0.001],
      0x211f1c,
      7,
      6
    )
  }
}

function head(m) {
  const n = m.world.cpu ? 14 : 22
  const neck = sweep(
    m,
    [
      [0.27, 0.355, 0, 0.162, 0.159],
      [0.375, 0.357, 0, 0.165, 0.181],
      [0.443, 0.414, 0, 0.125, 0.153],
      [0.464, 0.488, 0, 0.112, 0.119],
      [0.511, 0.551, 0, 0.096, 0.103],
      [0.558, 0.572, 0, 0.079, 0.095],
    ],
    (x, y, z, i) => {
      const green = color(0x274a4b).lerp(color(0x78652b), MathUtils.smoothstep(0.53 - x, 0, 0.22))
      return green
        .lerp(color(0xe1edcb), 1 - MathUtils.smoothstep(y, 0.259, 0.398))
        .multiplyScalar(0.8 + 0.32 * random(i, 14))
    },
    n
  )
  chain(neck, n, [1, 2, 3], [0.18, 0.56, 0.92])
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.402, 0.544, 0, 0.021],
      [0.438, 0.563, 0, 0.084, 0.095],
      [0.518, 0.576, 0, 0.103, 0.115],
      [0.571, 0.572, 0, 0.096, 0.118],
      [0.63, 0.56, 0, 0.071, 0.088],
      [0.68, 0.541, 0, 0.028, 0.047],
    ],
    (_, y) => color(y > 0.642 ? 0x26231a : 0x4c4728),
    n
  )
  sweep(
    m,
    [
      [0.609, 0.57, 0, 0.043, 0.079],
      [0.666, 0.55, 0, 0.036, 0.061],
      [0.726, 0.528, 0, 0.021, 0.035],
      [0.765, 0.495, 0, 0.003],
    ],
    ink,
    10
  )
  for (const d of sides) {
    m.curl(
      [
        [0.474, 0.568, 0.105 * d],
        [0.531, 0.546, 0.115 * d],
        [0.596, 0.537, 0.109 * d],
        [0.643, 0.545, 0.085 * d],
      ],
      [0.001, 0.015, 0.011, 0.002],
      ivory,
      10,
      6
    )
    m.oval([0.663, 0.564, 0.058 * d], [0.016, 0.005, 0.006], 0x877657, [0, d * 0.36, -0.21], 8)
    const eye = m.shapes.length
    m.oval([0.567, 0.591, 0.114 * d], [0.031, 0.027, 0.014], 0x98652b, [], 11)
    m.oval([0.568, 0.591, 0.122 * d], [0.026, 0.023, 0.013], ink, [], 11)
    m.oval([0.576, 0.6, 0.134 * d], [0.006, 0.006, 0.003], ivory, [], 7)
    assign(m, eye, 6)
  }
  assign(m, start, 3)
  bind(
    sweep(
      m,
      [
        [0.581, 0.512, 0, 0.03, 0.067],
        [0.653, 0.5, 0, 0.021, 0.055],
        [0.717, 0.494, 0, 0.013, 0.032],
        [0.755, 0.491, 0, 0.002],
      ],
      (_, y) => color(y > 0.516 ? 0xad5c38 : ink),
      10
    ),
    12
  )
  bind(
    sweep(
      m,
      [
        [0.506, 0.667, 0, 0.004],
        [0.556, 0.674, 0, 0.021, 0.027],
        [0.603, 0.661, 0, 0.028, 0.029],
        [0.688, 0.571, 0, 0.002],
      ],
      red,
      10
    ),
    16
  )
  bind(
    sweep(
      m,
      [
        [0.557, 0.523, 0, 0.032, 0.054],
        [0.59, 0.483, 0, 0.024, 0.049],
        [0.632, 0.479, 0, 0.016, 0.033],
        [0.663, 0.48, 0, 0.002],
      ],
      red,
      10
    ),
    17
  )
}

export function ringTail(m) {
  body(m)
  for (const d of sides) {
    wing(m, d)
    feet(m, d)
  }
  head(m)
  plume(m)
  const period = 13.79,
    at = 6.08,
    pitch = 1.43
  return {
    reach: 0.567,
    eye: 0.591,
    voice: ['warble', 9.6, 0.147, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.651, 0.521, 0],
    update(a, t, eye) {
      const { b, id, phase } = a
      const s = ((t % period) - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = s * 20,
        k = Math.floor(frame),
        env = calls.warble.samples
      const trill = mix(env[k] ?? 0, env[k + 1] ?? 0, frame - k)
      const sing = pulse(s, -0.44, 0.08, 2.68, 3.44)
      const dip = -b[1].elements[1] / Math.sin(0.286)
      const look = drift(t, id, 58, 0.99, 0.15) + (eye ? alert(a, t, eye) : 0)
      const nod = drift(t, id, 59, 1.32, 0.18)
      pivot(
        b[2],
        b[1],
        [0.38, 0.352, 0],
        0,
        0.24 * look,
        0.12 * nod + 0.28 * sing - 0.47 * dip * (1 - sing),
        0,
        0.048 * sing
      )
      pivot(
        b[3],
        b[2],
        [0.491, 0.539, 0],
        0.17 * nod,
        0.55 * look,
        0.14 * nod + 0.13 * trill + 0.16 * sing - 0.28 * dip * (1 - sing)
      )
      const shut = 0.947 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 0.591 * shut, 0)
        .premultiply(b[3])
      clearHead(a)
      pivot(b[12], b[3], [0.603, 0.519, 0], 0, 0, -0.31 * trill)
      pivot(b[16], b[3], [0.631, 0.631, 0], 0, 0.09 * look, -0.146 * sing)
      pivot(b[17], b[12], [0.586, 0.51, 0], 0.086 * nod, 0, 0.112 * trill)
      // Carry the tip through a turn a fraction later than the base.
      const sway = t * 3.73 + phase
      const flick = pulse((t + phase) % 4.79, 0.61, 0.75, 0.86, 1.38)
      pivot(
        b[13],
        b[1],
        [0.03, 0.684, 0],
        0.061 * Math.sin(sway),
        0,
        0.13 * dip + 0.135 * flick - 0.091 * sing
      )
      pivot(
        b[14],
        b[13],
        [-0.143, 1.381, 0],
        0.058 * Math.sin(sway - 0.6),
        -0.096 * look,
        0.104 * Math.cos(sway - 0.6)
      )
      pivot(
        b[15],
        b[14],
        [-0.65, 1.697, 0.05],
        0,
        0.117 * Math.sin(sway - 1.15),
        0.15 * Math.cos(sway - 1.15)
      )
    },
  }
}
