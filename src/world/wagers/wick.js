import { nativeSpan } from '../nativeSpan.js'
import { nativePalm } from '../nativeHand.js'
import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
import { modelTrunk, modelJoint } from '../figurePlanes.js'
import { CatmullRomCurve3, Euler, MathUtils, Matrix4, Object3D, Vector3 } from 'three'
import { TAU, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { smallFlame } from '../firelight.js'
import { digit, foot } from '../extremities.js'
import { ribbon } from '../eyes.js'
import { bind, palette, pivot, pulse } from '../rig.js'
import { join, placeParts, rings, surfaceSampler, sweep } from '../sculpt.js'
import { hair } from '../tresses.js'

const skin = 0xe4bd87
const headOrigin = [0.51, 2.445, -0.664]
const headSize = 0.231
const wrist = [0.489, 1.625, 0.292]
const marks = [0.961, 6.041, 12.691, 15.891]
const { sin, cos, exp, PI } = Math
const bell = (x, h) => exp(-((x / h) ** 2))
const vec = (p) => new Vector3(...p)
const curve = (points) => new CatmullRomCurve3(points.map(vec))
const model = (w, name) => new Model(w, 1490, 840, name)
const texture = (x, y, z) =>
  0.024 * sin(109 * x + 73 * y + 41 * z) +
  0.015 * sin(71 * x - 129 * y + 181 * z) +
  0.013 * cos(253 * x + 111 * y - 61 * z)
const flesh = (x, y, z) =>
  color(skin)
    .lerp(color(0x934c33), 0.11 + 0.13 * bell(y - 1.37, 0.28) + 0.08 * bell(z + 0.97, 0.33))
    .multiplyScalar(0.91 + 0.04 * sin(10 * y + 6 * x) + texture(x, y, z))
const profile = (points, count) => {
  const path = curve(points.map(([y, r, d]) => [r, y, d]))
  return Array.from({ length: count }, (_, i) => path.getPoint(i / (count - 1)))
}
function anchor(parent, name, point) {
  const o = new Object3D()
  o.name = name
  o.position.set(...point)
  parent.add(o)
  return o
}

function standingFigure(m) {
  // Reaching the rail pulls the shoulder girdle forward over the pelvis.
  const rows = [
    [1.098, 0.019, 0.054],
    [1.132, 0.147, 0.108],
    [1.173, 0.223, 0.143],
    [1.251, 0.26, 0.178],
    [1.337, 0.265, 0.202],
    [1.425, 0.237, 0.204],
    [1.518, 0.212, 0.187],
    [1.624, 0.214, 0.163],
    [1.732, 0.225, 0.167],
    [1.847, 0.248, 0.175],
    [1.954, 0.285, 0.175],
    [2.063, 0.321, 0.145],
    [2.121, 0.292, 0.123],
    [2.166, 0.209, 0.111],
    [2.204, 0.127, 0.101],
    [2.248, 0.111, 0.098],
    [2.306, 0.105, 0.096],
    [2.361, 0.082, 0.081],
    [2.397, 0.033, 0.04],
  ]
  const outline = profile(rows, m.world.cpu ? 36 : 57)
  const rib = (x, y) =>
    bell(x - 0.14, 0.104) * bell(y - 1.902 - 0.29 * (x - 0.14), x > 0.14 ? 0.106 : 0.127) * 0.095 +
    bell(x + 0.143, 0.108) * bell(y - 1.932 + 0.15 * (x + 0.14), 0.119) * 0.096
  const center = (y) => [
    0.502 + 0.032 * bell(y - 1.62, 0.4),
    -1.243 + 0.643 * MathUtils.smoothstep(y, 1.235, 2.51) - 0.087 * MathUtils.smoothstep(y, 2.147, 2.343),
  ]
  const torso = rings(
    m,
    outline.length,
    m.world.cpu ? 34 : 58,
    (j, a) => {
      const { x: r, y, z: d } = outline[j]
      const [cx, cz] = center(y)
      const x = r * sin(a)
      const front = cos(a)
      const clavicle =
        0.012 *
          bell(y - 2.114 - 0.068 * Math.abs(x) + 0.01 * x, 0.029) *
          bell(Math.abs(x) - 0.14, 0.116) -
        0.019 * bell(y - 2.144, 0.044) * bell(x, 0.067)
      const breast = rib(x, y)
      const tips =
        0.006 * bell(x + 0.151, 0.016) * bell(y - 1.919, 0.018) +
        0.007 * bell(x - 0.151, 0.018) * bell(y - 1.872, 0.019)
      const shoulders = 0.035 * bell(Math.abs(x) - 0.157, 0.091) * bell(y - 2.04 + 0.19 * x, 0.107)
      const spine = 0.017 * bell(x, 0.048) * bell(y - 1.833, 0.391)
      const seat = 0.052 * bell(Math.abs(x) - 0.103, 0.097) * bell(y - 1.3, 0.119)
      const hollow = 0.013 * bell(x + 0.012, 0.028) * bell(y - 1.618, 0.029)
      const topography =
        front > 0 ? (breast + tips) / Math.max(0.6, front) + clavicle - hollow : shoulders - spine + seat
      return [cx + x, y - 0.075 * x, cz + front * (d + topography) + 0.12 * x]
    },
    (x, y, z) => {
      const [cx, cz] = center(y)
      const u = x - cx
      const front = MathUtils.smoothstep(z - cz, 0.015, 0.13)
      const blush = bell(y - 1.954, 0.24) * bell(u + 0.052, 0.19)
      const shade = bell(Math.abs(u) - 0.155, 0.117) * bell(y - 1.794 + 0.24 * u, 0.052)
      const details =
        bell(u + 0.153, 0.022) * bell(y - 1.929, 0.026) + bell(u - 0.15, 0.022) * bell(y - 1.861, 0.024)
      return flesh(x, y, z)
        .lerp(color(0xba7951), 0.2 * blush * front)
        .lerp(color(0x8f5038), front * (0.18 * shade + 0.56 * details))
        .lerp(color(0xe5cb9f), 0.12 * front * bell(u + 0.19, 0.153) * bell(y - 2.071, 0.19))
    }
  )
  const rowAt = (y) => outline.findIndex((point) => point.y >= y)
  modelTrunk(torso, m.world.cpu ? 34 : 58, {
    hip: rowAt(1.307),
    chest: rowAt(1.91),
    reach: -0.058,
    strength: 0.44,
  })
  for (const side of [-1, 1]) {
    const left = side < 0
    const ankle = left ? [0.309, 0.1427, -1.409] : [0.738, 0.1427, -1.521]
    const sections = [
      [0.503 + side * 0.139, 1.365, -1.24, 0.12, 0.126],
      [0.499 + side * 0.147, 1.255, -1.238, 0.15, 0.171],
      [0.498 + side * 0.156, 1.145, -1.216, 0.151, 0.157],
      [0.499 + side * 0.173, 1.025, -1.204, 0.132, 0.136],
      [0.503 + side * 0.185, 0.88, -1.194, 0.11, 0.112],
      [0.507 + side * 0.194, 0.749, -1.18 + 0.047 * side, 0.085, 0.101],
      [0.511 + side * 0.198, 0.668, -1.199 + 0.054 * side, 0.077, 0.089],
      [0.516 + side * 0.212, 0.551, -1.252 + 0.04 * side, 0.094, 0.103],
      [0.521 + side * 0.211, 0.438, -1.312 + 0.037 * side, 0.09, 0.096],
      [0.523 + side * 0.203, 0.314, -1.383 + 0.035 * side, 0.066, 0.074],
      [0.523 + side * 0.207, 0.207, ankle[2] + 0.02, 0.048, 0.058],
      [...ankle, 0.049, 0.052],
      [ankle[0], 0.103, ankle[2], 0.037, 0.048],
    ]
    const leg = sweep(m, sections, flesh, m.world.cpu ? 14 : 24)
    modelJoint(leg, m.world.cpu ? 14 : 24, 6, true)
    const socket = [0.503 + side * 0.14, 1.278, -1.252]
    const pelvis = [0.19, 0.244, 0.223]
    join(leg, socket, pelvis, 0.89)
    join(torso, socket, pelvis, 0.72)
    const begin = m.shapes.length
    foot(m, [0, 0.08, 0], false, -side, skin, false)
    for (const piece of m.shapes.slice(begin)) piece.translate(0, -0.08, 0)
    placeParts(m, begin, ankle, [0, side * 0.23, 0], [1.8, 1.8, 1.8])
  }
  join(torso, [0.263, 2.031, -0.696], [0.157, 0.142, 0.163], 0.55)
  join(torso, [0.776, 2.036, -0.678], [0.146, 0.139, 0.158], 0.55)
}

function arms(m, support) {
  const joints = support
    ? [
        [0.65, 2.04, -0.729, 0.032, 0.037],
        [0.712, 2.057, -0.705, 0.078, 0.081],
        [0.748, 2.065, -0.688, 0.099, 0.105],
        [0.789, 2.029, -0.646, 0.112, 0.113],
        [0.825, 1.981, -0.598, 0.107, 0.105],
        [0.86, 1.922, -0.549, 0.094, 0.093],
        [0.896, 1.864, -0.497, 0.083, 0.083],
        [0.929, 1.813, -0.439, 0.069, 0.076],
        [0.946, 1.772, -0.385, 0.067, 0.072],
        [0.986, 1.735, -0.313, 0.071, 0.068],
        [1.016, 1.694, -0.234, 0.065, 0.058],
        [1.043, 1.641, -0.136, 0.054, 0.045],
        [1.066, 1.579, -0.046, 0.041, 0.037],
        [1.082, 1.544, 0.016, 0.039, 0.033],
      ]
    : [
        [0.369, 2.061, -0.749, 0.033, 0.035],
        [0.319, 2.08, -0.735, 0.074, 0.078],
        [0.278, 2.084, -0.711, 0.096, 0.099],
        [0.235, 2.053, -0.665, 0.114, 0.105],
        [0.194, 2.008, -0.598, 0.105, 0.101],
        [0.161, 1.962, -0.52, 0.099, 0.087],
        [0.131, 1.914, -0.441, 0.083, 0.079],
        [0.116, 1.854, -0.365, 0.07, 0.072],
        [0.125, 1.815, -0.291, 0.072, 0.072],
        [0.161, 1.792, -0.22, 0.081, 0.072],
        [0.221, 1.768, -0.134, 0.076, 0.068],
        [0.312, 1.736, -0.025, 0.061, 0.058],
        [0.407, 1.682, 0.135, 0.048, 0.044],
        [...wrist, 0.04, 0.036],
      ]
  const sides = m.world.cpu ? 14 : 24
  const arm = sweep(m, joints, flesh, sides, [0, 1, 0])
  join(arm, support ? [0.776, 2.036, -0.678] : [0.263, 2.031, -0.696], [0.157, 0.142, 0.163])
  if (!support) bind(arm, 0, 1, (_x, _y, _z, i) => MathUtils.smoothstep(Math.floor(i / sides), 7, 13))
  nativeSpan(arm, supporting(true), 0, sides, 0, 13, 7)
}

// The supporting palm rests on the top bevel. The fingertips fold around
// its front arris and leave the carved edge visible between their pads.
function fitBevel(m, begin) {
  const bevel = new Matrix4().makeRotationFromEuler(new Euler(0.34, 0, 0.27, 'YXZ'))
  bevel.setPosition(0.531, -0.61, -0.64)
  const inverse = bevel.clone().invert()
  const point = new Vector3()
  for (const g of m.shapes.slice(begin)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(inverse)
      // Round the finger pad around the corner as well. Clamping the
      // endpoints alone lets a long facet cut across the wooden bevel.
      const rim =
        MathUtils.smoothstep(point.z, 0.075, 0.126) * MathUtils.smoothstep(point.y, 1.915, 1.968)
      point.z += 0.012 * rim
      point.y += 0.012 * rim
      const top = 1.991 - point.y
      const front = 0.15 - point.z
      if (point.y < 1.88 || point.z < -0.2065) continue
      if (top > 0 && front > 0) {
        if (top < front) point.y += top
        else point.z += front
      }
      point.applyMatrix4(bevel)
      p.setXYZ(i, point.x, point.y, point.z)
    }
    g.computeVertexNormals()
  }
}

