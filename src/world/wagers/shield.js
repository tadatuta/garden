import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { TAU, color, clamp } from '../../paint.js'
import { Model, cream, ink, ivory } from '../art.js'
import { rings, sweep, placeParts } from '../sculpt.js'
import { pulse, random } from '../rig.js'
import { base, height, X, Z } from '../map.js'
import { terrainY } from '../grove.js'

const steel = 0xabb2aa,
  soot = 0x231c1b
const fleece = (x, y, z) =>
  color(0xf5e7c6).multiplyScalar(0.97 + 0.043 * Math.sin(36 * x + 58 * z + 22 * y))
const black = (x, y, z) =>
  color(0x231e20).multiplyScalar(0.92 + 0.24 * Math.sin(38 * x + 36 * z - 24 * y))

// The reversed ermine pattern follows the surface of each bent limb.
function ermine(m, points, radii, pale = false) {
  const g = m.curl(points, radii, pale ? fleece : black, pale ? 48 : 24, 16)
  const { tubularSegments: n, radialSegments: s } = g.parameters
  const p = g.attributes.position
  for (let i = 0; i < (pale ? 10 : 7); i++) {
    const count = pale ? 8 - Math.floor(i / 3) : 9
    for (let j = 0; j < count; j++) {
      const row = Math.round(
        n * ((pale ? 0.106 : 0.12) + (i + 0.2 * random(i, j)) * (pale ? 0.043 : 0.097))
      )
      const k = row * (s + 1) + Math.round((s * (j + 0.5 * (i % 2))) / count)
      const r = 0.013 + 0.005 * random(k, 5)
      m.oval([p.getX(k), p.getY(k), p.getZ(k)], [r, r * 1.17, r], pale ? soot : cream, [], 6)
    }
  }
}

function mantle(m) {
  // Tilt each hoop of cloth towards the tail. The short front leaves
  // the arm free, while the long hem curls under the body at the back.
  const rows = [
    [0.79, 3.6, 0.04, 0.03, 0],
    [0.85, 3.54, 0.36, 0.23, 0.03],
    [0.97, 3.44, 0.62, 0.35, 0.08],
    [1.07, 3.31, 0.79, 0.419, 0.12],
    [1.15, 3.14, 0.9, 0.492, 0.16],
    [1.2, 2.97, 0.98, 0.536, 0.2],
    [1.27, 2.79, 1.056, 0.583, 0.26],
    [1.32, 2.57, 1.15, 0.63, 0.31],
    [1.34, 2.33, 1.24, 0.685, 0.39],
    [1.33, 2.13, 1.31, 0.727, 0.456],
    [1.33, 1.994, 1.35, 0.768, 0.509],
    [1.33, 1.945, 1.354, 0.781, 0.527],
    [1.33, 1.925, 1.339, 0.765, 0.524],
    [1.33, 1.937, 1.31, 0.733, 0.511],
    [1.33, 2.086, 1.262, 0.705, 0.48],
    [1.33, 2.31, 1.166, 0.627, 0.38],
    [1.33, 2.41, 0.02, 0.02, 0],
  ]
  const point = (j, a) => {
    const [x, y, r, d, dip] = rows[j],
      c = Math.cos(a),
      s = Math.sin(a)
    const t = Math.min(j, 11) / 11,
      tuck = 0.034 * Math.cos(11 * a + t) + 0.017 * Math.sin(17 * a - 2 * t)
    return [
      x + c * (r + t * tuck),
      y - dip * c + t * t * (0.063 * Math.sin(5 * a) + 0.032 * Math.cos(8 * a)),
      1.45 - 0.186 * t + s * (d + t * tuck),
    ]
  }
  rings(m, rows.length, m.world.cpu ? 56 : 88, point, fleece)
  m.curl(
    Array.from({ length: 81 }, (_, i) => point(12, (TAU * i) / 80)),
    [0.013],
    0xe8cb96,
    82,
    6
  )
  sweep(
    m,
    [
      [1.73, 1.113, 1.16, 0.105],
      [1.7, 1.19, 1.16, 0.39, 0.36],
      [1.64, 1.44, 1.16, 0.57, 0.49],
      [1.46, 1.87, 1.18, 0.64, 0.536],
      [1.16, 2.38, 1.31, 0.612, 0.53],
      [0.71, 2.87, 1.43, 0.414, 0.37],
      [0.56, 3.14, 1.43, 0.191],
    ],
    black,
    22
  )
}

