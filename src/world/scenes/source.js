import { MathUtils, Object3D } from 'three'
import { Model } from '../art.js'
import { assign, bind, blink, chain, drift, palette, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { color, clamp, mix } from '../../paint.js'
import { calls } from '../calls.js'

// A dark bird on the right spur, with two pinheads above the crown
// and two long bronze quills. The far wing, foothold and song are inferred.
const sides = [-1, 1]
const smooth = MathUtils.smoothstep
const ink = 0x101017,
  pearl = 0xf3ebc9,
  lapis = 0x14506a
const shoulder = [0.127, 0.627, 0]
const nape = [0.172, 1.118, 0]
const hinge = [-0.019, 1.179, 0]
const rump = [0.083, 0.215, 0]

// Keep a round, straight length at the end of the spur. The toes and
// opposing hind claws follow the same section, even on the lighter mesh.
const radius = 0.074
const perch = (x, h = 0, z = 0) => [x + 0.196116 * h, 0.026 - 0.2 * (x + 0.445) + 0.980581 * h, z]
function branch(m) {
  const shell = (x, y, z) =>
    color(0xa64c41).lerp(color(0xf8c29e), clamp(0.67 + 0.41 * y + 0.16 * Math.sin(19 * z)))
  const base = [-2.99, -0.83, -0.21]
  const spur = sweep(
    m,
    [
      [...base, 0.24],
      [-2.5, -0.607, -0.133, 0.225],
      [-2.19, -0.46, -0.08, 0.2],
      [-1.86, -0.294, -0.048, 0.165],
      [-1.53, -0.138, -0.022, 0.149],
      [-1.26, -0.026, -0.01, 0.129],
      [-1.03, 0.024, 0, 0.115],
      [-0.81, 0.054, 0, 0.101],
      [-0.635, 0.053, 0, 0.093],
      [...perch(-0.514), 0.083],
      [...perch(-0.445), radius],
      [...perch(-0.095), radius],
      [...perch(-0.066), 0.067],
      [-0.038, -0.094, 0, 0.039],
      [-0.027, -0.138, 0, 0.017],
      [-0.032, -0.17, 0, 0.002],
    ],
    shell,
    m.world.cpu ? 12 : 24
  )
  m.wash(spur, [247, 484, 31, 13], 0.31)
  for (let i = 0; i < 3; i++) {
    const z = 0.11 * i
    m.curl(
      [base, [-2.14, -0.46, z], [-1.56, -0.23 * i, z], [-1.24 + 0.435 * i, 0.44 - 0.52 * i, z]],
      [0.19, 0.15, 0.084, 0.002],
      shell,
      17,
      9
    )
  }
}

function grip(m, d) {
  const x = -0.25 + 0.078 * d,
    z = d * 0.094
  const leg = sweep(
    m,
    [
      [-0.046, 0.353, z * 0.79, 0.067],
      [0.012, 0.269, z, 0.049],
      [0.022, 0.204, z, 0.023],
      [0.016, 0.18, z, 0.026],
      [-0.027, 0.157, z * 0.91, 0.018],
      [x * 0.73, 0.104 - 0.023 * d, z * 0.46, 0.014],
      [...perch(x, radius + 0.016), 0.021],
    ],
    (x, y, z, i) => color(y > 0.21 ? 0x211f1c : i % 8 < 3 ? 0x855b35 : 0x493421),
    8
  )
  bind(leg, 0, 1, (_, y) => smooth(y, 0.19, 0.334))
  m.oval(perch(x, radius + 0.015), [0.029, 0.02, 0.024], 0x634429, [], 10)
  for (const k of [-1, 0, 1, 2]) {
    const hind = k === 2
    const claw = (theta, r) => {
      const angle = theta * (hind ? -d : d)
      const reach = radius + r * 0.82
      const spread = (hind ? 0.032 : -0.034 + 0.041 * k) * smooth(theta, 0, 1.24)
      return [...perch(x + spread, reach * Math.cos(angle), reach * Math.sin(angle)), r]
    }
    const length = hind ? 2.38 : 2.18 - 0.34 * Math.abs(k)
    sweep(
      m,
      [
        claw(0, 0.015),
        claw(0.37, 0.013),
        claw(0.68, 0.012),
        claw(1.02, 0.011),
        claw(1.34, 0.01),
        claw(length - 0.24, 0.007),
        claw(length, 0.001),
      ],
      (_, y, z, i) => color(i > 28 ? ink : i % 6 < 2 ? 0xa17546 : 0x64452c),
      6,
      [1, 0, 0]
    )
  }
}

// One contour runs through the warm black breast, arched throat and skull.
// The narrowing just below the bill carries the head through a turn.
function breast(m) {
  const rows = [
    [0.06, 0.082, 0.101, 0.014],
    [0.088, 0.01, 0.191, 0.091],
    [0.135, -0.096, 0.232, 0.136],
    [0.208, -0.177, 0.268, 0.175],
    [0.319, -0.206, 0.306, 0.198],
    [0.433, -0.169, 0.317, 0.19],
    [0.534, -0.094, 0.313, 0.171],
    [0.641, -0.014, 0.305, 0.145],
    [0.743, 0.07, 0.312, 0.116],
    [0.816, 0.13, 0.32, 0.098],
    [0.889, 0.157, 0.322, 0.083],
    [0.965, 0.166, 0.311, 0.074],
    [1.024, 0.145, 0.291, 0.073],
    [1.077, 0.105, 0.256, 0.073],
    [1.118, 0.036, 0.203, 0.082],
    [1.146, -0.012, 0.173, 0.089],
    [1.181, -0.053, 0.147, 0.09],
    [1.21, -0.048, 0.12, 0.078],
    [1.239, -0.019, 0.088, 0.053],
    [1.25, 0.026, 0.044, 0.006],
  ]
  const n = m.world.cpu ? 20 : 32
  const body = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [y, l, r, width] = rows[j]
      const ripple = 0.0035 * Math.cos(10 * a + 0.76 * j) * pulse(y, 0.06, 0.22, 0.87, 1.13)
      return [mix(l, r, 0.5 + 0.5 * Math.sin(a)), y + ripple, (width + ripple) * Math.cos(a)]
    },
    (x, y, z, i) => {
      const a = (i % n) * ((2 * Math.PI) / n)
      const back = Math.sin(a)
      const blue = pulse(y, 0.584, 0.873, 1.021, 1.198)
      const flank = 1 - Math.abs(back + 0.2 * Math.sin(6 * y))
      return color(0x10151b)
        .lerp(color(0x563926), smooth(x - y * 0.081, 0.111, 0.312))
        .lerp(color(lapis), blue * (0.39 + 0.58 * smooth(flank, 0.03, 0.95)))
        .lerp(color(ink), smooth(y, 1.128, 1.246))
        .multiplyScalar(0.93 + 0.16 * random(i, 33))
    }
  )
  m.wash(body, [279, 471.73, 6.52, 15.3], 0.21)
  chain(body, n, [1, 2, 3], [0.336, 0.58, 0.79])
}

