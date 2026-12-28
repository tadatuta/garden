import { cueSpeed } from '../events.js'
import { MathUtils, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { join, rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const sides = [-1, 1]
const reach = 1.237,
  eye = 2.192
const ink = color(0x121418),
  charcoal = color(0x282d30),
  slate = color(0x555f64),
  mist = color(0x95a6a3),
  silver = color(0xc6cebb),
  chalk = color(0xfff7d6),
  clay = color(0xc69868),
  rust = color(0x986141)

// The belly rises behind the last rib. Most of the light falls on its lower
// edge and the back of the haunch, leaving a blue-black saddle of fur.
function coat(g) {
  const { position: p, color: c } = g.attributes
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const front = x > 0.18,
      d = Math.sign(z)
    const neck = ease(x, 0.403, 0.82) * ease(y, 1.47, 2.17)
    const tuck = bell((x + 0.34) / 0.235) * (1 - ease(y, 0.88, 1.286))
    const hip = bell((x + 0.728 - 0.304 * (y - 1.25)) / 0.201) * bell((y - 1.228) / 0.349)
    // Unfold the high equine withers into the nape beyond the rider's seat.
    const ridge =
      ease(x, 0.38, 0.416) *
      (1 - ease(x, 0.452, 0.642)) *
      ease(y, 1.548, 1.736) *
      (1 - ease(Math.abs(z), 0.064, 0.24))
    x += 0.056 * ridge * (1 - ease(y + 1.4 * z * z, 1.758, 1.866))
    y = mix(y, 1.86 + 1.33 * (x - 0.398) ** 2 - 1.52 * z * z, 0.974 * ridge)
    x += 0.044 * neck
    z *= 1 - 0.13 * tuck + 0.074 * hip * (1 - ease(y, 1.131, 1.289)) + 0.113 * neck
    y += 0.075 * tuck
    if (y < 0.799) {
      const gain = 1 - ease(y, 0.224, 0.799)
      const mid = front
        ? 0.64 + 0.124 * d * (1 - y / 1.29)
        : -0.696 - 0.117 * d * (1 - y / 1.29) - 0.145 * ease(y, 0.061, 0.457)
      x += gain * (0.455 * (x - mid) + 0.023)
      z += gain * 0.6 * (z - d * 0.235 * (1.12 - (0.17 * y) / 1.29))
    }
    p.setXYZ(i, x, y, z)
    const ruff = bell((x - 1.06) / 0.188) * bell((y - 1.686) / 0.386)
    const rim = bell((x + 0.941 - 0.174 * (y - 1.19)) / 0.103) * bell((y - 1.255) / 0.341)
    const belly = bell((y - 0.889) / 0.213) * bell(x / 0.538)
    const fur = slate
      .clone()
      .lerp(charcoal, ease(y - 0.25 * neck, 1.342, 1.82))
      .lerp(mist, 0.53 * hip + 0.48 * ruff + 0.25 * bell((y - 1.07) / 0.19))
      .lerp(silver, 0.94 * belly + 0.67 * rim)
      .lerp(charcoal, 1 - ease(y, 0.089, front ? 0.923 : 0.71))
      .multiplyScalar(1 + 0.06 * Math.sin(72 * x - 24 * y + 4 * z) * Math.cos(35 * y + 15 * z))
    c.setXYZ(i, fur.r, fur.g, fur.b)
  }
  g.computeVertexNormals()
  join(g, [reach - 0.179, eye - 0.092, 0], [0.261, 0.271, 0.25])
}

// Each spot is a pair of tapered strokes. Anchor them to actual skin
// vertices so marks across the moving shoulder inherit its two weights.
function spots(m, g) {
  const { position: p, normal: n, joints: j } = g.attributes
  const at = new Vector3(),
    axis = new Vector3(),
    normal = new Vector3(),
    across = new Vector3()
  const placed = []
  for (let k = 0; k < p.count; k++) {
    at.fromBufferAttribute(p, k)
    const { x, y, z } = at
    if (y < 0.736 || y > 1.91 || (y < 0.962 && x > -0.45 && x < 0.468)) continue
    normal.fromBufferAttribute(n, k)
    if (Math.abs(normal.z) < 0.36 || Math.abs(z) < 0.12 || (y > 1.29 && x < 0.38 && Math.abs(z) < 0.28))
      continue
    const size = 0.55 + 0.42 * ease(y, 0.76, 1.185) - 0.29 * ease(y, 1.422, 1.89)
    const space = (0.124 + 0.071 * random(k, 21)) * size ** 0.51
    if (placed.some((v) => v.distanceToSquared(at) < space * space)) continue
    placed.push(at.clone())
    axis
      .set(0.55 - 0.88 * ease(x, 0.416, 0.808) + 0.36 * (random(k, 9) - 0.5), 1, 0)
      .projectOnPlane(normal)
      .normalize()
    across.crossVectors(axis, normal)
    const r = (0.019 + 0.012 * random(k, 23)) * size
    const shade = ink.clone().lerp(slate, 0.3 * random(k, 25) + 0.37 * (1 - size))
    const point = (u, v, h) =>
      at
        .clone()
        .addScaledVector(axis, u * r)
        .addScaledVector(across, v * r)
        .addScaledVector(normal, h * r)
        .toArray()
    for (const side of sides) {
      const fleck = m.curl(
        [
          point(-1.84 + 0.28 * side, 0.54 * side, -0.18),
          point(-0.27, 0.34 * side, -0.26),
          point(0.53, 0.31 * side, -0.24),
          point(1.52 + 0.34 * random(k, side), 0.46 * side, -0.19),
        ],
        [0.001, r * 0.64, r * 0.57, 0.0002],
        () => shade,
        6,
        5
      )
      bind(fleck, j.getX(k), j.getY(k), j.getZ(k) / 255)
    }
  }
}

function paw(m, { i, x, z, d, hind }) {
  const start = m.shapes.length
  const base = x + d * (hind ? -0.117 : 0.124) + 0.024
  const fur = (_, y) => ink.clone().lerp(slate, 0.53 * ease(y, 0.008, 0.123))
  m.oval([base - 0.026, 0.091, z], [0.109, 0.089, 0.092], fur, [0, 0, -0.47], 17)
  m.oval([base + 0.019, 0.023, z], [0.089, 0.029, 0.078], 0x211c1c, [], 13)
  for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    const u = base + 0.118 - 0.014 * j * j,
      v = z + 0.046 * j
    m.oval([u, 0.057, v], [0.076, 0.062, 0.036], fur, [0, -0.108 * j, -0.237], 16)
    m.curl(
      [
        [u + 0.03, 0.081, v],
        [u + 0.066, 0.062, v + 0.005 * j],
        [u + 0.092, 0.032, v + 0.011 * j],
        [u + 0.104, 0.002, v + 0.014 * j],
      ],
      [0.01, 0.016, 0.009, 0.0006],
      (_, y) => ink.clone().lerp(charcoal, 4 * y),
      11,
      7
    )
  }
  for (const shape of m.shapes.slice(start)) {
    const p = shape.attributes.position
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, 0)
    shape.computeVertexNormals()
  }
  assign(m, start, i + 2)
}