// The clogs sit on short iron runners with a notch beneath the arch.
function leg(m, near) {
  const z = near ? 2.045 : 0.199,
    x = near ? 1.191 : 2.38
  const h = near ? 0.91 : 0.76
  const knee = near ? 0.876 : 1.94
  ermine(
    m,
    near
      ? [
          [1.775, 1.565, 1.33],
          [1.6, 1.52, 1.65],
          [1.31, 1.37, 1.916],
          [1.03, 1.213, 2.034],
          [knee, 1.084, z],
          [knee, h, z],
        ]
      : [
          [1.927, 1.52, 1.034],
          [2, 1.46, 0.73],
          [2.031, 1.323, 0.428],
          [1.902, 1.094, 0.255],
          [1.885, 0.917, z],
          [knee, h, z],
        ],
    near ? [0.29, 0.394, 0.381, 0.332, 0.269, 0.2] : [0.24, 0.27, 0.224, 0.197, 0.17, 0.148]
  )
  m.rod([knee, h + 0.04, z], [knee, h - 0.052, z], near ? 0.227 : 0.165, near ? 0.184 : 0.147, steel, 18)
  m.rod([knee, h + 0.047, z], [knee, h + 0.015, z], near ? 0.231 : 0.17, near ? 0.227 : 0.168, cream, 18)
  const start = m.shapes.length
  sweep(
    m,
    [
      [knee, h, z, 0.144],
      [knee + 0.036, h - 0.105, z, 0.153],
      [x - 0.069, 0.557, z, 0.17],
      [x, 0.418, z, 0.14],
      [x + 0.014, 0.29, z, 0.112],
    ],
    black,
    16
  )
  const leather = 0x40241f
  sweep(
    m,
    [
      [x + 0.005, 0.43, z, 0.115],
      [x + 0.056, 0.343, z, 0.162],
      [x + 0.034, 0.247, z, 0.159],
      [x - 0.138, 0.22, z, 0.106, 0.175],
      [x - 0.314, 0.219, z, 0.08, 0.122],
      [x - 0.405, 0.227, z, 0.018, 0.026],
    ],
    leather,
    18
  )
  for (const dx of [-0.175, 0.035])
    m.curl(
      [
        [x + dx, 0.153, z - 0.129],
        [x + dx, 0.279, z - 0.117],
        [x + dx, 0.342, z],
        [x + dx, 0.279, z + 0.117],
        [x + dx, 0.145, z + 0.129],
      ],
      [0.023],
      0x783d27,
      14
    )
  m.oval([x - 0.165, 0.225, z + 0.169], [0.037, 0.037, 0.011], steel, [], 10)
  for (const side of [-1, 1]) {
    const p = z + side * 0.104
    const rail = [
      [-0.49, 0.015],
      [-0.431, 0.027],
      [-0.324, 0.068],
      [-0.167, 0.071],
      [-0.09, 0.011],
      [-0.045, 0.011],
      [0.04, 0.071],
      [0.19, 0.069],
      [0.303, 0.016],
    ]
    for (let i = 1; i < rail.length; i++) {
      const [a, b] = rail[i - 1],
        [c, d] = rail[i]
      const low = Math.min(b, d)
      m.box([x + (a + c) * 0.5, (low + 0.139) * 0.5, p], [c - a + 0.003, 0.139 - low, 0.048], steel)
    }
    m.rod([x - 0.48, 0.143, p], [x + 0.3, 0.143, p], 0.014, 0.014, ivory, 6)
  }
  m.box([x - 0.094, 0.135, z], [0.787, 0.038, 0.24], 0x6d706d)
  for (const g of m.shapes.slice(start)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getZ(i),
        y = p.getY(i)
      const u = X(1483) + a * Math.cos(0.11) + b * Math.sin(0.11),
        v = Z(936) + b * Math.cos(0.11) - a * Math.sin(0.11)
      const floor = m.world.ground ? terrainY(m.world.ground, u, v) : height(u, v)
      p.setY(i, y + (floor - base(1483, 936) - 0.013) * clamp((h - y) / (h - 0.36)))
    }
    g.computeVertexNormals()
  }
}

