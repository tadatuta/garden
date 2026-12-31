import { supporting } from '../cast.js'
import { nativePad } from '../nativeHand.js'
import { deferSpan, tubeDigit } from '../nativeSpan.js'
import { CatmullRomCurve3, Object3D, Vector3 } from 'three'
import { clamp, color, fb, mix } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, palette, pulse, random } from '../rig.js'
import { join, placeParts, rings, sweep } from '../sculpt.js'

const period = 21
const catches = [0.961, 6.041, 12.691, 15.891]
const gripPoint = [0.619, 2.188, 0.296]
const neckPivot = [0.015, 1.986, 0.026]
const jawPivot = [0.065, 2.032, 0.053]
const bell = (x, width) => Math.exp(-((x / width) ** 2))

function hide(x, y, z) {
  const grain = fb(34 * x + 13 * y, 61 * y - 18 * z)
  const brush = Math.sin(97 * x - 29 * y + 58 * z + 3.1 * grain)
  const flecks = Math.sin(151 * z + 111 * y) * Math.cos(165 * x - 58 * y)
  const throat = bell(x - 0.26, 0.22) * bell(y - 1.99, 0.37) * bell(z - 0.29, 0.26)
  return color(0x191a12).lerp(
    color(0x777249),
    clamp(0.19 + 0.28 * grain + 0.058 * brush + 0.034 * flecks + 0.15 * throat)
  )
}

function forearm(x, y, z) {
  const ridge = 2.457 + 0.127 * (x + 0.123) - 0.079 * (x + 0.123) ** 2
  const high = bell(y - ridge, 0.022) * bell(z - 0.343, 0.056) * clamp((x + 0.198) * 25)
  const elbow = bell(x + 0.114, 0.079) * bell(y - 2.447, 0.035)
  const streak = fb(27 * x + 33 * y, 79 * z - 7 * y)
  return hide(x, y, z).lerp(
    color(0xffda7f),
    clamp(
      0.043 +
        0.47 * bell(x - 0.68, 0.039) * bell(y - 2.553, 0.053) +
        0.97 * high +
        0.54 * elbow +
        0.13 * streak
    )
  )
}

function horn(x, y, z) {
  const grains = fb(52 * x + 31 * y, 84 * z + 17 * y)
  return color(0x242117).lerp(
    color(0x9d8b61),
    clamp(0.21 + 0.29 * grains + 0.08 * Math.sin(127 * y + 165 * z))
  )
}

function loft(m, stations, dye = hide, axis = [0, 0, 1]) {
  const line = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  const widths = new CatmullRomCurve3(stations.map(([, , , r, d = r]) => new Vector3(r, d, 0)))
  const steps = (stations.length - 1) * (m.world.cpu ? 3 : 6)
  return sweep(
    m,
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      const { x: r, y: d } = widths.getPoint(t)
      return [...line.getPoint(t).toArray(), Math.max(0.001, r), Math.max(0.001, d)]
    }),
    dye,
    m.world.cpu ? 13 : 27,
    axis
  )
}

function stroke(m, points, widths, dye, steps = 16) {
  return m.curl(points, widths, dye, steps, 9)
}

