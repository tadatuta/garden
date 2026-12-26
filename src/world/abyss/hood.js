import { MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { rings, sweep, blend } from '../sculpt.js'
import { assign, attach, bind, blink, pivot, pulse } from '../rig.js'
import { heaveAt, period } from '../cycle.js'
import { expression } from '../acting.js'

const { smoothstep } = MathUtils
const ochre = 0x9d7c49
const neck = [1.427, 1.533, -0.593]
const waist = [1.54, 0.88, -1.09]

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
  const cloth = rings(
    m,
    rows.length,
    64,
    (i, a) => {
      const [x, y, z, rx, rz] = rows[i]
      const phase = a + 0.17 * y + 0.11 * Math.sin(2 * a - 3 * y)
      const fold =
        (1.13 - 0.39 * y) * (0.061 * Math.sin(9 * phase) + 0.032 * Math.cos(15 * phase + 2 * y))
      return [
        x + rx * Math.sin(a) * (1 + fold),
        y + 0.017 * Math.cos(4 * a + y),
        z + rz * Math.cos(a) * (1 + fold),
      ]
    },
    (x, y, z) => color(ochre).multiplyScalar(0.61 + 0.24 * y + 0.072 * Math.sin(15 * x + 8 * z + 3 * y))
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
  const n = 36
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
      return color(j > 11 ? 0x513821 : j === 8 || j === 10 ? 0xd2b373 : j === 9 ? 0x71502f : ochre)
    }
  )
  bind(g, 2, elbow, (_, y, z, i) => smoothstep(rows[Math.floor(i / n)][0], 0.01, 0.88))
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
  assign(m, start, 13)
}

function shoulderHand(m, skin) {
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
      const lift = 0.0036 + 0.0064 * smoothstep(p.getZ(i), -0.214, -0.058)
      p.setY(i, p.getY(i) + lift)
    }
    g.computeVertexNormals()
  }
  assign(m, start, 14)
}

function hoodFace(m, cowl) {
  const start = m.shapes.length
  cowl(m, [1.37, 1.729, -0.454], 1, [0.536, -0.428, 0.417], 0.225, 0xae915c)
  const face = m.faces[0]
  // Close the back of the hood behind the rolled edge and carry the entire
  // lining with the skull. The shared cowl only supplies the front.
  const back = m.oval(
    [0, 0.15, -0.53],
    [1.098, 1.328, 0.743],
    (x, y, z) => color(ochre).multiplyScalar(0.78 + 0.099 * Math.cos(12 * x + 2 * y) + 0.13 * y),
    [],
    32
  )
  back.scale(face.h, face.h, face.h).applyMatrix4(face.frame)
  assign(m, start, face.slot)
  const skull = m.shapes[start + 1]
  const { position: p, color: c } = skull.attributes
  const q = new Vector3()
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = q
    const u = Math.abs(x)
    const hollow =
      Math.exp(-(((u - 0.441) / 0.131) ** 2 + ((y + 0.384) / 0.164) ** 2)) * smoothstep(z, 0, 0.44)
    const socket = Math.exp(-(((u - 0.275) / 0.204) ** 2 + ((y + 0.01) / 0.117) ** 2))
    const shade = 1 - 0.22 * hollow - 0.33 * socket - 0.29 * smoothstep(y, 0.15, 0.64)
    c.setXYZ(i, c.getX(i) * shade, c.getY(i) * shade, c.getZ(i) * shade)
    q.z -= 0.049 * hollow
    q.x *= 1 - 0.089 * smoothstep(-y, 0.49, 0.87)
    q.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, q.x, q.y, q.z)
  }
  skull.computeVertexNormals()
  return face
}

export function hooded(w, u, v, { limb, cowl, skin }) {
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
  bind(right, 16, 14, (x, y, z) => smoothstep(z - x, -2.54, -2.19))
  shoulderHand(m, skin)
  const captor = hoodFace(m, cowl)
  captor.voice = ['sigh', 7.6, 0.098, period, 0.762, 'silk']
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
      pivot(
        b[2],
        b[0],
        waist,
        0.065 * effort - 0.039 * draw,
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
        0.114 * effort - 0.074 * glance,
        -0.113 * draw - 0.193 * glance,
        -0.132 * effort + 0.032 * air
      )
      expression(
        b,
        captor,
        Math.max(blink(t, id) * pulse(t, 4, 4.41, 27.43, 28), 0.29 * draw),
        -0.38 - 0.48 * glance,
        -0.69 + 0.41 * glance,
        0.17 * glance - 0.56 * effort,
        0.19 - 0.39 * effort,
        0.05 + 0.66 * air
      )
    },
    { face: captor, u, v }
  )
  return hood
}