// The painting shows staggered pale crescents on the shorter coverts.
// Continue their raised, asymmetrical rims across the far wing.
function wing(m, d) {
  const start = m.shapes.length
  const n = m.world.cpu ? 6 : 10
  sweep(
    m,
    [
      [0.143, 0.686, 0.096 * d, 0.037, 0.023],
      [0.125, 0.587, 0.126 * d, 0.117, 0.072],
      [0.089, 0.467, 0.138 * d, 0.181, 0.094],
      [0.053, 0.332, 0.143 * d, 0.211, 0.11],
      [0.012, 0.164, 0.143 * d, 0.206, 0.099],
      [-0.036, 0.015, 0.147 * d, 0.164, 0.071],
      [-0.081, -0.253, 0.156 * d, 0.099, 0.043],
      [-0.159, -0.491, 0.153 * d, 0.012, 0.011],
    ],
    (x, y) => color(ink).lerp(color(0x153040), smooth(y, 0.061, 0.645)),
    m.world.cpu ? 12 : 18
  )
  function vane(k, top, bottom, span, layer) {
    const flight = layer === 0
    const paleRim = flight ? k >= 5 : k === 1 + (layer % 2) || (layer <= 3 && k === 2 + (layer % 2))
    const blue = color(0x235272),
      pale = color(0xe6e2be)
    const u0 = flight ? (k - 3) * 0.289 : (k - 2) * 0.382 + 0.04 * (layer % 2)
    const stations = flight ? [0, 0.15, 0.37, 0.61, 0.8, 0.944, 1] : [0, 0.34, 0.69, 0.92, 0.97, 1]
    const widths = flight ? [0.64, 0.91, 1, 0.97, 0.53, 0.189, 0.017] : [0.54, 0.91, 1, 0.91, 0.76, 0.012]
    rings(
      m,
      stations.length,
      n,
      (j, a) => {
        const t = stations[j]
        const y = mix(top, bottom, t)
        const arc = Math.sqrt(smooth(y, -0.91, 0.15))
        const crown = smooth(y, 0.27, 0.716)
        const w = 0.251 * (0.16 + 0.84 * arc) * (1 - 0.73 * crown)
        const taper = widths[j]
        const across = -d * Math.sin(a)
        const outward = Math.cos(a)
        const rim = flight ? 0 : taper * pulse(t, 0.69, 0.94, 0.97, 1)
        const u = u0 * (0.83 + 0.17 * t) + across * span * taper
        const x = 0.009 + 0.218 * y - 0.042 * (1 - arc) + u * w + 0.015 * Math.sin(Math.PI * t) * u0
        const z =
          0.132 +
          0.021 * arc -
          0.061 * crown +
          (0.032 + 0.093 * arc - 0.042 * crown) * (1 - u * u) +
          0.009 * layer +
          0.014 * taper * outward +
          0.009 * rim * Math.max(0, outward) -
          0.036 * (1 - smooth(t, 0, 0.42)) -
          0.136 * smooth(y, 0.52, 0.688)
        return [x, y + rim * (0.039 * across ** 2 + 0.012 * across), d * z]
      },
      (x, y, z, i) => {
        const row = Math.floor(i / n)
        const a = i % n
        const angle = (a * 2 * Math.PI) / n
        const outward = Math.cos(angle)
        const across = -d * Math.sin(angle)
        const ridge = smooth(outward, 0.08, 0.98) * (0.86 + 0.14 * across)
        const exposed = smooth(stations[row], 0.22, 0.85)
        const tint = color(ink)
          .lerp(blue, clamp((0.34 + y) * 0.68 - 0.091 * Math.abs(k - 2)))
          .multiplyScalar((0.68 + 0.34 * random(k, layer)) * (0.76 + 0.24 * exposed) + 0.42 * ridge)
        const end = stations.length - 1
        if (flight && row > 1 && row < 5 && k === 5) return tint.lerp(pale, 0.43 * ridge)
        if (row !== end - 1) return tint
        if (flight) {
          return tint.lerp(pale, (paleRim ? 0.77 : 0.12) * smooth(outward, -0.1, 0.9))
        }
        const edgeLight = smooth(outward, 0.02, 0.72) * (0.76 + 0.24 * across)
        return tint.lerp(pale, (paleRim ? 0.77 : 0.1) * edgeLight)
      }
    )
  }
  for (let k = 0; k < 7; k++) vane(k, 0.539 - 0.016 * k, -0.856 + 0.069 * k, 0.202, 0)
  for (let j = 1; j <= 5; j++) {
    for (let k = 0; k < 5; k++) {
      const y = -0.202 + j * 0.141 + 0.039 * Math.sin(k * 1.17) - 0.024 * k + 0.026 * random(k, j)
      vane(k, Math.min(0.69, y + 0.264), y, 0.244, j)
    }
  }
  assign(m, start, d < 0 ? 6 : 7)
}