function body(m) {
  const spine = new CatmullRomCurve3(
    [
      [0.017, 0.688, -0.096],
      [0.006, 0.79, -0.148],
      [0.023, 1.04, -0.157],
      [0.018, 1.28, -0.127],
      [0.026, 1.54, -0.085],
      [0.035, 1.759, -0.043],
      [-0.015, 1.925, -0.011],
      [0.04, 2.065, 0.026],
      [0.087, 2.103, 0.047],
    ].map(([x, y, z]) => new Vector3(x, y, z))
  )
  const form = new CatmullRomCurve3(
    [
      [0.003, 0.005],
      [0.204, 0.181],
      [0.226, 0.224],
      [0.182, 0.176],
      [0.206, 0.203],
      [0.242, 0.221],
      [0.163, 0.157],
      [0.111, 0.109],
      [0.019, 0.028],
    ].map(([r, d]) => new Vector3(r, d, 0))
  )
  function surface(t, a) {
    const p = spine.getPoint(clamp(t))
    const { x: width, y: depth } = form.getPoint(clamp(t))
    const c = Math.cos(a),
      s = Math.sin(a)
    const shoulder = 0.033 * bell(t - 0.67, 0.2) * bell(Math.abs(s) - 0.48, 0.28) * Math.min(0, c)
    const warp = 1 + 0.047 * Math.sin(5 * a + t * 7) + 0.024 * Math.sin(9 * a - t * 17)
    return [
      p.x + s * width * warp,
      p.y + 0.036 * s * Math.sin(t * Math.PI),
      p.z + c * depth * warp + shoulder,
    ]
  }
  const rows = m.world.cpu ? 31 : 57
  const torso = rings(m, rows, m.world.cpu ? 29 : 54, (j, a) => surface(j / (rows - 1), a), hide)
  for (const side of [-1, 1]) {
    for (let i = 0; i < (m.world.cpu ? 4 : 8); i++) {
      const t = 0.45 + 0.049 * i
      const a = side * (2.91 - 0.026 * i)
      const across = [-0.015, 0.12, 0.265, 0.43].map((da, j) => {
        const p = surface(t - 0.025 * j - 0.004 * i * j, a - da * side)
        p[2] -= 0.002
        return p
      })
      stroke(
        m,
        across,
        [0.001, 0.006, 0.004, 0.0008],
        (x, y, z) => hide(x, y, z).multiplyScalar(1.13),
        13
      )
    }
  }
  const legs = [
    [
      [-0.061, 1.174, -0.129, 0.072, 0.082],
      [-0.123, 1.005, -0.102, 0.119, 0.133],
      [-0.182, 0.795, -0.019, 0.127, 0.117],
      [-0.216, 0.605, 0.023, 0.096, 0.084],
      [-0.195, 0.445, -0.08, 0.077, 0.066],
      [-0.218, 0.254, -0.154, 0.044, 0.047],
      [-0.218, 0.094, -0.089, 0.038, 0.039],
      [-0.216, 0.045, -0.055, 0.047, 0.052],
    ],
    [
      [0.091, 1.183, -0.129, 0.071, 0.079],
      [0.166, 1.019, -0.1, 0.129, 0.13],
      [0.219, 0.827, -0.062, 0.129, 0.121],
      [0.207, 0.632, 0.063, 0.09, 0.086],
      [0.267, 0.425, -0.122, 0.067, 0.058],
      [0.29, 0.247, -0.216, 0.045, 0.041],
      [0.292, 0.113, -0.194, 0.038, 0.039],
      [0.291, 0.045, -0.168, 0.052, 0.047],
    ],
  ]
  deferSpan(torso, supporting(), 4, m.world.cpu ? 29 : 54)
  for (const [i, leg] of legs.entries()) {
    const [x, , z] = leg.at(-1)
    const hip = leg[1].slice(0, 3)
    const shin = loft(m, leg)
    deferSpan(shin, supporting(), 2, m.world.cpu ? 13 : 27)
    join(shin, hip, [0.176, 0.29, 0.17])
    join(torso, hip, [0.171, 0.24, 0.16])
    const pad = m.oval(
      [x, 0.048, z + 0.058],
      [0.071, 0.049, 0.106],
      hide,
      [0.09, i ? 0.18 : -0.13, 0],
      23
    )
    const p = pad.attributes.position
    for (let j = 0; j < p.count; j++) p.setY(j, Math.max(0.0001, p.getY(j)))
    pad.computeVertexNormals()
    for (const toe of [-1, 0, 1]) {
      const tx = x + toe * 0.046 + (i ? 0.019 : -0.023)
      const edge = z + 0.233 - Math.abs(toe) * 0.027 + i * 0.012
      stroke(
        m,
        [
          [x + 0.037 * toe, 0.041, z + 0.108],
          [tx, 0.035, edge - 0.052],
          [tx, 0.026, edge - 0.019],
          [tx - 0.005, 0.016, edge],
        ],
        [0.027, 0.023, 0.014, 0.006],
        hide
      )
      stroke(
        m,
        [
          [tx, 0.025, edge - 0.02],
          [tx - 0.003, 0.024, edge - 0.002],
          [tx - 0.012, 0.005, edge + 0.016],
        ],
        [0.011, 0.009, 0.0007],
        horn,
        11
      )
    }
  }
  // The lower arm emerges on the far side of the chest, under the raised snout.
  loft(m, [
    [0.181, 1.786, -0.04, 0.087, 0.092],
    [0.298, 1.628, -0.038, 0.083, 0.081],
    [0.437, 1.543, 0.006, 0.069, 0.061],
    [0.518, 1.649, 0.129, 0.056, 0.047],
    [0.577, 1.819, 0.213, 0.043, 0.039],
    [0.644, 1.982, 0.266, 0.036, 0.031],
    [0.654, 2.108, 0.285, 0.029, 0.026],
    [0.662, 2.142, 0.288, 0.029, 0.025],
  ])
  deferSpan(m.shapes.at(-1), supporting(), 0, m.world.cpu ? 13 : 27)
}

