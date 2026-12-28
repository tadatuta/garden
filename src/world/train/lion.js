import { cueSpeed } from '../events.js'
import { clearHead } from '../footing.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { join, rings, surfaceSampler } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const sides = [-1, 1]
const reach = 1.346,
  eye = 1.938
const gold = color(0xd5b677),
  wheat = color(0xffe4ae),
  amber = color(0xb1803f),
  chestnut = color(0x865926),
  earth = color(0x4a321c),
  ink = color(0x231912)

function maneDye(x, y, z) {
  const streak = Math.cos(71 * x - 76 * y + 2 * Math.sin(y * 15 + 6 * z))
  const light = bell((y - 1.376) / 0.36) * bell((x - 0.511) / 0.39)
  return chestnut
    .clone()
    .lerp(earth, 0.69 * ease(y, 1.42, 2.02) + 0.28 * ease(x, 0.69, 1.17))
    .lerp(amber, 0.53 * light)
    .multiplyScalar(0.98 + 0.081 * streak)
}

// The loin rises into the haunch. Keep the saddle surface unchanged and
// carry the shoulder forward into a broad, low nape beneath the fish.
function body(g) {
  const { position: p, color: c } = g.attributes
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.279, 0.715) * ease(y, 1.504, 2.385)
    x += 0.122 * neck
    y -= 0.298 * neck
    // Smooth out the horse's high withers where they meet the lowered neck.
    const ridge = ease(x, 0.237, 0.434) * (1 - ease(x, 0.574, 0.858))
    y += ridge * ease(y, 1.568, 1.746) * (1.839 + 0.11 * (x - 0.5) - y) * 0.89
    z *= 1 + 0.342 * neck + 0.115 * ease(x, 0.28, 0.65) * bell((y - 1.432) / 0.343)
    const hip = bell((x + 0.746) / 0.251) * bell((y - 1.11) / 0.357)
    z *= 1 + 0.074 * hip * (1 - ease(x, -0.65, -0.39))
    const waist = bell((x + 0.306) / 0.293) * (1 - ease(y, 0.845, 1.269))
    y += 0.081 * waist
    const front = x > 0.21
    if (y < 0.734) {
      const d = Math.sign(z)
      const u = 1 - ease(y, 0.179, 0.721)
      const axis = front
        ? 0.64 + d * 0.124 * (1 - y / 1.29)
        : -0.696 - d * 0.117 * (1 - y / 1.29) - 0.145 * ease(y, 0.051, 0.413)
      x += u * (0.44 * (x - axis) + 0.034)
      z += u * 0.63 * (z - d * 0.235 * (1.12 - (0.17 * y) / 1.29))
    }
    const edge = x - 0.218 * (y - 1.25) + 0.032 * Math.sin(51 * y + 17 * x)
    const bib = ease(edge, 0.102, 0.405) * ease(y, 0.781, 1.163)
    const pale = bell((y - 0.981) / 0.185) * bell(x / 0.732)
    const glint = bell((x + 0.824 - 0.292 * (y - 1.25)) / 0.098) * bell((y - 1.306) / 0.29)
    const leg = 1 - ease(y, 0.165, front ? 1.14 : 0.87)
    const dye = gold
      .clone()
      .lerp(wheat, 0.61 * glint + 0.42 * pale)
      .lerp(amber, 0.24 * hip + 0.28 * waist)
      .lerp(front ? chestnut : amber, leg)
      .lerp(maneDye(x, y, z), bib)
      .multiplyScalar(1 + 0.037 * Math.cos(38 * x + 7 * y) * Math.sin(21 * y + z * 16))
    p.setXYZ(i, x, y, z)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  join(g, [1.146, 1.842, 0], [0.243, 0.251, 0.26])
}