function hands(m, support) {
  const stations = support
    ? [
        [1.067, 1.568, -0.016, 0.027, 0.03],
        [1.082, 1.542, 0.025, 0.037, 0.032],
        [1.099, 1.526, 0.074, 0.045, 0.028],
        [1.124, 1.513, 0.118, 0.052, 0.026],
        [1.146, 1.492, 0.158, 0.054, 0.018],
        [1.152, 1.482, 0.174, 0.03, 0.009],
      ]
    : [
        [-0.028, 0.024, -0.049, 0.029, 0.023],
        [0, 0, 0, 0.04, 0.036],
        [0.013, -0.017, 0.036, 0.047, 0.036],
        [0.021, -0.041, 0.06, 0.056, 0.036],
        [0.031, -0.061, 0.08, 0.055, 0.03],
        [0.034, -0.079, 0.095, 0.041, 0.019],
      ]
  sweep(m, stations, flesh, m.world.cpu ? 15 : 22, [0, 1, 0.4])
  nativePalm(m.shapes.at(-1), supporting(true), m.world.cpu ? 15 : 22, support ? 1 : -1)
  for (let j = 0; j < 4; j++) {
    const a = (j - 1.5) * 0.029
    const points = support
      ? [
          [1.141 + a, 1.502 + 0.26 * a, 0.149],
          [1.162 + a * 1.36, 1.473 + 0.26 * a, 0.213],
          [1.183 + a * 1.51, 1.436 + 0.29 * a, 0.269],
          [1.179 + a * 1.68, 1.358 + 0.54 * a + 0.011 * (j - 1) ** 2, 0.285],
        ]
      : [
          [0.027 + a, -0.059 + 0.46 * a, 0.065],
          [0.052 + a, -0.082 + 0.46 * a, 0.094],
          [0.064 + a, -0.109 + 0.46 * a, 0.074],
          [0.064 + a, -0.093 + 0.46 * a, 0.043],
        ]
    const path = curve(points)
    digit(
      m,
      (t) => path.getPoint(t).toArray(),
      0.016 - 0.0008 * j,
      skin,
      support ? [0, 1, 0] : [0, 0, 1],
      0.86,
      1,
      j + 1
    )
  }
  const thumb = curve(
    support
      ? [
          [1.096, 1.519, 0.068],
          [1.066, 1.495, 0.117],
          [1.053, 1.467, 0.169],
          [1.069, 1.459, 0.22],
        ]
      : [
          [0.02, -0.016, 0.015],
          [0.051, -0.029, 0.037],
          [0.086, -0.052, 0.052],
          [0.091, -0.069, 0.061],
        ]
  )
  digit(m, (t) => thumb.getPoint(t).toArray(), 0.021, skin, [0, 0.8, 0.6], 0.86, 1, 0)
}

