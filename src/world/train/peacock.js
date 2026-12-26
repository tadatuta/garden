import { BufferAttribute, MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { Forms } from '../../forms.js'
import { TAU, color, mix } from '../../paint.js'
import { accents, resonator } from '../chorus.js'
import { assign, bind, blink, chain, drift, palette, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const smooth = MathUtils.smoothstep
const sides = [-1, 1]
const ink = 0x10182c,
  lapis = 0x163e88,
  teal = 0x167579,
  pearl = 0xffefce
const period = 21,
  cue = 12.3,
  pitch = 1.23
const eye = 1.445
const hinge = [0.532, 1.384, 0]
const rump = [-0.354, 0.686, 0]

// The S of the neck grows out of a low keel. The two bends turn independently.
function mantle(m, lite) {
  const rows = [
    [0.311, -0.011, -0.01, 0.001],
    [0.346, -0.227, 0.197, 0.123],
    [0.435, -0.381, 0.348, 0.205],
    [0.551, -0.522, 0.435, 0.251],
    [0.654, -0.624, 0.493, 0.267],
    [0.739, -0.564, 0.516, 0.246],
    [0.815, -0.403, 0.516, 0.219],
    [0.875, -0.187, 0.504, 0.187],
    [0.921, 0.06, 0.49, 0.162],
    [0.965, 0.158, 0.464, 0.144],
    [1.038, 0.196, 0.436, 0.12],
    [1.113, 0.195, 0.408, 0.105],
    [1.186, 0.194, 0.401, 0.098],
    [1.251, 0.204, 0.423, 0.095],
    [1.305, 0.228, 0.494, 0.107],
    [1.35, 0.257, 0.526, 0.117],
    [1.388, 0.286, 0.531, 0.107],
    [1.414, 0.356, 0.481, 0.065],
  ]
  const n = lite ? 20 : 36
  const body = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [y, l, r, w] = rows[j]
      const tuft = Math.cos(9 * a + j * 0.39) * 0.004
      return [mix(l, r, 0.5 + 0.5 * Math.sin(a)), y + tuft, (w + tuft) * Math.cos(a)]
    },
    (x, y, z, i) =>
      color(ink)
        .lerp(color(lapis), smooth(y, 0.31, 0.81))
        .lerp(color(0x2289a5), 0.72 * smooth(y, 0.61, 1.35) * (0.54 + 4 * Math.abs(z)))
        .lerp(color(teal), smooth(y - x, 0.84, 1.21))
        .lerp(color(lapis), smooth(y, 1.196, 1.395))
        .multiplyScalar(0.82 + 0.28 * random(i, 37))
  )
  chain(body, n, [1, 2, 3], [0.44, 0.69, 0.94])
}

