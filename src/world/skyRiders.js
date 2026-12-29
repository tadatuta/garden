import * as T from 'three'
import { color, randomSeed } from '../paint.js'
import { Model, ivory, ink, teal, brown, cream, gold } from './art.js'
import { sweep } from './sculpt.js'
import { eye } from './fauna.js'
import { pulse } from './rig.js'

const ochre = 0xb6762e,
  dark = 0x252d2c
// Two small silhouettes from the top-left corner of the middle panel.
// All the measurements are local to the saddle on the moving mount.
function hinge(m, o, p) {
  const part = m.place()
  part.position.set(...p)
  part.geometry.translate(...part.position.clone().negate())
  o.add(part)
  return part
}

export function gryphon(m) {
  sweep(
    m,
    [
      [-1.23, -0.11, 0, 0.045],
      [-1.069, -0.092, 0, 0.238],
      [-0.814, -0.034, 0, 0.37, 0.281],
      [-0.521, -0.017, 0, 0.396, 0.324],
      [-0.192, 0.026, 0, 0.349, 0.297],
      [0.391, 0.024, 0, 0.442, 0.387],
      [0.649, 0.093, 0, 0.34],
      [0.641, 0.327, 0, 0.249],
      [0.571, 0.63, 0, 0.189],
      [0.648, 0.845, 0, 0.14],
      [0.759, 0.945, 0, 0.104],
    ],
    (x, y, z) =>
      color(y > 0.28 ? teal : ochre).lerp(
        color(cream),
        T.MathUtils.clamp(0.25 - 0.7 * y + 0.07 * Math.sin(53 * x + 38 * z), 0, 0.85)
      ),
    25
  )
  m.oval([0.763, 0.941, 0], [0.237, 0.185, 0.195], teal, [0, 0, -0.12], 20)
  sweep(
    m,
    [
      [0.829, 0.918, 0, 0.076],
      [0.997, 0.999, 0, 0.071],
      [1.133, 0.975, 0, 0.046],
      [1.277, 0.913, 0, 0.012],
    ],
    ink,
    12
  )
  m.curl(
    [
      [0.914, 0.937, 0],
      [1.12, 0.939, 0],
      [1.229, 0.831, 0],
    ],
    [0.044, 0.031, 0.009],
    dark,
    11,
    6
  )
  for (const side of [-1, 1]) {
    eye(m, 0.848, 1.013, side * 0.152, 0.043)
    m.curl(
      [
        [0.665, 1.025, side * 0.066],
        [0.636, 1.193, side * 0.091],
        [0.524, 1.314, side * 0.111],
      ],
      [0.081, 0.051, 0.005],
      dark,
      11,
      6
    )
    const offset = 0.076 * side
    sweep(
      m,
      [
        [-0.861, -0.018, 0.164 * side, 0.174],
        [-1.14, -0.248, 0.223 * side, 0.134],
        [-1.367, -0.546 + offset, 0.206 * side, 0.119],
        [-1.653, -0.721 + offset, 0.196 * side, 0.086],
        [-1.721, -0.945 + offset, 0.163 * side, 0.065],
        [-1.612, -0.999 + offset, 0.158 * side, 0.038],
      ],
      ochre,
      15
    )
    // Wrap the claws around the shoulder on each side of the quarry.
    m.curl(
      [
        [0.53, 0.132, 0.189 * side],
        [0.817, -0.258, 0.157 * side],
        [0.938, -0.409, 0.169 * side],
        [0.985, -0.504, 0.238 * side],
        [0.952, -0.592, 0.236 * side],
      ],
      [0.116, 0.092, 0.072, 0.047, 0.009],
      gold
    )
  }
  // A dark, four-footed quarry held in the foreclaws.
  m.oval([0.889, -0.618, 0], [0.674, 0.24, 0.26], dark, [0, 0, 0.041], 20)
  m.oval([1.483, -0.561, 0], [0.261, 0.208, 0.168], dark)
  for (const d of [-1, 1]) {
    m.rod([1.389, -0.471, 0.112 * d], [1.417, -0.19, 0.146 * d], 0.091, 0.006, dark)
    eye(m, 1.556, -0.538, 0.147 * d, 0.031)
    for (const end of [-1, 1]) {
      const x = 0.926 + end * 0.346
      m.curl(
        [
          [x, -0.544, 0.134 * d],
          [x + 0.249 * end, -0.82, 0.247 * d],
          [x + 0.316 * end, -0.79, 0.304 * d],
          [x + 0.416 * end, -0.704, 0.331 * d],
        ],
        [0.119, 0.081, 0.05, 0.014],
        dark,
        13,
        7
      )
    }
  }
  m.curl(
    [
      [0.326, -0.632, 0],
      [0.083, -0.667, 0.089],
      [-0.113, -0.546, 0.069],
      [-0.161, -0.304, 0.156],
    ],
    [0.072, 0.053, 0.034, 0.014],
    dark
  )
  const tail = new Model(m.world, m.u, m.v, 'Хвост химеры')
  tail.curl(
    [
      [-0.941, -0.093, 0],
      [-1.308, 0.062, 0],
      [-1.88, 0.22, 0],
      [-2.304, 0.172, 0],
      [-2.591, -0.109, 0],
      [-2.85, -0.329, 0],
      [-3.121, -0.304, 0],
      [-3.139, -0.014, 0],
      [-3.426, 0.124, 0],
      [-3.638, -0.143, 0],
    ],
    [0.136, 0.082, 0.059, 0.047, 0.039, 0.022, 0.006],
    ochre,
    49,
    9
  )
  // The staff passes through the rider's forward grip and splits overhead.
  const wood = 0x66482c
  m.curl(
    [
      [0.569, 0.389, -0.116],
      [0.359, 0.682, -0.084],
      [0.381, 1.212, -0.209],
      [0.169, 1.677, -0.036],
      [0.144, 1.938, -0.023],
      [0.038, 2.527, 0],
      [-0.32, 3.297, 0],
    ],
    [0.038, 0.047, 0.029, 0.024, 0.015, 0.005],
    wood
  )
  m.curl(
    [
      [-1.479, 1.29, 0],
      [-1.236, 1.398, 0],
      [-0.723, 1.477, 0],
      [0.179, 1.679, -0.036],
    ],
    [0.011, 0.033, 0.044, 0.022],
    wood
  )
  const rand = randomSeed(512)
  for (const [x, y, z] of [
    [-0.309, 3.267, 0],
    [0.28, 3.417, 0.136],
    [0.836, 3.076, 0.075],
    [1.191, 2.518, 0.058],
    [0.923, 1.832, 0.089],
  ]) {
    m.curl(
      [
        [0.163, 1.677, -0.036],
        [0.023 + x * 0.37, 1.207 + 0.465 * y, z / 3],
        [x, y, z],
      ],
      [0.026, 0.021, 0.012],
      wood,
      15,
      6
    )
    for (let i = 0; i < 23; i++) {
      const u = rand(-0.292, 0.292),
        v = rand(-0.037, 0.303),
        leaf = [x + u, y + v, z + rand(-0.211, 0.211)]
      m.rod([x, y, z], leaf, 0.012, 0.004, wood, 5)
      m.oval(leaf, [0.137, 0.114, 0.071], i % 3 ? 0x717135 : 0x98a24d, [0, u * 2, u * 4], 7)
    }
  }
  return tail
}

