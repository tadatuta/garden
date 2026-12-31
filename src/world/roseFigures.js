import { modelJoint } from './figurePlanes.js'
import { miniatureTorso, miniatureSkull } from './miniatures.js'
import { Vector3 } from 'three'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'
import { Model } from './art.js'
import { sweep, blend, join } from './sculpt.js'
import { color, clamp } from '../paint.js'

const pale = 0xf1d5b4,
  ochre = 0xdcb48a,
  shade = 0xb48059
const vec = (p) => new Vector3(...p)
const shift = (p, d, length) => vec(p).addScaledVector(d, length).toArray()

// Local points are measured from the palace. Each limb records the bend,
// wrist/ankle and fingertips/toes, with the latter two fixed to the support.
function sitter(w, name, tint, hips, shoulders, across, face, arms, legs) {
  const m = new Model(w, 610, 322, name)
  const base = color(tint),
    paint = color(tint)
  const skin = (x, y, z) =>
    paint
      .copy(base)
      .multiplyScalar(
        clamp(0.92 + 0.064 * Math.sin(17 * y + 3 * x) - 0.04 * Math.sin(12 * z - x), 0.75, 1.07)
      )
  const up = vec(shoulders).sub(vec(hips)).normalize()
  const forward = vec(across).cross(up).normalize()
  const lateral = up.clone().cross(forward)
  const sides = w.cpu ? 7 : 12
  const section = (f, width, depth, offset) => [
    ...shift(blend(hips, shoulders, f), forward, offset),
    width,
    depth,
  ]
  miniatureTorso(
    m,
    [
      section(-0.22, 0.03, 0.02, -0.02),
      section(-0.14, 0.121, 0.082, -0.02),
      section(0.01, 0.152, 0.111, -0.019),
      section(0.14, 0.145, 0.104, -0.01),
      section(0.35, 0.116, 0.088, 0.01),
      section(0.57, 0.133, 0.103, 0),
      section(0.78, 0.153, 0.121, 0),
      section(0.93, 0.172, 0.105, 0),
      section(1, 0.162, 0.081, 0),
      section(1.08, 0.082, 0.059, 0),
      section(1.12, 0.033, 0.029, 0),
    ],
    skin,
    sides * 2,
    forward.toArray(),
    [-0.22, -0.14, 0.01, 0.14, 0.35, 0.57, 0.78, 0.93, 1, 1.08, 1.12]
  )
  for (const sign of [-1, 1]) {
    const haunch = shift(hips, lateral, sign * 0.072)
    m.oval(shift(haunch, forward, -0.049), [0.083, 0.098, 0.084], skin, [], 11)
    for (const isArm of [true, false]) {
      const start = isArm ? shift(shoulders, lateral, sign * 0.155) : haunch
      const [bend, end, tip] = (isArm ? arms : legs)[sign < 0 ? 0 : 1]
      const r = isArm
        ? [0.064, 0.056, 0.043, 0.048, 0.032, 0.026]
        : [0.092, 0.084, 0.057, 0.068, 0.041, 0.035]
      const axis = vec(bend)
        .sub(vec(start))
        .cross(vec(end).sub(vec(bend)))
        .normalize()
      const limb = sweep(
        m,
        [
          [...blend(start, bend, -0.14), 0.001],
          [...blend(start, bend, -0.095), r[0] * 0.71],
          [...start, r[0]],
          [...blend(start, bend, 0.25), r[0]],
          [...blend(start, bend, 0.59), r[1]],
          [...blend(start, bend, 0.89), r[2]],
          [...bend, r[2]],
          [...blend(bend, end, 0.15), r[2]],
          [...blend(bend, end, 0.38), r[3]],
          [...blend(bend, end, 0.75), r[4]],
          [...end, r[5]],
          [...blend(bend, end, 1.04), r[5] * 0.88],
          [...blend(bend, end, 1.07), 0.001],
        ],
        skin,
        sides,
        axis.lengthSq() ? axis.toArray() : forward.toArray()
      )
      modelJoint(limb, sides, 6, !isArm)
      // Use the cap's normal field on both sides of the elbow or knee.
      // The outer bend stays rounded even in the deepest squat.
      join(limb, bend, Array(3).fill(r[2] * 1.68))
      m.oval(bend, [r[2], r[2], r[2]], skin, [], 9)
      const width = isArm ? 0.039 : 0.049,
        depth = isArm ? 0.022 : 0.039
      sweep(
        m,
        [
          [...blend(end, tip, -0.19), 0.005],
          [...end, r[5]],
          [...blend(end, tip, 0.38), width, depth],
          [...blend(end, tip, 0.77), width, depth * 0.83],
          [...tip, 0.006],
        ],
        skin,
        sides,
        isArm ? forward.toArray() : up.toArray()
      )
      if (isArm) {
        const thumb = shift(blend(end, tip, 0.46), lateral, -sign * 0.038)
        m.curl(
          [end, thumb, shift(thumb, vec(tip).sub(vec(end)), 0.21)],
          [0.016, 0.013, 0.004],
          skin,
          7,
          6
        )
      }
    }
  }
  const [centre, pitch, yaw, roll = 0] = face
  m.curl([shoulders, blend(shoulders, centre, 0.5), centre], [0.078, 0.056, 0.062], skin, 8, 12)
  const body = m.place(1, 0, 0, 0)
  const h = new Model(w, 610, 322, name + ' · взгляд')
  const hair = tint === pale ? 0x816043 : tint === ochre ? 0x533b2d : 0x3e2e22
  miniatureSkull(h, tint, hips[0] + hips[1])
  h.oval([0, 0.036, -0.024], [0.097, 0.093, 0.104], hair, [], 16)
  for (const d of [-1, 1]) {
    h.oval([0.081 * d, -0.015, -0.002], [0.014, 0.024, 0.018], skin, [], 9)
    h.oval([0.034 * d, 0.013, 0.091], [0.02, 0.004, 0.005], hair, [0, 0, -d * 0.09], 8)
    h.oval([0.062 * d, 0.033, -0.048], [0.037, 0.068, 0.071], hair, [0.37, 0, 0], 10)
  }
  const head = h.place(1, 0, 0, 0)
  body.add(head)
  head.position.fromArray(centre)
  const beat = 1.01 + 0.22 * Math.sin(hips[0] * 5.2 + hips[1])
  w.animate.push((t) => {
    const glance = Math.sin(t * beat * 0.53) ** 5
    head.rotation.set(pitch + 0.039 * Math.sin(t * beat), yaw + 0.115 * glance, roll, 'YXZ')
  })
  return body
}

