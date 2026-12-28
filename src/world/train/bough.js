import { cueSpeed } from '../events.js'
import { CatmullRomCurve3, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const milk = color(0xfff8da),
  straw = color(0xe2c577),
  russet = color(0xb68255),
  ash = color(0x9c9783),
  coffee = color(0x524030)
const nose = 24,
  fringe = 25,
  flag = 26
const pitch = 0.52

// Preserve the saddle and the limbs, shading the short hair as it turns
// over the shoulder and changing to longer cream strokes below the cheek.
function fleece(g, bib) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const ripple = Math.cos(32 * y + 11 * z + 3 * Math.sin(x * 7)) * Math.sin(51 * x + 19 * y)
    const throat = ease(y, 1.77, 2.29)
    // Tuck the nape under the skull. Only the top of the neck narrows,
    // leaving room for the two pointed locks on its rear edge.
    if (y > 1.73 && x > 0.46) {
      const t = ease(y, 1.73, 2.277)
      const poll = ease(y, 2.141, 2.401)
      p.setXYZ(i, x + (1.119 - x) * 0.29 * t, y - 0.116 * poll, z * (1 - 0.14 * t))
    }
    const blade = bell((x - 0.57 + 0.32 * (y - 1.33)) / 0.122) * bell((y - 1.334) / 0.312)
    const thigh = bell((x + 0.751 - 0.33 * (y - 1.29)) / 0.191) * bell((y - 1.204) / 0.34)
    const hock = bell((y - 0.447) / 0.096)
    const stocking = 1 - ease(y + 0.032 * ripple, 0.18, 0.69)
    const loin = bell((x + 0.381) / 0.19) * bell((y - 1.209) / 0.203)
    const under = bell((y - 0.923 + 0.024 * x) / 0.122) * bell(x / 0.625)
    const cord = bell((x - 0.928 - 0.36 * (y - 1.92)) / 0.063) * throat
    dye
      .fromBufferAttribute(c, i)
      .lerp(milk, 0.32 + 0.31 * thigh + 0.3 * blade)
      .lerp(ash, clamp(0.29 * loin + 0.36 * under + 0.33 * stocking + 0.15 * hock + 0.39 * throat))
      .lerp(russet, 0.28 * throat + 0.14 * cord)
      .multiplyScalar(1 + 0.046 * ripple + 0.055 * (thigh + blade))
    if (bib) dye.lerp(milk, 0.39 + 0.19 * ripple)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// Transverse sections of the muzzle in its own upturned frame. The
// lower edge of the upper lip follows the rising corners of the mouth.
function profile(m, rows, paint) {
  const path = new CatmullRomCurve3(rows.map(([x, top, bottom]) => new Vector3(x, top, bottom)))
  const widths = new CatmullRomCurve3(rows.map(([x, , , w]) => new Vector3(x, w, 0)))
  const n = rows.length * 3
  const slices = Array.from({ length: n + 1 }, (_, i) => [path.getPoint(i / n), widths.getPoint(i / n).y])
  return rings(
    m,
    n + 1,
    32,
    (i, a) => {
      const [{ x, y: top, z: bottom }, w] = slices[i]
      const t = Math.sin(a)
      const y = top + ((bottom - top) * (1 + t)) / 2
      const orbit = bell(x / 0.063) * bell(y / 0.041)
      return [x, y, w * Math.cos(a) * (1 - 0.052 * orbit + 0.08 * t * ease(x, 0.179, 0.35))]
    },
    paint
  )
}

function face(m) {
  const skull = profile(
    m,
    [
      [-0.232, -0.026, -0.03, 0.003],
      [-0.204, 0.065, -0.129, 0.083],
      [-0.135, 0.111, -0.199, 0.142],
      [-0.048, 0.125, -0.217, 0.169],
      [0.025, 0.123, -0.211, 0.164],
      [0.108, 0.097, -0.161, 0.133],
      [0.198, 0.075, -0.099, 0.101],
      [0.286, 0.072, -0.069, 0.081],
      [0.35, 0.075, -0.059, 0.079],
      [0.405, 0.061, -0.046, 0.065],
      [0.441, 0.029, -0.037, 0.043],
      [0.451, -0.008, -0.012, 0.001],
    ],
    (x, y, z) => {
      const grain = Math.cos(150 * y - 23 * x + 19 * z) * Math.sin(63 * x - 9 * z)
      const bridge = ease(x, -0.123, 0.163)
      const mask = bell((x - 0.058) / 0.259) * bell((y - 0.006) / 0.19)
      const orbit = bell(x / 0.076) * bell(y / 0.055)
      const blaze = bell((z + 0.007 * grain) / 0.058) * ease(y, 0.027, 0.085)
      return color(0xbab096)
        .lerp(russet, 0.86 * mask)
        .lerp(straw, 0.76 * ease(y + 0.041 * bridge, -0.067, 0.11))
        .lerp(milk, clamp(0.86 * ease(x + 0.017 * grain, 0.252, 0.462) + 0.37 * blaze))
        .lerp(coffee, 0.64 * orbit)
        .multiplyScalar(1 + 0.079 * grain)
    }
  )
  bind(skull, 4, nose, (x, y, z) => ease(x, 0.287, 0.361) * ease(Math.abs(z), 0.013, 0.057))
  const skin = surfaceSampler(skull, -0.18, 0.11)
  const chin = profile(
    m,
    [
      [0.042, -0.121, -0.127, 0.001],
      [0.111, -0.077, -0.168, 0.091],
      [0.224, -0.057, -0.157, 0.079],
      [0.333, -0.057, -0.133, 0.073],
      [0.401, -0.043, -0.113, 0.059],
      [0.427, -0.059, -0.089, 0.029],
      [0.431, -0.072, -0.074, 0.002],
    ],
    (x, y, z) =>
      color(0xaa8766)
        .lerp(milk, 0.65 * ease(x, 0.16, 0.435))
        .lerp(coffee, 0.79 * ease(y - 0.109 * x, -0.122, -0.089))
        .multiplyScalar(1 + 0.06 * Math.cos(166 * z - 22 * x))
  )
  bind(chin, 5)
  bind(m.oval([0.318, -0.077, 0], [0.115, 0.024, 0.063], 0x623d31, [0, 0, 0.148]), 5)
  for (const d of [-1, 1]) {
    // Dark, narrow eye with a golden lower crescent, a taper at either
    // canthus, and a single light on the cornea below the upper lashes.
    const first = m.shapes.length
    const at = (t, v, raise = 0) => {
      const x = t * 0.049,
        y = 0.019 * t + v * (1 - t * t) ** 0.82
      return [x, y, d * (skin(x, y, 0.16) + 0.004 + 0.011 * (1 - t * t) + raise)]
    }
    rings(
      m,
      23,
      16,
      (i, a) => at(i / 11 - 1, 0.023 * Math.sin(a), -d * 0.008 * Math.cos(a)),
      (x, y, z) => color(0x261d17).lerp(color(0x90622c), 0.81 * bell((y - 0.37 * x + 0.017) / 0.006))
    )
    const dot = at(0, 0, 0.007)
    m.oval(dot, [0.025, 0.014, 0.005], 0x171714, [0, d * 0.043, 0.36], 16)
    m.oval(at(0.176, 0.006, 0.014), [0.004, 0.0031, 0.004], 0xfff3c9, [], 9)
    for (const j of [-1, 1]) {
      const edge = Array.from({ length: 15 }, (_, i) => at(i / 7 - 1, 0.022 * j, 0.004))
      m.curl(edge, [0.0003, 0.003, j > 0 ? 0.005 : 0.002, 0.0005], j > 0 ? 0x352119 : 0x997046, 18, 6)
      if (j > 0)
        for (let k = 0; k < 7; k++) {
          const [x, y, z] = edge[2 + k]
          m.curl(
            [
              [x, y, z],
              [x - 0.006, y + 0.004, z + 0.008 * d],
              [x - 0.009, y + 0.012, z + 0.013 * d],
            ],
            [0.0016, 0.001, 0.0001],
            0x49372b,
            5,
            4
          )
        }
    }
    assign(m, first, d < 0 ? 8 : 9)
    const ridge = Array.from({ length: 12 }, (_, i) => {
      const x = -0.084 + i * 0.014,
        y = 0.049 + 0.012 * Math.cos(28 * x) + 0.152 * x
      return [x, y, d * (skin(x, y, 0.132) - 0.003)]
    })
    m.curl(ridge, [0.001, 0.009, 0.014, 0.007, 0.0002], 0xd4a661, 17, 7)
    const lip = Array.from({ length: 17 }, (_, i) => {
      const x = 0.198 + i * 0.014,
        y = -0.102 + 0.041 * Math.sin(i * 0.098)
      return [x, y, d * (0.067 - 0.021 * (i / 16) ** 6)]
    })
    bind(m.curl(lip, [0.001, 0.006, 0.004, 0.001], 0x72533a, 21, 5), 5)
    const start = m.shapes.length
    const ala = Array.from({ length: 9 }, (_, i) => {
      const x = 0.334 + i * 0.009,
        y = 0.018 + 0.015 * Math.sin(i * 0.32)
      return [x, y, d * (skin(x, y, 0.061) + 0.002)]
    })
    m.curl(ala, [0.0003, 0.005, 0.008, 0.006, 0.001], 0x61462b, 17, 8)
    m.curl(
      ala.map(([x, y, z]) => [x, y + 0.009, z - 0.002 * d]),
      [0.001, 0.006, 0.008, 0.004, 0.001],
      0xf7e4ac,
      15,
      6
    )
    for (let i = 0; i < 14; i++) {
      const x = 0.286 + 0.115 * random(i, 32),
        y = -0.017 - 0.022 * random(i, 41)
      const z = d * skin(x, y, 0.069)
      m.oval([x, y, z], [0.003, 0.002, 0.002], 0xaa7e54, [], 6)
      const u = 0.051 * random(i, 56)
      m.curl(
        [
          [x, y, z],
          [x + u * 0.75, y - 0.011, z + 0.039 * d],
          [x + u, y - 0.034 - 0.036 * random(i, 2), z + d * (0.082 + u)],
        ],
        [0.0012, 0.0008, 0.0001],
        i % 3 ? 0xffefbe : 0x927359,
        7,
        4
      )
    }
    for (const g of m.shapes.slice(start)) bind(g, 4, nose, (x) => ease(x, 0.287, 0.361))
  }
}

// The ears hang in two pale, unequal points. The rolled edge is light
// against the thin dark fold directly underneath it.
function pinna(m, d, root) {
  const start = m.shapes.length
  const point = (t, a) => {
    const width = 0.19 * (1 - t) + Math.sin(Math.PI * t) ** 0.84
    const u = Math.sin(a) * width,
      v = Math.cos(a) * width
    return [
      root[0] - t * (0.216 + 0.021 * d) + 0.04 * u,
      root[1] - (0.084 - 0.043 * d) * t - 0.056 * u - 0.021 * Math.sin(Math.PI * t),
      root[2] + d * (0.151 * t + 0.021 * v + 0.024 * u * u),
    ]
  }
  rings(
    m,
    19,
    18,
    (i, a) => point(i / 18, -d * a),
    (x, y, z, i) => {
      const a = (TAU * (i % 18)) / 18
      return color(0xefe5bf)
        .lerp(ash, 0.6 * ease(Math.sin(-d * a), 0.38, 1))
        .lerp(russet, 0.32 * ease(Math.cos(a), 0.26, 1))
    }
  )
  for (const j of [-1, 1]) {
    const edge = Array.from({ length: 15 }, (_, i) => point(i / 14, 1.12 * j))
    m.curl(edge, [0.003, 0.01, 0.007, 0.0001], j < 0 ? 0xffefcb : 0xb2a587, 18, 7)
    for (let k = 1; k <= 8; k++) {
      const t = 0.066 * k + 0.091
      const [x, y, z] = point(t, 1.13 * j)
      m.curl(
        [
          [x, y, z],
          [x - 0.017, y + 0.007 * j, z + 0.006 * d],
          [x - 0.041, y + 0.014 * j, z + 0.016 * d],
        ],
        [0.001, 0.003, 0.0001],
        0xf7e6bd,
        6,
        4
      )
    }
  }
  assign(m, start, d < 0 ? 6 : 7)
}

// A single pale shaft in front of the near shoulder. Each pair of
// unequal thorns starts on the shaft, including the two just at its foot.
function antler(m) {
  const start = m.shapes.length
  const path = [
    [0.956, 2.271, -0.039],
    [0.916, 2.362, -0.179],
    [0.884, 2.561, -0.372],
    [0.828, 2.803, -0.441],
    [0.778, 2.982, -0.448],
    [0.723, 3.198, -0.441],
    [0.658, 3.413, -0.436],
    [0.597, 3.611, -0.447],
    [0.532, 3.763, -0.435],
    [0.49, 3.939, -0.419],
    [0.438, 4.178, -0.399],
  ]
  const dye = (x, y, z) => {
    const line = Math.cos(154 * y + 31 * z + 2 * Math.sin(37 * x))
    return color(0xfff7d7)
      .lerp(straw, 0.184 + 0.127 * line)
      .lerp(ash, 0.19 + 0.11 * Math.sin(93 * x + 27 * y - 73 * z))
      .multiplyScalar(1.03 + 0.041 * line)
  }
  m.curl(path, [0.044, 0.028, 0.023, 0.021, 0.017, 0.015, 0.012, 0.01, 0.002], dye, 82, 13)
  const forks = [
    [0.082, 0.144, 0.137, 0.063],
    [0.115, 0.181, 0.049, 0.032],
    [0.119, 0.165, 0, 0],
    [0.129, 0.19, 0.134, 0.093],
    [0.101, 0.199, 0.147, 0.14],
    [0.076, 0.188, 0.141, 0.129],
    [0.092, 0.142, 0.123, 0.079],
    [0.085, 0.164, 0.142, 0.12],
    [0.089, 0.151, 0.101, 0.081],
  ]
  forks.forEach(([left, up, right, rise], i) => {
    const [x, y, z] = path[i + 1]
    for (const d of [-1, 1]) {
      const u = d < 0 ? -right : left,
        v = d < 0 ? rise : up
      if (!u) continue
      const w = -0.021 * d + 0.028 * Math.sin(3.88 * i + d)
      const r = 0.014 - 0.0007 * i
      m.curl(
        [
          [x, y, z],
          [x + 0.44 * u, y + 0.55 * v, z + w * 0.58],
          [x + u, y + v, z + w],
        ],
        [r, r * 0.73, r * 0.48, 0.0006],
        dye,
        11,
        7
      )
    }
  })
  assign(m, start, 4)
}

// Two locks curl back towards the breast below the near ear.
function beard(m) {
  for (let k = 0; k < 3; k++) {
    const root = [0.871 - 0.037 * k, 2.162 - 0.084 * k, -0.086 + 0.061 * k]
    const path = [
      root,
      [0.733 - 0.041 * k, 2.066 - 0.086 * k, root[2] - 0.009],
      [0.652 - 0.049 * k, 1.969 - 0.102 * k, root[2] - 0.014],
      [0.597 - 0.049 * k, 1.856 - 0.076 * k, root[2] - 0.021],
      [0.539 - 0.057 * k, 1.794 - 0.073 * k, root[2] - 0.01],
    ]
    const start = m.shapes.length
    m.curl(path, [0.034, 0.052, 0.03, 0.019, 0.001], 0xe4d9b7, 19, 9)
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399,
        r = 0.032 + 0.017 * random(i, k)
      const strand = path.map(([x, y, z], j) => {
        const f = j / 4,
          s = r * (1 - f ** 1.42)
        return [
          x + s * Math.sin(a) - 0.012 * Math.sin(4 * f + a),
          y + f * (0.062 * random(i, 8) - 0.032),
          z + s * Math.cos(a) + 0.012 * Math.cos(6 * f + a),
        ]
      })
      m.curl(strand, [0.003, 0.008, 0.006, 0.003, 0.0001], i % 3 ? 0xf7edce : 0xc5bda2, 12, 4)
    }
    for (const g of m.shapes.slice(start)) bind(g, 3, fringe, (x, y) => ease(2.08 - y, 0.01, 0.339))
  }
}

