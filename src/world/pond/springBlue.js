import { cueSpeed } from '../events.js'
import { BufferGeometry, Float32BufferAttribute, MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix } from '../../paint.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const ink = 0x10151d
const lapis = 0x174669
const pearl = 0xfff3cd
const smooth = MathUtils.smoothstep
const rump = [-0.457, 0.233, 0]
const hinge = [0.32, 0.388, 0]

// The little blue bird below the right spur stands on the cut end of an
// oblique crystal (255.8,524.8). Measure the toes in the plane of that facet.
const facet = (x, y, z) => [x - 0.46 * y, y + 0.46 * x + 0.11 * z, z - 0.11 * y]

function perch(m) {
  const corners = [
    [0.161, -0.169],
    [0.161, 0.169],
    [0.097, 0.224],
    [-0.113, 0.224],
    [-0.161, 0.162],
    [-0.161, -0.162],
    [-0.106, -0.224],
    [0.109, -0.224],
  ]
  const levels = [
    [-3.142, 1.19],
    [-1.62, 1.097],
    [-0.069, 1.049],
    [0, 1],
  ]
  const dyes = [0x8ba9ae, 0x6a9fa9, 0x739098, 0xc2d3c3, 0x83acb4, 0xacc6c8, 0x6c9197, 0xc3d5ba]
  // Independent planes keep sharp mineral edges. Pale reflections fade into
  // the deep blue of the stones at the waterline.
  for (const [i, [x, z]] of corners.entries()) {
    const [bx, bz] = corners[(i + 1) % corners.length]
    const vertices = []
    for (const [h, width] of levels)
      vertices.push(...facet(bx * width, h, bz * width), ...facet(x * width, h, z * width))
    vertices.push(...facet(bx, 0, bz), ...facet(x, 0, z), 0, 0, 0)
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6, 8, 9, 10])
    g.computeVertexNormals()
    m.ink(g, (x, y, z, j) =>
      color(0x19324a)
        .lerp(color(j > 7 ? 0x91a9a6 : dyes[i]), smooth(y, -2.81, 0.17))
        .multiplyScalar(j > 5 ? 1.21 : 1)
    )
    if (i !== 0 && i !== 2 && i !== 5 && i !== 7) continue
    const path = levels.slice(0, 4).map(([h, width]) => [...facet(x * width, h, z * width), 0.006])
    sweep(m, path, (x, y) => color(0x355264).lerp(color(pearl), smooth(y, -2.19, -0.42)), 5)
  }
}

function shank(m, d) {
  const z = d * 0.104
  const x = -0.077 + d * 0.057
  const hock = d < 0 ? -0.422 : -0.244
  const y = d < 0 ? 0.105 : 0.229
  const leg = sweep(
    m,
    [
      [hock + 0.118, 0.424, z * 0.71, 0.071],
      [hock + 0.056, y + 0.121, z, 0.047],
      [hock - 0.011, y + 0.024, z, 0.029],
      [hock, y, z, 0.026],
      [hock + 0.047, y - 0.026, z, 0.018],
      [(hock + x) * 0.5, 0.5 * y - 0.02, z, 0.016],
      [...facet(x, 0.031, z), 0.017],
    ],
    (_, y, z, i) => color(i % 9 < 3 ? 0x29617d : 0x122838),
    9
  )
  bind(leg, 0, 1, (x, v) => smooth(v, y + 0.012, 0.365))
  for (const k of [-1, 0, 1, 2]) {
    const rear = k === 2
    const sign = rear ? -1 : 1
    const v = z + (rear ? 0 : k * 0.052)
    const toe = (u, h, t, r) => [...facet(u, h, mix(z, v, t)), r]
    sweep(
      m,
      [
        toe(x, 0.032, 0, 0.018),
        toe(mix(x, 0.149 * sign, 0.43), 0.013, 0.65, 0.015),
        toe(0.129 * sign, 0.0105, 0.94, 0.011),
        toe(0.161 * sign, 0.011, 1, 0.01),
        toe(0.175 * sign, 0.002, 1, 0.007),
        toe(0.177 * sign, -0.019, 1, 0.005),
        toe(0.168 * sign, -0.044, 1, 0.001),
      ],
      (x, y, z, i) => color(i < 19 ? 0x22485a : ink),
      6
    )
  }
}