function reachingArm(m) {
  loft(
    m,
    [
      [-0.075, 1.729, 0.055, 0.073, 0.076],
      [-0.16, 1.849, 0.154, 0.098, 0.087],
      [-0.213, 2.017, 0.23, 0.09, 0.081],
      [-0.182, 2.195, 0.3, 0.068, 0.069],
      [-0.145, 2.327, 0.325, 0.058, 0.057],
      [-0.123, 2.403, 0.335, 0.063, 0.064],
      [-0.025, 2.428, 0.337, 0.059, 0.065],
      [0.122, 2.446, 0.322, 0.057, 0.062],
      [0.295, 2.468, 0.313, 0.045, 0.049],
      [0.46, 2.48, 0.306, 0.031, 0.037],
      [0.557, 2.486, 0.301, 0.023, 0.028],
      [0.617, 2.495, 0.296, 0.023, 0.025],
    ],
    forearm
  )
  deferSpan(m.shapes.at(-1), supporting(), 0, m.world.cpu ? 13 : 27)
  for (let i = 0; i < 3; i++) {
    const d = i * 0.017
    stroke(
      m,
      [
        [-0.198, 1.906 + d, 0.222],
        [-0.173, 2.123 + d, 0.306 + d],
        [-0.137, 2.32 + d, 0.364],
        [-0.114, 2.405 + 0.3 * d, 0.387],
        [0.033, 2.441 + 0.21 * d, 0.382],
        [0.164, 2.449, 0.365],
      ],
      [0.001, 0.0035, 0.005, 0.001],
      (x, y, z) => forearm(x, y, z).multiplyScalar(1.24),
      29
    )
  }
}

function upperHand(m) {
  m.oval([0.623, 2.499, 0.296], [0.044, 0.032, 0.025], forearm, [0.15, -0.1, 0.51], 26)
  nativePad(m.shapes.at(-1), supporting())
  const fingers = [
    [
      [0.628, 2.504, 0.296],
      [0.652, 2.538, 0.292],
      [0.692, 2.589, 0.289],
      [0.73, 2.621, 0.292],
      [0.753, 2.62, 0.294],
      [0.77, 2.61, 0.296],
    ],
    [
      [0.639, 2.501, 0.283],
      [0.674, 2.529, 0.273],
      [0.711, 2.551, 0.272],
      [0.736, 2.554, 0.278],
      [0.751, 2.566, 0.284],
    ],
    [
      [0.63, 2.491, 0.28],
      [0.658, 2.503, 0.262],
      [0.693, 2.514, 0.251],
      [0.716, 2.515, 0.249],
      [0.732, 2.533, 0.261],
    ],
    [
      [0.61, 2.49, 0.315],
      [0.625, 2.465, 0.324],
      [0.649, 2.444, 0.327],
      [0.664, 2.449, 0.327],
      [0.666, 2.465, 0.33],
    ],
  ]
  for (const [i, finger] of fingers.entries()) {
    stroke(m, finger, [0.015, 0.012, 0.008, 0.005, 0.001, 0.0006], forearm, 25)
    tubeDigit(m.shapes.at(-1), supporting(), i === fingers.length - 1 ? 0 : i + 1)
    const nail = finger.slice(-3).map(([x, y, z]) => [x, y + 0.002, z + 0.004])
    nail[2] = finger.at(-1)
    stroke(m, nail, [0.0045, 0.004, 0.0004], horn, 11)
    const [x, y, z] = finger[1]
    m.oval([x, y, z], [0.014, 0.012, 0.011], forearm, [0, 0, -0.45 + i * 0.08], 12)
  }
}