function head(m, lite) {
  const begin = m.shapes.length
  sweep(
    m,
    [
      [0.263, 1.411, 0, 0.019],
      [0.294, 1.425, 0, 0.083, 0.076],
      [0.356, 1.437, 0, 0.123, 0.112],
      [0.434, 1.433, 0, 0.14, 0.13],
      [0.513, 1.427, 0, 0.128, 0.123],
      [0.571, 1.419, 0, 0.094, 0.091],
      [0.612, 1.41, 0, 0.064, 0.058],
      [0.638, 1.4, 0, 0.006],
    ],
    (x, y, z, i) =>
      color(lapis)
        .lerp(color(0x25a4ae), smooth(y, 1.371, 1.567))
        .multiplyScalar(0.89 + 0.17 * random(i)),
    lite ? 16 : 28
  )
  for (const d of sides) {
    // The two ivory strokes leave a blue-black stripe through the eye.
    for (const s of sides) {
      sweep(
        m,
        [
          [0.586, 1.432, d * 0.07, 0.004],
          [0.549, 1.438 + s * 0.029, d * 0.094, 0.021, 0.011],
          [0.489, eye + s * 0.047, d * 0.121, 0.024, 0.012],
          [0.417, eye + s * 0.054, d * 0.121, 0.022, 0.011],
          [0.351, eye + s * 0.062, d * 0.091, 0.014, 0.009],
          [0.301, eye + s * 0.066, d * 0.055, 0.002],
        ],
        pearl,
        8
      )
    }
    sweep(
      m,
      [
        [0.564, 1.438, d * 0.091, 0.008],
        [0.509, eye, d * 0.12, 0.03, 0.013],
        [0.418, eye, d * 0.126, 0.029, 0.011],
        [0.339, 1.442, d * 0.103, 0.012, 0.008],
        [0.296, 1.445, d * 0.071, 0.001],
      ],
      ink,
      8
    )
    const start = m.shapes.length
    const rot = [-0.1 * d, 0.316 * d, 0]
    m.oval([0.511, eye, d * 0.122], [0.043, 0.044, 0.017], ink, rot, 16)
    m.oval([0.514, eye, d * 0.132], [0.033, 0.033, 0.013], 0xcf8838, rot, 16)
    m.oval([0.518, eye, d * 0.139], [0.025, 0.027, 0.012], 0x100f16, rot, 14)
    m.oval([0.527, eye + 0.011, d * 0.149], [0.008, 0.008, 0.004], pearl, rot, 9)
    assign(m, start, 4)
  }
  // The short horn bill has a hooked upper tip and a separate lower edge.
  const bill = [
    [0.54, 1.384, 0.071, 0.079],
    [0.594, 1.387, 0.074, 0.07],
    [0.654, 1.386, 0.055, 0.05],
    [0.719, 1.38, 0.034, 0.031],
    [0.772, 1.369, 0.021, 0.013],
    [0.789, 1.35, 0.001, 0.001],
  ]
  for (const d of sides) {
    const upper = d > 0
    const part = rings(
      m,
      bill.length,
      12,
      (j, a) => {
        const [x, y, h, w] = bill[j],
          v = Math.cos(a)
        return [
          x - (upper ? 0 : 0.014 * (j / 5) ** 2),
          y + (j === 5 && !upper ? 0.012 : 0) + h * v * (d * v < 0 ? 0.018 : upper ? 1 : 0.57),
          w * Math.sin(a),
        ]
      },
      (x, y, z, i) => {
        if (d * Math.cos((i * Math.PI) / 6) < 0.01) return color(0x692d2c)
        return color(x > 0.729 ? 0x493635 : upper ? 0xe8ae5e : 0xb97638)
      }
    )
    bind(part, upper ? 3 : 5)
    m.oval([0.618, 1.418, d * 0.053], [0.018, 0.007, 0.005], ink, [-0.35 * d, 0.27 * d, -0.14], 10)
  }
  // Fine bare shafts flare into spoon-shaped tips above the nape.
  for (let k = -3; k <= 3; k++) {
    const u = k / 3
    const end = 1.855 - 0.092 * u * u
    const plume = sweep(
      m,
      [
        [0.401, 1.542, u * 0.033, 0.009],
        [0.361, 1.639, u * 0.084, 0.007],
        [0.317 + 0.074 * u, end - 0.078, u * 0.142, 0.006],
        [0.304 + 0.083 * u, end - 0.065, u * 0.15, 0.018, 0.023],
        [0.293 + 0.09 * u, end - 0.029, u * 0.163, 0.031, 0.035],
        [0.28 + 0.1 * u, end - 0.009, u * 0.169, 0.023, 0.026],
        [0.266 + 0.105 * u, end, u * 0.172, 0.001],
      ],
      (x, y, z, i) => color(i < 24 ? ink : i < 32 ? 0xc18a47 : i < 40 ? teal : i < 48 ? lapis : 0x7cd1bd),
      8
    )
    bind(plume, 3, 6, (_, y) => smooth(y, 1.547, 1.649))
  }
  assign(m, begin, 3)
}