function arms(m) {
  ermine(
    m,
    [
      [0.718, 2.686, 1.36],
      [0.443, 2.422, 1.36],
      [0.127, 2.253, 1.28],
      [-0.173, 2.219, 1.151],
      [-0.361, 2.274, 1.026],
    ],
    [0.174, 0.293, 0.251, 0.18, 0.113]
  )
  m.oval([-0.435, 2.324, 0.969], [0.176, 0.087, 0.142], soot, [0, 0.3, 0.15])
  for (let i = 0; i < 4; i++) {
    const z = 0.84 + 0.068 * i
    m.curl(
      [
        [-0.44, 2.34, z],
        [-0.511, 2.389, z],
        [-0.609 - 0.032 * Math.sin(i), 2.398, z + 0.01],
        [-0.657, 2.357, z + 0.03],
      ],
      [0.043, 0.041, 0.026, 0.007],
      soot,
      10,
      7
    )
  }
  ermine(
    m,
    [
      [1.64, 2.872, 1.272],
      [2.06, 2.849, 1.179],
      [2.398, 2.691, 1.359],
      [2.608, 2.657, 1.582],
    ],
    [0.21, 0.272, 0.218, 0.115]
  )
  const first = m.shapes.length
  m.rod([0, -0.946, 0], [0, -0.222, 0], 0.012, 0.103, steel, 6)
  m.rod([0, -0.222, 0], [0, 0.518, 0], 0.055, 0.043, 0x543327, 10)
  m.oval([0, 0.531, 0], [0.095, 0.076, 0.084], steel)
  m.ring([0, 0.535, 0.036], 0.064, 0.011, cream, [0, 0, 0], 16)
  m.curl(
    [
      [-0.327, -0.303, 0],
      [-0.372, -0.224, 0],
      [-0.271, -0.199, 0],
      [0, -0.213, 0],
      [0.272, -0.24, 0],
      [0.375, -0.193, 0],
      [0.34, -0.127, 0],
    ],
    [0.013, 0.023, 0.031, 0.039, 0.031, 0.021, 0.011],
    steel,
    20
  )
  m.oval([-0.062, -0.02, -0.044], [0.128, 0.183, 0.107], soot)
  for (let i = 0; i < 4; i++) {
    const y = -0.141 + 0.073 * i
    m.curl(
      [
        [-0.101, y, -0.031],
        [-0.086, y, 0.068],
        [0.006, y + 0.01, 0.087],
        [0.074, y + 0.017, 0.016],
        [0.061, y + 0.015, -0.033],
      ],
      [0.041, 0.044, 0.04, 0.035, 0.019],
      black,
      12,
      7
    )
  }
  m.curl(
    [
      [-0.143, 0.099, -0.024],
      [-0.123, 0.148, 0.052],
      [-0.02, 0.128, 0.097],
      [0.029, 0.097, 0.074],
    ],
    [0.061, 0.056, 0.048, 0.024],
    soot,
    10
  )
  placeParts(m, first, [2.731, 2.639, 1.634], [0.062, 0.08, -0.974])
}

function part(parent, m, xyz) {
  const o = m.place(1, 0.11)
  parent.add(o)
  o.position.set(...xyz)
  o.rotation.set(0, 0, 0)
  return o
}