function portrait(m) {
  const outline = profile(
    [
      [-0.975, 0.016, 0.029],
      [-0.924, 0.182, 0.253],
      [-0.806, 0.332, 0.433],
      [-0.639, 0.45, 0.577],
      [-0.471, 0.543, 0.648],
      [-0.28, 0.628, 0.71],
      [-0.104, 0.645, 0.724],
      [0.085, 0.648, 0.733],
      [0.289, 0.657, 0.746],
      [0.481, 0.638, 0.707],
      [0.666, 0.548, 0.622],
      [0.827, 0.409, 0.461],
      [0.937, 0.245, 0.283],
      [0.986, 0.013, 0.017],
    ],
    m.world.cpu ? 43 : 76
  )
  const pigment = (x, y, z) => {
    const u = Math.abs(x)
    const front = MathUtils.smoothstep(z, 0, 0.65)
    const cheek = bell(u - 0.365, 0.192) * bell(y + 0.2 + 0.13 * x, 0.134)
    const socket = bell(u - 0.257, 0.18) * bell(y - 0.025 + 0.19 * x, 0.13)
    const chin = bell(x, 0.31) * bell(y + 0.777, 0.19)
    const warmth = bell(x + 0.038, 0.209) * bell(y + 0.353, 0.17)
    const temple = bell(u - 0.57, 0.107) * bell(y - 0.275, 0.397)
    return color(skin)
      .lerp(color(0xc47f54), 0.26 * cheek * front + 0.27 * warmth * front)
      .lerp(
        color(0x6e4632),
        0.4 * socket * front +
          0.3 * temple +
          0.18 * chin +
          0.113 * front * bell(u - 0.432, 0.114) * bell(y + 0.388 + 0.21 * x, 0.131)
      )
      .lerp(color(0xf3dec0), 0.25 * front * bell(x + 0.17, 0.312) * bell(y - 0.44, 0.31))
      .multiplyScalar(0.91 + 0.023 * sin(14 * x + 11 * y) + texture(x / 4, y / 4, z / 4))
  }
  const face = rings(
    m,
    outline.length,
    m.world.cpu ? 58 : 88,
    (j, a) => {
      a -= 0.55 * sin(a)
      const { x: r, y, z: d } = outline[j]
      const f = cos(a)
      const x = r * sin(a)
      const u = Math.abs(x)
      const shift = -0.022 * bell(y + 0.4, 0.51) + 0.029 * x
      const nose =
        0.152 * bell(x + 0.019, 0.112) * bell(y + 0.16, 0.267) +
        0.114 * bell(x + 0.022, 0.107) * bell(y + 0.277, 0.092) +
        0.063 * bell(u - 0.103, 0.05) * bell(y + 0.31, 0.065)
      const orbit = 0.075 * bell(u - 0.272, 0.172) * bell(y - 0.02 + 0.19 * x, 0.113)
      const brow = 0.034 * bell(u - 0.256, 0.22) * bell(y - 0.163 + 0.16 * x, 0.06)
      const cheek = 0.064 * bell(u - 0.367, 0.2) * bell(y + 0.198, 0.155)
      const muzzle = 0.068 * bell(x + 0.032, 0.229) * bell(y + 0.47, 0.18)
      const cheekTurn = bell(u - 0.432, 0.114) * bell(y + 0.388 + 0.21 * x, 0.131)
      const mouth = 0.021 * bell(x + 0.035, 0.133) * bell(y + 0.554, 0.071)
      const chin = 0.079 * bell(x + 0.024, 0.233) * bell(y + 0.772, 0.108)
      return [
        x + shift,
        y + 0.014 * x,
        d * f -
          0.042 +
          Math.max(0, f) * (nose - orbit + brow + cheek + muzzle - mouth + chin - 0.032 * cheekTurn),
      ]
    },
    pigment
  )
  nativeHead(face, supporting())
  const sample = surfaceSampler(face, -0.85, 0.24)
  for (const d of [-1, 1]) {
    const n = m.world.cpu ? 16 : 24
    const eye = (t) => {
      const x = d * (0.247 + 0.127 * t) - 0.011
      const y = -0.027 - 0.066 * (t + 0.3) - 0.024 * d
      return [x, y, sample(x, y, 0.588)]
    }
    ribbon(
      m,
      n,
      7,
      (t, v) => {
        const [x, y, z] = eye(-d * t)
        const arch = (1 - t * t) ** 0.74
        return [x, y + arch * (v * 0.054 - 0.019), z + arch * (0.01 + 0.011 * sin(PI * v))]
      },
      (x, y) => {
        const iris = bell(x - (d * 0.244 - 0.026), 0.035)
        return color(0xa08a68)
          .lerp(color(0x332720), 0.69 * iris)
          .multiplyScalar(0.83 - 1.4 * y)
      }
    )
    const lid = (t, upper) => {
      const [x, y, z] = eye(t)
      const arch = (1 - t * t) ** 0.74
      return [x, y + arch * (upper ? 0.033 : -0.019), z + arch * 0.016]
    }
    for (const upper of [true, false]) {
      ribbon(
        m,
        n,
        6,
        (t, v) => {
          const [x, y, z] = lid((upper ? -d : d) * t, upper)
          const arch = (1 - t * t) ** 0.61
          const by = y + (upper ? 0.105 : -0.098) * v * arch
          return [x, by, MathUtils.lerp(z, sample(x, by, z) - 0.004, v) + 0.009 * arch * sin(PI * v)]
        },
        (x, y, z) => pigment(x, y, z).lerp(color(0x94634a), 0.19)
      )
      const outline = Array.from({ length: n + 1 }, (_, j) => lid((2 * j) / n - 1, upper))
      m.curl(
        outline,
        [0.0005, 0.004, upper ? 0.0075 : 0.004, 0.004, 0.0005],
        upper ? 0x563825 : 0xb1835d,
        n,
        6
      )
    }
    for (let j = 0; j < 4; j++) {
      const brow = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8
        const x = d * (0.106 + 0.321 * t) - 0.009
        const y = 0.123 + 0.065 * sin(PI * t) - 0.034 * t * t - 0.026 * d + 0.011 * j * sin(PI * t)
        return [x, y, sample(x, y, 0.633) + 0.006 + j * 0.001]
      })
      m.curl(brow, [0.001, 0.004, 0.005, 0.002, 0.0001], 0x815437, 15, 4)
    }
    const nostril = [
      [0.03, -0.346],
      [0.064, -0.336],
      [0.1, -0.342],
      [0.13, -0.316],
    ].map(([x, y]) => [d * x - 0.019, y + 0.008 * d, sample(d * x - 0.019, y + 0.008 * d, 0.692) + 0.001])
    m.curl(nostril, [0.001, 0.014, 0.01, 0.0005], 0x71422d, 15, 7)
  }
  const hairline = m.shapes.length
  hair(m, 0x563820, 0, 3.18, false)
  // Broader lengths pass behind the shoulders, following the curl of the cap.
  for (const d of [-1, 1]) {
    for (let j = 0; j < (m.world.cpu ? 7 : 13); j++) {
      const a = 0.86 + j * 0.109 * (m.world.cpu ? 1.8 : 1)
      const phase = 2.4 * j
      const path = curve([
        [d * (0.57 + 0.092 * sin(a)), 0.29, 0.69 * cos(a)],
        [d * (0.66 + 0.1 * sin(a)), -0.479, 0.648 * cos(a)],
        [d * (0.755 + 0.24 * sin(a)), -1.29, 0.6 * cos(a) - 0.23],
        [d * (0.877 + 0.34 * sin(a)), -2.1, 0.57 * cos(a) - 0.506],
        [d * (0.807 + 0.5 * sin(a)), -3.13 - 0.46 * sin(j), 0.57 * cos(a) - 0.814],
      ])
      const strand = color(0x6b4425).lerp(color(0xa06a35), 0.25 + 0.2 * sin(phase))
      const points = Array.from({ length: 18 }, (_, i) => {
        const t = i / 17
        const p = path.getPoint(t)
        const taper = sin(PI * t ** 0.75)
        return [
          p.x + 0.085 * taper * sin(14 * t + phase),
          p.y,
          p.z + 0.105 * taper * cos(12 * t + phase),
          0.002 + 0.102 * taper,
          0.002 + 0.066 * taper,
        ]
      })
      sweep(
        m,
        points,
        (x, y, z, i) =>
          strand.clone().multiplyScalar(1 + 0.27 * cos((i * TAU) / 9) + 0.11 * sin(16 * y + z)),
        9
      )
    }
  }
  for (const g of m.shapes.slice(hairline)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const flow = MathUtils.smoothstep(-p.getY(i), 0.66, 3.09)
      p.setX(i, x + x * flow * 0.077)
      p.setZ(i, p.getZ(i) - 1.75 * flow)
    }
    g.computeVertexNormals()
  }
  return sample
}

