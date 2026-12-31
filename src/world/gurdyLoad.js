import { supporting } from './cast.js'
import { deferSpan } from './nativeSpan.js'
import { nativePalm, nativeDigitT } from './nativeHand.js'
import { modelTrunk, modelJoint } from './figurePlanes.js'
import { Color, MathUtils, Vector3 } from 'three'
import { expression } from './acting.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { digit } from './extremities.js'
import { sitter as studyHead } from './sitter.js'
import { assign, attach, bind, blink, drift, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'

const grain = 0xcdbf9c
const ash = new Color(0x827a5e)
const ochre = new Color(0xb9aa81)
const rose = new Color(0x9f7160)
const light = new Color(0xe1d4b0)
const bell = (x) => Math.exp(-x * x)
const skin = (x, y, z) => {
  const glaze = 0.61 + 0.13 * Math.cos(x * 32 + y * 15 - z * 24)
  const warm = bell((y - 0.23) / 0.15) * (0.06 + 0.11 * Math.sin(x * 18 + z * 14) ** 2)
  const brush = 0.057 * Math.sin(x * 98 - y * 134 + 0.8 * Math.sin(z * 42))
  return ash
    .clone()
    .lerp(ochre, glaze)
    .lerp(light, 0.2 + 0.53 * y)
    .lerp(rose, warm)
    .multiplyScalar(0.99 + brush + 0.039 * Math.sin(y * 263 + z * 195))
}

function platform(w, rider) {
  const m = new Model(w, 1523, 577, 'Задняя дека колёсной лиры')
  const flax = new Color(0xddaa6a)
  const grain = new Color(0x9a6339)
  // The thick cap follows the curved casing where the load bears down.
  rings(
    m,
    8,
    w.cpu ? 32 : 56,
    (j, a) => {
      const [r, y] = [
        [0.002, -0.18],
        [0.77, -0.176],
        [0.94, -0.115],
        [1, -0.021],
        [1, 0.043],
        [0.993, 0.054],
        [0.966, 0.061],
        [0.001, 0.061],
      ][j]
      return [-0.232 - 0.417 * r * Math.cos(a), y, -0.175 + 0.318 * r * Math.sin(a)]
    },
    (x, y, z) => {
      const striation = Math.sin(157 * x + 2.3 * Math.sin(19 * z) + 0.12 * y)
      const summer = 0.073 * Math.cos(x * 381 - z * 11)
      const darker = bell((x + 0.485) / 0.078) * bell((z + 0.23) / 0.105)
      return grain
        .clone()
        .lerp(flax, 0.54 + 0.2 * striation + summer + 2.4 * y)
        .multiplyScalar(1 - 0.21 * darker)
    }
  )
  return mount(m, rider, [0, 0, 0])
}

const back = [
  [-0.477, 0.232, -0.347, 0.001, 0.002],
  [-0.481, 0.251, -0.346, 0.033, 0.071],
  [-0.468, 0.278, -0.349, 0.064, 0.106],
  [-0.459, 0.31, -0.351, 0.075, 0.125],
  [-0.447, 0.341, -0.351, 0.066, 0.12],
  [-0.422, 0.368, -0.348, 0.06, 0.11],
  [-0.394, 0.389, -0.347, 0.059, 0.11],
  [-0.363, 0.399, -0.347, 0.065, 0.118],
  [-0.328, 0.401, -0.347, 0.067, 0.125],
  [-0.295, 0.394, -0.346, 0.065, 0.131],
  [-0.267, 0.379, -0.346, 0.061, 0.119],
  [-0.246, 0.363, -0.346, 0.054, 0.081],
  [-0.223, 0.348, -0.35, 0.045, 0.054],
  [-0.204, 0.329, -0.353, 0.045, 0.052],
  [-0.194, 0.313, -0.354, 0.043, 0.046],
  [-0.187, 0.295, -0.357, 0.033, 0.037],
]

function spine(m, n) {
  const g = sweep(m, back, skin, n)
  const p = g.attributes.position
  const pigment = g.attributes.color
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / n)
    const [x, y] = back[row]
    const angle = ((i % n) * Math.PI * 2) / n
    const s = Math.sin(angle)
    const breadth = Math.abs(Math.cos(angle))
    const dorsal = Math.max(0, -s)
    const ventral = Math.max(0, s)
    const groove = bell(breadth / 0.16) * bell((row - 6) / 4.0)
    const blade = bell((breadth - 0.47 - 0.11 * (row - 8)) / 0.28) * bell((row - 8.3) / 2.2)
    const hollow = bell((breadth - 0.75) / 0.18) * bell((row - 6.5) / 1.86)
    const haunch = bell((breadth - 0.42) / 0.31) * bell((row - 2.9) / 1.37)
    const vertebrae = groove * (0.54 + 0.46 * Math.cos(3.31 * row + 0.7)) ** 2
    const sternum = bell(breadth / 0.24) * bell((row - 9.1) / 2.6)
    const ridges = 0.17 * blade - 0.13 * groove - 0.082 * hollow + 0.14 * vertebrae + 0.14 * haunch
    const expansion = 1 + dorsal * ridges + 0.088 * ventral * sternum
    p.setXY(i, x + (p.getX(i) - x) * expansion, y + (p.getY(i) - y) * expansion)
    const glaze =
      1 +
      dorsal * (0.118 * blade - 0.21 * groove + 0.14 * vertebrae - 0.11 * hollow) -
      0.13 * ventral * bell((row - 5) / 2.6)
    pigment.setXYZ(i, pigment.getX(i) * glaze, pigment.getY(i) * glaze, pigment.getZ(i) * glaze)
  }
  modelTrunk(g, n, { hip: 3, chest: 9, front: Math.PI / 2, reach: 0.043, strength: 0.56, support: -1 })
  bind(g, 1, 2, (_x, _y, _z, i) => MathUtils.smoothstep(Math.floor(i / n), 2, 11))
}