function mouse(w, body) {
  const m = new Model(w, 1483, 936, 'Мышь под капюшоном')
  const fur = (x, y, z) =>
    color(0xc7ae7f)
      .lerp(color(ivory), clamp(-0.62 * x - y * 1.4))
      .multiplyScalar(0.94 + 0.073 * Math.sin(z * 79 + y * 45))
  sweep(
    m,
    [
      [0.162, 0.051, 0, 0.17],
      [0.023, 0.036, 0, 0.311, 0.29],
      [-0.164, 0.01, 0, 0.337, 0.303],
      [-0.282, -0.044, 0, 0.286, 0.247],
      [-0.387, -0.126, 0, 0.196, 0.172],
      [-0.517, -0.209, 0, 0.117, 0.13],
      [-0.628, -0.253, 0, 0.058, 0.074],
      [-0.663, -0.266, 0, 0.012],
    ],
    fur,
    26
  )
  m.oval([-0.641, -0.253, 0], [0.052, 0.044, 0.064], 0xa87a57)
  m.oval([0.129, 0.061, 0], [0.352, 0.38, 0.379], fleece, [0, 0, 0.35], 25)
  for (const d of [-1, 1]) {
    const z = (a) => d * a
    m.curl(
      [
        [-0.621, -0.28, z(0.039)],
        [-0.509, -0.278, z(0.082)],
        [-0.382, -0.224, z(0.122)],
      ],
      [0.004, 0.012, 0.002],
      0x764a34,
      12
    )
    m.oval([-0.622, -0.241, z(0.052)], [0.012, 0.009, 0.011], ink, [], 8)
    for (let i = 0; i < 5; i++) {
      const v = i * 0.046
      m.curl(
        [
          [-0.487, -0.241 + v * 0.4, z(0.084)],
          [-0.672, -0.248 + v * 0.78, z(0.277)],
          [-0.881, -0.293 + v * 1.5, z(0.398)],
          [-1.003 + 0.032 * i, -0.386 + 2 * v, z(0.446)],
        ],
        [0.007, 0.005, 0.003, 0.0006],
        i % 2 ? cream : ivory,
        12,
        4
      )
    }
    // A thin ochre ear stands in front of the roll of the hood.
    sweep(
      m,
      [
        [-0.076, -0.193, z(0.22), 0.017],
        [-0.083, 0.031, z(0.28), 0.081, 0.034],
        [-0.139, 0.262, z(0.318), 0.127, 0.038],
        [-0.201, 0.498, z(0.344), 0.172, 0.033],
        [-0.181, 0.603, z(0.337), 0.085, 0.021],
        [-0.133, 0.718, z(0.31), 0.004],
      ],
      0xd8ad3c,
      16
    )
    m.curl(
      [
        [-0.041, -0.09, z(0.236)],
        [-0.087, 0.167, z(0.316)],
        [-0.119, 0.406, z(0.368)],
        [-0.111, 0.606, z(0.354)],
      ],
      [0.006, 0.018, 0.028, 0.002],
      0xf2d573,
      14
    )
    m.oval([-0.257, 0.029, z(0.252)], [0.111, 0.098, 0.043], 0x745235, [0, -0.28 * d, 0], 18)
    m.curl(
      [
        [-0.371, 0.036, z(0.212)],
        [-0.301, 0.129, z(0.247)],
        [-0.187, 0.145, z(0.282)],
        [-0.127, 0.099, z(0.298)],
      ],
      [0.009, 0.032, 0.029, 0.005],
      fur,
      13
    )
    for (let j = 0; j < 5; j++) {
      const v = 0.029 * j
      m.curl(
        [
          [-0.12, 0.331, z(0.087 + v)],
          [-0.247, 0.314, z(0.121 + v)],
          [-0.391, 0.135 + v, z(0.168 + v)],
        ],
        [0.027, 0.017, 0.001],
        ivory,
        10,
        5
      )
    }
  }
  const head = part(body, m, [0.321, 3.062, 1.474])
  const eyes = new Model(w, 1483, 936, 'Взгляд мыши')
  for (const d of [-1, 1]) {
    eyes.oval([0, 0, 0.271 * d], [0.09, 0.081, 0.067], 0x130f0c, [0, -0.29 * d, 0], 18)
    eyes.oval([-0.023, -0.022, 0.324 * d], [0.051, 0.027, 0.013], 0x493a2b, [], 10)
    eyes.oval([-0.039, 0.024, 0.328 * d], [0.021, 0.018, 0.013], ivory, [], 10)
    eyes.oval([0.017, 0.017, 0.337 * d], [0.008, 0.007, 0.006], cream, [], 8)
  }
  return [head, part(head, eyes, [-0.262, 0.027, 0])]
}