function acrobats(w) {
  // A squatting back on the little bell. The inverted partner bears on
  // both shoulders, leaving room between the two faces in depth.
  const x = -2.21
  const pair = (f) => [1, -1].map((d) => f((a, y, z) => [x + a * d, y, z]))
  sitter(
    w,
    'На колпачке',
    shade,
    [x, 16.758, 0.47],
    [x, 17.25, 0.42],
    [-1, 0, 0],
    [[x, 17.412, 0.365], -0.17, 3.05],
    pair((p) => [p(0.335, 17.04, 0.355), p(0.401, 16.64, 0.52), p(0.453, 16.45, 0.55)]),
    pair((p) => [p(0.255, 16.945, 0.19), p(0.319, 16.58, 0.38), p(0.391, 16.5, 0.246)])
  )
  sitter(
    w,
    'Стойка на плечах',
    ochre,
    [x, 18.304, 0.43],
    [x, 17.802, 0.45],
    [-1, 0, 0],
    [[x, 17.64, 0.53], 0, 0, Math.PI],
    pair((p) => [p(0.285, 17.592, 0.466), p(0.153, 17.302, 0.413), p(0.15, 17.24, 0.525)]),
    pair((p) => [p(0.085, 18.696, 0.428), p(0.091, 19.091, 0.442), p(0.224, 19.143, 0.531)])
  )

  sitter(
    w,
    'На стебле над чашей',
    pale,
    [0.152, 19.074, 0.338],
    [0.012, 19.527, 0.264],
    [0, 0, 1],
    [[-0.082, 19.695, 0.243], -0.66, -1.43],
    [
      [
        [-0.22, 19.585, 0.127],
        [-0.106, 19.844, 0.091],
        [-0.104, 19.872, -0.036],
      ],
      [
        [-0.262, 19.483, 0.391],
        [-0.172, 19.753, 0.218],
        [-0.095, 19.807, 0.117],
      ],
    ],
    [
      [
        [-0.141, 18.84, 0.159],
        [0.068, 18.59, 0.207],
        [0.021, 18.503, 0.164],
      ],
      [
        [-0.125, 18.865, 0.379],
        [0.137, 18.627, 0.378],
        [0.069, 18.49, 0.264],
      ],
    ]
  )
  // Only a raised arm is clear beyond the left petal. Its owner is
  // reconstructed in the hollow at the back, turned towards the berry.
  sitter(
    w,
    'За левой створкой',
    shade,
    [-0.584, 16.699, -0.069],
    [-0.877, 17.16, -0.076],
    [0.84, 0, 0.54],
    [[-0.897, 17.318, -0.047], -0.418, -0.677],
    [
      [
        [-1.225, 17.36, -0.114],
        [-1.39, 17.628, -0.071],
        [-1.454, 17.771, -0.027],
      ],
      [
        [-0.528, 16.992, 0.208],
        [-0.625, 16.792, 0.372],
        [-0.695, 16.741, 0.412],
      ],
    ],
    [
      [
        [-0.817, 16.389, -0.123],
        [-0.587, 16.057, -0.096],
        [-0.666, 16.006, -0.002],
      ],
      [
        [-0.647, 16.381, 0.206],
        [-0.442, 16.092, 0.105],
        [-0.493, 16.013, 0.192],
      ],
    ]
  )
  sitter(
    w,
    'Между створками бутона',
    ochre,
    [0.141, 16.606, 0.531],
    [0.095, 17.119, 0.607],
    [1, 0, 0],
    [[0.104, 17.278, 0.66], 0.34, -0.49],
    [
      [
        [-0.259, 17.001, 0.54],
        [-0.236, 17.278, 0.543],
        [-0.254, 17.397, 0.486],
      ],
      [
        [0.4, 16.935, 0.476],
        [0.49, 17.195, 0.536],
        [0.556, 17.266, 0.587],
      ],
    ],
    [
      [
        [-0.155, 16.326, 0.453],
        [-0.027, 15.99, 0.379],
        [-0.079, 15.945, 0.445],
      ],
      [
        [0.339, 16.249, 0.383],
        [0.179, 15.943, 0.328],
        [0.133, 15.921, 0.429],
      ],
    ]
  )
}

