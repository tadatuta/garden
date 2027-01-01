import { deferSpan,tubeDigit } from '../nativeSpan.js'
import { nativePalm } from '../nativeHand.js'
import { fitSpan, supporting } from '../cast.js'
import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { rings, sweep, surfaceSampler } from '../sculpt.js'
import { assign, attach, bind, blink, pivot, pulse } from '../rig.js'
import { heaveAt, period } from '../cycle.js'
import { expression } from '../acting.js'

const { smoothstep } = MathUtils
const ochre = 0x9d7c49
const linen = color(0xbba579)
const soil = color(0x4d3b2d)
const cheek = color(0xbb8264)
const chalk = color(0xe6cc9e)
const neck = [1.427, 1.533, -0.593]
const waist = [1.54, 0.88, -1.09]
const bell = (x) => Math.exp(-x * x)
const warp = (x, y, z) => fb(28 * x - 14 * z + 2 * y, 8 * y + 16 * z)
const pleat = (p) => 0.68 * Math.sin(p) + 0.21 * Math.sin(2 * p - 0.67) + 0.11 * Math.sin(3 * p + 1.29)

function habit(m) {
  // The folds gather above the hips and fan out over the bent knees.
  const rows = [
    [1.59, 0.038, -1.17, 0.31, 0.25],
    [1.59, 0.105, -1.17, 0.465, 0.39],
    [1.58, 0.145, -1.18, 0.492, 0.41],
    [1.57, 0.239, -1.19, 0.501, 0.43],
    [1.56, 0.37, -1.18, 0.478, 0.411],
    [1.55, 0.552, -1.15, 0.42, 0.37],
    [1.54, 0.82, -1.105, 0.344, 0.322],
    [1.53, 0.974, -1.03, 0.322, 0.31],
    [1.515, 1.074, -0.981, 0.303, 0.292],
    [1.505, 1.137, -0.931, 0.313, 0.322],
    [1.482, 1.247, -0.869, 0.337, 0.339],
    [1.46, 1.399, -0.757, 0.386, 0.329],
    [1.443, 1.502, -0.691, 0.396, 0.331],
    [1.425, 1.575, -0.642, 0.338, 0.289],
    [1.414, 1.631, -0.609, 0.207, 0.188],
    [1.398, 1.693, -0.58, 0.135, 0.142],
  ]
  const n = m.world?.cpu ? 40 : 64
  const cloth = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, z, rx, rz] = rows[i]
      const phase = a + 0.17 * y + 0.15 * Math.sin(2 * a - 3 * y)
      const gather = 0.043 * bell((y - 0.83) / 0.36)
      const drape = 0.072 * (1.04 - 0.42 * y) + gather
      const hem = a + 0.17 * y + 0.11 * Math.sin(2 * a - 3 * y)
      const ground = (1.13 - 0.39 * y) * (0.061 * Math.sin(9 * hem) + 0.032 * Math.cos(15 * hem + 2 * y))
      const fold = MathUtils.lerp(
        ground,
        drape * pleat(8 * phase) + 0.03 * Math.cos(3 * a + 3.2 * y),
        smoothstep(y, 0.14, 0.49)
      )
      return [
        x + rx * Math.sin(a) * (1 + fold),
        y + 0.017 * Math.cos(4 * a + y),
        z + rz * Math.cos(a) * (1 + fold),
      ]
    },
    (x, y, z, i) => {
      const a = (2 * Math.PI * (i % n)) / n
      const p = 8 * (a + 0.17 * y + 0.15 * Math.sin(2 * a - 3 * y))
      const valley = Math.max(0, -pleat(p))
      const pinched = bell((y - 0.87 - 0.074 * Math.sin(2 * a)) / 0.12)
      const shoulder = bell((y - 1.45) / 0.26) * smoothstep(-Math.sin(a), 0.1, 0.93)
      return color(ochre)
        .lerp(soil, 0.39 * valley + 0.27 * pinched + 0.16 * Math.max(0, -Math.cos(a)))
        .lerp(linen, 0.22 * shoulder + 0.12 * Math.max(0, pleat(p)))
        .multiplyScalar(0.82 + 0.1 * y + 0.22 * warp(x, y, z))
    }
  )
  bind(cloth, 0, 2, (_, y) => smoothstep(y, 0.72, 1.45))
}