function leg(m, d) {
  const x = -0.013,
    z = 0.058 * d
  const shank = sweep(
    m,
    [
      [0.055, 0.453, 0.109 * d, 0.082],
      [0.062, 0.348, 0.106 * d, 0.066],
      [0.038, 0.292, 0.091 * d, 0.043],
      [-0.042, 0.224, 0.082 * d, 0.022],
      [-0.071, 0.2, 0.078 * d, 0.027],
      [-0.063, 0.159, 0.072 * d, 0.016],
      [-0.028, 0.062, z, 0.015],
      [x, 0.019, z, 0.021],
    ],
    (x, y, z, i) => color(y > 0.268 ? ink : i % 4 ? 0x875833 : 0xd29a52),
    8
  )
  bind(shank, 0, 1, (_, y) => smooth(y, 0.195, 0.366))
  m.oval([x, 0.0161, z], [0.025, 0.016, 0.022], 0xaa6834, [], 12)
  // Three spreading toes and one reversed. Each pad touches the same plane.
  for (const [dx, dz] of [
    [-0.084, 0.006],
    [0.086, -0.039],
    [0.126, 0.004],
    [0.086, 0.045],
  ]) {
    const length = Math.hypot(dx, dz)
    const pads = [
      [0, 0.016],
      [0.32, 0.012],
      [0.56, 0.009],
      [0.71, 0.011],
      [0.85, 0.008],
      [1, 0.0003],
    ]
    rings(
      m,
      pads.length,
      8,
      (j, a) => {
        const [t, r] = pads[j]
        const side = (r * Math.sin(a)) / length
        return [x + t * dx - d * dz * side, r * (1 + Math.cos(a)), z + d * t * dz + dx * side]
      },
      (x, y, z, i) => color(i < 32 ? (i % 4 ? 0xae7137 : 0xe9b765) : 0x41282a)
    )
  }
}

function wing(m, d) {
  const start = m.shapes.length
  m.oval([-0.108, 0.668, d * 0.167], [0.398, 0.203, 0.099], 0x193967, [0, 0, 0.109], 20)
  // The long primaries sit below two offset rows of scalloped coverts.
  const stations = [0, 0.12, 0.28, 0.48, 0.67, 0.81, 0.91, 0.968, 1]
  const breadth = [0.09, 0.72, 0.96, 1, 0.99, 0.97, 0.91, 0.66, 0.02]
  for (let layer = 0; layer < 3; layer++) {
    const flight = layer === 0
    for (let k = 0; k < 8; k++) {
      const u = k / 7
      const end = -0.741 + 0.211 * layer + 0.204 * u * u + 0.033 * random(k, layer)
      const tint = flight ? 0x244775 : layer === 1 ? 0x237a86 : 0x21777c
      rings(
        m,
        stations.length,
        8,
        (j, a) => {
          const t = stations[j],
            width = breadth[j]
          const shoulder = 1 - smooth(t, 0, 0.32)
          const x = mix(0.251 - 0.193 * (2 * u - 1) ** 2, end, t)
          const angle =
            (1.29 - 2.43 * u - 0.164 * t + 0.121 * (layer % 2)) * (1 - 0.31 * shoulder) +
            d * 0.231 * width * Math.sin(a)
          const arc = Math.sqrt(Math.max(0.002, 1 - ((x + 0.117) / 0.638) ** 2))
          const edge = smooth(x, -0.604, -0.194)
          const depth = 0.021 * layer + 0.019 * width * Math.cos(a) - 0.099 * shoulder
          const y = (0.214 * arc + depth) * Math.sin(angle)
          const z = 0.092 + 0.091 * edge + (0.121 * arc + depth) * Math.cos(angle)
          return [x, 0.667 + 0.073 * x + y, d * z]
        },
        (x, y, z, i) => {
          const j = Math.floor(i / 8)
          const rim = j === 7 && (i % 8 === 0 || i % 8 === 1 || i % 8 === 7)
          if (rim) return color(flight ? 0xa77843 : layer === 2 ? 0xbab67a : 0x87cfbf)
          if (j >= 6) return color(ink)
          return color(tint).multiplyScalar((i % 4 ? 0.73 : 1.06) + 0.18 * random(k, j))
        }
      )
    }
  }
  assign(m, start, d < 0 ? 7 : 8)
}