const lipCenter = [-0.031, -0.556, 0.693]
function lips(m, sample) {
  const n = m.world.cpu ? 28 : 46
  const outline = [
    [0.187, 0.082, 0.077, -0.007, 0xb18465],
    [0.175, 0.069, 0.073, 0.022, 0xa96d51],
    [0.156, 0.053, 0.054, 0.033, 0x99583e],
    [0.143, 0.042, 0.034, 0.029, 0x6c3929],
    [0.118, 0.034, 0.026, 0.016, 0x46251e],
    [0.07, 0.018, 0.012, 0.012, 0x321d16],
    [0.001, 0.001, 0.001, 0.008, 0x291a13],
  ]
  rings(
    m,
    outline.length,
    n,
    (i, a) => {
      const [r, up, down, depth] = outline[i]
      const x = -r * sin(a)
      const f = cos(a)
      const y = f * (f > 0 ? up + 0.008 * cos(2 * a) : down) - 0.04 * x + 0.009 * sin(2 * a)
      const z = sample(x + lipCenter[0], y + lipCenter[1], lipCenter[2]) - lipCenter[2]
      return [x, y, z + depth]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      return color(outline[row][4]).lerp(color(0xe3ad80), row === 2 && y < 0 ? 0.36 : 0.02)
    }
  )
  m.curl(
    [
      [-0.075, 0.022, 0.021],
      [-0.031, 0.03, 0.048],
      [0.032, 0.029, 0.048],
      [0.075, 0.019, 0.021],
    ],
    [0.0005, 0.006, 0.006, 0.0005],
    0xd6b18b,
    16,
    5
  )
}