// The broad pale flap folds over the crown, flares at cheek height and
// comes to a point. A second thin lock trails well below the broad tip.
function ear(m, d) {
  const slot = d < 0 ? 6 : 7
  const rows = [
    [0.286, -0.143, 0.041, 0.029, 0.011],
    [0.326, -0.137, 0.093, 0.074, 0.029],
    [0.318, -0.127, 0.166, 0.099, 0.037],
    [0.269, -0.121, 0.221, 0.117, 0.038],
    [0.196, -0.108, 0.263, 0.135, 0.039],
    [0.084, -0.102, 0.309, 0.154, 0.038],
    [-0.05, -0.087, 0.347, 0.174, 0.037],
    [-0.17, -0.069, 0.393, 0.192, 0.034],
    [-0.277, -0.059, 0.431, 0.216, 0.029],
    [-0.375, -0.051, 0.447, 0.167, 0.03],
    [-0.518, -0.035, 0.462, 0.128, 0.026],
    [-0.657, -0.018, 0.467, 0.087, 0.021],
    [-0.777, -0.005, 0.456, 0.041, 0.014],
    [-0.867, 0.018, 0.438, 0.001, 0.001],
  ]
  const n = m.world.cpu ? 18 : 30
  const flap = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [y, x, z, w, h] = rows[i]
      const f = -d * Math.sin(a),
        fold = ease(w, 0.001, 0.123),
        bend = ease(-y, -0.241, 0.541)
      const edge = 0.043 * f * f - 0.025 * f + 0.01 * Math.cos(6 * f + 1.36 * y)
      return [
        x + w * f - (d < 0 ? 0.173 * bend : 0),
        y - 0.026 * f * fold,
        d * (z + h * Math.cos(a) + edge * fold),
      ]
    },
    (x, y, z, k) => {
      const angle = (k * 2 * Math.PI) / n
      const edge = Math.abs(Math.sin(angle))
      const heart = bell((y + 0.116) / 0.348) * bell(edge / 0.691)
      return silver
        .clone()
        .lerp(chalk, 0.55 * ease(edge, 0.42, 1) + 0.32 * ease(y, 0.07, 0.245))
        .lerp(clay, 0.94 * heart)
        .lerp(slate, 0.326 * ease(-Math.cos(angle), -0.04, 0.891))
        .multiplyScalar(0.995 + 0.053 * Math.sin(65 * x + 23 * z - 8 * y))
    }
  )
  bind(flap, 4, slot, (_, y) => ease(-y, -0.266, 0.346))
  const back = d < 0 ? -0.176 : 0
  const lock = m.curl(
    [
      [-0.137 + back, -0.443, d * 0.491],
      [-0.083 + back, -0.601, d * 0.508],
      [-0.047 + back, -0.776, d * 0.531],
      [-0.048 + back, -1.037, d * 0.576],
      [-0.091 + back, -1.361, d * 0.651],
      [-0.142 + back, -1.588, d * 0.718],
      [-0.212 + back, -1.769, d * 0.782],
    ],
    [0.012, 0.026, 0.022, 0.015, 0.009, 0.005, 0.0004],
    (_, y, z) => silver.clone().lerp(chalk, 0.47 + 0.24 * Math.sin(y * 9 + 13 * z)),
    28,
    8
  )
  bind(lock, slot, d < 0 ? 24 : 25, (_, y) => ease(-y, 0.685, 1.676))
}

