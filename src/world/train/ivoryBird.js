import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { Model, ivory } from '../art.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const sides = [-1, 1]
const pearl = color(0xfff3d6),
  shadow = color(0xa49f89),
  honey = color(0xe2aa42)
const soot = 0x292626
const eye = 1.077,
  reach = 0.54
const period = 18.4,
  cue = 7.2,
  pitch = 1.78

function breast(m) {
  const n = m.world.cpu ? 16 : 28
  // Rise from the saddle of the tail into the full, forward keel.
  const body = sweep(
    m,
    [
      [-0.567, 0.648, 0, 0.003],
      [-0.464, 0.632, 0, 0.117, 0.106],
      [-0.311, 0.612, 0, 0.201, 0.172],
      [-0.167, 0.598, 0, 0.257, 0.224],
      [-0.014, 0.61, 0, 0.3, 0.252],
      [0.138, 0.646, 0, 0.313, 0.256],
      [0.266, 0.699, 0, 0.285, 0.227],
      [0.371, 0.767, 0, 0.217, 0.185],
      [0.42, 0.837, 0, 0.139, 0.132],
      [0.459, 0.893, 0, 0.032, 0.043],
    ],
    (x, y, z, i) =>
      pearl.clone().lerp(shadow, 0.17 * random(i, 6) + 0.64 * ease(y - 0.46 * x, 0.59, 0.94)),
    n
  )
  bind(body, 1)
  const neck = sweep(
    m,
    [
      [0.269, 0.738, 0, 0.21, 0.208],
      [0.299, 0.803, 0, 0.222, 0.205],
      [0.342, 0.884, 0, 0.19, 0.174],
      [0.363, 0.947, 0, 0.154, 0.141],
      [0.4, 1, 0, 0.139, 0.134],
      [0.458, 1.033, 0, 0.109, 0.114],
      [0.501, 1.045, 0, 0.044],
    ],
    (x, y, z, i) =>
      pearl.clone().lerp(honey, 0.56 * ease(x, 0.41, 0.55) * ease(y, 0.792, 0.946) + 0.105 * random(i)),
    n
  )
  chain(neck, n, [1, 2, 3], [0.07, 0.48, 0.94])
}

function crown(m) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.274, 1.048, 0, 0.008],
      [0.302, 1.045, 0, 0.084, 0.072],
      [0.37, 1.043, 0, 0.14, 0.128],
      [0.454, 1.043, 0, 0.165, 0.154],
      [0.533, 1.04, 0, 0.153, 0.142],
      [0.602, 1.037, 0, 0.109, 0.108],
      [0.653, 1.031, 0, 0.067, 0.066],
      [0.683, 1.028, 0, 0.006],
    ],
    (x, y, z, i) => pearl.clone().lerp(honey, ease(y - x * 0.088, 1.101, 1.162) + 0.067 * random(i)),
    m.world.cpu ? 16 : 26
  )
  // Paired dark ear streaks taper back from the amber iris.
  for (const d of sides) {
    sweep(
      m,
      [
        [0.561, 1.076, d * 0.124, 0.013, 0.008],
        [0.508, 1.068, d * 0.149, 0.033, 0.008],
        [0.455, 1.054, d * 0.154, 0.029, 0.007],
        [0.372, 1.041, d * 0.132, 0.011, 0.006],
        [0.31, 1.081, d * 0.116, 0.001],
      ],
      soot,
      8
    )
    const first = m.shapes.length
    const rot = [-d * 0.17, d * 0.27, 0]
    m.oval([reach, eye, d * 0.135], [0.048, 0.047, 0.016], soot, rot, 18)
    m.oval([reach + 0.004, eye, d * 0.143], [0.038, 0.038, 0.014], 0xe1a538, rot, 18)
    m.oval([reach + 0.01, eye, d * 0.149], [0.026, 0.029, 0.014], 0x151618, rot, 16)
    m.oval([reach + 0.018, eye + 0.012, d * 0.161], [0.008, 0.008, 0.004], 0xfff9dc, rot, 10)
    assign(m, first, 6)
  }
  for (let i = -2; i <= 2; i++) {
    const u = Math.abs(i) / 2
    const crest = sweep(
      m,
      [
        [0.522, 1.149, 0.026 * i, 0.019, 0.023],
        [0.443, 1.2 - 0.022 * u, 0.034 * i, 0.026, 0.038],
        [0.357, 1.227 - 0.047 * u, 0.043 * i, 0.017, 0.028],
        [0.251, 1.238 - 0.055 * u, 0.051 * i, 0.013, 0.019],
        [0.127 + 0.081 * u, 1.211 - 0.067 * u, 0.058 * i, 0.001],
      ],
      (x, y, z, k) => color(x < 0.26 ? soot : k % 4 ? 0xe4a33d : 0xffdc8a),
      8
    )
    bind(crest, 3, 9, (x) => ease(-x, -0.507, -0.302))
  }

  // A fine hooked tip overhangs the lower mandible when the bill closes.
  const edge = [
    [0.568, 1.012, 0.071, 0.102],
    [0.647, 1.016, 0.071, 0.081],
    [0.727, 1.016, 0.064, 0.058],
    [0.817, 1.011, 0.046, 0.038],
    [0.901, 1.001, 0.027, 0.021],
    [0.944, 0.992, 0.016, 0.013],
    [0.963, 0.977, 0.001, 0.001],
  ]
  for (const d of sides) {
    const upper = d > 0
    const bill = rings(
      m,
      edge.length,
      12,
      (j, a) => {
        const [x, y, h, w] = edge[j]
        const v = Math.cos(a)
        return [
          x - (upper ? 0 : 0.023),
          y + d * 0.002 + h * v * (d * v < 0 ? 0.03 : upper ? 1 : 0.63),
          w * Math.sin(a),
        ]
      },
      (x, y, z, i) => {
        const k = i % 12
        if (d * Math.cos((k * Math.PI) / 6) < 0.01) return color(0x753321)
        return color(x > 0.894 ? soot : upper ? (k === 0 ? 0xffcf5a : 0xdd8521) : 0xbb6025)
      }
    )
    bind(bill, upper ? 3 : 10)
    m.oval([0.688, 1.046, d * 0.061], [0.026, 0.009, 0.006], 0x472c1b, [-0.31 * d, 0.261 * d, -0.097], 10)
  }
  assign(m, start, 3)
}