// Crawling up the rose horn. Axes follow its changing inclination and
// depth. The feet straddle the ridge, and alternating hands clasp its sides.
function climbers(w) {
  for (const [i, x, y, z, slope] of [
    [0, 2.539, 15.628, 0.462, 0.71],
    [1, 3.872, 16.743, 0.72, 0.638],
    [2, 5.357, 17.707, 0.631, 0.465],
  ]) {
    const p = (a, h, b = 0) => [
      x + a * Math.cos(slope) - h * Math.sin(slope),
      y + a * Math.sin(slope) + h * Math.cos(slope),
      z + b,
    ]
    const pair = (f) => [1, -1].map((d) => f(d, d === (i === 1 ? -1 : 1)))
    const rise = [0.233, 0.18, 0.071][i]
    const spread = [0.212, 0.175, 0.146][i]
    sitter(
      w,
      ['У основания рога', 'На склоне рога', 'У кончика рога'][i],
      [ochre, shade, pale][i],
      p(0, 0.146),
      p(0.471, rise),
      [0, 0, -1],
      [p(0.647, rise + 0.048), -0.45 - slope * 0.52, 1.3],
      pair((d, near) => [
        p(near ? 0.65 : 0.392, rise - 0.133, d * (spread + 0.035)),
        p(near ? 0.826 : 0.662, 0.023, d * spread * 0.65),
        p(near ? 0.947 : 0.797, -0.012, d * spread * 0.85),
      ]),
      pair((d, near) => [
        p(near ? -0.328 : -0.341, near ? -0.091 : 0.052, d * spread),
        p(near ? -0.703 : -0.736, 0.066, d * 0.102),
        p(near ? -0.78 : -0.829, 0.009, d * 0.14),
      ])
    )
  }
}