const dock = [-1.004, 1.459, 0],
  bend = [-1.519, 2.108, -0.092],
  tip = [-2.047, 2.331, -0.076]
function tail(m) {
  const path = [
    dock,
    [-1.174, 1.572, -0.026],
    [-1.362, 1.824, -0.074],
    bend,
    [-1.669, 2.272, -0.108],
    [-1.864, 2.351, -0.107],
    tip,
    [-2.205, 2.287, -0.036],
    [-2.308, 2.343, -0.011],
    [-2.326, 2.497, 0.018],
    [-2.274, 2.662, 0.028],
  ]
  const radius = [0.033, 0.026, 0.024, 0.036, 0.061, 0.079, 0.088, 0.071, 0.042, 0.016, 0.001]
  const start = m.shapes.length
  m.curl(
    path,
    radius,
    (x, y, z) =>
      color(0xfbf5d6).lerp(ash, 0.73 * ease(-x, 2.071, 2.362) + 0.089 * Math.cos(102 * y + 84 * x)),
    57,
    13
  )
  for (let i = 0; i < 29; i++) {
    const a = i * 2.399
    const strand = path.map(([x, y, z], j) => {
      const f = j / 10,
        w = a + 1.85 * f + 0.3 * Math.sin(a + 5 * f)
      const r = radius[j] * (0.81 + 0.166 * random(i, 91))
      const slope = 0.48 + 1.89 * ease(f, 0.32, 0.756) - 3.079 * ease(f, 0.756, 1)
      return [
        x + r * Math.sin(w) * Math.cos(slope) + 0.042 * f ** 6 * Math.cos(w),
        y + r * Math.sin(w) * Math.sin(slope) - 0.13 * f ** 5 * random(i, 2),
        z + r * Math.cos(w),
      ]
    })
    m.curl(
      strand,
      [0.002, 0.004, 0.009, 0.014, 0.006, 0.0003],
      (x, y, z) => milk.clone().lerp(ash, 0.78 * ease(-x, 2.11, 2.365) + 0.17 * Math.cos(a)),
      37,
      5
    )
  }
  for (const g of m.shapes.slice(start)) {
    const { position: p, joints: j } = bind(g, 10, 11, (x) => ease(-x, 1.299, 1.759)).attributes
    for (let i = 0; i < p.count; i++) {
      const x = -p.getX(i)
      if (x > 1.76) j.setXYZ(i, 11, flag, Math.round(255 * ease(x, 1.839, 2.228)))
    }
  }
}