function badge(w, body) {
  const m = new Model(w, 1483, 936, 'Щит с рукой и игральной костью')
  const enamel = (x, y) => {
    const t = clamp(0.53 + 0.54 * x - 0.148 * y)
    return color(0x071b2d)
      .lerp(color(0x175784), clamp(2 * t))
      .lerp(color(0xa6c6d2), clamp(2 * t - 1))
      .multiplyScalar(0.96 + 0.075 * Math.sin(x * 55 - y * 9))
  }
  const plate = m.lathe(
    [0, 0, 0],
    [
      [0, -0.015],
      [0.61, -0.035],
      [1.014, -0.104],
      [1.072, -0.079],
      [1.089, -0.018],
      [1.072, 0.024],
      [1.01, 0.051],
      [0.815, 0.099],
      [0.62, 0.134],
      [0.436, 0.158],
      [0.216, 0.174],
      [0, 0.177],
    ],
    0x123652,
    56
  )
  plate.rotateX(Math.PI / 2)
  const p = plate.attributes.position
  for (let i = 0; i < p.count; i++)
    enamel(p.getX(i), p.getY(i)).toArray(plate.attributes.color.array, i * 3)
  m.ring([0, 0, 0.006], 1.068, 0.032, 0x698592, [0, 0, 0], 64)
  m.ring([0, 0, 0.045], 1.021, 0.009, 0x193956, [0, 0, 0], 64)
  m.oval([0, 0, -0.178], [0.327, 0.35, 0.192], 0x50331e)
  // The painted emblem rises in relief. Two fingers balance the die,
  // the remaining three curl around the haft of a small knife.
  const pewter = (x, y, z) => color(0x75645e).lerp(color(ivory), clamp((z - 0.17) * 4 - 0.29 * x))
  sweep(
    m,
    [
      [0.148, -0.224, 0.158, 0.083, 0.055],
      [0.105, -0.146, 0.223, 0.126, 0.07],
      [0.011, -0.037, 0.25, 0.178, 0.074],
      [-0.084, 0.108, 0.246, 0.171, 0.064],
      [-0.105, 0.184, 0.235, 0.117, 0.042],
      [-0.116, 0.201, 0.221, 0.031],
    ],
    pewter,
    18
  )
  for (const d of [-1, 1]) {
    const x = -0.187 + d * 0.045
    m.curl(
      [
        [x + 0.045, 0.126, 0.241],
        [x, 0.307, 0.242],
        [x - 0.062, 0.476, 0.213],
        [x - 0.113, 0.616, 0.178],
      ],
      [0.055, 0.046, 0.038, 0.029],
      pewter,
      15,
      9
    )
  }
  m.curl(
    [
      [0.099, -0.056, 0.266],
      [0.121, 0.128, 0.268],
      [0.057, 0.255, 0.237],
      [0.028, 0.321, 0.206],
    ],
    [0.065, 0.061, 0.044, 0.017],
    pewter,
    12,
    9
  )
  for (let i = 0; i < 3; i++) {
    const x = -0.168 + 0.024 * i,
      y = 0.132 - 0.087 * i
    m.curl(
      [
        [x, y, 0.247],
        [x - 0.096, y + 0.02, 0.298],
        [x - 0.132, y + 0.072, 0.333],
        [x - 0.066, y + 0.087, 0.353],
        [x + 0.016, y + 0.038, 0.338],
      ],
      [0.047, 0.052, 0.043, 0.038, 0.019],
      pewter,
      14,
      9
    )
  }
  const die = m.shapes.length
  m.ink(mergeVertices(new RoundedBoxGeometry(0.234, 0.234, 0.234, 2, 0.016)), ivory)
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) m.oval([0.063 * d, 0.062 * s, 0.118], [0.021, 0.021, 0.005], ink, [], 9)
    m.oval([0.118, 0.055 * d, 0.055 * d], [0.005, 0.021, 0.021], ink, [], 9)
    m.oval([0.056 * d, 0.118, 0.056 * d], [0.023, 0.005, 0.023], ink, [], 9)
  }
  m.oval([0, 0.118, 0], [0.021, 0.005, 0.021], ink, [], 9)
  placeParts(m, die, [-0.306, 0.741, 0.179], [0.38, -0.46, -0.13])
  const blade = m.shapes.length
  m.rod([0, 0.005, 0], [0, 0.483, -0.09], 0.014, 0.082, ivory, 5)
  m.rod([0, 0.48, -0.091], [0, 0.836, -0.175], 0.066, 0.072, 0x77513a, 8)
  for (const i of [0, 1, 2])
    m.oval([0, 0.535 + i * 0.119, -0.041 - i * 0.028], [0.018, 0.018, 0.014], cream, [], 9)
  m.ring([0, 0.829, -0.166], 0.077, 0.015, steel, [0, 0, 0], 14)
  placeParts(m, blade, [0.021, 0.012, 0.316], [0, 0, -0.74])
  return part(body, m, [1.487, 2.644, 2.163])
}