// The long locks fall diagonally back across the ribs. Break up each
// broad patch of brown with narrow, interrupted strokes of reflected gold.
function mane(m, g) {
  const flank = surfaceSampler(g, 0.82, 2.1)
  const breast = surfaceSampler(g, 0.9, 2.1, 0)
  for (const d of sides) {
    const n = m.world.cpu ? 64 : 124
    for (let k = 0; k < n; k++) {
      const q = random(k, 14 + d),
        v = 1.062 + 0.887 * q
      const u =
        0.335 + 0.221 * q + 0.33 * ease(v, 1.748, 1.945) + (0.681 - 0.39 * q ** 5) * random(k, 52 + d)
      const len = 0.117 + 0.139 * random(k, 73)
      const dir = 0.35 + 0.694 * (1 - ease(u, 0.59, 1.108))
      // A flattened lock lies against the skin even at its widest point.
      // Sink both ends so the crest stays continuous as the neck turns.
      const width = (0.025 + 0.018 * random(k, 29)) / Math.hypot(1, dir)
      const thickness = 0.019 - 0.009 * ease(v, 1.451, 1.878)
      const at = (t, a) => {
        const r = Math.sin(Math.PI * t) ** 0.61
        const s = d * width * r * (1 - 0.45 * t * t) * Math.sin(a)
        const x = u - dir * len * t + 0.011 * Math.sin(6 * t + k) - s
        const y = v - len * t + dir * s
        const z = flank(x, y, 0)
        if (!z && s) return at(t, 0)
        return [x, y, d * (z - 0.007 + thickness * r * (0.28 + Math.cos(a)))]
      }
      const steps = m.world.cpu ? 6 : 10
      const ridge = Array.from({ length: steps + 1 }, (_, j) => at(j / steps, 0))
      if (ridge.some(([, , z]) => d * z < 0.095)) continue
      const dye = maneDye(...ridge[steps / 2]).multiplyScalar(0.881 + 0.295 * random(k, 38))
      const lock = rings(
        m,
        steps + 1,
        8,
        (j, a) => at(j / steps, a),
        (x, y, z, i) => {
          const edge = Math.sin((i * Math.PI) / 4) * d
          return dye
            .clone()
            .lerp(earth, 0.21 * ease(v - y, 0, len))
            .lerp(gold, 0.37 * (1 - ease(x, 0.18, 0.49)))
            .multiplyScalar(1 + 0.115 * edge)
        }
      )
      const hue = dye.clone().lerp(gold, 0.135 + 0.53 * random(k, 26) ** 3)
      const shine = m.curl(ridge.slice(1, -1), [0.001, 0.005, 0.003, 0.0003], () => hue, 8, 4)
      for (const g of [lock, shine]) {
        if (u + v < 2.291) bind(g, 1, 2, (x, y) => ease(x + 0.413 * (y - 1.252), 0.387, 0.929))
        else bind(g, 2, 3, (x, y) => ease(x + y, 2.193, 3.047))
      }
    }
  }
  for (let j = 0; j < (m.world.cpu ? 39 : 71); j++) {
    const u = 0.427 * (random(j, 25) - 0.5),
      v = 1.196 + 0.68 * random(j, 33),
      len = 0.166 + 0.161 * random(j, 91)
    const path = Array.from({ length: 7 }, (_, k) => {
      const t = k / 6,
        y = v - t * len,
        z = u * (1 - 0.277 * t * t)
      return [breast(z, y, 0.887) - 0.023 + 0.074 * Math.sin(2.45 * t), y, z]
    })
    const dye = maneDye(...path[2]).multiplyScalar(0.803 + 0.446 * random(j, 87))
    bind(
      m.curl(path, [0.006, 0.036, 0.029, 0.017, 0.001], () => dye, 12, 6),
      2,
      3,
      (_, y) => ease(y, 1.422, 1.91)
    )
  }
}

function paw(m, { i, x, z, d, hind }) {
  const first = m.shapes.length
  const cx = x + d * (hind ? -0.117 : 0.124) + 0.031
  const fur = (u, y) => earth.clone().lerp(hind ? amber : chestnut, ease(y, 0, 0.123))
  m.oval([cx - 0.017, 0.085, z], [0.111, 0.088, 0.091], fur, [0, 0, -0.354], 17)
  m.oval([cx + 0.016, 0.025, z], [0.082, 0.028, 0.079], 0x493126, [], 13)
  for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    const u = cx + 0.128 - 0.018 * Math.abs(j),
      v = z + 0.049 * j
    m.oval([u, 0.051, v], [0.075, 0.056, 0.037], fur, [0, -0.109 * j, -0.171], 15)
    m.oval([u + 0.014, 0.016, v], [0.047, 0.018, 0.027], 0x4d3526, [0, -0.11 * j, 0], 11)
  }
  for (const g of m.shapes.slice(first)) {
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, 0)
    g.computeVertexNormals()
  }
  assign(m, first, i + 2)
}