// The dark centre tapers to a heart where it meets the pale quill.
const ocellus = [
  [1, 0.019, 0x123842],
  [0.938, 0.022, 0x468473],
  [0.809, 0.024, 0xc89854],
  [0.691, 0.026, 0x995635],
  [0.607, 0.028, 0x45b7aa],
  [0.488, 0.03, 0x1571a6],
  [0.407, 0.032, 0x142d74],
  [0.339, 0.033, ink],
  [0.001, 0.035, ink],
]
const ranks = [12, 8, 6]
const rise = (s) => 0.217 * s + 0.103 * s * s + 0.046 * Math.sin(3.51 * s)
function train(m, lite) {
  // Dark supporting tail feathers curve up below the long eye-bearing coverts.
  for (let k = -3; k <= 3; k++) {
    const u = k / 3
    const blade = sweep(
      m,
      [0, 0.21, 0.41, 0.6, 0.74, 0.86, 0.94, 0.978, 1].map((t) => {
        const s = t * (2.018 - 0.289 * u * u)
        const r = Math.sin(Math.PI * t) ** 0.43
        return [
          rump[0] - s,
          rump[1] + rise(s) - 0.089 * t + 0.098 * t * u * u,
          0.194 * t * u,
          0.112 * r,
          0.084 * r,
        ]
      }),
      (x, y, z, i) => color(i % 10 === 2 ? 0x39627e : ink).lerp(color(0x215168), 0.44 * random(i, k)),
      10
    )
    bind(blade, 9, 16 - k, (x) => smooth(rump[0] - x, 0.312, 0.95))
  }
  // Stagger the eyes all around the train, including its underside. Each
  // eye and vane share one curved surface and the same bend at the tip.
  for (const [rank, count] of ranks.entries()) {
    for (let k = 0; k < count; k++) {
      const angle = (TAU * (k + 0.5 * (rank % 2))) / count
      const length =
        2.016 - 0.444 * rank + 0.118 * Math.cos(angle) + 0.097 * Math.cos(3 * angle + 0.3 * rank)
      const width = 0.154 - 0.012 * rank
      const mark = length - 0.214
      const tip = rank === 0 ? 10 + k : rank === 1 ? 22 + k : 10 + 2 * k
      function point(s, v, h) {
        const radius = 0.062 + 0.163 * s + rank * 0.065 * smooth(s, 0, 0.62)
        const a = angle + v / radius + 0.11 * Math.sin(2.43 * s)
        return [
          rump[0] - s,
          rump[1] + rise(s) + (radius + h) * Math.cos(a),
          0.93 * (radius + h) * Math.sin(a),
        ]
      }
      const begin = m.shapes.length
      const rows = [
        [0, 0.16],
        [0.11, 0.54],
        [0.22, 0.72],
        [0.36, 0.79],
        [0.48, 0.81],
        [0.59, 0.84],
        [0.7, 0.89],
        [0.79, 0.99],
        [0.86, 1],
        [0.913, 0.97],
        [0.958, 0.78],
        [0.987, 0.44],
        [1, 0.004],
      ]
      const n = lite ? 8 : 12
      rings(
        m,
        rows.length,
        n,
        (j, a) => {
          const [t, r] = rows[j],
            v = -Math.sin(a)
          return point(t * length + 0.063 * Math.abs(v) * r, v * r * width, 0.017 * Math.cos(a) * r)
        },
        (x, y, z, i) => {
          const j = Math.floor(i / n),
            a = i % n
          if (a === 0 && j < 9) return color(j < 4 ? 0x649c94 : 0xb19458)
          const dark = a === n / 4 || a === (3 * n) / 4
          return color(dark ? ink : lapis)
            .lerp(color(teal), dark ? 0.19 : 0.42 + 0.25 * Math.sin(j * 1.4 + angle))
            .multiplyScalar(0.86 + 0.26 * random(i, k))
        }
      )
      const facets = lite ? 12 : 20
      rings(
        m,
        ocellus.length,
        facets,
        (j, a) => {
          const [r, h] = ocellus[j],
            u = Math.cos(a)
          const notch = j === 6 || j === 7 ? 0.033 * Math.min(0, u) ** 10 : 0
          const size = 0.85 + 0.125 * random(k, rank)
          return point(
            mark + size * (0.158 * u * r + notch),
            size * 0.74 * width * r * Math.sin(a) * (1 + 0.265 * u),
            h
          )
        },
        (x, y, z, i) => {
          const j = Math.floor(i / facets)
          if (j === 6 && i % facets === facets / 4) return color(pearl)
          return color(ocellus[j][2])
        }
      )
      for (const g of m.shapes.slice(begin)) {
        bind(g, 9, tip, (x) => smooth(rump[0] - x, 0.312, 0.95))
      }
    }
  }
}