export function shield(w) {
  const m = new Model(w, 1483, 936, 'Мышь с синим щитом')
  mantle(m)
  for (const near of [false, true]) leg(m, near)
  arms(m)
  m.oval([1.753, 0.785, 1.608], [0.103, 0.146, 0.038], 0xe1bd73, [0, 0.11, -0.523])
  m.oval([1.762, 0.798, 1.631], [0.081, 0.116, 0.022], cream, [0, 0.11, -0.523])
  m.rod([1.704, 0.697, 1.624], [1.519, 0.431, 1.526], 0.018, 0.028, cream)
  const body = m.place(1, 0.11)
  const [head, eyes] = mouse(w, body)
  const disk = badge(w, body)
  const plume = new Model(w, 1483, 936, 'Горностаевый хвост')
  ermine(
    plume,
    [
      [0, 0, 0],
      [0.165, -0.171, 0.289],
      [0.266, -0.458, 0.581],
      [0.474, -0.756, 0.827],
      [0.818, -1.056, 1.053],
      [1.385, -1.286, 1.321],
      [1.857, -1.566, 1.624],
      [2.084, -1.805, 1.978],
      [2.113, -1.981, 2.168],
    ],
    [0.085, 0.223, 0.287, 0.257, 0.188, 0.115, 0.071, 0.056, 0.041, 0.027, 0.019, 0.011, 0.002],
    true
  )
  const tail = part(body, plume, [2.071, 1.694, 1.559])
  const move = (t) => {
    const u = t % 21,
      phase = (TAU * u) / 21
    const listen = pulse(u, 2.13, 2.566, 4.04, 5.275) + pulse(u, 13.79, 14.647, 16.215, 17.52)
    const sniff = pulse(u, 6.42, 7.311, 8.164, 8.92) + pulse(u, 18.061, 18.673, 19.06, 20.438)
    const flick = pulse(u, 2.04, 2.121, 3.291, 3.472) + pulse(u, 13.54, 13.705, 15.682, 15.829)
    const breath = Math.sin(phase * 6)
    head.rotation.set(
      0.027 * breath,
      0.257 + 0.258 * listen + 0.046 * Math.sin(phase * 4),
      0.151 * sniff - 0.091 * listen + 0.014 * Math.sin(phase * 13)
    )
    const close =
      pulse(u, 4.14, 4.21, 4.254, 4.438) +
      pulse(u, 11.655, 11.72, 11.779, 11.942) +
      pulse(u, 17.34, 17.418, 17.483, 17.637)
    eyes.scale.y = 1 - 0.96 * close
    eyes.position.x = -0.262 + 0.017 * flick
    eyes.position.y = 0.027 + 0.011 * flick - 0.015 * sniff
    disk.rotation.set(
      -0.222 + 0.034 * listen,
      -0.297 - 0.036 * sniff,
      0.047 * breath + 0.049 * listen,
      'YXZ'
    )
    disk.position.y = 2.644 + 0.022 * breath
    tail.rotation.y = 0.029 * Math.sin(phase * 3) + 0.038 * listen
    // Keep the hair-thin end brushing the triangulated ground as it sweeps.
    const yaw = 0.11 + tail.rotation.y
    const endX =
      X(1483) +
      2.071 * Math.cos(0.11) +
      1.559 * Math.sin(0.11) +
      2.113 * Math.cos(yaw) +
      2.168 * Math.sin(yaw)
    const endZ =
      Z(936) -
      2.071 * Math.sin(0.11) +
      1.559 * Math.cos(0.11) -
      2.113 * Math.sin(yaw) +
      2.168 * Math.cos(yaw)
    const floor = w.ground ? terrainY(w.ground, endX, endZ) : height(endX, endZ)
    tail.rotation.order = 'YXZ'
    tail.rotation.x = (body.position.y + tail.position.y - 1.981 - floor - 0.003) / 2.168
  }
  move(0)
  w.animate.push(move)
  return body
}