// The tail tapers almost to a line before opening into a dark brush.
function tail(m) {
  const shaft = m.curl(
    [
      [-0.935, 1.514, 0],
      [-1.122, 1.446, 0.012],
      [-1.438, 1.367, 0.035],
      [-1.78, 1.256, 0.039],
      [-1.964, 1.103, 0.053],
      [-2.052, 0.914, 0.065],
      [-2.099, 0.789, 0.064],
    ],
    [0.077, 0.046, 0.031, 0.024, 0.018, 0.022],
    (x, y) => gold.clone().lerp(wheat, 0.35 + 0.29 * Math.sin(26 * y + 5 * x)),
    44,
    12
  )
  bind(shaft, 10, 11, (x) => ease(-x, 1.218, 1.895))
  const tuft = m.shapes.length
  for (let j = 0; j < 16; j++) {
    const a = j * 2.4,
      dx = 0.034 * Math.sin(a),
      dz = 0.036 * Math.cos(a)
    const hue = earth.clone().lerp(gold, 0.075 + 0.52 * random(j, 77) ** 3)
    m.curl(
      [
        [-2.051, 0.923, 0.065],
        [-2.09 + 0.57 * dx, 0.808, 0.064 + 0.56 * dz],
        [-2.128 + dx, 0.701, 0.066 + dz],
        [-2.213 + dx, 0.641 + dx, 0.075 + dz],
        [-2.301 - 0.117 * random(j, 2), 0.619 + dx * 1.47, 0.11 + dz],
      ],
      [0.006, 0.021, 0.026, 0.015, 0.0002],
      () => hue,
      16,
      6
    )
  }
  assign(m, tuft, 11)
}

// Section heights are measured from the eye. The forehead falls away
// abruptly into a short bridge and a pair of full whisker pads.
function section(m, rows, dye) {
  return rings(
    m,
    rows.length,
    m.world.cpu ? 22 : 38,
    (i, a) => {
      const [x, hi, lo, w] = rows[i]
      return [x, mix(lo, hi, 0.5 - 0.5 * Math.sin(a)), w * Math.cos(a)]
    },
    dye
  )
}

function ear(m, d) {
  const first = m.shapes.length
  // Only the upper rim catches the light. The ear folds forward at its
  // base and disappears into the cheek and the dark fur of the nape.
  const at = (a, r, h) => {
    const v = r * Math.sin(a)
    const u = r * Math.cos(a) * (0.77 + 0.21 * ease(v, -0.055, 0.031))
    const fold = h - 0.038 * ease(-v, 0.003, 0.069) + 0.013 * ease(v, 0.006, 0.067)
    return [
      -0.309 + 0.875 * u + 0.484 * fold - 0.222 * v,
      0.012 + 1.039 * v + 0.093 * u,
      d * (0.199 - 0.484 * u + 0.875 * fold),
    ]
  }
  const rows = [
    [0.001, 0.027],
    [0.018, 0.029],
    [0.037, 0.034],
    [0.049, 0.043],
    [0.058, 0.046],
    [0.065, 0.039],
    [0.071, 0.022],
    [0.068, -0.016],
    [0.049, -0.043],
    [0.001, -0.05],
  ]
  const shades = [
    0x3f2913, 0x51351c, 0x755026, 0xb58950, 0xf3d09a, 0xb38b52, 0x704927, 0x543319, 0x392717, 0x392717,
  ]
  const n = m.world.cpu ? 16 : 26
  rings(
    m,
    rows.length,
    n,
    (i, a) => at(-a * d, ...rows[i]),
    (x, y, z, i) => color(shades[Math.floor(i / n)]).lerp(earth, 0.89 * (1 - ease(y, -0.012, 0.067)))
  )
  m.curl(
    [
      at(-2.93, 0.061, 0.041),
      at(-2.314, 0.046, 0.052),
      at(-1.522, 0.036, 0.049),
      at(-0.864, 0.025, 0.033),
    ],
    [0.002, 0.011, 0.012, 0.001],
    0x79552c,
    12,
    6
  )
  assign(m, first, d < 0 ? 6 : 7)
}