function wing(m, d) {
  const start = m.shapes.length
  m.oval([-0.094, 0.683, d * 0.182], [0.411, 0.181, 0.102], ivory, [0, 0, 0.179], 20)
  // Each flight has a charcoal end and a narrow band of warm ochre.
  for (let i = 0; i < 8; i++) {
    const u = i / 7,
      z = 0.224 + 0.055 * Math.sin(u * 2.87)
    sweep(
      m,
      [
        [0.201, 0.796 - 0.096 * u, d * 0.216, 0.014],
        [0.047, 0.848 - 0.281 * u, d * z, 0.044, 0.018],
        [-0.143, 0.811 - 0.315 * u, d * z, 0.056, 0.026],
        [-0.353, 0.765 - 0.291 * u, d * (z - 0.024), 0.051, 0.021],
        [-0.461 + 0.064 * u, 0.722 - 0.254 * u, d * (z - 0.042), 0.043, 0.018],
        [-0.554 + 0.111 * u, 0.692 - 0.224 * u, d * (z - 0.068), 0.041, 0.017],
        [-0.698 + 0.163 * u, 0.658 - 0.193 * u, d * (z - 0.119), 0.031, 0.014],
        [-0.804 + 0.223 * u, 0.633 - 0.191 * u, d * (z - 0.131), 0.002],
      ],
      (x, y, z, k) =>
        color(k < 32 ? 0xc0b59a : k < 40 ? 0xdf9e37 : k < 56 ? 0x333438 : 0xf0dfb7).multiplyScalar(
          0.83 + 0.17 * random(i, k)
        ),
      8
    )
  }
  // Scalloped coverts hug the shoulder as it rolls away from the flank.
  const n = m.world.cpu ? 7 : 11
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      const end = -0.747 + 0.42 * layer + 0.42 * u ** 2
      rings(
        m,
        n,
        8,
        (j, a) => {
          const t = j / (n - 1),
            breadth = Math.sin(Math.PI * t) ** 0.41
          const angle = mix(1.48, end, t)
          const phi = 1.245 - 2.26 * u - 0.17 * t + d * 0.193 * Math.sin(a) * breadth
          const depth = 0.018 + 0.019 * layer + 0.015 * Math.cos(a) * breadth
          const x = 0.45 * Math.sin(angle)
          const y = (0.195 + depth) * Math.cos(angle) * Math.sin(phi)
          const z = (0.122 + depth) * Math.cos(angle) * Math.cos(phi)
          return [-0.094 + 0.984 * x - 0.178 * y, 0.683 + 0.178 * x + 0.984 * y, d * (0.182 + z)]
        },
        (x, y, z, k) => {
          const t = Math.floor(k / 8) / (n - 1)
          return pearl
            .clone()
            .lerp(honey, (layer ? 0.08 : 0.25) + 0.65 * ease(t, 0.71, 0.95))
            .multiplyScalar((k % 4 ? 0.89 : 1) + 0.046 * random(k, i))
        }
      )
    }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => ease(-x, 0.101, 0.53))
}

function fan(m) {
  for (let i = -3; i <= 3; i++) {
    const u = i / 3,
      edge = Math.abs(u)
    const quill = sweep(
      m,
      [
        [-0.312, 0.622, 0.051 * u, 0.023, 0.039],
        [-0.486, 0.619, 0.103 * u, 0.027, 0.055],
        [-0.662, 0.642, 0.142 * u, 0.023, 0.053],
        [-0.801, 0.681, 0.171 * u, 0.02, 0.046],
        [-0.932, 0.728, 0.201 * u, 0.015, 0.045],
        [-1.041 - 0.076 * edge, 0.776, 0.224 * u, 0.012, 0.037],
        [-1.097 - 0.143 * edge, 0.79 + 0.035 * edge, 0.246 * u, 0.001],
      ],
      (x, y, z, k) => color(k < 24 ? ivory : k < 32 ? 0xdca246 : k < 40 ? soot : 0xfbebc4),
      8
    )
    bind(quill, 1, 11, (x) => ease(-x, 0.31, 0.58))
  }
}

