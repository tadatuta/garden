import { cueSpeed } from '../events.js'
import { MathUtils, Vector3, Quaternion } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { skinCage } from '../anatomy.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { join, rings, surfaceSampler, placeParts } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const rose = color(0xe99d8c),
  blush = color(0xffdebb),
  glint = color(0xfff6dc),
  wine = color(0x8a4036),
  umber = color(0x51291f),
  ink = color(0x221719)
const sides = [-1, 1]

// The back and rump make a single arch. Turn the last sections of the
// nape back towards the near flank, keeping the throat clear of the knee.
// Stations give the top, underside and half breadth, then offset and turn.
const spine = [
  [-1.114, 1.066, 1.065, 0.001],
  [-1.09, 1.251, 0.882, 0.186],
  [-1.008, 1.416, 0.769, 0.327],
  [-0.862, 1.575, 0.691, 0.464],
  [-0.677, 1.696, 0.653, 0.555],
  [-0.483, 1.766, 0.643, 0.593],
  [-0.317, 1.797, 0.652, 0.601],
  [-0.107, 1.831, 0.634, 0.619],
  [0.113, 1.844, 0.617, 0.635],
  [0.297, 1.826, 0.623, 0.623],
  [0.478, 1.782, 0.638, 0.581],
  [0.647, 1.705, 0.672, 0.506],
  [0.792, 1.599, 0.708, 0.41, 0.008, 0.065],
  [0.908, 1.481, 0.732, 0.328, 0.039, 0.231],
  [1.024, 1.358, 0.732, 0.249, 0.105, 0.502],
  [1.107, 1.254, 0.717, 0.202, 0.215, 0.964],
  [1.13, 1.179, 0.713, 0.179, 0.361, 1.549],
  [1.087, 1.129, 0.699, 0.173, 0.494, 2.044],
  [0.986, 1.084, 0.677, 0.17, 0.608, 2.411],
  [0.862, 1.045, 0.659, 0.145, 0.679, 2.738],
  [0.746, 0.994, 0.689, 0.119, 0.713, 2.795],
  [0.695, 0.836, 0.835, 0.001, 0.734, 2.795],
]
function dye(x, y, z) {
  const light = bell((x + 0.39) / 0.699) * bell((y - 1.297 - 0.26 * x) / 0.447)
  const hip = bell((x + 0.704 - 0.36 * (y - 1.05)) / 0.178) * bell((y - 1.05) / 0.391)
  const rib = bell((x - 0.37 + 0.42 * (y - 1.243)) / 0.191) * bell((y - 1.222) / 0.347)
  const edge = ease(y, 1.085, 1.48) * (1 - ease(Math.abs(z), 0.018, 0.206))
  const knee = 1 - ease(y, 0.239, x < 0 ? 0.827 : 1.081)
  const low = 1 - ease(y, 0.091, 0.426)
  const grain = Math.cos(47 * x + 6 * Math.sin(3 * y)) * Math.sin(35 * y - 10 * z)
  return rose
    .clone()
    .lerp(blush, 0.79 * light + 0.214 * hip + 0.447 * rib)
    .lerp(wine, 0.707 * edge + 0.25 * ease(x, 0.659, 1.152))
    .lerp(wine, 0.91 * knee)
    .lerp(umber, 0.34 * low)
    .multiplyScalar(1 + 0.039 * grain + 0.055 * hip)
}