function vessels(m) {
  const gray = (x, y, z) =>
    color(0xc8c5b0)
      .lerp(
        color(0x6d7169),
        MathUtils.clamp(0.2 + 1.27 * (-y - 0.04) + 0.14 * sin(31 * x + 19 * y), 0, 0.78)
      )
      .multiplyScalar(1 + texture(x, y, z) + 0.045 * sin(62 * y + 31 * z))
  // Thrown stoneware, with the lip returning inward to a deep hollow.
  const start = m.shapes.length
  const outline = [
    [-0.198, 0.007, 0.007],
    [-0.197, 0.066, 0.059],
    [-0.185, 0.103, 0.091],
    [-0.146, 0.125, 0.106],
    [-0.099, 0.138, 0.113],
    [-0.049, 0.124, 0.105],
    [-0.008, 0.098, 0.088],
    [0.027, 0.068, 0.064],
    [0.063, 0.057, 0.057],
    [0.088, 0.073, 0.06],
    [0.103, 0.075, 0.06],
    [0.11, 0.067, 0.053],
    [0.101, 0.056, 0.044],
    [0.075, 0.049, 0.04],
    [0.021, 0.049, 0.044],
    [-0.031, 0.07, 0.064],
    [-0.069, 0.04, 0.035],
    [-0.079, 0.001, 0.001],
  ]
  const n = m.world.cpu ? 26 : 48
  rings(
    m,
    outline.length,
    n,
    (i, a) => {
      const [y, r, h] = outline[i]
      const lip = bell(a - 1.5 * PI, 0.34) * bell(y - 0.105, 0.034)
      const faceting = 1 + 0.023 * sin(7 * a + 18 * y) + 0.027 * cos(3 * a - 9 * y)
      return [r * sin(a) * faceting - lip * 0.033, y + lip * 0.024, h * cos(a) * faceting]
    },
    (x, y, z, i) =>
      gray(x, y, z).multiplyScalar(Math.floor(i / n) > 14 ? 0.36 : Math.floor(i / n) > 11 ? 0.67 : 1)
  )
  placeParts(m, start, [0.061, -0.25, 0.122], [0.058, -0.11, -0.9])
  m.curl(
    [
      [0.101, -0.15, 0.13],
      [0.074, -0.102, 0.118],
      [0.017, -0.103, 0.073],
      [-0.04, -0.137, 0.073],
      [-0.06, -0.174, 0.109],
      [-0.045, -0.222, 0.139],
      [-0.009, -0.25, 0.139],
    ],
    [0.019, 0.017, 0.014, 0.014, 0.013, 0.017, 0.018],
    gray,
    30,
    9
  )
  const candle = [
    [-0.243, -0.164, 0.042, 0.014, 0.014],
    [-0.228, -0.152, 0.043, 0.022, 0.018],
    [-0.116, -0.114, 0.046, 0.02, 0.023],
    [0.006, -0.076, 0.049, 0.022, 0.021],
    [0.11, -0.036, 0.046, 0.019, 0.021],
    [0.21, 0.001, 0.039, 0.02, 0.018],
    [0.303, 0.037, 0.034, 0.019, 0.019],
    [0.324, 0.044, 0.031, 0.014, 0.014],
  ]
  const wax = (x, y, z) =>
    color(0xdfd7b9)
      .lerp(color(0x82877d), 0.19 + 0.21 * sin(56 * x + 43 * z) + 0.073 * sin(170 * x - 61 * z))
      .multiplyScalar(1 + texture(x, y, z))
  sweep(m, candle, wax, m.world.cpu ? 12 : 21)
  for (let i = 0; i < 6; i++) {
    const x = 0.187 + 0.018 * i
    m.curl(
      [
        [x - 0.009, -0.01 + 0.008 * i, 0.052],
        [x, -0.009 + 0.008 * i, 0.056],
        [x + 0.027, -0.01 + 0.008 * i, 0.055],
      ],
      [0.0005, 0.005 + 0.0017 * sin(i), 0.001],
      wax,
      8,
      5
    )
  }
  m.curl(
    [
      [0.319, 0.041, 0.032],
      [0.331, 0.048, 0.032],
      [0.338, 0.058, 0.031],
      [0.339, 0.068, 0.029],
    ],
    [0.006, 0.005, 0.0035, 0.0005],
    0x3d2820,
    12,
    7
  )
}