function breast(m) {
  // The back bends into a narrow rump. The lifted shoulders leave the
  // streaks along both flanks and the blue underside exposed.
  const rows = [
    [-0.715, -0.071, 0.003, 0.007],
    [-0.646, 0.056, 0.044, 0.053],
    [-0.596, 0.128, 0.079, 0.093],
    [-0.543, 0.188, 0.109, 0.121],
    [-0.469, 0.248, 0.142, 0.157],
    [-0.397, 0.307, 0.162, 0.183],
    [-0.31, 0.356, 0.19, 0.2],
    [-0.198, 0.402, 0.205, 0.213],
    [-0.087, 0.432, 0.19, 0.189],
    [0.014, 0.463, 0.164, 0.168],
    [0.124, 0.482, 0.15, 0.154],
    [0.202, 0.477, 0.129, 0.137],
    [0.282, 0.466, 0.073, 0.091],
    [0.305, 0.466, 0.014, 0.011],
  ]
  const n = m.world.cpu ? 16 : 32
  const blue = color(0x255572),
    sky = color(0x45687e)
  const g = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [x, y, h, r] = rows[j]
      const fluff = 1 + 0.021 * Math.cos(a * 10 + j * 0.41)
      return [x, y + h * fluff * Math.cos(a), r * fluff * Math.sin(a)]
    },
    (x, y, z, i) => {
      const streak = 0.5 + 0.5 * Math.cos(((i % n) * Math.PI * 12) / n + x * 8)
      return color(ink)
        .lerp(blue, smooth(x - y * 0.44, -0.76, -0.12))
        .lerp(sky, (0.31 + 0.28 * streak) * smooth(y, 0.38, 0.64))
        .multiplyScalar(0.88 + 0.17 * random(i, 68))
    }
  )
  bind(g, 1, 2, (x) => smooth(x, -0.096, 0.16))
  for (const d of sides) {
    for (let k = 0; k < 8; k++) {
      const a = 0.51 + k * 0.298
      const j = 9 - (k % 2)
      const path = rows
        .slice(j - 5, j + 1)
        .reverse()
        .map(([x, y, h, r], i) => {
          const b = a - i * 0.047
          return [
            x,
            y + h * Math.cos(b),
            d * r * Math.sin(b),
            [0.001, 0.017, 0.024, 0.023, 0.012, 0.001][i],
            0.007,
          ]
        })
      bind(sweep(m, path, k % 3 === 1 ? 0x345b74 : k % 2 ? 0x1a3549 : lapis, 6), 1, 2, (x) =>
        smooth(x, -0.096, 0.16)
      )
    }
  }
}

function tail(m, d) {
  // Unequal streamers, plus the shorter pointed coverts on either side.
  for (let k = 0; k < 3; k++) {
    const length = k === 0 ? 1.52 - d * 0.123 : k === 1 ? 0.67 : 0.491
    const g = sweep(
      m,
      [0, 0.17, 0.32, 0.51, 0.69, 0.83, 0.96, 1].map((t) => [
        -0.449 - 0.209 * (1 - (1 - t) ** 4) - (0.21 + 0.064 * d - 0.035 * k) * t,
        0.248 - length * t,
        d * (0.063 + k * 0.024 + 0.069 * t),
        (0.058 - 0.039 * t) * (1 - 0.23 * k) * (1 - 0.979 * smooth(t, 0.69, 1)),
        0.016 - 0.014 * t,
      ]),
      (x, y, z, i) =>
        color(ink).lerp(color(0x2c516b), (i % 8 === 2 ? 0.84 : 0.28) * smooth(y, -1.39, 0.18)),
      8
    )
    bind(g, 11, d < 0 ? 13 : 14, (_, y) => 1 - smooth(y, -0.835, -0.163))
  }
}