function lowerHand(m) {
  const [x, y, z] = gripPoint
  const length = Math.hypot(0.55, 0.835)
  const u = 0.55 / length,
    v = 0.835 / length
  const along = (h, r, d) => [x + u * h - v * r, y + v * h + u * r, z + d]
  m.oval(along(-0.006, -0.068, 0.002), [0.036, 0.073, 0.029], forearm, [0, 0, -Math.atan2(u, v)], 24)
  nativePad(m.shapes.at(-1), supporting())
  // Fingers follow the radial surface of the shaft, leaving its core open.
  for (const [i, h] of [-0.051, -0.023, 0.007, 0.037].entries()) {
    const arc = [-1.79, -0.94, -0.24, 0.47, 1.14, 1.71]
    const points = arc.map((a, j) => {
      const r = mix(0.052, 0.039, j / (arc.length - 1)) + 0.002 * Math.sin(i + j)
      return along(h - 0.009 * j + 0.012 * Math.sin(0.62 * j), r * Math.sin(a), r * Math.cos(a))
    })
    stroke(m, points, [0.015, 0.014, 0.011, 0.01, 0.006, 0.001], forearm, 25)
    tubeDigit(m.shapes.at(-1), supporting(), 4 - i)
    const nail = points.slice(-3).map(([a, b, c], j) => [a - 0.0025, b + 0.001, c + (2 - j) * 0.003])
    stroke(m, nail, [0.005, 0.006, 0.0008], horn, 11)
  }
  stroke(
    m,
    [
      along(-0.006, -0.075, -0.016),
      along(0.047, -0.07, -0.038),
      along(0.077, -0.038, -0.04),
      along(0.081, -0.012, -0.037),
      along(0.062, 0.007, -0.039),
    ],
    [0.018, 0.016, 0.013, 0.009, 0.002],
    forearm,
    24
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
}

function muzzle(m) {
  const stations = [
    [-0.145, 2.039, 0.009, 0.006, 0.006],
    [-0.114, 2.048, 0.005, 0.074, 0.076],
    [-0.055, 2.054, 0.013, 0.102, 0.122],
    [0.022, 2.058, 0.026, 0.12, 0.15],
    [0.093, 2.065, 0.029, 0.122, 0.151],
    [0.154, 2.089, 0.025, 0.115, 0.137],
    [0.216, 2.097, 0.023, 0.086, 0.113],
    [0.277, 2.112, 0.025, 0.083, 0.111],
    [0.332, 2.129, 0.023, 0.077, 0.111],
    [0.381, 2.144, 0.026, 0.059, 0.101],
    [0.411, 2.145, 0.027, 0.037, 0.076],
    [0.43, 2.14, 0.028, 0.005, 0.012],
  ]
  loft(m, stations, (x, y, z) => {
    const pale = bell(y - (2.144 + 0.22 * (x - 0.31)), 0.037) * bell(x - 0.354, 0.088)
    return hide(x, y, z).lerp(color(0xa19463), 0.38 * pale)
  })
  const highlight = (x, y, z) =>
    hide(x, y, z).lerp(
      color(0xffe795),
      clamp(0.27 + 0.59 * bell(x - 0.354, 0.081) + 0.22 * fb(64 * x + 91 * y, 89 * z))
    )
  // The line below the low nostril rises into the blunt, turned-up nose.
  for (const side of [-1, 1]) {
    const shift = side === 1 ? 0 : -0.014
    const face = (x, y, z) => [x, y + shift, 0.026 + side * z]
    stroke(
      m,
      [
        face(0.102, 2.084, 0.136),
        face(0.173, 2.092, 0.136),
        face(0.239, 2.111, 0.11),
        face(0.319, 2.137, 0.105),
        face(0.37, 2.149, 0.091),
        face(0.411, 2.134, 0.056),
        face(0.428, 2.125, 0.006),
      ],
      [0.004, 0.008, 0.01, 0.014, 0.012, 0.008, 0.002],
      highlight,
      38
    )
    m.oval(face(0.345, 2.167, 0.083), [0.041, 0.019, 0.014], hide, [0.24 * side, -0.33 * side, 0.28], 21)
    m.oval(
      face(0.36, 2.171, 0.09),
      [0.019, 0.007, 0.005],
      0x191610,
      [0.45 * side, -0.41 * side, 0.33],
      18
    )
    stroke(
      m,
      [
        face(0.013, 2.131, 0.093),
        face(0.05, 2.172, 0.107),
        face(0.109, 2.19, 0.116),
        face(0.154, 2.187, 0.139),
        face(0.19, 2.188, 0.13),
        face(0.233, 2.176, 0.092),
      ],
      [0.001, 0.007, 0.02, 0.023, 0.014, 0.002],
      highlight,
      26
    )
    // Short folds run into the cheek behind the eye and merge with the throat.
    for (let i = 0; i < (m.world.cpu ? 4 : 8); i++) {
      const d = 0.016 * i
      stroke(
        m,
        [
          face(-0.074 + d, 2.086 + 0.41 * d, 0.111 + 0.16 * d),
          face(-0.044 + d, 2.033 + 0.34 * d, 0.125 + 0.18 * d),
          face(-0.027 + d, 2.003 + 0.21 * d, 0.11 + 0.24 * d),
        ],
        [0.0011, 0.004 + 0.001 * random(i, 2), 0.0008],
        hide,
        13
      )
    }
  }
}

function lowerJaw(m) {
  loft(m, [
    [0.014, 2.011, 0.019, 0.022, 0.095],
    [0.102, 2.012, 0.024, 0.066, 0.132],
    [0.169, 2.009, 0.031, 0.066, 0.124],
    [0.25, 2.022, 0.026, 0.065, 0.115],
    [0.334, 2.047, 0.029, 0.063, 0.11],
    [0.386, 2.065, 0.029, 0.049, 0.089],
    [0.414, 2.088, 0.029, 0.028, 0.059],
    [0.428, 2.105, 0.028, 0.006, 0.006],
  ])
  m.oval([0.299, 2.093, 0.027], [0.127, 0.017, 0.097], 0x160f0d, [0.025, 0.005, 0.24], 26)
  for (const side of [-1, 1]) {
    const lip = [
      [0.13, 2.068, 0.131],
      [0.223, 2.073, 0.118],
      [0.29, 2.096, 0.111],
      [0.345, 2.12, 0.094],
      [0.388, 2.13, 0.072],
      [0.413, 2.117, 0.047],
      [0.428, 2.106, 0.004],
    ].map(([x, y, z]) => [x, y + (side === 1 ? 0 : -0.009), 0.027 + side * z])
    stroke(
      m,
      lip,
      [0.003, 0.004, 0.007, 0.009, 0.009, 0.007, 0.002],
      (x, y, z) =>
        hide(x, y, z).lerp(
          color(0xe4c275),
          clamp(0.18 + 0.52 * bell(x - 0.371, 0.093) + 0.15 * fb(120 * x, 100 * z))
        ),
      33
    )
  }
}

function eye(w, parent, side) {
  const m = new Model(w, 1410, 802, 'Глаз оливковой твари')
  const s = side === 1 ? 1 : 0.87
  const eyePigment = (x, y, z) =>
    color(0x222013).lerp(color(0xb6a15d), clamp(0.32 + 0.43 * fb(70 * x, 130 * z) + 7 * y))
  m.oval([0, 0, 0], [0.04 * s, 0.02 * s, 0.017], eyePigment, [0.08 * side, -0.13 * side, 0.27], 24)
  m.oval([0.014, 0.008, 0.014 * side], [0.014, 0.01, 0.0045], 0x3e3220, [0.19 * side, 0.02, 0.24], 20)
  m.oval([0.02, 0.009, 0.016 * side], [0.0079, 0.0087, 0.0039], 0x16140f, [0.28 * side, 0, 0.18], 17)
  m.oval([0.018, 0.013, 0.0195 * side], [0.0047, 0.0032, 0.0023], 0xfff1c3, [0, 0, 0.31], 13)
  return mount(m, parent, [
    0.16 - neckPivot[0],
    2.17 - neckPivot[1] - (side === 1 ? 0 : 0.014),
    (side === 1 ? 0.17 : -0.108) - neckPivot[2],
  ])
}

function mountPart(w, parent, name, geometry, pivot, origin = [0, 0, 0]) {
  const m = new Model(w, 1410, 802, name)
  geometry(m)
  placeParts(
    m,
    0,
    pivot.map((v) => -v),
    [0, 0, 0]
  )
  return mount(
    m,
    parent,
    pivot.map((v, i) => v - origin[i])
  )
}

export function olive(w, root) {
  const m = new Model(w, 1410, 802, 'Оливковая тварь с вертелом')
  body(m)
  upperHand(m)
  lowerHand(m)
  const creature = mount(m, root, [0, 0, 0])
  const armModel = new Model(w, 1410, 802, 'Поднятая рука оливковой твари')
  reachingArm(armModel)
  // The elbow yields under the weight. Both ends remain fixed. Use
  // the same two joint weights at every mesh density, with no per-frame
  // buffer upload and no drift of the hand along the shaft.
  for (const g of armModel.shapes)
    bind(g, 0, 1, (x, y) => bell(x + 0.075, 0.29) * clamp((y - 1.84) * 3.5) * clamp((0.58 - x) * 8))
  const arm = mount(armModel, creature, [0, 0, 0])
  const bones = palette()
  if (w.flesh) arm.material = w.flesh
  arm.onBeforeRender = (_r, _s, _c, _g, paint) => {
    if (!paint.defines?.ARTICULATED) return
    paint.uniforms.bones.value = bones
    paint.uniformsNeedUpdate = true
  }
  const head = mountPart(w, creature, 'Морда оливковой твари', muzzle, neckPivot)
  const jaw = mountPart(w, head, 'Челюсть оливковой твари', lowerJaw, jawPivot, neckPivot)
  const eyes = [eye(w, head, 1), eye(w, head, -1)]
  const mouth = new Object3D()
  mouth.position.set(0.424 - jawPivot[0], 2.114 - jawPivot[1], 0.086 - jawPivot[2])
  jaw.add(mouth)
  const grip = new Object3D()
  grip.position.set(...gripPoint)
  creature.add(grip)
  creature.userData.mouth = mouth
  creature.userData.grip = grip
  creature.userData.upperClaw = [0.77, 2.61, 0.296]

  function move(time) {
    const t = ((time % period) + period) % period
    const live = pulse(t, 0.08, 0.66, 20.01, 20.77)
    const breath = live * Math.sin(t * 2.18)
    const catchBreath = catches.reduce(
      (sum, mark) => sum + pulse(t, mark - 0.21, mark, mark + 0.09, mark + 0.42),
      0
    )
    const glance = pulse(t, 8.09, 8.56, 9.13, 9.89)
    const swallow = pulse(t, 17.57, 17.82, 17.94, 18.33)
    const blink =
      pulse(t, 3.03, 3.1, 3.147, 3.235) +
      pulse(t, 9.45, 9.52, 9.57, 9.66) +
      pulse(t, 18.46, 18.53, 18.58, 18.67)
    head.rotation.set(
      -0.018 * breath,
      0.18 * glance - 0.014 * catchBreath,
      0.035 * catchBreath + 0.009 * breath,
      'YXZ'
    )
    jaw.rotation.z = -0.045 * catchBreath - 0.017 * breath + 0.029 * swallow
    eyes[0].scale.y = 1 - 0.96 * blink
    eyes[1].scale.y = 1 - 0.91 * blink
    eyes[0].position.x = 0.16 - neckPivot[0] - 0.005 * glance
    bones[1].makeTranslation(
      0,
      0.009 * breath - 0.014 * catchBreath,
      0.006 * breath + 0.011 * catchBreath
    )
  }
  w.animate.push(move)
  move(0)
  return creature
}
