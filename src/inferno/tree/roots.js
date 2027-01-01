import { clamp, color, mix, TAU } from '../../paint.js'
import { Model } from '../../world/art.js'
import { smallFlame } from '../../world/firelight.js'
import { rings, sweep } from '../../world/sculpt.js'

const { cos, sin, abs } = Math
const bark = (hex) => (x, y, z) =>
  color(hex).multiplyScalar(
    0.944 + 0.084 * sin(114 * x + 4 * y + 83 * z) + 0.061 * sin(35 * x + 53 * z - y)
  )

// Axis height, distance from centre, radius and half of the split (radians).
// The feet are hollow, so one can see the fire *through* the opened bark.
// At y=4.31 the band in band.js wraps the right trunk.
const cuts = [
  [-0.09, 4, 0.683, 0.523],
  [-0.044, 4, 0.692, 0.507],
  [0.17, 4, 0.709, 0.503],
  [0.57, 3.98, 0.751, 0.54],
  [1, 3.86, 0.773, 0.632],
  [1.32, 3.785, 0.776, 0.687],
  [1.58, 3.689, 0.782, 0.682],
  [1.84, 3.634, 0.793, 0.589],
  [1.94, 3.61, 0.811, 0.426],
  [2.014, 3.592, 0.853, 0.289],
  [2.129, 3.56, 0.86, 0.184],
  [2.31, 3.517, 0.858, 0.126],
  [2.47, 3.511, 0.845, 0.069],
  [2.68, 3.493, 0.819, 0],
  [2.9, 3.481, 0.806, 0],
  [3.48, 3.406, 0.881, 0],
  [4.07, 3.409, 0.901, 0],
  [4.3, 3.43, 0.907, 0],
  [4.54, 3.456, 0.884, 0],
  [5.14, 3.603, 0.726, 0],
  [5.704, 3.718, 0.629, 0],
  [6.45, 3.662, 0.625, 0],
  [7.71, 3.333, 0.586, 0],
  [8.704, 3.129, 0.53, 0],
  [10.812, 2.8, 0.46, 0],
]