// Two bronze vanes narrow below the overlapping black points. The shorter
// vane turns back towards the fountain sooner than the longer one.
function train(m, d) {
  const tuft = m.shapes.length
  // The saddle continues over the roots of the quills on the unseen back.
  for (let k = 0; k < 3; k++) {
    const z = (0.023 + 0.041 * k) * d
    const x = 0.32 - 0.017 * k * k
    sweep(
      m,
      [
        [x - 0.08, 0.59, z, 0.009, 0.016],
        [x - 0.012, 0.463, z, 0.018, 0.044],
        [x, 0.339, z, 0.021, 0.043],
        [x - 0.016, 0.186, z, 0.019, 0.039],
        [x - 0.018, 0.017, z, 0.014, 0.032],
        [x - 0.079, -0.186 - 0.071 * k, z, 0.002, 0.006],
      ],
      (x, y, z, i) => color(i % 8 === 6 ? 0x563821 : 0x221a19).lerp(color(ink), smooth(-y, -0.31, 0.154)),
      8
    )
  }
  for (let k = 0; k < 3; k++) {
    const x = 0.062 * k
    sweep(
      m,
      [
        [0.072 + x, 0.266, d * 0.083, 0.046, 0.025],
        [0.061 + x, 0.112, d * 0.109, 0.061, 0.034],
        [0.024 + x * 1.27, -0.094, d * 0.119, 0.056, 0.031],
        [-0.044 + x * 1.39, -0.343 + 0.047 * k, d * 0.101, 0.035, 0.02],
        [-0.157 + x * 1.56, -0.677 + 0.096 * k, d * 0.054, 0.002],
      ],
      (x, y, z, i) => color(i % 8 === 0 ? 0x363727 : ink),
      8
    )
  }
  assign(m, tuft, 8)
  const n = m.world.cpu ? 8 : 12
  const quill = sweep(
    m,
    [0, 0.069, 0.185, 0.272, 0.36, 0.46, 0.58, 0.694, 0.78, 0.864, 0.94, 0.98, 1].map((t) => {
      const recurve = d < 0 ? 0.267 * t ** 4 : 0.237 * t ** 6
      const width =
        mix(0.076 - 0.009 * d, 0.019, smooth(t, 0.176, 0.57 + 0.049 * d)) - 0.0185 * smooth(t, 0.78, 1)
      return [
        0.156 - 0.132 * smooth(t, 0.05, 0.27) + 0.038 * Math.sin(t * 4.1) - recurve + d * 0.049,
        0.172 - (3.405 + 0.121 * d) * t,
        d * (0.034 + 0.044 * t + 0.018 * t ** 2),
        t === 0 ? 0.017 : width,
        width * 0.23,
      ]
    }),
    (x, y, z, i) => {
      const spine = Math.cos((2 * Math.PI * (i % n)) / n) ** 8
      return color(d < 0 ? 0x74632b : 0x5e411e)
        .lerp(color(0x211c15), smooth(y, -0.761, 0.079))
        .lerp(color(0xab925b), 0.26 * smooth(-y, 1.55, 3.25))
        .multiplyScalar(0.83 + 0.42 * spine)
    },
    n
  )
  bind(quill, 8, d < 0 ? 9 : 10, (_, y) => smooth(-y, 0.89, 2.79))
}