const limbs = [
  {
    joint: [-0.393, 0.313, -0.217],
    rows: [
      [-0.263, 0.366, -0.26, 0.041, 0.046],
      [-0.293, 0.355, -0.23, 0.048, 0.043],
      [-0.319, 0.343, -0.218, 0.04, 0.035],
      [-0.352, 0.328, -0.211, 0.028, 0.03],
      [-0.379, 0.32, -0.215, 0.025, 0.024],
      [-0.395, 0.313, -0.217, 0.025, 0.023],
      [-0.41, 0.284, -0.219, 0.028, 0.025],
      [-0.427, 0.244, -0.224, 0.024, 0.021],
      [-0.452, 0.202, -0.229, 0.018, 0.017],
      [-0.477, 0.16, -0.23, 0.016, 0.014],
    ],
  },
  {
    joint: [-0.32, 0.233, -0.457],
    rows: [
      [-0.269, 0.368, -0.433, 0.041, 0.046],
      [-0.285, 0.339, -0.454, 0.041, 0.034],
      [-0.295, 0.308, -0.473, 0.036, 0.03],
      [-0.306, 0.275, -0.474, 0.028, 0.026],
      [-0.316, 0.25, -0.467, 0.023, 0.023],
      [-0.32, 0.233, -0.457, 0.023, 0.022],
      [-0.303, 0.206, -0.448, 0.026, 0.024],
      [-0.271, 0.175, -0.438, 0.022, 0.021],
      [-0.242, 0.146, -0.425, 0.017, 0.016],
      [-0.228, 0.119, -0.418, 0.014, 0.014],
    ],
  },
  {
    joint: [-0.3, 0.183, -0.274],
    rows: [
      [-0.474, 0.286, -0.306, 0.047, 0.044],
      [-0.453, 0.272, -0.292, 0.066, 0.059],
      [-0.418, 0.25, -0.277, 0.059, 0.054],
      [-0.373, 0.225, -0.273, 0.046, 0.044],
      [-0.324, 0.201, -0.271, 0.038, 0.039],
      [-0.3, 0.183, -0.274, 0.034, 0.036],
      [-0.305, 0.161, -0.284, 0.032, 0.033],
      [-0.33, 0.136, -0.296, 0.035, 0.032],
      [-0.351, 0.109, -0.304, 0.026, 0.024],
      [-0.372, 0.086, -0.31, 0.017, 0.019],
    ],
  },
  {
    joint: [-0.263, 0.169, -0.397],
    rows: [
      [-0.449, 0.271, -0.414, 0.046, 0.046],
      [-0.419, 0.245, -0.42, 0.058, 0.057],
      [-0.373, 0.214, -0.419, 0.05, 0.046],
      [-0.33, 0.19, -0.414, 0.041, 0.039],
      [-0.285, 0.175, -0.409, 0.037, 0.038],
      [-0.263, 0.169, -0.397, 0.032, 0.034],
      [-0.271, 0.146, -0.403, 0.032, 0.031],
      [-0.29, 0.124, -0.413, 0.033, 0.028],
      [-0.31, 0.101, -0.425, 0.022, 0.022],
      [-0.327, 0.084, -0.43, 0.016, 0.018],
    ],
  },
]