function leg(m, { i, x, z, d, hind }) {
  const step = d * (hind ? -0.117 : 0.124)
  const rows = hind
    ? [
        [0.003, 0.828, 0.277, 0.212],
        [0.049, 0.735, 0.242, 0.18],
        [0.075, 0.651, 0.19, 0.142],
        [0.045, 0.567, 0.147, 0.104],
        [-0.056, 0.464, 0.11, 0.075],
        [-0.122, 0.398, 0.077, 0.055],
        [-0.139, 0.36, 0.062, 0.049],
        [-0.14, 0.324, 0.045, 0.041],
        [-0.134, 0.265, 0.042, 0.039],
        [-0.114, 0.178, 0.045, 0.041],
        [-0.098, 0.144, 0.055, 0.047],
        [-0.05, 0.079, 0.056, 0.043],
        [-0.019, 0.047, 0.042, 0.039],
      ]
    : [
        [-0.065, 0.781, 0.155, 0.124],
        [-0.067, 0.695, 0.126, 0.095],
        [-0.044, 0.588, 0.089, 0.067],
        [-0.018, 0.51, 0.069, 0.056],
        [0.004, 0.433, 0.062, 0.05],
        [0.003, 0.397, 0.057, 0.047],
        [-0.004, 0.362, 0.046, 0.042],
        [-0.009, 0.31, 0.039, 0.036],
        [-0.014, 0.249, 0.037, 0.035],
        [-0.011, 0.178, 0.043, 0.038],
        [-0.006, 0.142, 0.048, 0.042],
        [0.035, 0.084, 0.05, 0.043],
        [0.068, 0.05, 0.042, 0.038],
      ]
  const shin = rings(
    m,
    rows.length,
    16,
    (k, a) => {
      const [dx, y, u, v] = rows[k]
      return [x + dx + step * (1 - y) + u * Math.cos(a), y, z * (1 - 0.07 * y) + v * Math.sin(a)]
    },
    dye
  )
  chain(shin, 16, [1, i, i + 1, i + 2], [0, 0.238, 0.528, 0.913])
  const sole = x + step + (hind ? 0.005 : 0.088)
  const rim = [
    [0.002, 0.001, 0.001],
    [0, 0.075, 0.033],
    [0.016, 0.087, 0.034],
    [0.043, 0.079, 0.031],
    [0.083, 0.051, 0.027],
    [0.101, 0.035, 0.02],
  ]
  for (const side of sides) {
    const toe = rings(
      m,
      rim.length,
      12,
      (j, a) => {
        const [y, w, r] = rim[j]
        const f = Math.sin(a)
        return [sole - 0.69 * y + w * f, y, z + side * (0.021 + 0.01 * f) + r * Math.cos(a)]
      },
      (u, y, v) =>
        umber
          .clone()
          .lerp(wine, 0.36 + 4 * y)
          .lerp(rose, 0.362 * ease(Math.abs(v - z), 0.029, 0.056))
    )
    bind(toe, i + 2)
  }
  return shin
}

function body(m, feet) {
  const trunk = rings(
    m,
    spine.length,
    24,
    (i, a) => {
      const [x, hi, lo, r, z = 0, turn = 0] = spine[i]
      const w = r * Math.sin(a)
      return [x - Math.sin(turn) * w, mix(lo, hi, 0.5 + 0.5 * Math.cos(a)), z + Math.cos(turn) * w]
    },
    dye
  )
  chain(trunk, 24, [1, 2, 3, 4], [11 / 21, 15 / 21, 18 / 21, 1])
  const holes = []
  const limbs = feet.map((foot, port) => {
    const { hind, d } = foot
    holes.push([d < 0 ? 13 : hind ? 5 : 6, hind ? 1 : 9, hind ? 6 : 5, hind ? 5 : 4])
    return { g: leg(m, foot), n: 16, cut: 0, port }
  })
  return skinCage(m, trunk, 24, 0, spine.length - 1, holes, limbs, (p, c) => {
    const { x, y, z } = p
    const shoulder = bell((x - 0.521 + 0.41 * (y - 1.169)) / 0.173) * bell((y - 1.189) / 0.335)
    const hock = bell((x + 0.715 - 0.217 * (y - 0.897)) / 0.179) * bell((y - 0.917) / 0.288)
    p.z += Math.sign(z) * ease(Math.abs(z), 0.142, 0.41) * (0.024 * shoulder + 0.026 * hock)
    const col = dye(x, y, z)
    c.set(col.r, col.g, col.b)
  })
}