function wing(m, d) {
  const start = m.shapes.length
  const silver = color(0x91a4ab),
    slate = color(d < 0 ? 0x466884 : 0x535e5c)
  const n = m.world.cpu ? 6 : 10
  // Each layer follows the same sweep of the wing. Project the depth of
  // both edges from their height so the vanes overlap like shingles.
  const depth = (x, y) => 0.184 + 0.286 * (y - 0.55) - 0.038 * x
  const plume = (row, k, count) => {
    const u = k / (count - 1)
    const primary = row === 0
    // The outer tips of the nearer wing rake a little farther back.
    const rake = d < 0 ? (1 - u) ** 2 : 0
    const tipX = primary
      ? -0.642 - 0.21 * u + 0.197 * u * u - 0.055 * rake
      : -0.298 - 0.281 * u + 0.089 * (row - 1)
    const tipY = primary
      ? 2.312 - 1.466 * u ** 0.739 + 0.037 * Math.sin(35 * u) - 0.086 * rake
      : 1.521 - 0.639 * u - 0.186 * (row - 1)
    const x = -0.024 - 0.207 * u
    const y = primary ? 0.988 - 0.424 * u : 0.717 - 0.161 * u
    const width = primary ? 0.061 + 0.078 * Math.sin(Math.PI * u * 0.916) : 0.092
    const tint = random(k, row + 73)
    const layer = [0.012, 0.079, 0.136][row] + 0.012 * k
    rings(
      m,
      n,
      8,
      (j, a) => {
        const t = j / (n - 1)
        const bend = Math.sin(t * Math.PI)
        const spread = 0.016 + 0.984 * Math.max(0, bend) ** (primary ? 0.527 : 0.479)
        const taper = primary ? 1 - (1 - u) * 0.84 * smooth(t, 0.37, 0.954) : 1
        const span = Math.sin(a) * width * spread * taper
        const X = mix(x, tipX, t) + (0.051 + 0.018 * Math.sin(k * 2.31)) * bend + span,
          Y = mix(y, tipY, t) - 0.021 * bend + span * (0.491 + u * 0.619)
        const z = depth(X, Y) + layer * smooth(Y, 0.54, 1.207)
        return [X, Y, d * z + 0.013 * Math.cos(a) * spread]
      },
      (x, y, z, i) => {
        const t = Math.floor(i / 8) / (n - 1)
        const shaft = i % 4 === 0 ? 0.24 : 0.052
        const light = shaft * pulse(t, 0.07, 0.23, 0.68, 1.04)
        // The close-set pale flecks sit on the inner coverts above the shoulder.
        const spot =
          row === 2 && k >= 2 && k <= 4
            ? pulse(t, 0.36 + 0.06 * k, 0.57 + 0.05 * k, 0.68 + 0.04 * k, 0.86 + 0.03 * k) *
              (i % 4 === 0 ? 0.91 : 0.28)
            : 0
        return color(0x14263a)
          .lerp(slate, (0.58 + 0.32 * tint) * (1 - 0.65 * smooth(t, 0.7, 1)))
          .lerp(silver, light + 0.16 * Math.sin(t * Math.PI))
          .multiplyScalar(0.76 + 0.17 * tint + 0.17 * random(i, k))
          .lerp(color(pearl), spot)
      }
    )
  }
  for (let i = 0; i < 11; i++) plume(0, i, 11)
  for (let row = 1; row <= 2; row++) for (let k = 0; k < 6; k++) plume(row, k, 6)
  sweep(
    m,
    [
      [-0.297, 0.42, 0.119, 0.028, 0.041],
      [-0.169, 0.532, 0.148, 0.113, 0.079],
      [-0.084, 0.649, 0.19, 0.108, 0.074],
      [-0.036, 0.734, 0.236, 0.078, 0.057],
      [-0.066, 0.89, 0.281, 0.09, 0.053],
      [-0.074, 1.047, 0.337, 0.081, 0.039],
      [-0.19, 1.251, 0.393, 0.056, 0.03],
      [-0.302, 1.473, 0.465, 0.019, 0.015],
      [-0.355, 1.57, 0.488, 0.001, 0.001],
    ].map(([x, y, z, r, h]) => [x, y, z * d, r, h]),
    (x, y, z, i) => color(ink).lerp(slate, 0.48 + 0.19 * Math.sin(i * 2.13)),
    12
  )
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (_, y) => smooth(y, 0.871, 1.415))
}