function flame(m) {
  const n = m.world.cpu ? 13 : 22
  const stations = [
    [0.0, 0.0, 0.002, 0x893619],
    [0.004, 0.01, 0.009, 0xe79731],
    [0.008, 0.026, 0.016, 0xffe795],
    [0.014, 0.048, 0.021, 0xffedaf],
    [0.023, 0.074, 0.023, 0xffcc5a],
    [0.027, 0.103, 0.023, 0xe66e26],
    [0.022, 0.13, 0.018, 0xc94616],
    [0.023, 0.154, 0.012, 0xb03913],
    [0.034, 0.18, 0.006, 0xa0331c],
    [0.028, 0.204, 0.001, 0x892311],
  ]
  const g = rings(
    m,
    stations.length,
    n,
    (j, a) => {
      const [x, y, r] = stations[j]
      return [x + r * sin(a), y, r * 0.59 * cos(a) - y * 0.098]
    },
    (x, y, z, i) => color(stations[Math.floor(i / n)][3]).multiplyScalar(1 - 0.11 * cos((i * TAU) / n))
  )
  m.luminous(g)
  const core = m.oval([0.008, 0.034, 0], [0.013, 0.034, 0.011], 0xfff1bc, [0, 0, -0.29], 16)
  m.luminous(core)
}