function face(m, d) {
  const eyeStart = m.shapes.length
  const tilt = [0, 1.011 * d, 0]
  m.oval([0.003, 0, 0.123 * d], [0.086, 0.075, 0.039], 0x412f24, tilt, 21)
  m.oval(
    [0.016, 0, 0.132 * d],
    [0.073, 0.069, 0.054],
    (_, y) => color(0x08090a).lerp(charcoal, 0.46 * ease(-y, 0.019, 0.071)),
    tilt,
    23
  )
  m.oval([0.054, 0.018, d * 0.166], [0.01, 0.01, 0.008], 0xfffbea, tilt, 11)
  m.oval([0.067, 0.004, d * 0.149], [0.004, 0.005, 0.004], 0xc4c7bc, tilt, 8)
  assign(m, eyeStart, d < 0 ? 8 : 9)

  m.oval(
    [0.083, -0.142, d * 0.045],
    [0.085, 0.054, 0.064],
    (x, y, z) =>
      mist
        .clone()
        .lerp(chalk, 0.69 * ease(x, 0.04, 0.176))
        .lerp(ink, 0.88 * ease(-y, 0.173, 0.198)),
    [0, 0, -0.073],
    22
  )
  for (let k = 0; k < 6; k++) {
    const f = k / 5,
      x = 0.124 - 0.016 * (k % 2),
      y = -0.117 - 0.05 * f
    m.curl(
      [
        [x, y, d * 0.075],
        [x - 0.013, y + 0.011 - 0.026 * f, d * 0.164],
        [x - 0.036, y + 0.029 - 0.075 * f, d * 0.261],
        [
          x - 0.084 + 0.037 * Math.sin(k * 5.6),
          y + 0.047 - 0.187 * f,
          d * (0.409 + 0.075 * Math.sin(k * 2.718)),
        ],
      ],
      [0.003, 0.004, 0.003, 0.0004],
      0xece9ce,
      15,
      5
    )
  }
  m.curl(
    [
      [0.161, -0.18, 0],
      [0.144, -0.191, d * 0.045],
      [0.099, -0.186, d * 0.083],
      [0.052, -0.163, d * 0.119],
    ],
    [0.005, 0.008, 0.006, 0.001],
    0x171717,
    14,
    6
  )
  m.oval([0.168, -0.113, d * 0.026], [0.009, 0.008, 0.014], 0x262521, [0.31 * d, 0.43 * d, 0], 12)
  ear(m, d)
}