function crown(m, d) {
  const crest = m.shapes.length
  const tip = [0.271 + 0.027 * d, 1.431 - 0.019 * d, d * 0.045]
  m.curl(
    [
      [0.003, 1.232, d * 0.014],
      [0.102, 1.302 - d * 0.014, d * 0.026],
      [0.195, 1.363 - d * 0.027, d * 0.031],
      tip,
    ],
    [0.006, 0.004, 0.003, 0.005],
    ink,
    11,
    6
  )
  m.oval(tip, [0.026, 0.014, 0.012], 0x2a2a22, [0, 0, 0.65], 9)
  assign(m, crest, 11)
  const face = m.shapes.length
  m.curl(
    [
      [-0.055, 1.191, d * 0.039],
      [-0.018, 1.182, d * 0.073],
      [0.023, 1.177, d * 0.09],
      [0.046, 1.175, d * 0.091],
    ],
    [0.002, 0.004, 0.009, 0.004],
    pearl,
    9,
    6
  )
  m.curl(
    [
      [0.051, 1.177, d * 0.089],
      [0.093, 1.151, d * 0.087],
      [0.156, 1.113, d * 0.074],
      [0.201, 1.061, d * 0.067],
    ],
    [0.001, 0.008, 0.009, 0.001],
    0x227087,
    10,
    6
  )
  const eye = m.shapes.length
  m.oval([0.032, 1.201, d * 0.081], [0.03, 0.026, 0.013], ink, [], 13)
  m.oval([0.032, 1.202, d * 0.089], [0.021, 0.02, 0.009], 0xab773a, [], 12)
  const pupil = m.shapes.length
  m.oval([0.029, 1.203, d * 0.095], [0.014, 0.015, 0.007], 0x09080b, [], 11)
  m.oval([0.023, 1.21, d * 0.101], [0.004, 0.004, 0.002], pearl, [], 7)
  assign(m, pupil, 12)
  assign(m, eye, 5)
  assign(m, face, 3)
}