function sleeve(m, a, b, elbow) {
  // Turn the hem back into the opening, leaving a dark cuff about the elbow.
  const axis = new Vector3(...b).sub(new Vector3(...a)).normalize()
  const across = new Vector3(0, 1, 0).cross(axis).normalize()
  const up = new Vector3().crossVectors(axis, across)
  const rows = [
    [-0.18, 0.064],
    [-0.09, 0.134],
    [0.04, 0.153],
    [0.23, 0.142],
    [0.51, 0.118],
    [0.69, 0.126],
    [0.79, 0.116],
    [0.85, 0.119],
    [0.87, 0.122],
    [0.91, 0.124],
    [0.96, 0.126],
    [0.975, 0.119],
    [0.94, 0.102],
    [0.78, 0.076],
  ]
  const n = m.world?.cpu ? 24 : 36
  const g = rings(
    m,
    rows.length,
    n,
    (i, t) => {
      const [s, r] = rows[i]
      const p = new Vector3(...a).lerp(new Vector3(...b), s)
      p.y += 0.029 * Math.sin(Math.PI * s)
      const d = r * (1 + 0.055 * Math.sin(7 * t + 2 * s) + 0.037 * Math.sin(4 * t - 1.5 * s))
      return p
        .addScaledVector(across, d * Math.cos(t))
        .addScaledVector(up, d * Math.sin(t))
        .toArray()
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const a = (2 * Math.PI * (i % n)) / n
      const fold = Math.sin(7 * a + 2 * rows[j][0])
      return color(j > 11 ? 0x594734 : j === 8 || j === 10 ? 0xc3a778 : j === 9 ? 0x795a3a : ochre)
        .lerp(linen, 0.2 * Math.max(0, Math.sin(a)))
        .lerp(soil, 0.19 * Math.max(0, -fold))
        .multiplyScalar(0.95 + 0.23 * warp(x, y, z))
    }
  )
  bind(g, 2, elbow, (_, y, z, i) => smoothstep(rows[Math.floor(i / n)][0], 0.01, 0.88))
}

function skinWash(g, across) {
  const { position, color: tint, normal } = g.attributes
  const dye = color(0)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const under = Math.max(0, -normal.getY(i))
    const raw = warp(x, y, z)
    const flush = across ? bell((x - 1.794) / 0.081) : bell((y - 0.894 - 0.15 * (x - 0.89)) / 0.061)
    dye
      .fromBufferAttribute(tint, i)
      .lerp(cheek, 0.14 * flush)
      .lerp(soil, 0.17 * under)
      .lerp(chalk, 0.17 * Math.max(0, normal.getX(i) * -0.4 + normal.getZ(i) * 0.6))
      .multiplyScalar(0.97 + 0.15 * raw)
    tint.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

function browHand(m, skin) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.835, 1.037, 0.131, 0.042, 0.04],
      [0.853, 0.998, 0.168, 0.039, 0.056],
      [0.868, 0.956, 0.191, 0.037, 0.069],
      [0.866, 0.915, 0.202, 0.029, 0.068],
      [0.875, 0.894, 0.205, 0.014, 0.054],
    ],
    skin,
    18,
    [0.39, 0, 1]
  )
  fitSpan(m.shapes[start], supporting(), 5, 18, 0, 4)
  // The little finger ends in the hair. The longer pair reach the temple.
  for (const [j, tip] of [0.835, 0.797, 0.79, 0.81].entries()) {
    const z = 0.157 + 0.031 * j
    const x = [0.879, 0.89, 0.906, 0.926][j]
    m.curl(
      [
        [0.846 + 0.014 * j, 0.935, z],
        [0.848 + 0.015 * j, 0.899, z],
        [x - 0.018, 0.868, z - 0.005],
        [x - 0.006, tip + 0.019, z - 0.009],
        [x, tip, z - 0.013],
      ],
      [0.018, 0.019, 0.015, 0.014, 0.006],
      skin,
      14,
      8
    )
    m.oval([x - 0.017, tip + 0.016, z - 0.01], [0.003, 0.011, 0.008], 0xeed0af, [0, 0.24, 0.32], 9)
  }
  m.curl(
    [
      [0.868, 0.985, 0.191],
      [0.9, 0.958, 0.241],
      [0.944, 0.941, 0.269],
      [0.973, 0.906, 0.276],
    ],
    [0.031, 0.027, 0.021, 0.009],
    skin,
    14,
    9
  )
  for (const g of m.shapes.slice(start)) skinWash(g, false)
  assign(m, start, 13)
  nativePalm(m.shapes[start], supporting(), 18, 1)
  for (let j = 0; j < 4; j++) tubeDigit(m.shapes[start + 1 + 2 * j], supporting(), 4 - j)
  tubeDigit(m.shapes.at(-1), supporting(), 0)
}