export function bough(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints.getX(0)
    if (j === 1 || j === 2) fleece(g, j === 2)
    return j < 4 || j >= 12
  })
  const first = m.shapes.length
  const frame = new Matrix4().makeRotationZ(pitch).setPosition(beast.reach, beast.eye, 0)
  const local = (...v) => new Vector3(...v).applyMatrix4(frame).toArray()
  face(m)
  assign(m, first, 4)
  for (const g of m.shapes.slice(first)) g.applyMatrix4(frame)
  beast.ears = [-1, 1].map((d) => {
    const root = [0.942, 2.169 + 0.017 * d, 0.114 * d]
    pinna(m, d, root)
    return root
  })
  beast.hinge = local(0.078, -0.109, 0)
  beast.voice = ['huff', 9.1, 0.137, 26.4, 1.094]
  beast.voiceCue = [26.4, 7.74]
  beast.voicePoint = local(0.369, 0.018, 0)
  beast.voiceJoint = 4
  antler(m)
  beard(m)
  tail(m)
}

export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voiceCue: [period, cue],
  } = beast
  const s = t % period,
    cycle = Math.floor(t / period)
  const u = (s - cue) * voice[4] * cueSpeed(id, cycle)
  const held =
    pulse((s + 1.4) % period, 0.31, 1.16, 1.72, 2.89) +
    pulse(s, cue - 1.146, cue - 0.137, cue + 0.447, cue + 1.91)
  const note = 0.57 * pulse(u, 0.129, 0.332, 0.411, 0.609) + pulse(u, 0.893, 1.078, 1.159, 1.516)
  const breath = 0.5 + 0.5 * Math.sin(1.885 * t + phase)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = (a.gaitWeight ?? 1) * (1 - held * 0.83)
  const nod = gait * Math.sin(2 * step + 0.39)
  const listen = drift(t, id, 28, 3.601)
  // Limit the accumulated roll of neck and poll. At full reach a small
  // turn of the head describes a long arc at the end of the branch.
  pivot(b[2], b[1], [0.528, 1.383, 0], 0, 0.024 * listen, -0.041 * (1 - held) + 0.021 * nod)
  pivot(b[3], b[2], [0.89, 1.774, 0], 0, 0.009 * listen, 0.023 * (breath - 0.5) + 0.014 * nod)
  pivot(
    b[4],
    b[3],
    [reach - 0.089, eye - 0.071, 0],
    0.009 * drift(t, id, 42, 2.591),
    0.032 * listen,
    -0.173 * (1 - held) + 0.021 * nod - 0.035 * note + 0.026 * drift(t, id, 3, 3.152)
  )
  pivot(b[5], b[4], beast.hinge, 0, 0, -0.007 * breath - 0.038 * note)
  const flare = 0.028 * breath + 0.047 * held + 0.16 * note
  const [x, y] = beast.voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + flare, 1 + flare)
    .setPosition(-x * flare, -y * flare, 0)
    .premultiply(b[4])
  const shut = Math.max(blink(t, id + 33), 0.38 * pulse(u, 0.932, 1.087, 1.143, 1.299))
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.077 + 0.625 * d), 0.24, 0.358, 0.436, 0.734)
    const tilt = drift(t, id, 16 + d, 1.781)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      beast.ears[d < 0 ? 0 : 1],
      d * (0.273 * flick + 0.096 * tilt),
      d * (0.27 * tilt - 0.397 * flick),
      0.128 * note - 0.243 * flick + 0.081 * nod
    )
    // Close perpendicular to the oblique lid, preserving its two corners.
    const alpha = pitch + 0.369,
      c = Math.cos(alpha),
      s = Math.sin(alpha),
      h = 0.953 * shut
    const off = (eye * c - reach * s) * h
    b[d < 0 ? 8 : 9]
      .set(
        1 - h * s * s,
        h * s * c,
        0,
        -off * s,
        h * s * c,
        1 - h * c * c,
        0,
        off * c,
        0,
        0,
        1,
        -d * 0.008 * shut,
        0,
        0,
        0,
        1
      )
      .premultiply(b[4])
  }
  pivot(
    b[fringe],
    b[3],
    [0.812, 2.047, 0],
    0.064 * listen,
    0,
    0.063 * nod - 0.059 * note + 0.035 * Math.sin(3.37 * t)
  )
  const wag = pulse((t + phase) % 6.87, 1.04, 1.69, 2.973, 4.18)
  pivot(
    b[10],
    b[1],
    dock,
    0,
    (0.054 + 0.094 * wag) * Math.sin(2.74 * t + phase),
    -0.031 * nod + 0.018 * listen
  )
  pivot(
    b[11],
    b[10],
    bend,
    0,
    (0.051 + 0.094 * wag) * Math.sin(2.74 * t + phase - 0.89),
    0.041 * Math.sin(3.22 * t)
  )
  pivot(
    b[flag],
    b[11],
    tip,
    0.101 * Math.sin(2.74 * t + phase - 1.74),
    0.123 * listen,
    0.09 * Math.sin(3.22 * t - 0.849)
  )
}
