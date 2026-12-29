import { color } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { placeParts, rings, sweep } from '../sculpt.js'

const floor = 6.6985
const mouth = [-4.222, 6.97, 3.62]
const period = 19.34
const sighAt = 9.13
const neck = [-4.808, 7.445, 3.44]
const head = [-4.706, 7.53, 3.448]
const angles = [0.4, 1.26, 0.15]
const { sin, cos } = Math

function dye(hex, grain = 1) {
  const base = color(hex)
  return (x, y, z) =>
    base
      .clone()
      .multiplyScalar(1 + grain * (0.109 * sin(13 * x + 9 * y - 7 * z) + 0.055 * sin(81 * z + 45 * y)))
}

// Profiles sampled in the direction of the folds. A second, smaller
// displacement crosses the weave without breaking the silhouette.
function cloth(m, stations, hex, folds = 0.09) {
  const coat = sweep(m, stations, dye(hex), m.world.cpu ? 24 : 40)
  const { position, color: paint } = coat.attributes
  const sides = position.count / stations.length
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / sides)
    const [x, y, z] = stations[row]
    const a = (2 * Math.PI * (i % sides)) / sides
    const fold = sin(9 * a + 0.4 * row) + 0.38 * sin(17 * a - 0.26 * row)
    const gain = 1 + folds * fold
    position.setXYZ(
      i,
      x + gain * (position.getX(i) - x),
      y + gain * (position.getY(i) - y),
      z + gain * (position.getZ(i) - z)
    )
    const light = 0.94 + 0.07 * fold + 0.07 * cos(4 * a)
    paint.setXYZ(i, light * paint.getX(i), light * paint.getY(i), light * paint.getZ(i))
  }
  coat.computeVertexNormals()
  return coat
}

function clothing(m) {
  // Both folded legs bear weight through the hem at the knees.
  for (const [x, z] of [
    [-5.36, 3.62],
    [-5.2, 3.16],
  ]) {
    cloth(
      m,
      [
        [x - 0.59, floor + 0.013, z, 0.009, 0.009],
        [x - 0.565, floor + 0.043, z + 0.011, 0.039, 0.044],
        [x - 0.51, floor + 0.081, z + 0.009, 0.049, 0.052],
        [x - 0.453, floor + 0.086, z, 0.056, 0.058],
        [x - 0.382, floor + 0.103, z, 0.058, 0.06],
        [x - 0.31, floor + 0.109, z, 0.013, 0.018],
      ],
      0x302b20,
      0.045
    )
    cloth(
      m,
      [
        [x - 0.42, floor + 0.116, z, 0.065, 0.067],
        [x - 0.292, floor + 0.14, z, 0.083, 0.085],
        [x - 0.153, floor + 0.127, z, 0.097, 0.101],
        [x - 0.02, floor + 0.11, z, 0.11, 0.122],
        [x + 0.032, floor + 0.126, z, 0.124, 0.136],
        [x - 0.018, floor + 0.24, z, 0.128, 0.147],
        [x - 0.039, floor + 0.375, z, 0.128, 0.143],
        [x - 0.072, floor + 0.495, z, 0.121, 0.132],
      ],
      0x625a3c
    )
  }
  cloth(
    m,
    [
      [-5.52, floor + 0.044, 3.406, 0.03, 0.132],
      [-5.48, 6.785, 3.41, 0.219, 0.288],
      [-5.464, 6.892, 3.426, 0.214, 0.333],
      [-5.428, 7.006, 3.429, 0.216, 0.321],
      [-5.369, 7.139, 3.437, 0.233, 0.294],
      [-5.301, 7.256, 3.438, 0.21, 0.257],
      [-5.203, 7.383, 3.443, 0.188, 0.25],
      [-5.088, 7.478, 3.439, 0.171, 0.24],
      [-4.978, 7.521, 3.433, 0.145, 0.219],
      [-4.893, 7.509, 3.43, 0.115, 0.175],
      [-4.808, 7.466, 3.436, 0.096, 0.101],
      [-4.758, 7.436, 3.44, 0.048, 0.046],
    ],
    0x696045
  )
  // The off-white apron hangs from the waist, pulled toward the floor.
  cloth(
    m,
    [
      [-5.185, 6.72, 3.659, 0.075, 0.014],
      [-5.152, 6.77, 3.659, 0.139, 0.037],
      [-5.191, 6.864, 3.69, 0.136, 0.041],
      [-5.211, 6.979, 3.708, 0.12, 0.035],
      [-5.24, 7.08, 3.708, 0.104, 0.03],
      [-5.28, 7.193, 3.704, 0.074, 0.023],
      [-5.298, 7.291, 3.669, 0.035, 0.017],
    ],
    0xd4c8a3,
    0.16
  )
}