export function redPassenger(m, o, tail) {
  const follower = hinge(tail, o, [-0.941, -0.093, 0])
  const bird = new Model(m.world, m.u, m.v, 'Рыжая птица на ветке')
  const red = 0xa04b26
  bird.oval([-0.817, 1.812, 0], [0.144, 0.292, 0.153], red, [0, 0, -0.36], 18)
  bird.oval([-0.686, 2.066, 0], [0.147, 0.142, 0.123], red)
  bird.rod([-0.65, 2.066, 0], [-0.374, 2.044, 0], 0.046, 0.002, brown)
  const wings = []
  for (const d of [-1, 1]) {
    eye(bird, -0.633, 2.113, 0.096 * d, 0.022)
    bird.curl(
      [
        [-0.842, 1.663, 0.047 * d],
        [-0.855, 1.539, 0.039 * d],
        [-0.84, 1.492, 0.023 * d],
        [-0.814, 1.459, 0.032 * d],
      ],
      [0.019, 0.015, 0.013, 0.006],
      ink,
      6,
      5
    )
    const wing = new Model(m.world, m.u, m.v, 'Крыло рыжей птицы')
    for (let j = 0; j < 7; j++) {
      const start = -0.789 - 0.011 * j
      wing.curl(
        [
          [start, 1.946, 0.066 * d],
          [start - 0.074, 1.853 - j * 0.01, 0.122 * d],
          [start - 0.171, 1.59 - j * 0.017, 0.065 * d],
        ],
        [0.019, 0.047, 0.002],
        j % 2 ? red : 0x854224,
        8,
        6
      )
    }
    wings.push(hinge(wing, o, [-0.796, 1.923, 0.091 * d]))
  }
  // Pivot through the toes so the grip holds as the bird leans into a beat.
  const perch = hinge(bird, o, [-0.84, 1.492, 0])
  for (const wing of wings) {
    wing.position.sub(perch.position)
    perch.add(wing)
  }
  m.world.animate.push((t) => {
    follower.rotation.y = 0.271 * Math.sin(t * 1.898)
    follower.rotation.z = 0.104 * Math.sin(t * 1.039)
    const flutter = pulse(t % 5.1, 1.62, 1.81, 2.402, 2.816)
    perch.rotation.z = 0.037 * Math.sin(t * 2.6) - 0.171 * flutter
    for (const wing of wings)
      wing.rotation.x =
        -Math.sign(wing.position.z) *
        (0.05 + 0.039 * Math.sin(t * 2.5) + flutter * (0.5 + 0.361 * Math.sin(14.45 * t)))
  })
}