function face(m) {
  const start = m.shapes.length
  const rows = [
    [0.024, 0.478, 0.039, 0.061],
    [0.096, 0.475, 0.116, 0.126],
    [0.189, 0.483, 0.149, 0.148],
    [0.262, 0.466, 0.144, 0.143],
    [0.33, 0.438, 0.126, 0.119],
    [0.389, 0.407, 0.097, 0.091],
    [0.443, 0.371, 0.055, 0.053],
    [0.46, 0.347, 0.008, 0.014],
  ]
  const slate = color(0x42728a)
  rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 28,
    (i, a) => {
      const [x, y, h, r] = rows[i]
      return [x, y + h * Math.cos(a), r * Math.sin(a)]
    },
    (x, y, z, i) =>
      color(0x18202c)
        .lerp(slate, smooth(y + 0.57 * x, 0.53, 0.735))
        .multiplyScalar(0.71 + 0.47 * random(i, 62))
  )
  // A low brow continues the line of the black, downturned culmen.
  sweep(
    m,
    [
      [0.305, 0.429, 0, 0.041, 0.104],
      [0.364, 0.41, 0, 0.063, 0.105],
      [0.441, 0.363, 0, 0.066, 0.079],
      [0.534, 0.283, 0, 0.047, 0.051],
      [0.621, 0.207, 0, 0.025, 0.026],
      [0.668, 0.154, 0, 0.002, 0.003],
    ],
    (x, y, z, i) => color(i % 12 === 9 ? 0x34404b : ink),
    12
  )
  for (const d of sides) {
    m.oval([0.448, 0.388, 0.073 * d], [0.031, 0.009, 0.007], ink, [0, d * 0.33, -0.547], 9)
    for (let j = 0; j < 3; j++)
      m.curl(
        [
          [0.369, 0.456 + 0.016 * j, d * 0.106],
          [0.301, 0.458 + 0.028 * j, d * 0.133],
          [0.205, 0.424 + 0.039 * j, d * 0.146],
          [0.124, 0.419 + 0.057 * j, d * 0.138],
        ],
        [0.002, 0.006, 0.009, 0.001],
        j === 2 ? ink : j === 1 ? 0x49768a : lapis,
        10,
        6
      )
    m.curl(
      [
        [0.365, 0.486, d * 0.093],
        [0.319, 0.536, d * 0.104],
        [0.245, 0.583, d * 0.099],
        [0.136, 0.602, d * 0.066],
      ],
      [0.004, 0.012, 0.013, 0.003],
      0x577d8a,
      12,
      6
    )
    const eye = m.shapes.length
    m.oval([0.25, 0.529, d * 0.122], [0.051, 0.04, 0.02], ink, [0, d * 0.139, -0.181], 13)
    m.oval([0.256, 0.531, d * 0.135], [0.036, 0.033, 0.016], 0x8a4828, [0, d * 0.139], 13)
    m.oval([0.259, 0.532, d * 0.143], [0.026, 0.026, 0.014], 0x140f12, [0, d * 0.139], 13)
    m.oval([0.267, 0.543, d * 0.156], [0.006, 0.006, 0.003], pearl, [], 8)
    assign(m, eye, 6)
  }
  assign(m, start, 3)
  bind(
    sweep(
      m,
      [
        [0.278, 0.366, 0, 0.029, 0.053],
        [0.338, 0.343, 0, 0.042, 0.09],
        [0.413, 0.297, 0, 0.029, 0.061],
        [0.481, 0.247, 0, 0.017, 0.043],
        [0.551, 0.188, 0, 0.012, 0.021],
        [0.587, 0.148, 0, 0.001],
      ],
      (x, y, z, i) => color(i % 10 === 7 ? 0x783e33 : ink),
      10
    ),
    12
  )
}