function trunk(m, d) {
  const left = d < 0
  const sides = m.world.cpu ? 38 : 74
  const hollow = left ? -0.359 : -1.046
  const ash = color(left ? 0xd3ba90 : 0xf2e5c1)
  const dry = color(left ? 0x745238 : 0x83624a)
  const char = color(0x2f231b)
  const coal = color(left ? 0xbc481c : 0x8b4320)
  const knee = (j) => {
    const [h, x, r, slit] = cuts[j]
    const age = Math.min(h, 4)
    return [h, d * x, r, slit * (left ? 1 : 0.73), hollow + 0.106 * Math.sin(age * 2.1)]
  }
  function point(j, u, inside = false) {
    const [h, x, r, gap, a] = knee(j)
    const theta = a + gap + (TAU - gap * 2) * u
    const p = theta + 0.082 * sin(h * 1.554) + 0.017 * cos(h * 4.5 + theta)
    const fold = 0.039 * sin(6 * p - h) + 0.016 * cos(12 * p + h) + 0.008 * sin(27 * p)
    const weathered = clamp(1.8 * abs(h - 4.29))
    const radius = r + fold * weathered
    const marked = clamp(1 - 0.3 * abs(h - 1.4)) * clamp(5 * h)
    const chipped = 0.051 * sin(5 * theta + x) + 0.017 * sin(21 * theta + 5.8 * h)
    const t = inside
      ? Math.max(0.012, radius - 0.158 - 0.062 * sin(theta * 3.33) - clamp(h - 2.34) * 2.3)
      : radius
    // The old wound model is recessed 0.85 m above the trunk axis.
    // Leave a socket behind its burnt inner ring, including coarse LOD.
    const socket = left
      ? 0
      : clamp(1.93 - 1.56 * abs(h - 2.117)) * clamp(2 - 2 * abs(x + t * sin(theta) - 3.566))
    const front = t * cos(theta)
    return [x + t * sin(theta), h + chipped * marked, front - socket * Math.max(0, front - 0.656)]
  }

  // Outer and inner rings share longitudinal cuts. Roll the exposed lip
  // from the chalky skin, across the end grain into the burnt interior.
  const edge = 3
  const count = 2 * (sides + edge)
  function segment(k) {
    const back = k >= sides + edge
    const at = back ? k - sides - edge : k
    return [
      back ? 1 - clamp(at / sides) : clamp(at / sides),
      back ? 1 - clamp((at - sides) / edge) : clamp((at - sides) / edge),
    ]
  }
  const rows = []
  for (let j = 0; j < cuts.length - 1; j++) {
    const n = Math.max(1, Math.ceil((cuts[j + 1][0] - cuts[j][0]) * (m.world.cpu ? 4 : 7)))
    for (let i = 0; i < n; i++) rows.push([j, i / n])
  }
  rows.push([cuts.length - 2, 1])
  rings(
    m,
    rows.length,
    count,
    (i, a) => {
      const [j, f] = rows[i]
      const [u, b] = segment(Math.round((a * count) / TAU))
      const v = point(j, u),
        w = point(j, u, true),
        q = point(j + 1, u),
        r = point(j + 1, u, true)
      return v.map((x, k) => mix(mix(x, w[k], b), mix(q[k], r[k], b), f))
    },
    (x, y, z, k) => {
      const [u, inside] = segment(k % count)
      const at = Math.min(u, 1 - u)
      const ridges = sin(174 * u + 1.41 * y + 1.5 * cos(32 * u + 2.1 * y))
      const stria = cos(354 * u + 0.67 * y) + 0.6 * sin(x * 83 + z * 131 - y)
      const smoke = clamp(1 - at * 5.4) * clamp(3 - y) * (left ? 0.89 : 0.56)
      const scorch = clamp(1 - 5 * at) * clamp(1 - abs(y - 1.33) * 0.8)
      const gleam = clamp((z + 0.311) * 0.75)
      return ash
        .clone()
        .lerp(dry, clamp(0.46 - 0.19 * y + 0.24 * (1 - gleam) + smoke))
        .lerp(char, clamp(inside * 1.23 + 0.4 * scorch))
        .lerp(coal, scorch * inside)
        .multiplyScalar((left ? 0.762 : 0.956) + 0.083 * ridges + 0.056 * stria)
    }
  )

  // Bark splinters and tapered cracks follow the actual sections on all
  // sides. Irregular starts keep them away from the split in the wood.
  for (let k = 0; k < (m.world.cpu ? 18 : 34); k++) {
    const u = ((k * 0.618) % 0.952) + 0.023
    const j = (k * 7) % 18
    const n = Math.min(4 + (k % 6), cuts.length - j)
    const path = Array.from({ length: n }, (_, i) => point(j + i, u + 0.002 * sin(i + k)))
    m.curl(
      path,
      path.map((_, i) => 0.001 + 0.012 * sin((Math.PI * i) / (n - 1))),
      k % 3 ? 0xa48b6e : 0xe5d7b7,
      n * 3,
      5
    )
  }
  for (const u of [0, 1]) {
    const lip = cuts.slice(0, 14).map((_, j) => point(j, u))
    m.curl(
      lip,
      lip.map((_, j) => (j === 13 ? 0.001 : 0.016 + 0.008 * sin(2.4 * j))),
      bark(left ? 0xa17044 : 0xe5cf9a),
      36,
      7
    )
  }
  // Low splinter above the fire. The longer left fork on the right leg
  // bends toward the egg and branches behind the shell.
  const ivory = bark(left ? 0xb49a71 : 0xe4d1ab)
  const spur = left
    ? [
        [-3.31, 2.28, 0.03, 0.262],
        [-2.944, 2.52, 0.15, 0.142],
        [-2.68, 2.81, 0.24, 0.077],
        [-2.337, 3.006, 0.28, 0.003],
      ]
    : [
        [3.138, 2.566, 0.031, 0.194],
        [2.873, 2.793, 0.195, 0.114],
        [2.671, 3.041, 0.327, 0.072],
        [2.401, 3.221, 0.421, 0.003],
      ]
  sweep(m, spur, ivory, 13)
  const branch = left
    ? [
        [-3.53, 4.617, 0, 0.54],
        [-3.832, 5.02, 0.04, 0.449],
        [-4.289, 5.47, 0.245, 0.342],
        [-4.715, 5.623, 0.383, 0.258],
        [-5.394, 5.884, 0.453, 0.176],
        [-5.982, 6.107, 0.693, 0.087],
        [-6.273, 6.381, 0.718, 0.002],
      ]
    : [
        [3.49, 3.013, 0, 0.421],
        [3.112, 3.33, 0.39, 0.318],
        [2.735, 3.641, 0.788, 0.263],
        [2.481, 3.804, 1.084, 0.201],
        [2.146, 4.21, 1.128, 0.124],
        [1.84, 4.625, 1.179, 0.091],
        [1.451, 5.148, 1.31, 0.033],
      ]
  m.curl(
    branch.map((p) => p.slice(0, 3)),
    branch.map((p) => p[3]),
    ivory,
    41,
    m.world.cpu ? 13 : 21
  )
  const [x, y, z] = branch[3]
  m.curl(
    [
      [x, y, z],
      [x - 0.41, y + 0.066, z + 0.224],
      [x - 0.896, y + 0.014, z + 0.422],
      [x - 1.75, y - 0.254, z + 0.66],
    ],
    [0.132, 0.099, 0.051, 0.002],
    ivory,
    22,
    9
  )
  m.curl(
    [
      [x - 0.597, y + 0.048, z + 0.343],
      [x - 0.87, y + 0.182, z + 0.417],
      [x - 1.33, y + 0.32, z + 0.55],
    ],
    [0.053, 0.024, 0.001],
    ivory
  )
  m.curl(
    [
      [d * 3.66, 5.07, -0.19],
      [d * 4.04, 5.2, -0.981],
      [d * 4.191, 5.4, -1.627],
      [d * 4.833, 5.91, -2.38],
      [d * 5.19, 6.055, -2.67],
    ],
    [0.303, 0.213, 0.169, 0.058, 0.003],
    ivory,
    23,
    11
  )
}