function shoulderHand(m, skin, right) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [1.955, 1.49, -0.159, 0.041, 0.043],
      [1.906, 1.458, -0.146, 0.043, 0.053],
      [1.854, 1.434, -0.128, 0.036, 0.073],
      [1.803, 1.417, -0.118, 0.028, 0.068],
      [1.782, 1.411, -0.116, 0.013, 0.052],
    ],
    skin,
    18,
    [0, -0.34, 1]
  )
  fitSpan(m.shapes[start], supporting(), 5, 18, 0, 4)
  for (const [j, [x, h]] of [
    [1.679, 1.399],
    [1.653, 1.393],
    [1.666, 1.382],
    [1.706, 1.369],
  ].entries()) {
    const z = -0.166 + 0.034 * j
    m.curl(
      [
        [1.831, 1.44 - j * 0.011, z],
        [1.788, h + 0.026, z],
        [x + 0.065, h + 0.013, z + 0.002 * j],
        [x + 0.023, h + 0.005, z + 0.004 * j],
        [x, h - 0.004, z + 0.005 * j],
      ],
      [0.02, 0.019, 0.015, 0.014, 0.006],
      skin,
      14,
      8
    )
    m.oval([x + 0.017, h + 0.016, z + 0.004 * j], [0.011, 0.003, 0.008], 0xefd2ad, [0, 0, 0.29], 9)
  }
  m.curl(
    [
      [1.9, 1.458, -0.161],
      [1.86, 1.446, -0.204],
      [1.817, 1.43, -0.229],
      [1.783, 1.412, -0.239],
    ],
    [0.029, 0.025, 0.018, 0.008],
    skin,
    14,
    9
  )
  // The back slopes away from the thumb. Roll the palm up towards
  // the little finger, keeping the fingertips outside the scapula.
  for (const g of m.shapes.slice(start)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const lift = 0.002 + 0.005 * smoothstep(p.getZ(i), -0.214, -0.058)
      p.setY(i, p.getY(i) + lift)
    }
    g.computeVertexNormals()
    skinWash(g, true)
  }
  assign(m, start, 14)
  nativePalm(m.shapes[start], supporting(), 18, -1)
  for (let j = 0; j < 4; j++) tubeDigit(m.shapes[start + 1 + 2 * j], supporting(), j + 1)
  tubeDigit(m.shapes.at(-1), supporting(), 0)

  // Both actors share the same motion here. Fit the undersides of the
  // finished pads to the actual shoulder, including the scapular ridge.
  const back = surfaceSampler(right.geometry.clone().rotateX(Math.PI / 2), 0, 0.32)
  for (const g of m.shapes.slice(start)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      const lift = back(p.getX(i), -p.getZ(i), 0) + 0.0015 - y
      if (lift < -0.001) continue
      p.setY(i, y + (lift > 0.001 ? lift : (lift + 0.001) ** 2 / 0.004))
    }
    g.computeVertexNormals()
  }
}