function extremities(m, n) {
  for (const [i, { rows }] of limbs.entries()) {
    const parent = i < 2 ? 2 : 1
    const joint = i + 13
    const g = sweep(
      m,
      rows,
      (x, y, z) => skin(x, y, z).multiplyScalar(i % 2 === 0 ? 1.07 : 0.81 + 0.18 * y),
      n
    )
    modelJoint(g, n, 5, i >= 2)
    bind(g, joint, 0, (_x, _y, _z, j) => MathUtils.smoothstep(Math.floor(j / n), 5, 9))
    const j = g.attributes.joints
    for (let k = 0; k < 5 * n; k++)
      j.setXYZ(k, parent, joint, 255 * MathUtils.smoothstep(Math.floor(k / n), 1, 5))
  }
}

function hand(m, n, near) {
  const [x, y, z] = limbs[near ? 0 : 1].rows[9]
  const a = near ? -1 : 1
  const point = (u, v, d) => [x + a * u, y - v, z + d]
  sweep(
    m,
    [
      [...point(-0.009, -0.011, 0), 0.015, 0.013],
      [...point(0, 0, 0), 0.017, 0.014],
      [...point(0.011, 0.016, 0), 0.02, 0.015],
      [...point(0.024, 0.028, 0.001), 0.024, 0.013],
      [...point(0.033, 0.041, 0.001), 0.023, 0.01],
      [...point(0.04, 0.042, 0.002), 0.012, 0.004],
    ],
    skin,
    n
  )
  nativePalm(m.shapes.at(-1), supporting(), n, a)
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4
    const span = [-0.016, -0.005, 0.006, 0.017, 0.021][i]
    const stretch = [0.041, 0.051, 0.049, 0.038, 0.027][i]
    const root = thumb ? 0.016 : 0.035
    const fall = near ? (thumb ? 0.054 : 0.053) : thumb ? 0.025 : 0.02
    const finger = digit(
      m,
      (t) =>
        point(
          root + stretch * t,
          (thumb ? 0.023 : 0.039) + fall * t + 0.005 * Math.sin(Math.PI * t),
          span * (1 + 0.64 * t) + 0.005 * Math.sin(2.2 * t)
        ),
      thumb ? 0.0083 : 0.0072 - 0.0003 * i,
      grain,
      [0, 1, 0],
      0.86,
      1,
      thumb ? 0 : 4 - i
    )
    // The finger pads are still on the cap when the knuckles rise.
    bind(finger, 0, near ? 17 : 18, (_x, _y, _z, j) => 0.95 * Math.sin(Math.PI * nativeDigitT(finger, j)))
  }
}

function feet(m, n) {
  for (const i of [2, 3]) {
    const [x, y, z] = limbs[i].rows[9]
    const at = (u, v, d) => [x - u, y + v, z + d]
    sweep(
      m,
      [
        [...at(-0.013, 0.012, 0.005), 0.02, 0.016],
        [...at(0, 0, 0), 0.019, 0.017],
        [...at(0.017, -0.003, 0), 0.019, 0.018],
        [...at(0.036, -0.003, 0), 0.025, 0.018],
        [...at(0.061, -0.007, 0), 0.029, 0.015],
        [...at(0.078, -0.011, 0.004), 0.026, 0.009],
        [...at(0.086, -0.012, 0.006), 0.014, 0.006],
      ],
      skin,
      n,
      [0, 1, 0]
    )
    deferSpan(m.shapes.at(-1), supporting(), 6, n)
    for (let j = 0; j < 5; j++) {
      const span = (j - 2) * 0.011 + 0.005
      digit(
        m,
        (t) =>
          at(
            0.077 + (0.027 - 0.0029 * j) * t,
            -0.012 - 0.004 * t + 0.003 * Math.sin(Math.PI * t),
            span + (j - 1.2) * 0.0025 * t
          ),
        0.0076 - j * 0.00063,
        grain,
        [0, 1, 0]
      )
    }
  }
}