function cheek(m, d, skin) {
  const line = (points, r, dye) =>
    m.curl(
      points.map(([x, y, h]) => [x, y, d * (skin(x, y, 0.142) + h)]),
      r,
      dye,
      15,
      6
    )
  line(
    [
      [-0.137, 0.036, 0],
      [-0.064, 0.061, 0.003],
      [0.004, 0.055, 0.006],
      [0.064, 0.015, 0],
    ],
    [0.001, 0.018, 0.015, 0.001],
    0x996932
  )
  line(
    [
      [-0.081, -0.018, 0],
      [-0.028, -0.045, 0.005],
      [0.023, -0.043, 0.007],
      [0.062, -0.022, 0],
    ],
    [0.002, 0.009, 0.01, 0.001],
    0xaf7c3d
  )
  line(
    [
      [0.033, -0.017, 0],
      [0.059, -0.047, 0.006],
      [0.079, -0.095, 0.004],
      [0.117, -0.127, 0],
    ],
    [0.006, 0.012, 0.007, 0.001],
    0x4b301b
  )
  const start = m.shapes.length,
    angle = [0, 0.552 * d, -0.037]
  const z = skin(0, 0, 0.184)
  m.oval([-0.011, 0, d * z], [0.068, 0.043, 0.029], 0x261809, angle, 21)
  m.oval(
    [0.002, -0.002, d * (z + 0.012)],
    [0.044, 0.037, 0.027],
    (_, y) => ink.clone().lerp(amber, 0.61 * ease(-y, 0.001, 0.038)),
    angle,
    19
  )
  m.oval([0.012, 0.002, d * (z + 0.028)], [0.029, 0.03, 0.017], 0x110f09, angle, 17)
  m.oval([0.025, 0.016, d * (z + 0.035)], [0.011, 0.01, 0.008], 0xfffbea, angle, 11)
  m.oval([0.009, 0.007, d * (z + 0.045)], [0.004, 0.005, 0.003], 0xe1d6af, angle, 8)
  line(
    [
      [-0.09, 0.009, 0.001],
      [-0.043, 0.033, 0.012],
      [0.002, 0.037, 0.012],
      [0.052, 0.006, 0.005],
    ],
    [0.001, 0.009, 0.01, 0.002],
    0x27190e
  )
  assign(m, start, d < 0 ? 8 : 9)

  const pad = m.oval(
    [0.106, -0.146, d * 0.071],
    [0.111, 0.08, 0.092],
    (x, y, z) =>
      amber
        .clone()
        .lerp(wheat, 0.56 * ease(x, 0.012, 0.22) + 0.18 * ease(-y, 0.138, 0.216))
        .lerp(earth, 0.83 * ease(-y, 0.193, 0.227)),
    [0, 0, -0.134],
    25
  )
  const lip = surfaceSampler(pad, -0.224, -0.079)
  for (let j = 0; j < 9; j++) {
    const x = 0.076 + 0.038 * (j % 3) + 0.008 * Math.sin(j),
      y = -0.117 - 0.022 * Math.floor(j / 3) - 0.09 * x
    const r = lip(x, y, 0.147)
    m.oval([x, y, d * r], [0.007, 0.004, 0.004], 0x75552e, [], 8)
    if (j % 2 === 0)
      m.curl(
        [
          [x, y, d * r],
          [x - 0.014, y - 0.007, d * (r + 0.042)],
          [x - 0.067, y - 0.021, d * (r + 0.109)],
          [x - 0.121 - 0.042 * Math.sin(j), y - 0.062 - 0.005 * j, d * (r + 0.149)],
        ],
        [0.001, 0.002, 0.0015, 0.0001],
        0xd8bc81,
        13,
        4
      )
  }
  m.curl(
    [
      [-0.087, -0.169, d * 0.202],
      [-0.032, -0.196, d * 0.179],
      [0.041, -0.207, d * 0.13],
      [0.113, -0.221, d * 0.099],
      [0.18, -0.214, d * 0.057],
      [0.198, -0.198, 0],
    ],
    [0.001, 0.009, 0.01, 0.007, 0.006, 0.003],
    0x352211,
    20,
    6
  )
  m.oval([0.206, -0.096, d * 0.044], [0.015, 0.012, 0.024], 0x170e09, [0.28 * d, 0.54 * d, 0.17], 13)
  ear(m, d)
}