function pose(b, t, vibration) {
  const u = t % period
  const frame = (u - cue) * 20 * pitch,
    i = Math.floor(frame),
    env = cuts.crow[2]
  const note = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const call = vibration > 0 ? vibration : note
  const display = pulse(u, 11.36, 12.31, 13.9, 14.82)
  const bow = pulse(u, 14.52, 15.46, 16.01, 16.96)
  const turn = drift(t, 207, 2, 1.92, 0.22) * (1 - display)
  const tilt = drift(t, 207, 6, 1.22, 0.16)
  const breath = Math.sin(t * 3.42)
  pivot(
    b[1],
    b[0],
    [0, 0.398, 0],
    0,
    0.085 * turn,
    0.057 * display - 0.086 * bow,
    0,
    0.011 * breath + 0.017 * display
  )
  pivot(
    b[2],
    b[1],
    [0.279, 0.897, 0],
    0,
    0.226 * turn,
    0.08 * display - 0.338 * bow + 0.046 * tilt,
    0,
    0.03 * call
  )
  pivot(
    b[3],
    b[2],
    [0.361, 1.36, 0],
    0.153 * tilt,
    0.742 * turn,
    0.146 * tilt + 0.21 * display + 0.127 * call - 0.61 * bow
  )
  const closed = 0.958 * blink(t, 207)
  b[4]
    .makeScale(1, 1 - closed, 1)
    .setPosition(0, eye * closed, 0)
    .premultiply(b[3])
  pivot(b[5], b[3], hinge, 0, 0, -0.434 * call)
  pivot(b[6], b[3], [0.388, 1.544, 0], 0.121 * turn, 0, 0.115 * tilt + 0.256 * call - 0.127 * bow)
  const flutter = pulse(u, 11.23, 11.66, 12.15, 12.73) + 0.51 * pulse(u, 14.38, 14.62, 14.89, 15.24)
  for (const d of sides) {
    const lift = 0.018 + 0.013 * breath + flutter * (0.51 + 0.32 * Math.sin(14.6 * t + d * 0.12))
    pivot(
      b[d < 0 ? 7 : 8],
      b[1],
      [0.182, 0.733, 0.175 * d],
      -0.362 * d * lift,
      0.722 * d * lift,
      -0.285 * lift
    )
  }
  const wind = 0.058 * Math.sin(2.34 * t)
  pivot(b[9], b[1], rump, 0.071 * turn, wind - 0.129 * turn, -0.194 * display + 0.04 * breath)
  // A ripple passes from the lifted centre feathers to the lower fringe.
  for (let k = 0; k < 20; k++) {
    const a = k < 12 ? (TAU * k) / 12 : (TAU * (k - 11.5)) / 8
    const wave = 0.042 * Math.sin(2.34 * t - 1.41 + 0.39 * Math.cos(a))
    const spread = 0.093 * display + 0.023 * flutter * Math.sin(17 * t + Math.cos(a))
    pivot(
      b[10 + k],
      b[9],
      [-0.968, 0.889, 0],
      0,
      wave + spread * Math.sin(a),
      0.04 * Math.cos(3.42 * t - 0.78) - spread * Math.cos(a)
    )
  }
}

export function peacock(w) {
  const m = new Forms()
  mantle(m, w.cpu)
  head(m, w.cpu)
  train(m, w.cpu)
  for (const d of sides) {
    wing(m, d)
    leg(m, d)
  }
  assign(m, 0, 0)
  const bird = m.mesh(w.coat)
  bird.name = 'Ультрамариновый павлин'
  const g = bird.geometry
  g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  const b = palette()
  bird.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const throat = resonator(w, 'peacock', bird, hinge)
  const sing = accents(w, 'peacock', throat, period, [cue])
  w.animate.push((t) => {
    pose(b, t, throat.vibration)
    throat.position.fromArray(hinge).applyMatrix4(b[3])
    // 33.3 - 12.3 rounds just below 21. Keep exact cue frames in their cycle.
    sing(t + Number.EPSILON * t)
  })
  return bird
}