function sleeve(w) {
  // Legs spill over the lip of the tilted sleeve onto the round sill.
  sitter(
    w,
    'В розовом раструбе',
    pale,
    [0.372, 12.121, 1.581],
    [0.39, 12.314, 1.132],
    [-1, 0, 0],
    [[0.385, 12.405, 0.969], 1.13, 3.09],
    [
      [
        [0.119, 12.078, 1.242],
        [0.136, 11.916, 1.004],
        [0.171, 11.919, 0.883],
      ],
      [
        [0.643, 12.098, 1.212],
        [0.696, 11.921, 0.973],
        [0.734, 11.916, 0.863],
      ],
    ].reverse(),
    [
      [
        [0.179, 11.786, 1.849],
        [0.017, 11.505, 2.045],
        [-0.119, 11.468, 2.108],
      ],
      [
        [0.555, 11.786, 1.87],
        [0.607, 11.465, 2.037],
        [0.627, 11.425, 2.201],
      ],
    ].reverse()
  )
  sitter(
    w,
    'Над раструбом',
    ochre,
    [0.093, 12.575, 0.59],
    [0.089, 12.884, 1.025],
    [1, 0, 0],
    [[0.032, 12.912, 1.196], 0.635, -0.32],
    [
      [
        [-0.255, 12.65, 1.161],
        [-0.233, 12.376, 1.221],
        [-0.197, 12.272, 1.25],
      ],
      [
        [0.398, 12.824, 0.845],
        [0.64, 12.788, 0.969],
        [0.725, 12.719, 1.043],
      ],
    ],
    [
      [
        [-0.128, 12.26, 0.629],
        [-0.213, 11.926, 0.46],
        [-0.225, 11.899, 0.614],
      ],
      [
        [0.335, 12.267, 0.549],
        [0.415, 11.926, 0.371],
        [0.455, 11.899, 0.54],
      ],
    ]
  )
}

function balcony(w) {
  // Paired sitters look left, shoulder to shoulder. One reaches back to
  // the glazed post. The other two are lower down, behind the parapet.
  for (const i of [0, 1]) {
    const x = 1.157 + 0.468 * i,
      y = 9.661 - 0.07 * i,
      z = 1.956 - 0.034 * i
    const p = (a, b, c) => [x + a, y + b, z + c]
    sitter(
      w,
      i ? 'Дальняя на скамье' : 'У стеклянной стойки',
      i ? ochre : pale,
      p(0, 0, 0),
      p(-0.104, 0.491, -0.077),
      [-0.76, 0, 0.65],
      [p(-0.195, 0.641, -0.095), 0.052, i ? -2.35 : -1.65],
      [
        i
          ? [p(-0.178, 0.246, 0.148), p(-0.257, 0.113, -0.054), p(-0.245, 0.082, -0.146)]
          : [p(-0.441, 0.27, 0.011), p(-0.662, 0.469, -0.087), p(-0.793, 0.475, -0.11)],
        [p(0.012, 0.224, -0.329), p(-0.168, 0.101, -0.52), p(-0.302, 0.099, -0.548)],
      ].reverse(),
      [
        [p(-0.28, 0.042, -0.314), p(-0.347, -0.239, -0.571), p(-0.47, -0.279, -0.672)],
        [p(-0.098, -0.019, -0.411), p(-0.034, -0.385, -0.521), p(-0.154, -0.439, -0.613)],
      ].reverse()
    )
  }
  sitter(
    w,
    'За краем галереи',
    ochre,
    [-0.55, 9.367, 1.22],
    [-0.414, 9.847, 1.423],
    [1, 0, 0],
    [[-0.385, 10.005, 1.542], 0.314, 0.19],
    [
      [
        [-0.78, 9.687, 1.584],
        [-0.735, 9.864, 1.823],
        [-0.718, 9.884, 1.96],
      ],
      [
        [0.021, 9.712, 1.538],
        [0.084, 9.752, 1.819],
        [0.114, 9.768, 1.947],
      ],
    ],
    [
      [
        [-0.747, 9.16, 1.507],
        [-0.792, 9.143, 1.117],
        [-0.85, 9.14, 0.964],
      ],
      [
        [-0.246, 9.16, 1.487],
        [-0.259, 9.143, 1.102],
        [-0.201, 9.14, 0.958],
      ],
    ]
  )
  sitter(
    w,
    'Голова у края галереи',
    pale,
    [3.036, 9.199, 1.289],
    [3.047, 9.592, 1.58],
    [1, 0, 0],
    [[3.044, 9.602, 1.749], 0.708, 0.087],
    [
      [
        [2.807, 9.367, 1.736],
        [2.976, 9.494, 1.843],
        [3.001, 9.539, 1.805],
      ],
      [
        [3.29, 9.367, 1.736],
        [3.135, 9.492, 1.843],
        [3.114, 9.539, 1.795],
      ],
    ],
    [
      [
        [3.042, 9.219, 0.891],
        [3.05, 9.139, 0.531],
        [3.036, 9.124, 0.38],
      ],
      [
        [3.196, 9.252, 0.909],
        [3.231, 9.138, 0.544],
        [3.245, 9.124, 0.405],
      ],
    ]
  )
}