export function wick(w, root) {
  const body = model(w, 'Свечница')
  standingFigure(body)
  const supporting = body.shapes.length
  arms(body, true)
  hands(body, true)
  fitBevel(body, supporting)
  const main = mount(body, root, [0, 0, 0])
  const movingArm = model(w, 'Предплечье свечницы')
  arms(movingArm, false)
  const left = mount(movingArm, main, [0, 0, 0])
  const bones = palette()
  left.material = w.flesh
  left.onBeforeRender = (_renderer, _scene, _camera, _geometry, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = bones
    material.uniformsNeedUpdate = true
  }

  const holding = model(w, 'Кисть, свеча и кувшин')
  hands(holding, false)
  vessels(holding)
  const grip = mount(holding, main, wrist)
  const jug = anchor(grip, 'Середина кувшина', [0.024, -0.317, 0.128])
  const ember = anchor(grip, 'Фитиль свечи', [0.338, 0.059, 0.031])
  const fire = model(w, 'Пламя свечи')
  flame(fire)
  const flicker = mount(fire, ember, [0, 0, 0])
  flicker.material = smallFlame(w, 0.204)

  const bust = model(w, 'Лицо свечницы')
  const sample = portrait(bust)
  const head = mount(bust, main, headOrigin)
  head.scale.setScalar(headSize)
  const mouthModel = model(w, 'Губы свечницы')
  lips(mouthModel, sample)
  const mouth = mount(mouthModel, head, lipCenter)
  const crown = anchor(head, 'Опора кости на темени', [0.008, 1.071, -0.059])
  // The die uses scene metres, while the head mesh uses normalized anatomy.
  crown.scale.setScalar(1 / headSize)
  main.userData = { flame: ember, jug, mouth, crown }

  const move = (time) => {
    const t = ((time % 21) + 21) % 21
    const fade = pulse(t, 0.22, 0.64, 20.3, 20.94)
    const breath = fade * sin((t * TAU) / 4.93)
    let speak = 0
    let brace = 0
    for (const mark of marks) {
      speak += pulse(t, mark - 0.24, mark + 0.011, mark + 0.102, mark + 0.56)
      brace += pulse(t, mark - 0.19, mark + 0.035, mark + 0.125, mark + 0.66)
    }
    const glance = pulse(t, 8.15, 9.2, 10.75, 11.95)
    head.rotation.set(
      0.15 + 0.046 * speak - 0.09 * glance,
      -0.13 + 0.16 * glance,
      0.239 + 0.025 * breath,
      'YXZ'
    )
    head.position.y = headOrigin[1] + 0.006 * breath
    mouth.scale.set(1 - 0.11 * speak + 0.027 * breath, 1 + 0.48 * speak + 0.08 * breath, 1)
    mouth.position.y = lipCenter[1] - 0.012 * speak

    const dx = -0.006 * brace + 0.005 * breath
    const dy = 0.022 * brace + 0.009 * breath
    const dz = 0.013 * brace - 0.008 * breath
    grip.position.set(wrist[0] + dx, wrist[1] + dy, wrist[2] + dz)
    grip.rotation.set(0.043 * brace, 0.043 * breath, -0.032 * brace + 0.026 * breath, 'YXZ')
    const { x: rx, y: ry, z: rz } = grip.rotation
    pivot(bones[1], bones[0], wrist, rx, ry, rz, dx, dy, dz)
    const flick = fade * (0.49 * sin(17.7 * t) + 0.33 * sin(24.2 * t + 0.67) + 0.18 * cos(39.1 * t))
    flicker.rotation.z = -0.19 * flick - 0.1 * brace
    flicker.rotation.x = 0.11 * flick
    flicker.scale.set(1 + 0.072 * flick, 1 + 0.136 * flick - 0.13 * brace, 1 + 0.07 * flick)
  }
  w.animate.push(move)
  move(0)
  return main
}