// Take each fleck's normal and both joint weights from the skin. Pale
// points diminish towards the waist, dark drops swell over the shoulder.
function dapples(m, g) {
  const { position: p, normal: n, joints: j } = g.attributes
  const normal = new Vector3(),
    axis = new Vector3(0, 0, 1),
    q = new Quaternion()
  const centres = []
  for (let k = 0; k < p.count; k++) {
    const i = (k * 487) % p.count
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const dark = x > -0.025 + 0.126 * (y - 1.12)
    if (y < 0.65 + 0.074 * random(i, 2) || y > 1.823 || Math.abs(z) < 0.105 || x > 0.995) continue
    if (x > 0.631 && z > 0.461 && y < 1.029) continue
    normal.fromBufferAttribute(n, i)
    if (normal.z * Math.sign(z) < 0.12) continue
    const strength = dark ? ease(x, -0.121, 0.534) : ease(-x, 0.014, 0.759)
    if (random(i, 17) > 0.16 + 0.645 * strength) continue
    const at = new Vector3(x, y, z)
    const gap = dark ? 0.081 + 0.021 * random(i, 11) : 0.067 + 0.018 * random(i, 6)
    if (centres.some((v) => v.distanceToSquared(at) < gap * gap)) continue
    centres.push(at)
    const r = (dark ? 0.017 : 0.011) * (0.53 + 0.636 * strength) * (0.69 + 0.473 * random(i, 21))
    const tint = dark
      ? ink.clone().lerp(umber, 0.41 * random(i, 22))
      : glint.clone().lerp(blush, 0.16 * random(i, 12))
    const dot = m.oval(
      [0, 0, 0],
      [r, 1.31 * r, 0.65 * r],
      (_, v) =>
        tint
          .clone()
          .lerp(dark ? blush : wine, (dark ? 0.55 : 0.43) * ease(dark ? v : -v, 0.68 * r, 1.25 * r)),
      [],
      8
    )
    q.setFromUnitVectors(axis, normal)
    dot
      .rotateZ(0.39 + 0.26 * random(i, 5))
      .applyQuaternion(q)
      .translate(x, y, z)
    bind(dot, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

function bristles(m, back) {
  for (let k = 0; k < (m.world.cpu ? 85 : 153); k++) {
    const x = -0.901 + 1.84 * random(k, 36)
    const z = 0.119 * (random(k, 4) - 0.5) + 0.077 * ease(x, 0.82, 0.94)
    const y = back(x, -z, 0)
    if (!y) continue
    const front = ease(x, 0.366, 0.741)
    const length =
      (0.044 + 0.197 * front + 0.126 * ease(-x, 0.357, 0.635)) * (0.62 + 0.79 * random(k, 22))
    const rise = length * (0.29 + 0.736 * front)
    const sweep = length * (0.965 - 0.563 * ease(x, 0.587, 0.965))
    const path = [
      [x, y - 0.033, z],
      [x - 0.123 * sweep, y + 0.321 * rise, z],
      [x - 0.509 * sweep, y + 0.773 * rise, z + 0.016 * Math.cos(k)],
      [x - sweep, y + rise, z + 0.032 * Math.cos(k)],
    ]
    const hair = ink.clone().lerp(wine, (1 - 0.892 * front) * random(k, 12))
    bind(
      m.curl(path, [0.014, 0.012, 0.007, 0.0002], () => hair, 9, 5),
      1,
      2,
      ease(x, 0.647, 1.122)
    )
  }
}

function tail(m, back) {
  // The blue underside is visible below the black ridge, with a narrow
  // reflected streak above the dark lower edge.
  bind(
    m.oval(
      [-1.093, 0.898, 0],
      [0.136, 0.111, 0.144],
      (x, y, z) => {
        const shine = bell((x + 1.157 - 0.43 * (y - 0.932)) / 0.018) * bell((y - 0.938) / 0.043)
        return color(0x061127)
          .lerp(color(0x07536a), 0.88 * ease(y, 0.786, 0.986))
          .lerp(color(0x8fc4cb), shine)
      },
      [0, 0, 0.27],
      27
    ),
    1
  )
  const path = [
    [-1.001, 1.153, 0],
    [-1.128, 1.095, 0.009],
    [-1.286, 1.075, 0.021],
    [-1.463, 1.041, 0.034],
    [-1.598, 0.956, 0.037],
    [-1.756, 0.762, 0.051],
    [-1.935, 0.608, 0.086],
    [-2.027, 0.561, 0.097],
  ]
  const stem = m.curl(
    path,
    [0.082, 0.065, 0.064, 0.061, 0.047, 0.037, 0.021, 0.002],
    (x, y, z, i) => {
      const stride = m.world.cpu ? 7 : 13
      const t = (i % stride) / (stride - 1)
      return wine
        .clone()
        .lerp(rose, 0.286 + 0.287 * Math.sin(6.28 * t))
        .lerp(umber, ease(-x, 1.539, 2.01))
    },
    38,
    12
  )
  const ridge = m.curl(
    path.map(([x, y, z], i) => [x, y + [0.073, 0.052, 0.049, 0.047, 0.033, 0.02, 0.012, 0][i], z]),
    [0.034, 0.04, 0.04, 0.031, 0.022, 0.012, 0.008, 0.001],
    0x311b1c,
    38,
    9
  )
  for (const g of [stem, ridge]) bind(g, 10, 11, (x) => ease(-x, 1.258, 1.702))
  const bead = (x, y, z, r, bone) => {
    const g = m.oval(
      [x, y, z],
      [r, r, r],
      (u, v, w) => umber.clone().lerp(glint, ease(v, y - 0.72 * r, y + 0.25 * r)),
      [],
      11
    )
    bind(g, bone, bone === 10 ? 11 : bone, ease(-x, 1.258, 1.702))
  }
  const crest = surfaceSampler(ridge.clone().rotateX(Math.PI / 2), -0.08, 0.08)
  for (let k = 0; k < 10; k++) {
    const f = k / 9,
      x = -1.119 - 0.405 * f,
      z = 0.01 + 0.028 * f
    bead(x, crest(x, -z, 1.181 - 0.094 * f), z, 0.021 - 0.009 * f, 10)
  }
  for (let k = 0; k < 9; k++) {
    const f = k / 8,
      x = -1.095 + 0.185 * f ** 1.65
    bead(x, back(x, 0, 1.19) + 0.002, 0, 0.0195 - 0.007 * f, 1)
  }
}

const yaw = -2.777,
  eye = 0.784,
  reach = 0.644
const local = (u, v, w = 0) => [
  reach + Math.cos(yaw) * u + Math.sin(yaw) * w,
  eye + v,
  0.762 - Math.sin(yaw) * u + Math.cos(yaw) * w,
]
const poll = local(-0.171, 0.069)
const hinge = local(-0.037, -0.117)
const earRoot = (d) => local(-0.129, 0.107, 0.101 * d)
function profile(m, rows, dye) {
  return rings(
    m,
    rows.length,
    m.world.cpu ? 18 : 32,
    (i, a) => {
      const [x, hi, lo, w] = rows[i]
      return [x, mix(lo, hi, 0.5 + 0.5 * Math.cos(a)), w * Math.sin(a)]
    },
    dye
  )
}

function ear(m, d) {
  const first = m.shapes.length
  const at = (f, a) => {
    const w = (0.36 + 0.694 * Math.sin(Math.PI * f)) * (1 - f ** 3) + 0.003
    const t = w * Math.sin(a),
      c = Math.cos(a)
    const bowl = c > 0 ? 0.018 + 0.064 * t * t - 0.02 * w : 0.059 * c
    return [
      -0.129 - 0.281 * f + 0.76 * w * bowl,
      0.091 + 0.293 * f + 0.64 * w * bowl - 0.036 * t,
      d * (0.106 + 0.12 * f + 0.079 * t),
    ]
  }
  rings(
    m,
    20,
    24,
    (i, a) => at(i / 19, -d * a),
    (x, y, z, i) => {
      const t = (2 * Math.PI * (i % 24)) / 24
      const f = Math.floor(i / 24) / 19
      return rose
        .clone()
        .lerp(blush, 0.837)
        .lerp(wine, 0.91 * ease(Math.cos(t), 0.165, 0.896))
        .lerp(umber, 0.68 * bell((f - 0.39) / 0.27) * ease(Math.cos(t), 0.37, 0.81))
    }
  )
  for (const sign of sides) {
    const line = Array.from({ length: 10 }, (_, j) => at(j / 9, 1.21 * sign))
    m.curl(line, [0.004, 0.014, 0.011, 0.007, 0.0003], 0xffe0b9, 13, 5)
  }
  assign(m, first, d < 0 ? 6 : 7)
}

function face(m) {
  const first = m.shapes.length
  const skull = profile(
    m,
    [
      [-0.354, 0.051, 0.05, 0.001],
      [-0.305, 0.162, -0.067, 0.119],
      [-0.225, 0.196, -0.134, 0.169],
      [-0.153, 0.196, -0.179, 0.187],
      [-0.074, 0.164, -0.191, 0.182],
      [-0.014, 0.123, -0.19, 0.165],
      [0.056, 0.068, -0.19, 0.149],
      [0.117, 0.011, -0.196, 0.129],
      [0.19, -0.053, -0.211, 0.104],
      [0.257, -0.107, -0.236, 0.098],
      [0.333, -0.156, -0.269, 0.087],
      [0.396, -0.174, -0.271, 0.072],
      [0.439, -0.175, -0.25, 0.052],
      [0.45, -0.211, -0.212, 0.001],
    ],
    (x, y, z) => {
      const blaze = bell(z / 0.074) * ease(y + 0.66 * x, -0.096, 0.094)
      const socket = bell(x / 0.078) * bell(y / 0.053) * ease(Math.abs(z), 0.079, 0.145)
      return rose
        .clone()
        .lerp(blush, 0.42 + 0.359 * blaze + 0.205 * ease(x, 0.157, 0.405))
        .lerp(wine, 0.55 * socket + 0.619 * (1 - ease(y + 0.36 * x, -0.17, -0.082)))
    }
  )
  join(skull, [-0.212, 0.06, 0], [0.177, 0.196, 0.179])
  const skin = surfaceSampler(skull, -0.282, 0.199)
  for (const d of sides) {
    const lid = (line, w, col) =>
      m.curl(
        line.map(([x, y, h]) => [x, y, d * (skin(x, y, 0.153) + h)]),
        w,
        col,
        13,
        6
      )
    lid(
      [
        [-0.082, 0.045, -0.005],
        [-0.025, 0.053, 0.004],
        [0.027, 0.031, 0.003],
        [0.08, -0.036, -0.004],
      ],
      [0.001, 0.014, 0.011, 0.001],
      0xffdbbb
    )
    lid(
      [
        [-0.061, 0.012, 0],
        [-0.016, -0.022, 0.004],
        [0.021, -0.032, 0.004],
        [0.057, -0.027, 0],
      ],
      [0.001, 0.01, 0.009, 0.001],
      0xbf7361
    )
    const start = m.shapes.length,
      z = skin(0, 0, 0.157)
    m.oval([0, 0, d * z], [0.053, 0.024, 0.02], 0x4f261d, [0, 0.342 * d, -0.49], 17)
    m.oval([0.006, -0.003, d * (z + 0.01)], [0.033, 0.021, 0.015], 0x1b1010, [0, 0.324 * d, -0.47], 15)
    m.oval([0.015, 0.003, d * (z + 0.022)], [0.006, 0.005, 0.004], 0xffedcd, [], 9)
    lid(
      [
        [-0.061, 0.035, 0],
        [-0.021, 0.025, 0.015],
        [0.013, 0.013, 0.018],
        [0.049, -0.023, 0.004],
      ],
      [0.001, 0.009, 0.008, 0.001],
      0x46201b
    )
    assign(m, start, d < 0 ? 8 : 9)
    ear(m, d)
    lid(
      [
        [0.106, -0.17, 0],
        [0.188, -0.193, 0.003],
        [0.268, -0.219, 0.004],
        [0.361, -0.243, 0.002],
        [0.409, -0.238, 0],
      ],
      [0.001, 0.005, 0.006, 0.004, 0.001],
      0x662f29
    )
  }
  m.oval(
    [0.434, -0.212, 0],
    [0.026, 0.043, 0.078],
    (x, y) => wine.clone().lerp(rose, ease(y, -0.212, -0.172)),
    [0, 0, -0.357],
    20
  )
  for (const d of sides) {
    m.oval([0.451, -0.211, 0.041 * d], [0.011, 0.02, 0.014], 0x421c16, [d * 0.4, d * -0.28, -0.357], 13)
    m.oval([0.449, -0.191, 0.032 * d], [0.005, 0.004, 0.014], 0xfec6a9, [0, d * -0.24, 0], 9)
  }
  assign(m, first, 4)
  const jaw = m.shapes.length
  profile(
    m,
    [
      [-0.169, -0.102, -0.143, 0.103],
      [-0.078, -0.093, -0.192, 0.148],
      [0.026, -0.108, -0.218, 0.132],
      [0.135, -0.143, -0.229, 0.103],
      [0.233, -0.186, -0.257, 0.089],
      [0.321, -0.223, -0.284, 0.077],
      [0.375, -0.238, -0.282, 0.064],
      [0.421, -0.248, -0.266, 0.034],
      [0.426, -0.264, -0.265, 0.001],
    ],
    (x, y) =>
      wine
        .clone()
        .lerp(rose, 0.53)
        .lerp(blush, 0.52 * ease(x, 0.097, 0.322))
        .lerp(umber, 0.81 * ease(y + 0.33 * x, -0.148, -0.103))
  )
  assign(m, jaw, 5)
  placeParts(m, first, local(0, 0), [0, yaw, 0])
}

export function rosy(m, beast) {
  m.shapes = []
  const hide = body(m, beast.feet)
  const back = surfaceSampler(hide.clone().rotateX(Math.PI / 2), -0.17, 0.17)
  dapples(m, hide)
  bristles(m, back)
  // Under the four feet the hair is brushed flat against the hide.
  // Keep the low relief and the full length of the surrounding crest.
  for (const g of m.shapes.slice(1)) {
    const p = g.attributes.position
    let changed = false
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (y < 1.7 || Math.abs(z) > 0.16) continue
      const gap = Math.min(
        Math.max(Math.abs(x + 0.29) - 0.069, Math.abs(z + 0.045) - 0.091),
        Math.max(Math.abs(x - 0.305) - 0.071, Math.abs(z - 0.055) - 0.092)
      )
      if (gap > 0.03) continue
      const h = back(x, -z, y)
      if (y < h) continue
      p.setY(i, h + (y - h) * ease(gap, -0.001, 0.03))
      changed = true
    }
    if (changed) g.computeVertexNormals()
  }
  beast.ridge = (x, z) => back(x, -z)
  tail(m, back)
  face(m)
  beast.kind = 'boar'
  beast.bounds = [
    [0.97, 0.616, 0.335, 1.39],
    [0.46, 0.74, 0.241, 1.18],
    [-0.3, -0.255, 0.37, 1.84],
    [-0.17, 0.287, 0.353, 1.86],
  ]
  beast.eye = eye
  beast.reach = reach
  beast.voice = ['grunt', 12.6, 0.239, 27.4, 1.081]
  beast.voiceCue = [27.4, 5.46]
  beast.voiceJoint = 4
  beast.voicePoint = local(0.428, -0.221)
}

export function react(a, t) {
  const { b, beast, phase, id } = a
  const [period, cue] = beast.voiceCue
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * beast.voice[4] * cueSpeed(id, cycle)
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.grunt[2]
  const note = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const breath = pulse(s, -0.68, -0.21, 0.045, 0.235)
  const call = pulse(s, -0.11, 0.174, 2.127, 2.617)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1
  const sway = gait * Math.sin(step)
  const rise = gait * Math.cos(2 * step)
  const turn = drift(t, id, 41, 2.762)
  const sniff = pulse((t + phase) % 7.02, 1.34, 2.151, 2.833, 3.785) * (1 - call)
  pivot(b[2], b[1], [0.72, 1.123, 0.069], 0.023 * sway, 0.063 * turn, -0.048 * rise + 0.063 * call)
  pivot(b[3], b[2], [1.101, 0.956, 0.406], 0.059 * rise - 0.044 * note, 0.077 * turn, 0.074 * sniff)
  // The local forward axis now points back down the flank. Reverse
  // the pitch at the poll and jaw so the nose lifts with each grunt.
  pivot(
    b[4],
    b[3],
    poll,
    0.042 * turn - 0.036 * note,
    0.104 * turn + 0.065 * call,
    0.036 * rise + 0.134 * sniff + 0.063 * breath - 0.131 * call - 0.065 * note
  )
  const open = 0.129 * note + 0.014 * call + 0.012 * sniff
  pivot(b[5], b[4], hinge, -Math.sin(yaw) * open, 0, -Math.cos(yaw) * open)
  const close = 0.947 * blink(t, id + 33)
  for (const d of sides) {
    const flick = pulse((t + phase + 0.32 * d) % (4.41 + 0.31 * d), 0.138, 0.259, 0.359, 0.584)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      earRoot(d),
      -0.208 * d * flick,
      d * (0.254 * flick - 0.112 * breath),
      0.121 * note + 0.116 * flick
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - close, 1)
      .setPosition(0, eye * close, d * 0.012 * close)
      .premultiply(b[4])
  }
  pivot(
    b[10],
    b[1],
    [-1.054, 1.123, 0],
    0,
    0.081 * sway + 0.094 * Math.sin(1.621 * t + phase),
    0.037 * rise - 0.051 * call
  )
  pivot(
    b[11],
    b[10],
    [-1.492, 1.035, 0.034],
    0.124 * sway,
    0.215 * Math.sin(t * 1.621 + phase - 0.81) + 0.137 * call,
    0.067 * sniff - 0.072 * note
  )
}