export function angler(m) {
  const steel = 0x475a59
  const crescent = new T.CatmullRomCurve3(
    [
      [-0.12, 0.301, 0],
      [-0.572, 0.443, 0],
      [-0.968, 0.812, 0],
      [-1.023, 1.362, 0],
      [-0.721, 1.866, 0],
      [-0.219, 2.103, 0],
      [0.216, 2.209, 0],
      [0.425, 2.397, 0],
      [0.461, 2.56, 0],
    ].map((q) => new T.Vector3(...q))
  )
  const points = crescent.getSpacedPoints(27)
  m.curl(
    points.map((q) => q.toArray()),
    [0.339, 0.227, 0.13, 0.096, 0.066, 0.052, 0.005],
    steel,
    47,
    15
  )
  for (let j = 2; j < 24; j++) {
    const t = j / 27,
      r = 0.241 * (1 - t) ** 2 + 0.048
    const ring = m.ring(points[j].toArray(), r, 0.022, 0x92a492, [0, 0, 0], 17)
    const axis = crescent.getTangentAt(t)
    ring
      .translate(...points[j].clone().negate())
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), axis))
      .translate(...points[j])
  }
  m.curl(
    [
      [0.211, 0.271, -0.099],
      [0.381, 0.667, -0.077],
      [0.771, 1.437, -0.027],
      [1.437, 2.894, 0],
    ],
    [0.026, 0.023, 0.021, 0.008],
    ink,
    25,
    7
  )
  const line = new Model(m.world, m.u, m.v, 'Вишня на удочке')
  line.rod([1.437, 2.894, 0], [1.439, 1.477, 0], 0.021, 0.019, brown, 7)
  line.oval([1.439, 1.334, 0], [0.19, 0.196, 0.19], 0xb4351c)
  line.oval([1.496, 1.432, 0.154], [0.039, 0.032, 0.018], ivory)
  return line
}

export function swingLine(m, o, line) {
  const bait = hinge(line, o, [1.437, 2.894, 0])
  m.world.animate.push((t) => {
    bait.rotation.z = 0.116 * Math.sin(2.36 * t - 0.81) + 0.094 * Math.sin(t * 0.61)
    bait.rotation.x = 0.119 * Math.sin(1.21 * t)
  })
}