function hoodFace(m, cowl) {
  const start = m.shapes.length
  cowl(m, [1.37, 1.729, -0.454], 1, [0.536, -0.428, 0.417], 0.225, 0xae915c)
  const face = m.faces[0]
  const cowlRim = m.shapes[start]
  const { position: rim, color: cloth } = cowlRim.attributes
  const q = new Vector3()
  const dye = color(0)
  for (let i = 0; i < rim.count; i++) {
    q.fromBufferAttribute(rim, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = q
    const row = Math.floor(i / 46)
    const lit = 0.25 * smoothstep(y, -0.03, 1.18) + 0.13 * smoothstep(-x, 0.08, 0.83)
    const edge = bell((row - 5.4) / 0.69)
    const hem = smoothstep(row, 6, 9)
    dye
      .fromBufferAttribute(cloth, i)
      .lerp(soil, 0.62 * hem)
      .lerp(linen, lit + 0.37 * edge)
      .multiplyScalar(0.91 + 0.18 * warp(x, y, z))
    cloth.setXYZ(i, dye.r, dye.g, dye.b)
  }
  // Close the back of the hood behind the rolled edge and carry the entire
  // lining with the skull. The shared cowl only supplies the front.
  const back = m.oval(
    [0, 0.15, -0.53],
    [1.098, 1.328, 0.743],
    (x, y, z) =>
      color(ochre)
        .lerp(soil, 0.29 * smoothstep(-y, 0.08, 1.06))
        .lerp(linen, 0.23 * smoothstep(y, 0.18, 1.22))
        .multiplyScalar(0.88 + 0.14 * pleat(13 * x + 2 * y) + 0.22 * warp(x, y, z)),
    [],
    m.world?.cpu ? 22 : 32
  )
  const crown = back.attributes.position
  for (let i = 0; i < crown.count; i++) {
    const x = crown.getX(i),
      y = crown.getY(i),
      z = crown.getZ(i)
    const tuck = bell((y + 0.57) / 0.49)
    const seam = bell((x + 0.067 - 0.045 * y) / 0.037) * smoothstep(-z, 0.46, 0.91)
    crown.setZ(i, z - tuck * (0.033 * pleat(13 * x + 2 * y)) - 0.019 * seam)
  }
  back.computeVertexNormals()
  back.scale(face.h, face.h, face.h).applyMatrix4(face.frame)
  assign(m, start, face.slot)
  const skull = m.shapes[start + 1]
  const { position: p, color: c } = skull.attributes
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = q
    const u = Math.abs(x)
    const front = smoothstep(z, 0.03, 0.49)
    const hollow = bell((u - 0.441) / 0.131) * bell((y + 0.384) / 0.164) * front
    const socket = bell((u - 0.275) / 0.204) * bell((y + 0.01) / 0.117) * front
    const ridge = bell((u - 0.357 - 0.032 * x) / 0.121) * bell((y + 0.162) / 0.105) * front
    const bridge = bell((x + 0.015) / 0.045) * bell((y + 0.106) / 0.231) * front
    const crease = bell((u - 0.15 + 0.33 * (y + 0.33)) / 0.026) * bell((y + 0.385) / 0.114) * front
    const shade = 1 - 0.16 * hollow - 0.26 * socket - 0.24 * smoothstep(y, 0.13, 0.61)
    dye
      .fromBufferAttribute(c, i)
      .lerp(cheek, 0.19 * ridge + 0.16 * socket)
      .lerp(soil, 0.22 * crease + 0.19 * hollow)
      .lerp(chalk, 0.21 * ridge + 0.29 * bridge)
      .multiplyScalar(shade + 0.085 * warp(x, y, z))
    c.setXYZ(i, dye.r, dye.g, dye.b)
    q.z += 0.021 * ridge + 0.014 * bridge - 0.049 * hollow - 0.013 * crease
    q.x *= 1 - 0.089 * smoothstep(-y, 0.49, 0.87)
    q.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, q.x, q.y, q.z)
  }
  skull.computeVertexNormals()
  return face
}

