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
  const enamel = (x, y, z) => {
    const stroke = Math.sin(46 * x + 8 * y) * Math.sin(41 * y - 13 * x)
    const grain = 0.96 + 0.11 * stroke + 0.035 * Math.sin(123 * x - 55 * y)
    if (z < -0.008) return color(0x283a3e).multiplyScalar(grain)
    const shade = Math.exp(-((x + 0.52 - 0.21 * y) ** 2) / 0.062)
    const light = clamp(0.26 + 1.04 * x - 0.23 * y) * clamp(0.98 + 0.25 * y)
    const stainX = x - (0.19 - 0.16 * y + 0.014 * Math.sin(22 * y))
    const stain = Math.exp(-(stainX ** 2) / 0.0018) * pulse(y, -0.83, -0.38, -0.17, 0.02)
    return color(0x11517d)
      .lerp(color(0x071727), 0.91 * shade)
      .lerp(color(0xb1c7c8), light * 0.89)
      .lerp(color(0x65433c), stain * (0.43 + 0.16 * stroke))
      .multiplyScalar(grain)
  }
  const profile = [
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
  ]
  const plate = m.lathe(
    [0, 0, 0],
    profile.flatMap(([r, z], i) => {
      const next = profile[i + 1]
      if (!next) return [[r, z]]
      const steps = Math.max(1, Math.ceil(Math.abs(next[0] - r) * (w.cpu ? 11 : 22)))
      return Array.from({ length: steps }, (_, j) => [
        r + ((next[0] - r) * j) / steps,
        z + ((next[1] - z) * j) / steps,
      ])
    }),
    0x123652,
    w.cpu ? 56 : 100
  )
  plate.rotateX(Math.PI / 2)
  const p = plate.attributes.position
  const pigment = plate.attributes.color.array
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    enamel(x, y, z).toArray(pigment, i * 3)
    p.setZ(
      i,
      z + 0.003 * Math.sin(28 * x + 16 * y) * Math.cos(23 * y) * clamp((1.055 - Math.hypot(x, y)) * 8)
    )
  }
  // Keep the lathe's shared normals at the radial seam.
  const rim = (x, y) =>
    color(0x3a5a6b)
      .lerp(color(0x94afb3), clamp(0.52 + 0.48 * x - 0.26 * y))
      .multiplyScalar(0.96 + 0.1 * Math.sin(61 * x + 16 * y))
  m.ring([0, 0, 0.006], 1.068, 0.032, rim, [0, 0, 0], 64)
  m.ring([0, 0, 0.045], 1.021, 0.009, 0x193956, [0, 0, 0], 64)
  m.oval([0, 0, -0.178], [0.327, 0.35, 0.192], 0x50331e)
  const disk = part(body, m, [1.487, 2.644, 2.163])

  const relief = new Model(w, 1483, 936, 'Рука и игральная кость на щите')
  const pewter = (x, y, z) => {
    const ridge = clamp(0.49 - 1.8 * x + 1.45 * (z - 0.2) + 0.12 * Math.sin(17 * y + 11 * x))
    return color(0x504343)
      .lerp(color(0xcfc7b4), ridge)
      .multiplyScalar(0.98 + 0.085 * Math.sin(69 * x + 27 * y) * Math.sin(47 * y - 12 * z))
  }
  sweep(
    relief,
    [
      [0.2, -0.285, 0.158, 0.012],
      [0.177, -0.244, 0.196, 0.084, 0.055],
      [0.119, -0.175, 0.231, 0.119, 0.064],
      [0.035, -0.105, 0.255, 0.144, 0.074],
      [-0.042, -0.019, 0.263, 0.164, 0.076],
      [-0.099, 0.077, 0.25, 0.161, 0.061],
      [-0.145, 0.157, 0.23, 0.113, 0.049],
      [-0.166, 0.204, 0.219, 0.039, 0.03],
    ],
    pewter,
    22
  )
  // The two long fingers share the underside of the die.
  for (const d of [-1, 1]) {
    const x = -0.19 + d * 0.045
    sweep(
      relief,
      [
        [x + 0.067, 0.106, 0.247, 0.058, 0.052],
        [x + 0.031, 0.24, 0.247, 0.054, 0.048],
        [x - 0.025, 0.325, 0.231, 0.044, 0.037],
        [x - 0.045, 0.391, 0.218, 0.042, 0.036],
        [x - 0.062, 0.48, 0.205, 0.039, 0.032],
        [x - 0.081, 0.544 + 0.016 * d, 0.202, 0.032, 0.028],
        [x - 0.102, 0.601 + 0.009 * d, 0.204, 0.025, 0.025],
        [x - 0.109, 0.618 + 0.009 * d, 0.204, 0.009, 0.012],
      ],
      pewter,
      14
    )
  }
  sweep(
    relief,
    [
      [0.074, -0.113, 0.248, 0.058, 0.06],
      [0.132, 0.017, 0.258, 0.077, 0.061],
      [0.128, 0.153, 0.259, 0.057, 0.049],
      [0.079, 0.251, 0.236, 0.047, 0.039],
      [0.061, 0.319, 0.214, 0.035, 0.028],
      [0.064, 0.37, 0.202, 0.014, 0.016],
    ],
    pewter,
    16
  )
  for (let i = 0; i < 2; i++) {
    const x = -0.177 + 0.016 * i,
      y = 0.133 - 0.117 * i
    sweep(
      relief,
      [
        [x + 0.02, y - 0.065, 0.253, 0.054, 0.045],
        [x - 0.074, y - 0.022, 0.27, 0.058, 0.049],
        [x - 0.116, y + 0.036, 0.311, 0.053, 0.043],
        [x - 0.099, y + 0.078, 0.33, 0.046, 0.04],
        [x - 0.036, y + 0.07, 0.345, 0.039, 0.032],
        [x + 0.029, y + 0.032, 0.348, 0.025, 0.026],
        [x + 0.049, y + 0.011, 0.339, 0.011, 0.014],
      ],
      pewter,
      14
    )
    relief.oval([x + 0.02, y + 0.033, 0.369], [0.027, 0.015, 0.007], 0xa4998b, [0, 0, -0.46], 10)
  }
  relief.oval([0.172, -0.248, 0.222], [0.072, 0.025, 0.041], 0x765d52, [0, 0, 0.76], 16)
  relief.curl(
    [
      [-0.157, 0.135, 0.306],
      [-0.079, 0.058, 0.32],
      [-0.042, -0.025, 0.338],
      [-0.051, -0.071, 0.326],
    ],
    [0.003, 0.007, 0.006, 0.001],
    0x675953,
    12,
    6
  )
  const die = relief.shapes.length
  const bone = (x, y, z) =>
    color(0xc2b79d)
      .lerp(color(0xe6dcc4), clamp(0.44 + 3 * y - 1.4 * x))
      .multiplyScalar(0.97 + 0.044 * Math.sin(84 * x + 43 * y - 62 * z))
  relief.ink(mergeVertices(new RoundedBoxGeometry(0.234, 0.234, 0.234, 2, 0.016)), bone)
  const pair = [
      [-1, -1],
      [1, 1],
    ],
    cross = [...pair, [-1, 1], [1, -1]],
    centre = [[0, 0]]
  for (const [axis, side, marks] of [
    [2, 1, centre],
    [2, -1, [...cross, [-1, 0], [1, 0]]],
    [1, 1, [...pair, ...centre]],
    [1, -1, cross],
    [0, 1, pair],
    [0, -1, [...cross, ...centre]],
  ]) {
    for (const mark of marks) {
      const point = mark.map((a) => 0.06 * a)
      point.splice(axis, 0, 0.1171 * side)
      const radii = [0.02, 0.02, 0.02]
      radii[axis] = 0.0015
      relief.oval(point, radii, 0x857764, [], 10)
      point[axis] += 0.0011 * side
      radii[axis] = 0.0013
      for (let i = 0; i < 3; i++) if (i !== axis) radii[i] = 0.015
      relief.oval(point, radii, ink, [], 10)
    }
  }
  placeParts(relief, die, [-0.306, 0.741, 0.179], [0.38, -0.46, -0.13])
  const wrist = [0.177, -0.244, 0.196]
  placeParts(
    relief,
    0,
    wrist.map((a) => -a),
    [0, 0, 0]
  )
  const hand = part(disk, relief, wrist)

  const knife = new Model(w, 1483, 936, 'Нож на щите')
  const section = [
    [0.039, 0.006, 0, 0.004, 0.003],
    [0.008, 0.022, -0.003, 0.052, 0.009],
    [-0.006, 0.103, -0.021, 0.074, 0.013],
    [-0.007, 0.388, -0.073, 0.084, 0.015],
    [-0.006, 0.472, -0.089, 0.079, 0.018],
    [-0.006, 0.487, -0.091, 0.063, 0.017],
  ]
  const edges = [
    [0, 1],
    [0.71, 0.69],
    [1, 0],
    [0.71, -0.69],
    [0, -1],
    [-0.85, -0.72],
    [-1, 0],
    [-0.85, 0.72],
  ]
  rings(
    knife,
    section.length,
    edges.length,
    (j, a) => {
      const [x, y, z, wide, deep] = section[j]
      const [u, v] = edges[Math.round((a / TAU) * edges.length)]
      return [x + wide * u, y, z + deep * v]
    },
    (x, y, z) => color(0x98a3a1).lerp(color(0xf1e8d2), clamp(0.54 - 4 * x + 12 * (z + 0.18 * y)))
  )
  const haft = (x, y, z) =>
    color(0x554c46)
      .lerp(color(0x9a8a70), clamp(0.51 - 4 * x + 6 * (z + 0.2 * y)))
      .multiplyScalar(0.97 + 0.075 * Math.sin(154 * x + 37 * y + 41 * z))
  sweep(
    knife,
    [
      [0, 0.48, -0.091, 0.06, 0.029],
      [0, 0.503, -0.097, 0.063, 0.034],
      [0, 0.563, -0.112, 0.062, 0.036],
      [0, 0.744, -0.151, 0.068, 0.037],
      [0, 0.807, -0.166, 0.07, 0.036],
      [0, 0.845, -0.176, 0.048, 0.023],
      [0, 0.856, -0.179, 0.017, 0.01],
    ],
    haft,
    16
  )
  for (const y of [0.544, 0.668, 0.793])
    knife.oval([0, y, 0.053 - 0.22 * y], [0.016, 0.016, 0.008], cream, [-0.22, 0, 0], 10)
  knife.curl(
    [
      [-0.065, 0.794, -0.15],
      [-0.058, 0.831, -0.15],
      [0, 0.852, -0.15],
      [0.058, 0.831, -0.15],
      [0.065, 0.794, -0.15],
    ],
    [0.005, 0.009, 0.011, 0.009, 0.005],
    steel,
    14,
    6
  )
  const edge = part(disk, knife, [0.021, 0.012, 0.316])
  edge.rotation.z = -0.74
  disk.userData.knife = edge
  w.animate.push((t) => {
    const u = t % 21
    const catchDie = pulse(u, 2.27, 2.43, 2.5, 2.94)
    const answer = pulse(u, 13.97, 14.12, 14.21, 14.74)
    hand.rotation.set(0.011 * catchDie - 0.017 * answer, 0, -0.022 * catchDie + 0.016 * answer)
    edge.rotation.set(-0.012 * catchDie + 0.023 * answer, 0, -0.74 + 0.013 * answer)
  })
  return disk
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