function burden(w, figure) {
  const m = new Model(w, 1521, 552, 'Светлая ноша на согнутой спине')
  const chalk = new Color(0xe9e0ba)
  const gray = new Color(0x728581)
  const count = w.cpu ? 24 : 48
  const courses = w.cpu ? 18 : 31
  rings(
    m,
    courses + 1,
    count,
    (j, a) => {
      const t = (Math.PI * j) / courses
      const r = Math.sin(t) * (1 + 0.04 * Math.cos(t - 0.4))
      const bend = 1 + 0.027 * Math.sin(3 * a + 2 * t) + 0.016 * Math.cos(7 * a - 3 * t)
      return [
        0.113 * r * bend * Math.cos(a) - 0.024 * Math.cos(t),
        -0.073 * Math.cos(t) - 0.009 * r * Math.cos(a),
        -0.097 * r * bend * Math.sin(a),
      ]
    },
    (x, y, z) => {
      const veil = 0.46 + 4.8 * y + 0.13 * Math.sin(66 * x + 37 * y) * Math.sin(41 * z - 9 * y)
      const fleck = 0.067 * Math.sin(207 * x + 44 * y) * Math.cos(173 * z - 93 * y)
      const edge = 0.14 * bell((y + 0.055 - 0.062 * x) / 0.006)
      return gray.clone().lerp(chalk, MathUtils.clamp(veil + fleck + edge, 0, 1))
    }
  )
  return mount(m, figure, [-0.372, 0.527, -0.347])
}

export const gurdyLoadCue = [17.63, 8.14]

export function gurdyLoad(w, rider) {
  const deck = platform(w, rider)
  const m = new Model(w, 1521, 565, 'Согнувшийся человек со светлой ношей')
  const n = w.cpu ? 14 : 26
  spine(m, n)
  extremities(m, n)
  hand(m, n, true)
  hand(m, n, false)
  feet(m, n)
  studyHead(
    m,
    [-0.18, 0.275, -0.358],
    5,
    [1.35, 1.19, -0.18],
    {
      skin: 0xb8ad8e,
      wig: 0x5e5235,
      size: 0.061,
      length: 0.81,
    },
    { tension: 0.91, lean: 0.18, flush: 0.29 }
  )
  assign(m, 0, 0)
  const figure = mount(m, deck, [0, 0, 0])
  figure.material = w.flesh
  const face = m.faces[0]
  const rock = burden(w, figure)
  const chin = new Vector3(0, -0.46 * face.h, 0.85 * face.h).applyMatrix4(face.frame)
  const source = resonator(w, 'loadBreath', figure, chin.toArray())
  const rockAt = rock.position.clone()
  const pelvis = [-0.455, 0.275, -0.347]
  const neck = [-0.209, 0.32, -0.352]
  const [period, at] = gurdyLoadCue
  const actor = attach(
    w,
    figure,
    ({ b, id, noticedAt }, t) => {
      const raw = t - at
      const beat = raw - period * Math.floor((raw + 1.9) / period)
      const intake = pulse(beat, -1.45, -0.66, -0.26, 0.14)
      const release = pulse(beat, -0.02, 0.24, 0.6, 1.67)
      const air = Math.sin(t * 1.84 + 0.32 * Math.sin(t * 0.52)) * 0.43 + 0.67 * intake - 0.62 * release
      const strain = drift(t, id, 73, 5.08)
      const look = pulse(t - (noticedAt ?? -20), -0.1, 0.67, 1.1, 2.8)
      pivot(b[1], b[0], pelvis, 0.021 * strain, 0, -0.037 * release, 0, -0.004 * release)
      pivot(b[2], b[1], pelvis, 0.026 * strain, 0.042 * strain, 0.038 * air, 0, 0.004 * air)
      pivot(
        b[3],
        b[2],
        neck,
        -0.19 * look + 0.075 * release,
        -0.13 * look + 0.04 * strain,
        -0.064 * air - 0.16 * look
      )
      expression(
        b,
        face,
        blink(t, id) * 0.82,
        -0.32 + 0.5 * look,
        -0.53,
        0.44 * intake - 0.48 * release,
        -0.47,
        0.08 + 0.46 * release,
        0.23,
        -0.27
      )
      for (const [i, { joint }] of limbs.entries()) {
        const flank = i % 2 ? -1 : 1
        pivot(
          b[13 + i],
          b[0],
          joint,
          flank * (0.045 * strain + 0.052 * release),
          0,
          0,
          0.003 * strain,
          0.005 * air,
          flank * 0.004 * strain
        )
      }
      pivot(b[17], b[0], [-0.519, 0.118, -0.23], 0.11 * release, 0, -0.16 * release)
      pivot(b[18], b[0], [-0.189, 0.077, -0.415], 0.11 * intake, 0, 0.073 * strain)
      source.position.copy(chin).applyMatrix4(b[3])
      rock.position.copy(rockAt).applyMatrix4(b[2])
      rock.quaternion.setFromRotationMatrix(b[2])
    },
    { body: { face }, faces: [], pose: 'bend', additional: true }
  )
  actor.update(actor, 0)
  return deck
}