function atGate(w) {
  sitter(
    w,
    'Под плитой на стекле',
    ochre,
    [-0.472, 5.563, 1.939],
    [-0.092, 5.895, 1.937],
    [0, 0, -1],
    [[0.038, 6.018, 1.939], -0.26, 1.627],
    [
      [
        [0.17, 5.789, 2.149],
        [0.245, 6.077, 2.146],
        [0.307, 6.126, 2.014],
      ],
      [
        [-0.285, 6.108, 1.805],
        [-0.566, 6.263, 1.866],
        [-0.677, 6.326, 1.926],
      ],
    ],
    [
      [
        [-0.121, 5.432, 2.103],
        [-0.326, 5.053, 1.973],
        [-0.17, 5.04, 1.957],
      ],
      [
        [-0.671, 5.246, 1.81],
        [-0.994, 5.041, 1.933],
        [-0.829, 5.033, 1.937],
      ],
    ]
  )
  const sole = (x, z) => [x, terrainY(w.ground, X(610) + x, Z(322) + z) + 0.034, z]
  sitter(
    w,
    'За правой опорой',
    ochre,
    [1.792, 0.751, 1.981],
    [1.803, 1.25, 2.065],
    [0.435, 0, -0.901],
    [[1.753, 1.421, 2.102], 0.14, -0.31],
    [
      [
        [1.763, 0.981, 2.334],
        [2.006, 1.092, 2.371],
        [2.233, 1.154, 2.342],
      ],
      [
        [1.894, 1.015, 1.762],
        [2.002, 1.211, 1.578],
        [2.114, 1.303, 1.597],
      ],
    ],
    [
      [[1.839, 0.366, 2.143], sole(1.68, 2.062), sole(1.839, 2.092)],
      [[1.742, 0.342, 1.798], sole(1.661, 1.847), sole(1.831, 1.84)],
    ]
  )
  w.block(X(610) + 1.805, Z(322) + 2.01, 0.213)
  sitter(
    w,
    'Подплывающий под арку',
    pale,
    [0.545, -0.113, 1.514],
    [1.046, 0.014, 1.511],
    [0, 0, 1],
    [[1.223, 0.127, 1.496], -1.25, -1.34],
    [
      [
        [0.849, 0.191, 1.216],
        [0.686, 0.381, 1.319],
        [0.544, 0.466, 1.331],
      ],
      [
        [1.031, -0.08, 1.951],
        [0.776, -0.069, 2.005],
        [0.657, -0.061, 1.981],
      ],
    ],
    [
      [
        [0.156, -0.116, 1.369],
        [-0.237, -0.135, 1.395],
        [-0.408, -0.122, 1.39],
      ],
      [
        [0.165, -0.085, 1.685],
        [-0.22, -0.161, 1.714],
        [-0.392, -0.149, 1.709],
      ],
    ]
  )
}

export function roseFigures(w) {
  acrobats(w)
  climbers(w)
  sleeve(w)
  balcony(w)
  atGate(w)
}