function bill(m) {
  const upper = m.shapes.length
  sweep(
    m,
    [
      [-0.014, 1.197, 0, 0.025, 0.057],
      [-0.062, 1.2, 0, 0.023, 0.047],
      [-0.131, 1.198, 0, 0.019, 0.032],
      [-0.205, 1.192, 0, 0.012, 0.018],
      [-0.26, 1.18, 0, 0.007, 0.009],
      [-0.283, 1.165, 0, 0.001],
    ],
    (x, y, z, i) => color(i % 12 === 3 ? 0x78694c : 0x242426),
    12
  )
  for (const d of sides)
    m.oval([-0.085, 1.204, d * 0.043], [0.019, 0.005, 0.005], ink, [0, -d * 0.22, 0.039], 8)
  assign(m, upper, 3)
  const lower = m.shapes.length
  sweep(
    m,
    [
      [-0.006, 1.163, 0, 0.019, 0.055],
      [-0.058, 1.167, 0, 0.015, 0.047],
      [-0.135, 1.17, 0, 0.011, 0.031],
      [-0.192, 1.173, 0, 0.008, 0.018],
      [-0.252, 1.174, 0, 0.001],
    ],
    (x, y, z, i) => color(i % 12 === 3 ? 0x803931 : ink),
    12
  )
  assign(m, lower, 4)
}

const period = 17.3,
  at = 6.3,
  rate = 1.096