function arms(m) {
  const skin = dye(0xbf9574, 0.64)
  cloth(
    m,
    [
      [-5.055, 7.482, 3.62, 0.079, 0.083],
      [-4.981, 7.473, 3.665, 0.119, 0.104],
      [-4.879, 7.397, 3.676, 0.096, 0.089],
      [-4.77, 7.297, 3.68, 0.083, 0.072],
      [-4.673, 7.207, 3.684, 0.082, 0.067],
      [-4.566, 7.133, 3.7, 0.065, 0.058],
      [-4.466, 7.063, 3.715, 0.051, 0.046],
      [-4.351, 6.986, 3.711, 0.037, 0.035],
    ],
    0x584e34
  )
  const hand = m.shapes.length
  sweep(
    m,
    [
      [-4.374, 7.003, 3.709, 0.022, 0.026],
      [-4.333, 6.977, 3.71, 0.033, 0.03],
      [-4.301, 6.958, 3.709, 0.042, 0.034],
      [-4.265, 6.948, 3.706, 0.032, 0.026],
      [-4.246, 6.942, 3.697, 0.016, 0.015],
    ],
    skin,
    16
  )
  for (let i = 0; i < 4; i++) {
    const y = 6.968 - i * 0.012
    m.curl(
      [
        [-4.284, y, 3.718 - 0.001 * i],
        [-4.248 + 0.002 * i, y - 0.003, 3.707 - 0.001 * i],
        [-4.227 + 0.003 * i, y - 0.007, 3.692 + 0.002 * i],
        [-4.221 + 0.005 * i, y - 0.013, 3.677 + 0.005 * i],
      ],
      [0.012, 0.011, 0.009, 0.005],
      skin,
      11,
      8
    )
  }
  m.curl(
    [
      [-4.324, 6.969, 3.701],
      [-4.311, 6.982, 3.684],
      [-4.285, 6.975, 3.665],
      [-4.267, 6.966, 3.659],
    ],
    [0.015, 0.013, 0.01, 0.006],
    skin,
    12,
    8
  )
  assign(m, hand, 31)

  cloth(
    m,
    [
      [-5.053, 7.462, 3.234, 0.087, 0.079],
      [-4.948, 7.417, 3.223, 0.103, 0.089],
      [-4.835, 7.312, 3.181, 0.086, 0.079],
      [-4.759, 7.188, 3.155, 0.078, 0.071],
      [-4.712, 7.058, 3.163, 0.066, 0.058],
      [-4.68, 6.932, 3.196, 0.047, 0.042],
      [-4.638, 6.826, 3.226, 0.036, 0.032],
    ],
    0x595035
  )
  sweep(
    m,
    [
      [-4.645, 6.847, 3.214, 0.025, 0.027],
      [-4.625, 6.798, 3.23, 0.029, 0.03],
      [-4.596, 6.752, 3.248, 0.023, 0.038],
      [-4.556, 6.729, 3.258, 0.017, 0.03],
      [-4.545, 6.721, 3.258, 0.008, 0.017],
    ],
    skin,
    16
  )
  for (let i = 0; i < 4; i++) {
    const z = 3.227 + 0.017 * i
    m.curl(
      [
        [-4.59, 6.749, z],
        [-4.553, 6.725, z + 0.01],
        [-4.513 + 0.009 * sin(i), 6.709, z + 0.009],
      ],
      [0.012, 0.009, 0.005],
      skin,
      10,
      7
    )
  }
}