export function roots(w) {
  embers(w)
  const m = new Model(w, 1551, 524, 'Расщеплённые стволы у киля')
  for (const d of [-1, 1]) trunk(m, d)
  m.place(0.95, 0, 0, 0)
}

// Atlas 1535,502 and 1629,514. Charred sticks silhouette against the
// fire on the left. To the right only small sparks rise above the coals.
function embers(w) {
  const m = new Model(w, 1551, 524, 'Уголь в лодках')
  for (const d of [-1, 1]) {
    const [x, y, z] = d < 0 ? [-3.94, 0.94, 0.041] : [4.85, 0.035, -0.176]
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9
      m.oval(
        [x + 0.112 * sin(a), y - 0.048, z + 0.131 * cos(a)],
        [0.087, 0.072, 0.069],
        bark(i % 3 ? 0x35231a : 0x72301b),
        [0, a, 0.1],
        9
      )
      m.luminous(
        m.oval(
          [x + 0.111 * sin(a), y + 0.014, z + 0.104 * cos(a)],
          [0.016, 0.014, 0.044],
          i % 2 ? 0xe06519 : 0xb73d11,
          [0, a, 0.24],
          7
        )
      )
    }
  }
  // The burning punk descends to the open well between the split roots.
  m.curl(
    [
      [-4, -0.095, 0],
      [-4.014, 0.38, -0.039],
      [-3.98, 0.72, 0.012],
      [-3.94, 0.936, 0.041],
    ],
    [0.299, 0.218, 0.256, 0.179],
    bark(0x302219),
    19,
    12
  )
  for (let i = 0; i < 5; i++) {
    const h = 0.918 + i * 0.094
    m.rod(
      [-4.316, h, 0.274],
      [-3.87 + 0.23 * cos(i * 2.4), h + 0.157 * sin(i * 6.6), 0.382],
      0.019,
      0.005,
      0x261711,
      6
    )
  }
  m.place(0.95, 0, 0, 0)
  const fire = new Model(w, 1551, 524, 'Пламя в полой ноге')
  for (let i = 0; i < 8; i++) {
    const x = 0.101 * sin(i * 2.09),
      z = 0.113 * cos(i * 2.19)
    const h = 0.468 + 0.179 * sin(i * 5.91)
    fire.luminous(
      fire.curl(
        [
          [x, -0.023, z],
          [x * 0.75, 0.119, z * 0.97],
          [x * 1.17, 0.216, z],
          [x - 0.071, h, z + 0.032],
        ],
        [0.042, 0.083, 0.057, 0.001],
        (_, y) => color(0xffae36).lerp(color(0xcb3712), clamp(y / h)),
        12,
        7
      )
    )
  }
  const glow = fire.place(0.95, 0, 0, 0.95 * 0.94)
  glow.material = smallFlame(w, 0.636)
  glow.position.x -= 3.94 * 0.95
  glow.position.z += 0.041 * 0.95
  const sparks = new Model(w, 1551, 524, 'Искры перед двумя лицами')
  for (let j = 0; j < (w.cpu ? 16 : 31); j++) {
    sparks.luminous(
      sparks.oval(
        [0.132 * cos(j * 3.927), 0.044 + 0.63 * ((j * 0.239) % 1), 0.121 * sin(j * 1.7)],
        [0.006, 0.012, 0.006],
        j % 3 ? 0xff7934 : 0xa73515,
        [],
        6
      )
    )
  }
  const cinders = sparks.place(0.95, 0, 0, 0.035 * 0.95)
  cinders.position.x += 4.85 * 0.95
  cinders.position.z -= 0.176 * 0.95
  w.animate.push((time) => {
    const t = w.motion === 'still' ? 0 : time
    glow.scale.y = 0.95 + 0.135 * sin(5.92 * t) + 0.09 * sin(9.48 * t)
    glow.rotation.z = 0.081 * sin(4.82 * t) + 0.069 * sin(6.73 * t)
    cinders.scale.y = 0.84 + 0.236 * cos(3.91 * t) + 0.101 * sin(6.86 * t)
    cinders.rotation.y = 0.76 * t
  })
}