function head(m) {
  const first = m.shapes.length
  const rows = [
    [-0.288, -0.129, 0.001, 0.001],
    [-0.274, -0.119, 0.082, 0.092],
    [-0.233, -0.117, 0.152, 0.159],
    [-0.181, -0.109, 0.204, 0.197],
    [-0.116, -0.112, 0.239, 0.226],
    [-0.064, -0.125, 0.219, 0.237],
    [-0.012, -0.134, 0.204, 0.241],
    [0.051, -0.143, 0.207, 0.24],
    [0.108, -0.147, 0.209, 0.222],
    [0.179, -0.147, 0.193, 0.193],
    [0.239, -0.15, 0.163, 0.16],
    [0.283, -0.148, 0.127, 0.108],
    [0.309, -0.144, 0.074, 0.075],
    [0.321, -0.141, 0.001, 0.001],
  ]
  const skull = rings(
    m,
    rows.length,
    m.world.cpu ? 28 : 44,
    (j, a) => {
      const [y, x, r, w] = rows[j]
      return [x + r * Math.sin(a), y, w * Math.cos(a)]
    },
    (x, y, z) => {
      const orbit = bell((Math.abs(z) - 0.16) / 0.105) * bell(y / 0.098) * ease(x, -0.176, 0)
      const brow = ease(y, 0.061, 0.248)
      return slate
        .clone()
        .lerp(mist, bell(z / 0.098) * ease(x, -0.06, 0.11))
        .lerp(rust, orbit)
        .lerp(ink, brow)
        .multiplyScalar(1 + 0.065 * Math.cos(88 * z - 14 * y + 11 * x))
    }
  )
  join(skull, [-0.179, -0.092, 0], [0.261, 0.271, 0.25])
  m.oval(
    [0.141, -0.111, 0],
    [0.033, 0.028, 0.051],
    (_, y) => slate.clone().lerp(silver, ease(y, -0.141, -0.092)),
    [],
    19
  )
  m.curl(
    [
      [0.168, -0.123, 0],
      [0.161, -0.149, 0],
      [0.154, -0.181, 0],
    ],
    [0.006, 0.004, 0.003],
    0x292b27,
    9,
    5
  )
  for (const d of sides) face(m, d)
  // A single tapering horn. Its tip curves back towards the forehead.
  m.curl(
    [
      [-0.095, 0.237, 0],
      [-0.044, 0.316, 0],
      [0.105, 0.494, 0],
      [0.248, 0.734, 0],
      [0.363, 1.015, 0],
      [0.417, 1.337, 0],
      [0.409, 1.529, 0],
      [0.378, 1.664, 0],
    ],
    [0.052, 0.04, 0.032, 0.027, 0.021, 0.016, 0.011, 0.0007],
    (x, y, z) =>
      chalk.clone().lerp(slate, 0.31 + 0.21 * Math.sin(z * 61 + 3 * x) + 0.084 * Math.cos(83 * y)),
    49,
    14
  )
  m.oval([0.065, -0.186, 0], [0.088, 0.017, 0.081], 0x301613, [], 16)
  assign(m, first, 4)
  const lower = m.shapes.length
  m.oval(
    [0.051, -0.205, 0],
    [0.109, 0.052, 0.091],
    (x, y) =>
      slate
        .clone()
        .lerp(silver, ease(x, -0.036, 0.108))
        .lerp(ink, ease(y, -0.211, -0.171)),
    [0, 0, -0.083],
    19
  )
  m.oval([0.066, -0.179, 0], [0.084, 0.015, 0.067], 0x874f42, [0, 0, -0.089], 15)
  assign(m, lower, 5)
  for (const shape of m.shapes.slice(first)) shape.translate(reach, eye, 0)
}