function cap(m) {
  const start = m.shapes.length
  const linen = dye(0xd4cfb6, 0.67)
  // The open rim follows the face. Two pinched points rise from the
  // crown, with a dropped fold continuing behind the visible cheek.
  const height = m.world.cpu ? 21 : 32
  const sides = m.world.cpu ? 44 : 72
  rings(
    m,
    height,
    sides,
    (j, a) => {
      const v = j / (height - 1)
      const top = cos(a)
      const edgeX = 0.735 * sin(a)
      const edgeY = -0.075 + 0.91 * top
      const edgeZ = 0.447 + 0.172 * Math.max(0, top) + 0.096 * Math.max(0, -top)
      const r = cos((v * Math.PI) / 2)
      const d = sin(v * Math.PI)
      const ridge = 0.027 * sin(13 * a + v * 5) + 0.017 * sin(23 * a - v * 2)
      return [
        edgeX * r * (1 + 0.42 * d) + ridge * d,
        -0.06 + (edgeY + 0.06) * r * (1 + 0.65 * d) + ridge * r,
        -1.117 * sin((v * Math.PI) / 2) + edgeZ * r - 0.182 * d + 0.011 * cos(19 * a) * r,
      ]
    },
    linen
  )

  for (const [x, z, tip, tilt] of [
    [0.27, -0.57, 2.46, 0.35],
    [-0.27, 0.22, 2.16, -0.27],
  ]) {
    cloth(
      m,
      [
        [x * 0.6, 0.57, z + 0.21, 0.374, 0.357],
        [x * 0.79, 0.935, z + 0.1, 0.314, 0.295],
        [x, 1.15, z, 0.268, 0.256],
        [x + tilt * 0.25, 1.46, z - 0.13, 0.19, 0.198],
        [x + tilt * 0.56, tip - 0.43, z - 0.26, 0.117, 0.135],
        [x + tilt * 0.9, tip - 0.15, z - 0.33, 0.055, 0.068],
        [x + tilt, tip, z - 0.31, 0.012, 0.015],
        [x + tilt, tip + 0.016, z - 0.297, 0.001, 0.001],
      ],
      0xd2cbb0,
      0.07
    )
  }
  for (const d of [-1, 1]) {
    cloth(
      m,
      [
        [d * 0.65, 0.06, 0.385, 0.123, 0.102],
        [d * 0.647, -0.396, 0.438, 0.127, 0.102],
        [d * 0.586, -0.92, 0.446, 0.119, 0.085],
        [d * 0.54, -1.36, 0.309, 0.06, 0.048],
        [d * 0.52, -1.62, 0.231, 0.002, 0.004],
      ],
      0xd9d0b7
    )
  }
  assign(m, start, 1)
  placeParts(m, start, head, angles, [0.135, 0.135, 0.135])
}

function vessel(m) {
  const [x, y, z] = mouth
  const h = y - floor
  const profile = [
    [0, 0],
    [0.057, 0],
    [0.079, 0.009],
    [0.084, 0.025],
    [0.098, 0.045],
    [0.108, 0.078],
    [0.111, 0.114],
    [0.105, 0.153],
    [0.089, 0.186],
    [0.064, 0.215],
    [0.054, 0.237],
    [0.057, 0.252],
    [0.066, 0.262],
    [0.066, h - 0.004],
    [0.06, h],
    [0.05, h],
    [0.046, h - 0.007],
    [0.047, 0.245],
    [0.041, 0.223],
    [0.058, 0.195],
    [0.079, 0.162],
    [0.094, 0.112],
    [0.086, 0.055],
    [0.057, 0.023],
    [0, 0.019],
  ]
  const sides = m.world.cpu ? 28 : 56
  const glaze = dye(0xddd2b6, 0.3)
  rings(
    m,
    profile.length,
    sides,
    (j, a) => {
      const [r, rise] = profile[j]
      const irregularity = 1 + (0.016 * sin(3 * a + 4 * rise) + 0.012 * sin(7 * a)) * (1 - rise / h)
      const offset = -0.028 * (1 - rise / h)
      return [x + offset + irregularity * r * sin(a), floor + rise, z + irregularity * r * cos(a)]
    },
    (px, py, pz, i) => {
      const row = Math.floor(i / sides)
      return glaze(px, py, pz).multiplyScalar(row > 16 ? 0.39 + (24 - row) * 0.045 : 1)
    }
  )
}