function pose(b, t, phase) {
  const j = (phase - at) * 20 * rate,
    envelope = calls.warble.samples,
    k = Math.floor(j)
  const call = mix(envelope[k] || 0, envelope[k + 1] || 0, j - k)
  const breath = Math.sin(t * 3.97)
  const sing = pulse(phase, at - 0.73, at, at + 2.57, at + 3.02)
  // The eyes pick up the reply from below before the head and breast lean in.
  const glance = pulse(phase, 9.48, 9.54, 11.24, 12.36)
  const attend = pulse(phase, 9.53, 9.83, 11.27, 12.53)
  const listen = pulse(phase, 9.66, 10.12, 11.25, 12.72)
  const cock = pulse(phase, 9.53, 9.72, 9.94, 10.36)
  const look = drift(t, 278, 17, 1.639, 0.187)
  const turn = (1 - 0.84 * sing) * (1 - 0.78 * listen) * look + 0.46 * listen
  const nod = drift(t, 278, 18, 1.214, 0.321) * (1 - 0.73 * attend)
  pivot(
    b[1],
    b[0],
    rump,
    0,
    0.042 * turn,
    0.071 * listen - 0.047 * sing,
    0,
    0.007 * breath + 0.017 * sing
  )
  pivot(
    b[2],
    b[1],
    shoulder,
    0,
    0.186 * turn,
    0.176 * listen - 0.047 * sing + 0.029 * nod,
    0,
    0.017 * call
  )
  pivot(
    b[3],
    b[2],
    nape,
    0.137 * nod + 0.104 * cock,
    0.658 * turn + 0.12 * attend,
    0.248 * attend + 0.064 * listen - 0.158 * sing - 0.115 * call + 0.083 * nod
  )
  pivot(b[4], b[3], hinge, 0, 0, 0.415 * call)
  const shut = 0.975 * blink(t, 278)
  b[5]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, 1.201 * shut, 0)
    .premultiply(b[3])
  b[12].makeTranslation(-0.004 * glance, -0.003 * glance, 0).premultiply(b[5])
  const crestRebound = pulse(phase, 9.54, 9.77, 10.01, 10.25)
  pivot(
    b[11],
    b[3],
    [0.003, 1.232, 0],
    0.07 * turn - 0.048 * crestRebound,
    0,
    0.12 * sing + 0.027 * breath
  )
  const stretch = pulse(phase, 2.4, 2.96, 3.19, 4.34)
  pivot(
    b[8],
    b[1],
    rump,
    0.031 * Math.sin(1.71 * t),
    0.059 * turn,
    -0.042 * listen + 0.043 * stretch + 0.019 * Math.sin(t * 1.32)
  )
  for (const d of sides) {
    const fold = pulse(phase - 0.072 * d, 3.19, 3.32, 3.42, 3.72)
    const flare =
      0.023 +
      0.012 * breath +
      0.056 * sing +
      stretch * (0.118 + 0.053 * Math.sin(12.7 * t + d * 0.42)) -
      0.045 * fold
    pivot(b[d < 0 ? 6 : 7], b[1], [0.116, 0.62, d * 0.13], -d * flare, 0, 0.041 * stretch)
    const trail = pulse(phase - 0.06 * d, 9.86, 10.36, 11.33, 13.06)
    pivot(
      b[d < 0 ? 9 : 10],
      b[8],
      [0, -1.416, 0],
      0.032 * Math.sin(1.71 * t - 1.01 - d * 0.24),
      0,
      0.041 * Math.sin(1.32 * t - 0.88 - d * 0.12) - 0.044 * stretch - 0.025 * trail
    )
  }
}

export default function (w) {
  const m = new Model(w, 216, 546, 'Длиннохвостая птица на выступе источника')
  branch(m)
  breast(m)
  for (const d of sides) {
    grip(m, d)
    wing(m, d)
    train(m, d)
    crown(m, d)
  }
  bill(m)
  assign(m, 0, 0)
  const bird = m.place(1.07, 0, 0, 4.65 * 1.07)
  bird.position.x += 5.06 * 1.07
  bird.position.z += 0.96 * 1.07
  // Scene details follow the scene clock, including missed sound cues.
  // Share the same skin palette for the colour and live shadow passes.
  const b = palette()
  bird.material = w.tableau
  bird.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const head = new Object3D()
  head.name = 'Голова длиннохвостой птицы'
  bird.add(head)
  head.matrixAutoUpdate = false
  head.userData.foley = {
    profile: ['warble', 14.8, 0.193, 13, rate],
    point: [-0.139, 1.175, 0],
    event: true,
  }
  let previous
  w.animate.push((t) => {
    const phase = t % period
    pose(b, t, phase)
    head.matrix.copy(b[3])
    head.matrixWorldNeedsUpdate = true
    const cue = Math.floor(t / period) * period + at
    if (previous < cue && t >= cue && t - previous < 0.4) w.cue?.('detail', head)
    previous = t
  })
}