function perch(m, d) {
  const x = -0.018,
    z = d * 0.062
  const leg = sweep(
    m,
    [
      [0.051, 0.482, d * 0.107, 0.08],
      [0.031, 0.36, d * 0.108, 0.069],
      [-0.002, 0.293, d * 0.095, 0.042],
      [-0.053, 0.232, d * 0.083, 0.024],
      [-0.068, 0.211, d * 0.078, 0.027],
      [-0.063, 0.173, d * 0.074, 0.017],
      [-0.028, 0.066, z, 0.015],
      [x, 0.022, z, 0.021],
    ],
    (x, y, z, i) => color(y > 0.262 ? ivory : i % 4 ? 0xa55c27 : 0xe3a046),
    8
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.19, 0.37))
  m.oval([x, 0.016, z], [0.028, 0.016, 0.024], 0xa86531, [], 12)
  // A reversed hallux and three forward digits all bear on the same plane.
  for (const [dx, dz] of [
    [-0.084, 0.006],
    [0.091, -0.042],
    [0.128, 0.005],
    [0.076, 0.044],
  ]) {
    const length = Math.hypot(dx, dz)
    const pads = [
      [0, 0.016],
      [0.31, 0.012],
      [0.55, 0.009],
      [0.72, 0.011],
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
      (x, y, z, i) => color(i < 32 ? (i % 4 ? 0xbc7433 : 0xdf9e4c) : soot)
    )
  }
}

function pose(a, t, visitor) {
  const { b, id, phase } = a,
    u = t % period
  const rate = pitch * cueSpeed(id, Math.floor(t / period))
  const frame = 20 * (u - cue) * rate,
    i = Math.floor(frame),
    env = cuts.warble[2]
  const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const sing = pulse(u, 6.53, 7.21, 8.73, 9.07)
  const listen = pulse(u, 8.86, 9.51, 10.41, 11.11)
  const tilt = drift(t, id, 7, 1.27, 0.146)
  const seek = (0.68 * drift(t, id, 4, 1.54, 0.125) + (visitor ? alert(a, t, visitor) : 0)) * (1 - listen)
  const breath = Math.sin(3.36 * t + phase)
  pivot(
    b[1],
    b[0],
    [0, 0.394, 0],
    0,
    0.111 * seek,
    0.088 * sing - 0.19 * listen,
    0,
    0.009 * breath + 0.014 * sing
  )
  pivot(
    b[2],
    b[1],
    [0.263, 0.765, 0],
    0,
    0.203 * seek + 0.12 * listen,
    0.086 * tilt + 0.099 * sing - 0.42 * listen,
    0,
    0.032 * call
  )
  pivot(
    b[3],
    b[2],
    [0.421, 1.001, 0],
    0.241 * tilt + 0.145 * listen,
    0.622 * seek + 0.312 * listen,
    0.129 * tilt + 0.171 * sing + 0.082 * call - 0.607 * listen
  )
  const shut = 0.956 * blink(t, id)
  b[6]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye * shut, 0)
    .premultiply(b[3])
  pivot(b[9], b[3], [0.465, 1.174, 0], 0, 0, -0.422 * sing - 0.112 * tilt)
  pivot(b[10], b[3], [0.571, 1.009, 0], 0, 0, -0.406 * call)
  pivot(b[11], b[1], [-0.435, 0.623, 0], 0, -0.207 * seek, 0.221 * sing + 0.057 * breath - 0.08 * call)
  const flutter = pulse(u, 6.29, 6.79, 7.48, 8.01) + 0.44 * pulse(u, 10.48, 10.8, 11.12, 11.59)
  for (const d of sides) {
    const root = d < 0 ? 4 : 5,
      beat = 14.18 * u + 0.097 * d
    const lift = 0.031 + 0.021 * breath + flutter * (0.55 + 0.392 * Math.sin(beat))
    pivot(b[root], b[1], [0.214, 0.771, d * 0.166], -0.44 * d * lift, 0.792 * d * lift, -0.42 * lift)
    pivot(
      b[root + 3],
      b[root],
      [-0.189, 0.679, d * 0.229],
      0,
      d * flutter * (0.29 + 0.219 * Math.sin(beat - 0.851)),
      0.105 * lift
    )
  }
}

export function ivoryBird(w) {
  const m = new Model(w, 913, 450, 'Хохлатая птица с золотым клювом')
  breast(m)
  crown(m)
  fan(m)
  for (const d of sides) {
    wing(m, d)
    perch(m, d)
  }
  animateModel(m, pose, {
    beast: {
      kind: 'bird',
      reach,
      eye,
      voice: ['warble', 13, 0.247, period, pitch],
      voiceCue: [period, cue],
      voicePoint: [0.739, 1.012, 0],
      voiceJoint: 3,
    },
  })
  return m.place()
}