function head(m) {
  const first = m.shapes.length
  const skull = section(
    m,
    [
      [-0.428, -0.071, -0.073, 0.001],
      [-0.394, 0.018, -0.179, 0.133],
      [-0.322, 0.094, -0.26, 0.203],
      [-0.244, 0.127, -0.306, 0.242],
      [-0.173, 0.131, -0.316, 0.251],
      [-0.099, 0.122, -0.287, 0.243],
      [-0.051, 0.103, -0.245, 0.226],
      [-0.018, 0.086, -0.218, 0.21],
      [0.023, 0.055, -0.192, 0.189],
      [0.057, 0.01, -0.179, 0.159],
      [0.089, -0.018, -0.168, 0.133],
      [0.128, -0.044, -0.156, 0.111],
      [0.167, -0.062, -0.143, 0.092],
      [0.196, -0.085, -0.124, 0.054],
      [0.207, -0.099, -0.101, 0.001],
    ],
    (x, y, z) => {
      const orbit = bell(x / 0.076) * bell(y / 0.057) * ease(Math.abs(z), 0.076, 0.163)
      const cheek = bell((x + 0.079) / 0.091) * bell((y + 0.118) / 0.061)
      return chestnut
        .clone()
        .lerp(earth, 0.75 * ease(-x, 0.16, 0.356) + 0.21 * ease(y, 0.018, 0.118))
        .lerp(amber, 0.479 * cheek + 0.56 * ease(x, 0.043, 0.207))
        .lerp(ink, 0.88 * orbit)
        .multiplyScalar(1 + 0.041 * Math.sin(79 * y - 42 * x))
    }
  )
  join(skull, [-0.2, -0.096, 0], [0.243, 0.251, 0.26])
  const skin = surfaceSampler(skull, -0.272, 0.122)
  for (const d of sides) cheek(m, d, skin)
  section(
    m,
    [
      [0.14, -0.057, -0.116, 0.043],
      [0.164, -0.055, -0.13, 0.079],
      [0.193, -0.067, -0.137, 0.077],
      [0.214, -0.079, -0.122, 0.056],
      [0.22, -0.092, -0.104, 0.018],
      [0.221, -0.097, -0.098, 0.001],
    ],
    (_, y, z) => ink.clone().lerp(chestnut, 0.49 * ease(y, -0.094, -0.056))
  )
  m.curl(
    [
      [0.207, -0.114, 0],
      [0.204, -0.15, 0],
      [0.193, -0.188, 0],
      [0.189, -0.206, 0],
    ],
    [0.008, 0.005, 0.004, 0.001],
    0x432814,
    11,
    5
  )
  m.oval([0.024, -0.204, 0], [0.158, 0.027, 0.114], 0x43201b, [], 16)
  assign(m, first, 4)

  const jaw = m.shapes.length
  section(
    m,
    [
      [-0.187, -0.167, -0.223, 0.144],
      [-0.124, -0.153, -0.288, 0.187],
      [-0.068, -0.17, -0.297, 0.166],
      [0.005, -0.189, -0.292, 0.132],
      [0.063, -0.197, -0.278, 0.113],
      [0.121, -0.209, -0.269, 0.092],
      [0.162, -0.215, -0.251, 0.058],
      [0.184, -0.226, -0.229, 0.001],
    ],
    (x, y) =>
      chestnut
        .clone()
        .lerp(wheat, 0.76 * ease(x, -0.049, 0.156))
        .lerp(ink, 0.88 * ease(y, -0.234, -0.202))
  )
  m.oval([0.039, -0.211, 0], [0.122, 0.018, 0.085], 0x915044, [0, 0, -0.083], 16)
  assign(m, jaw, 5)
  for (const g of m.shapes.slice(first)) g.translate(reach, eye, 0)
}