export function springBlue(m) {
  perch(m)
  breast(m)
  for (const d of sides) {
    shank(m, d)
    tail(m, d)
    wing(m, d)
  }
  face(m)
  // Answer the bird on the pink spur just after its call has subsided.
  const period = 17.3,
    at = 9.53,
    pitch = 1.558
  return {
    reach: 0.256,
    eye: 0.531,
    voice: ['warble', 11.8, 0.162, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.42, 0.331, 0],
    update(a, t, eye) {
      const { id, b, phase } = a
      const s = ((t % period) - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = s * 20,
        i = Math.floor(frame),
        env = calls.warble.samples
      const note = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const call = pulse(s, -0.68, 0.071, 2.86, 3.6)
      const bow = (-b[1].elements[1] / Math.sin(0.286)) * (1 - call)
      const turn = Math.tanh(0.572 * drift(t, id, 83, 1.47, 0.131) + (eye ? alert(a, t, eye) : 0))
      const tilt = drift(t, id, 84, 1.12, 0.19)
      const u = (t + phase) % 5.89
      const flutter = pulse(u, 1.24, 1.47, 1.86, 2.39)
      const beat = 15.2 * (u - 1.47)
      const breathe = Math.sin(t * 4.12 + phase)
      pivot(
        b[1],
        b[0],
        [-0.224, 0.327, 0],
        0,
        0.089 * turn,
        0.095 * call - 0.127 * bow,
        0,
        0.009 * breathe + 0.012 * flutter * Math.sin(beat - 0.53)
      )
      pivot(b[2], b[1], [-0.085, 0.428, 0], 0, 0.19 * turn, 0.221 * call - 0.215 * bow)
      pivot(
        b[3],
        b[2],
        [0.129, 0.473, 0],
        0.132 * tilt,
        (0.624 - 0.158 * call) * turn,
        0.15 * call + 0.122 * tilt - 0.104 * bow + 0.097 * note
      )
      const shut = 0.962 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 0.531 * shut, 0)
        .premultiply(b[3])
      pivot(b[12], b[3], hinge, 0, 0, -0.129 - 0.278 * note - 0.043 * call)
      // A short balancing stroke, with the outer quills reversing later
      // than the shoulders. Both feet remain fixed on their respective edges.
      pivot(b[11], b[1], rump, 0.056 * breathe, 0.116 * turn, -0.072 * call + 0.047 * breathe)
      for (const d of sides) {
        const root = d < 0 ? 4 : 5
        const spread = flutter * (0.31 + 0.24 * Math.sin(beat + 0.36 * d))
        pivot(
          b[root],
          b[1],
          [-0.083, 0.567, 0.119 * d],
          d * (spread + 0.039 * breathe + 0.148 * call),
          d * 0.076 * spread,
          -d * 0.189 - 0.057 * spread - 0.068 + 0.031 * tilt
        )
        pivot(
          b[d < 0 ? 7 : 8],
          b[root],
          [-0.091, 1.04, 0.39 * d],
          d * 0.18 * flutter * Math.sin(beat - 0.88 + 0.36 * d),
          0,
          0.042 * breathe - 0.083 * spread
        )
        pivot(
          b[d < 0 ? 13 : 14],
          b[11],
          [-0.711, -0.395, d * 0.091],
          0.054 * Math.sin(3.2 * t + phase + d * 0.69),
          0,
          0.042 * Math.sin(beat - 1.37) * flutter - 0.051 * bow
        )
      }
    },
  }
}