export function drawer(w) {
  const m = new Model(w, 1551, 524, 'Виночерпий у бочки')
  clothing(m)
  for (const part of m.shapes) {
    // Compress the folds where the knees and hem bear against the floor.
    const p = part.attributes.position
    let contact = false
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) >= floor) continue
      p.setY(i, floor)
      contact = true
    }
    if (contact) part.computeVertexNormals()
  }
  arms(m)
  const start = m.shapes.length
  sweep(
    m,
    [
      [-4.888, 7.454, 3.442, 0.068, 0.088],
      [-4.818, 7.446, 3.448, 0.073, 0.078],
      [-4.758, 7.467, 3.447, 0.072, 0.074],
      [-4.705, 7.498, 3.446, 0.063, 0.065],
    ],
    dye(0xb68b69),
    18
  )
  bind(m.shapes[start], 0, 1, (x) => Math.min(1, 7 * (x + 4.833)))
  // The portrait's ordinary facial joints are 3–12. Map them to 1–10
  // here so the face and the separate linen sculpture turn together.
  const portraitStart = m.shapes.length
  studyHead(
    m,
    head,
    4,
    angles,
    { size: 0.135, length: 0.28, skin: 0xba8d68, wig: 0x413126 },
    { tension: 0.36, lean: -0.25, flush: 0.48 }
  )
  const face = m.faces[0]
  face.slot = 1
  const portraitParts = m.shapes.splice(portraitStart)
  for (const part of portraitParts) {
    const joints = part.attributes.joints
    // The cap occupies the scalp and nape. Skip hair suspended from the
    // portrait's neck joint so strands do not poke through the linen.
    if (joints.getX(0) === 3 && joints.getY(0) === 2) continue
    m.shapes.push(part)
    for (let i = 0; i < joints.count; i++) {
      joints.setX(i, Math.max(1, joints.getX(i) - 2))
      joints.setY(i, Math.max(1, joints.getY(i) - 2))
    }
  }
  cap(m)
  vessel(m)
  assign(m, 0, 0)
  const o = m.place(0.95, 0, 0, 0)
  o.material = w.flesh
  attach(
    w,
    o,
    ({ b }, t) => {
      const s = t % period
      const check = pulse(s, 4.91, 6.18, 7.97, 8.64)
      const inhale = pulse(s, 8.32, 8.96, 9.03, 9.45)
      const release = pulse(s, sighAt, 9.53, 10.21, 11.2)
      const listen = pulse(s, 14.21, 15.06, 15.47, 16.51)
      pivot(
        b[1],
        b[0],
        neck,
        0.027 * release,
        -0.132 * listen,
        -0.068 * check + 0.1 * inhale - 0.127 * release
      )
      pivot(b[31], b[0], [-4.334, 6.974, 3.707], 0.027 * check, 0.018 * check)
      const blink = pulse(s, 8.93, 9.025, 9.08, 9.27) + pulse(s, 15.53, 15.61, 15.66, 15.82)
      expression(
        b,
        face,
        blink,
        -0.2 - 0.45 * listen,
        -0.4 - 0.29 * check,
        0.15 * inhale,
        0,
        0.28 * release
      )
    },
    {
      additional: true,
      masque: {
        voice: 'sigh',
        gain: 0.096,
        rate: 0.816,
        origin: [-4.617, 7.444, 3.476],
        cue: [period, sighAt],
        joint: 1,
      },
    }
  )
  return o
}