export function lion(m, beast) {
  const torso = m.shapes[0]
  m.shapes = [torso]
  body(torso)
  for (const foot of beast.feet) paw(m, foot)
  tail(m)
  mane(m, torso)
  head(m)
  beast.reach = reach
  beast.eye = eye
  beast.kind = 'lion'
  beast.bounds = [
    [-1.47, 0, 0.32, 1.7],
    [-2.05, 0.063, 0.393, 1.28],
    [-0.73, 0.47, 0.306, 2.7],
    [-0.16, 0.481, 0.331, 2.7],
    [0.398, 0.48, 0.331, 2.8],
    [0.96, 0.48, 0.333, 2.86],
    [1.525, 0.48, 0.311, 2.77],
  ]
  beast.step = { front: 'paw', hind: 'paw' }
  beast.voice = ['purr', 15.2, 0.324, 21.7, 0.679]
  beast.voiceCue = [21.7, 8.25]
  beast.voiceJoint = 4
  beast.voicePoint = [reach + 0.157, eye - 0.218, 0]
}

export function react(a, t) {
  const { b, beast, phase, id } = a
  const [period, cue] = beast.voiceCue
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * beast.voice[4] * cueSpeed(id, cycle)
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.purr[2]
  const voice = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const draw = pulse(s, -0.41, 0.127, 0.287, 0.484),
    rumble = pulse(s, 0.212, 0.464, 1.962, 2.417)
  const look = drift(t, id, 31, 2.36, 0.245)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1
  const sway = gait * Math.sin(step),
    rise = gait * Math.cos(2 * step)
  // Counter the rise of the shoulders. The crown travels almost level
  // under the belly of the fish while the muzzle turns and dips.
  pivot(b[2], b[1], [0.52, 1.427, 0], 0.013 * sway, 0.096 * look, -0.026 * rise - 0.044 * draw)
  pivot(b[3], b[2], [0.879, 1.678, 0], -0.017 * sway, 0.118 * look, -0.029 * rise + 0.018 * rumble)
  pivot(
    b[4],
    b[3],
    [1.142, 1.846, 0],
    0.063 * drift(t, id, 37, 2.49),
    0.211 * look,
    0.028 * rise + 0.057 * voice - 0.041 * draw + 0.037 * drift(t, id, 15, 3.4)
  )
  pivot(b[5], b[4], [reach - 0.113, eye - 0.177, 0], 0, 0, -0.318 * voice - 0.042 * rumble - 0.016 * draw)
  const close = 0.95 * blink(t, id + 33)
  for (const d of sides) {
    const flick = pulse((t + phase + 0.24 * d) % (4.092 + d * 0.42), 0.21, 0.319, 0.403, 0.68)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.297, eye - 0.018, 0.186 * d],
      d * (0.263 * flick + 0.103 * voice),
      0.264 * look - d * 0.201 * flick,
      0.139 * rumble
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - close, 1)
      .setPosition(0, eye * close, -d * 0.018 * close)
      .premultiply(b[4])
  }
  pivot(
    b[10],
    b[1],
    [-0.952, 1.507, 0],
    0,
    0.077 * sway + 0.14 * Math.sin(t * 1.56 + phase),
    0.041 * Math.sin(t * 1.97 + phase)
  )
  pivot(
    b[11],
    b[10],
    [-1.652, 1.301, 0.039],
    0.121 * rumble,
    0.245 * Math.sin(t * 1.56 + phase - 1.13) + 0.155 * draw,
    -0.089 * rumble + 0.076 * Math.sin(t * 2.1 + phase)
  )
  // The expressive tail overrides the generic swish and needs its
  // own final ground check at the tip of the dark brush.
  clearHead(a)
}