export function spotted(m, beast) {
  const skin = m.shapes[0]
  m.shapes = [skin]
  coat(skin)
  spots(m, skin)
  for (const foot of beast.feet) paw(m, foot)
  head(m)
  beast.eye = eye
  beast.reach = reach
  beast.kind = 'spotted'
  beast.bounds = [
    [1.02, 0.508, 0.237, 2.67],
    [1.02, -0.508, 0.237, 2.67],
    [-1.185, 0.028, 0.246, 2.54],
    [-1.591, 0.089, 0.216, 2.98],
    [-2.059, 0.157, 0.272, 3.18],
    [-2.546, 0.24, 0.291, 3.21],
  ]
  beast.step = { front: 'paw', hind: 'paw' }
  beast.voice = ['purr', 12.7, 0.296, 24.6, 1.164]
  beast.voiceCue = [24.6, 12.18]
  beast.voiceJoint = 4
  beast.voicePoint = [reach + 0.146, eye - 0.19, 0]
}

export function react(a, t) {
  const { b, beast, phase, id } = a
  const [period, cue] = beast.voiceCue
  const s = ((t % period) - cue) * beast.voice[4] * cueSpeed(id, Math.floor(t / period))
  const f = s * 20,
    k = Math.floor(f),
    env = cuts.purr[2]
  const sound = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const inhale = pulse(s, -0.329, 0.061, 0.196, 0.383)
  const call = pulse(s, 0.164, 0.377, 1.82, 2.432)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1
  const roll = gait * Math.sin(step),
    lift = gait * Math.cos(2 * step)
  const gaze = drift(t, id, 27, 2.872, 0.335)
  pivot(b[2], b[1], [0.51, 1.401, 0], 0.012 * roll, 0.044 * gaze, -0.029 * lift + 0.032 * call)
  pivot(
    b[3],
    b[2],
    [0.885, 1.783, 0],
    -0.023 * roll,
    -0.117 + 0.051 * gaze,
    0.016 * lift - 0.053 * inhale
  )
  pivot(
    b[4],
    b[3],
    [reach - 0.179, eye - 0.092, 0],
    0.048 * drift(t, id, 14, 2.233),
    -0.786 + 0.144 * gaze - 0.068 * call,
    0.023 * lift + 0.043 * sound + 0.036 * call
  )
  pivot(b[5], b[4], [reach - 0.059, eye - 0.15, 0], 0, 0, -0.326 * sound - 0.035 * call)
  const close = 0.976 * blink(t, id + 33)
  for (const d of sides) {
    const flick = pulse((t + phase + 0.28 * d) % (4.879 + 0.61 * d), 0.36, 0.539, 0.601, 0.928)
    const slot = d < 0 ? 6 : 7
    pivot(
      b[slot],
      b[4],
      [reach - 0.135, eye + 0.241, 0.219 * d],
      -d * (0.116 * flick + 0.047 * call + 0.033 * sound) - 0.027 * roll,
      0.065 * gaze,
      -0.025 * lift + 0.047 * flick
    )
    pivot(
      b[d < 0 ? 24 : 25],
      b[slot],
      [reach - 0.056, eye - 0.667, 0.511 * d],
      0.061 * gait * Math.sin(step - 0.97),
      0.033 * d * call,
      0.059 * gait * Math.cos(2 * step - 1.341) - 0.053 * flick
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - close, 1)
      .setPosition(-0.022 * close, eye * close, -0.012 * d * close)
      .premultiply(b[4])
  }
}