export function hooded(w, u, v, { limb, cowl, skin, right: witness }) {
  const m = new Model(w, u, v, 'Капюшон · рука на лбу')
  habit(m)
  const near = [0.813, 1.273, -0.189],
    far = [2.196, 1.622, -0.419]
  sleeve(m, [1.133, 1.519, -0.617], near, 15)
  sleeve(m, [1.743, 1.519, -0.617], far, 16)
  const left = limb(
    m,
    [
      [0.89, 1.341, -0.28, 0.083],
      [0.825, 1.291, -0.217, 0.081],
      [...near, 0.079],
      [0.791, 1.206, -0.104, 0.078],
      [0.794, 1.147, -0.022, 0.067],
      [0.816, 1.08, 0.072, 0.048],
      [0.841, 1.026, 0.145, 0.043],
      [0.853, 1.003, 0.164, 0.037],
    ],
    skin
  )
  skinWash(left, false)
  deferSpan(left,supporting(),0,21)
  bind(left, 15, 13, (_, y, z) => smoothstep(z, -0.193, 0.102))
  browHand(m, skin)
  const right = limb(
    m,
    [
      [2.057, 1.61, -0.475, 0.081],
      [2.145, 1.621, -0.453, 0.084],
      [...far, 0.078],
      [2.187, 1.596, -0.355, 0.079],
      [2.116, 1.563, -0.278, 0.072],
      [2.018, 1.521, -0.2, 0.053],
      [1.951, 1.483, -0.157, 0.043],
      [1.918, 1.466, -0.151, 0.037],
    ],
    skin
  )
  skinWash(right, true)
  deferSpan(right,supporting(),0,21)
  bind(right, 16, 14, (x, y, z) => smoothstep(z - x, -2.54, -2.19))
  shoulderHand(m, skin, witness)
  const captor = hoodFace(m, cowl)
  captor.voice = ['sigh', 8.1, 0.106, period, 0.713, 'silk']
  captor.breathAt = 18.54
  captor.breathPeriod = period
  assign(m, 0, 0)
  const hood = m.place()
  hood.material = w.flesh
  const joint = new Vector3(),
    follow = new Vector3()
  attach(
    w,
    hood,
    ({ b, id }) => {
      const t = w.judgement.pose.beat
      const { draw, effort } = heaveAt(t, b[14], b[13])
      const glance = pulse(t, 15.55, 16.01, 18.26, 19.12)
      const air = pulse(t, 17.29, captor.breathAt, 18.73, 19.83)
      const watch = pulse(t, 7.88, 8.32, 9.61, 10.37)
      const flinch = pulse(t, 14.69, 15.16, 15.4, 15.82)
      const frown = 0.55 * draw + 0.34 * flinch
      pivot(
        b[2],
        b[0],
        waist,
        0.065 * effort - 0.039 * draw - 0.016 * air,
        -0.023 * draw,
        0.028 * effort,
        0,
        0.017 * air
      )
      // Share some travel with each elbow, while the palms keep the exact
      // head and back transforms used by the kneeling actor.
      for (const [anchor, elbow] of [
        [13, near],
        [14, far],
      ]) {
        joint.fromArray(elbow).applyMatrix4(b[2])
        follow.fromArray(elbow).applyMatrix4(b[anchor])
        joint.lerp(follow, 0.43)
        b[anchor + 2].makeTranslation(joint.x - elbow[0], joint.y - elbow[1], joint.z - elbow[2])
      }
      pivot(
        b[captor.slot],
        b[2],
        neck,
        0.114 * effort - 0.074 * glance + 0.046 * watch - 0.039 * flinch,
        -0.113 * draw - 0.193 * glance - 0.074 * watch,
        -0.132 * effort + 0.032 * air + 0.057 * flinch
      )
      expression(
        b,
        captor,
        Math.max(blink(t, id) * pulse(t, 4, 4.41, 27.43, 28), 0.29 * draw),
        -0.38 - 0.48 * glance - 0.14 * watch,
        -0.69 + 0.41 * glance - 0.17 * watch,
        0.17 * glance - 0.56 * effort + 0.32 * flinch,
        0.19 - 0.39 * effort - 0.22 * watch,
        0.05 + 0.66 * air + 0.13 * flinch,
        0.24 * frown,
        -0.2 * watch + 0.23 * flinch
      )
    },
    { face: captor, u, v }
  )
  return hood
}
