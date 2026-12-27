import { accents } from '../chorus.js'
import { TAU, clamp, color, fb } from '../../paint.js'
import { Model, ivory, gold, ink } from '../art.js'
import { terrainY } from '../grove.js'
import { X, Z, base, height } from '../map.js'
import { pulse } from '../rig.js'
import { rings, sweep, placeParts } from '../sculpt.js'

const iron = 0x494c50,
  edge = 0xbab8a6,
  black = 0x16131a,
  hide = 0x514238
const sides = [-1, 1]

// Cool reflections lie across the plate. The finer strokes follow its drawn surface.
function polish(x, y, z) {
  const band = x + 0.35 * y + 0.08 * Math.cos(5 * z)
  const glint = Math.exp(-104 * (band - 0.26) ** 2 - 5 * (y - 0.05) ** 2)
  const light = Math.exp(-19 * (band - 0.06) ** 2) + 0.46 * Math.exp(-77 * (band + 0.49) ** 2)
  const grain = 0.051 * fb(x * 29 + y * 22, z * 11 - 5 * y) + 0.024 * Math.sin(94 * band + 9 * z)
  return color(0x282a30)
    .lerp(color(0x959c9c), clamp(0.71 * light + 0.19 * y + grain))
    .lerp(color(0xf5e9cf), 0.67 * glint)
}

function helm(m) {
  // Turn the shell over the rim and back into the black recess behind the bars.
  const profile = [
    [-0.79, 0.001],
    [-0.75, 0.25],
    [-0.67, 0.433],
    [-0.56, 0.558],
    [-0.48, 0.619],
    [-0.4, 0.657],
    [-0.23, 0.698],
    [-0.075, 0.704],
    [-0.052, 0.701],
    [-0.046, 0.686],
    [-0.034, 0.686],
    [-0.026, 0.701],
    [0.089, 0.692],
    [0.102, 0.682],
    [0.108, 0.679],
    [0.117, 0.684],
    [0.252, 0.645],
    [0.369, 0.596],
    [0.476, 0.548],
    [0.5, 0.534],
    [0.498, 0.51],
    [0.473, 0.504],
    [0.278, 0.531],
    [0.276, 0.001],
  ]
  const n = m.world.cpu ? 32 : 68
  const section = ([x, r], a) => {
    const c = Math.cos(a),
      s = Math.sin(a)
    const front = clamp((x + 0.38) / 0.88)
    const chin = Math.max(0, -c)
    const rolled = r * (1 + 0.022 * Math.cos(3 * a) + 0.025 * chin)
    return [
      x + front * (0.26 * chin ** 2 - 0.092 * c),
      rolled * c - 0.056 * front * chin,
      0.925 * rolled * s,
    ]
  }
  rings(
    m,
    profile.length,
    n,
    (j, t) => section(profile[j], t),
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      if (row > profile.length - 5) return color(black)
      const steel = polish(x, y, z)
      if (row >= profile.length - 6) return steel.lerp(color(edge), 0.47)
      if (row === 9 || row === 10 || row === 13 || row === 14) steel.multiplyScalar(0.55)
      return steel
    }
  )
  for (const d of sides) {
    const z = d * 0.65
    m.rod([-0.158, 0.07, d * 0.57], [-0.158, 0.07, z + d * 0.025], 0.186, 0.174, iron, 22)
    m.ring([-0.158, 0.07, d * 0.676], 0.165, 0.013, edge, [0, 0, 0], 22)
    m.oval([-0.158, 0.07, d * 0.678], [0.145, 0.145, 0.036], polish)
    m.ring([-0.158, 0.07, d * 0.708], 0.126, 0.004, 0x666966, [0, 0, 0], 22)
    m.oval([-0.158, 0.07, d * 0.714], [0.034, 0.038, 0.023], ink, [], 12)
    m.oval([-0.166, 0.08, d * 0.733], [0.018, 0.02, 0.013], ivory, [], 9)
    for (const [row, a] of [
      [8, 0.93],
      [12, 0.68],
      [12, 1.12],
    ]) {
      const p = section(profile[row], d * a)
      m.oval(p, [0.022, 0.029, 0.021], iron, [], 9)
      m.oval([p[0] - 0.006, p[1] + 0.014, p[2] + d * 0.014], [0.012, 0.012, 0.009], edge, [], 8)
    }
    for (let j = 0; j < 3; j++) {
      const z = d * (0.092 + 0.144 * j),
        r = Math.sqrt(0.53 ** 2 - (z / 0.925) ** 2),
        crown = 0.604 - 0.14 * Math.abs(z)
      sweep(
        m,
        [
          [0.395, r, z, 0.031, 0.025],
          [0.51, r * 0.77, z, 0.033, 0.017],
          [crown, r * 0.38, z, 0.031, 0.014],
          [crown + 0.042, -0.065, z, 0.035, 0.014],
          [crown + 0.09, -0.68 * r, z, 0.032, 0.017],
          [0.65, -r - 0.03, z, 0.02, 0.021],
        ],
        (x, y) =>
          color(0x393a3a).lerp(color(edge), 0.73 * Math.exp(-80 * (x - 0.52) ** 2) + 0.19 * (y + 0.5)),
        m.world.cpu ? 6 : 10
      )
    }
    // The interior pigment stays muted behind the black grille.
    m.oval([0.291, 0.152, d * 0.158], [0.118, 0.086, 0.101], 0x382d26, [0, 0.09 * d, 0.18], 16)
    m.oval([0.374, 0.185, d * 0.166], [0.025, 0.044, 0.048], 0xa57b43, [], 12)
    m.oval([0.393, 0.186, d * 0.169], [0.01, 0.027, 0.014], black, [], 9)
    m.oval([0.401, 0.201, d * 0.167], [0.005, 0.007, 0.006], ivory, [], 7)
    m.curl(
      [
        [0.381, 0.197, d * 0.115],
        [0.392, 0.226, d * 0.165],
        [0.363, 0.222, d * 0.213],
      ],
      [0.006, 0.012, 0.004],
      0x554436,
      10,
      6
    )
  }
  placeParts(m, 0, [0, 0, 0], [0, 0, 0.555])

  // The two points emerge through the central gap. The shorter one holds the cords.
  m.rod([0.23, 0.148, 0], [1.296, 0.726, 0], 0.058, 0.004, ink)
  m.rod([0.265, 0.21, 0.032], [1.284, 0.724, 0.003], 0.01, 0.002, 0x9f8058)
  m.curl(
    [
      [0.24, 0.126, 0.03],
      [0.78, 0.29, 0.036],
      [1.032, 0.376, 0.039],
      [1.15, 0.413, 0.04],
    ],
    [0.032, 0.024, 0.019, 0.006],
    polish,
    20,
    9
  )
  for (const d of sides) {
    m.curl(
      [
        [0.484, 0.29, 0.038 * d],
        [0.69, 0.73, 0.09 * d],
        [0.63, 1.121, 0.115 * d],
        [0.397, 1.193, 0.16 * d],
        [0.302, 1.06, 0.217 * d],
      ],
      [0.01, 0.007, 0.006, 0.005, 0.002],
      0xefcc88,
      28,
      5
    )
    if (!m.world.cpu) {
      for (let j = 0; j < 5; j++) {
        const y = 0.62 + j * 0.098
        m.oval(
          [0.683 - 0.62 * (y - 0.8) ** 2 - 0.14 * (y - 0.73), y, d * (0.08 + j * 0.011)],
          [0.004, 0.006, 0.004],
          ivory,
          [],
          6
        )
      }
    }
  }
  // A fork at the back of the helmet carries the strapped foot.
  m.curl(
    [
      [-0.47, 0.24, 0],
      [-0.65, 0.759, 0],
      [-0.73, 0.893, 0.058],
      [-0.99, 1.029, 0.08],
      [-1.236, 1.111, 0.107],
      [-1.459, 1.047, 0.111],
      [-1.547, 0.89, 0.107],
      [-1.498, 0.788, 0.102],
    ],
    [0.146, 0.069, 0.048, 0.032, 0.027, 0.023, 0.016, 0.002],
    (x, y, z) =>
      color(0x29282a).lerp(color(edge), clamp(0.21 + 0.49 * Math.cos(12 * z) ** 6 + 0.18 * (y - 0.9))),
    35,
    9
  )
  for (let i = 0; i < 3; i++) {
    const x = -0.618 - 0.093 * i
    m.curl(
      [
        [x, 0.805 + i * 0.065, 0.036],
        [x + 0.032, 0.921 + i * 0.055, 0.025],
        [x + 0.081 - i * 0.026, 1.04 + i * 0.07, 0.007],
      ],
      [0.037, 0.018, 0.002],
      iron,
      12,
      7
    )
  }
  for (const [x, y, d] of [
    [-1.24, 1.11, -0.034],
    [-1.35, 1.092, -0.065],
    [-1.46, 1.039, -0.084],
    [-1.528, 0.946, -0.057],
  ])
    m.rod([x, y, 0.105], [x + d, y + 0.09, 0.11], 0.021, 0.001, edge)
}

function foot(m) {
  const skin = (x, y, z) => {
    const stain = 0.35 * Math.exp(-57 * (y + 0.173) ** 2) + 0.31 * Math.exp(-17 * (y + 0.93) ** 2)
    const tendon = 0.12 * Math.cos(23 * z + 5 * x) + 0.08 * fb(21 * x + 11 * z, y * 13)
    return color(0xe2c9a1).lerp(color(0x8c5847), clamp(stain + tendon + 0.18 * z))
  }
  m.ring([0, -0.057, 0], 0.082, 0.014, ink, [0, 0, 0], 17)
  m.curl(
    [
      [0, 0.019, 0],
      [-0.043, -0.021, 0],
      [-0.026, -0.101, 0.025],
      [0.026, -0.168, 0.047],
    ],
    [0.013, 0.017, 0.018, 0.011],
    0x584034,
    14,
    7
  )
  sweep(
    m,
    [
      [0, -0.106, 0, 0.012],
      [0, -0.116, 0, 0.061],
      [0.019, -0.282, 0, 0.083, 0.076],
      [0.054, -0.373, 0, 0.103, 0.093],
      [0.107, -0.48, 0, 0.126, 0.111],
      [0.073, -0.615, 0, 0.151, 0.133],
      [0.026, -0.701, 0, 0.134, 0.147],
      [-0.035, -0.784, 0, 0.112, 0.16],
      [-0.13, -0.9, 0, 0.077, 0.165],
      [-0.149, -0.941, 0, 0.016, 0.119],
    ],
    skin,
    m.world.cpu ? 14 : 22
  )
  for (const y of [-0.166, -0.247]) {
    m.ring([0.012, y, 0], 0.078, 0.012, 0x593927, [1.57, 0, 0.142], 18)
    m.oval([0.022, y, 0.087], [0.029, 0.016, 0.012], 0x6f5642, [], 9)
  }
  for (let i = 0; i < 5; i++) {
    const z = (2 - i) * 0.066
    const tip = -1.036 + 0.021 * i
    m.curl(
      [
        [-0.106, -0.855, z],
        [-0.17, tip + 0.093, z],
        [-0.202, tip + 0.021, z + 0.008 * (2 - i)],
        [-0.219, tip, z + 0.009 * (2 - i)],
      ],
      [0.035, 0.04 - 0.003 * i, 0.032 - 0.003 * i, 0.011],
      skin,
      10,
      7
    )
    m.oval(
      [-0.22, tip + 0.024, z + 0.008 * (2 - i)],
      [0.011, 0.026, 0.025 - 0.002 * i],
      0xc6b696,
      [0, 0, -0.65],
      10
    )
  }
}

// A studded blue form behind the near foot ends in a gold disc and a
// narrow, upturned point. The join behind the haunch is in deep shadow.
function spur(m, floor) {
  const stations = [
    [-0.431, 0.002, 0.018],
    [-0.573, 0.169, 0.049],
    [-0.776, 0.241, 0.072],
    [-1.019, 0.224, 0.104],
    [-1.27, 0.157, 0.168],
    [-1.503, 0.102, 0.218],
    [-1.705, 0.068, 0.262],
    [-1.846, 0.057, 0.292],
  ].map(([x, r, z]) => [
    x,
    floor(x, z) + r + 0.012 + 0.168 * Math.max(0, (-x - 1.22) / 0.626) ** 2,
    z,
    r,
    0.85 * r,
  ])
  const blue = (x, y, z) =>
    color(0x081b25).lerp(
      color(0x23667e),
      clamp(0.21 + 0.19 * Math.sin(42 * z + 26 * x) + 0.18 * fb(42 * y, 43 * x) + 0.34 * Math.cos(x * 4))
    )
  sweep(m, stations, blue, 18)
  for (const [x, y, z, r] of stations.slice(1, -1)) {
    for (const t of [-0.73, 0.13, 1.12]) {
      const c = [x, y + r * Math.cos(t), z + 0.85 * r * Math.sin(t)]
      m.oval(c, [0.018, 0.016, 0.018], t < 0 ? 0x9f9058 : 0xe6dcb3, [], 9)
    }
  }
  const [x, y, z] = stations.at(-1)
  m.oval(
    [x, y, z],
    [0.039, 0.221, 0.208],
    (x, y, z) => color(0x434411).lerp(color(0xc2ae48), 0.44 + 0.32 * Math.sin(32 * z - 4 * y)),
    [0, 0.33, -0.195],
    24
  )
  m.ring([x, y, z], 0.21, 0.012, 0xc7a348, [0, 1.904, -0.195], 32)
  sweep(
    m,
    [
      [x, y, z, 0.031, 0.019],
      [-2.02, y - 0.043, 0.372, 0.047, 0.023],
      [-2.23, y - 0.063, 0.446, 0.047, 0.021],
      [-2.455, y - 0.049, 0.519, 0.035, 0.016],
      [-2.657, y + 0.016, 0.581, 0.029, 0.014],
      [-2.828, y + 0.151, 0.636, 0.024, 0.013],
      [-2.903, y + 0.351, 0.666, 0.021, 0.01],
      [-2.856, y + 0.529, 0.657, 0.015, 0.007],
      [-2.718, y + 0.651, 0.614, 0.008, 0.005],
      [-2.553, y + 0.677, 0.545, 0.001, 0.001],
    ],
    (u, v) =>
      color(0x853623).lerp(
        color(0xf4dfb9),
        clamp(0.86 * Math.exp(-(((u + 2.53) / 0.21) ** 2)) + 0.14 * Math.sin(38 * v))
      ),
    12
  )
}

function haunches(m) {
  const x = X(1742) - 4.5,
    z = Z(949) - 0.68
  const floor = (u, v) => {
    const g = m.world.ground
    return (g ? terrainY(g, x + u, z + v) : height(x + u, z + v)) - base(1742, 949) - 1.4
  }
  const n = m.world.cpu ? 14 : 24
  spur(m, floor)
  const torso = [
    [-0.65, -0.335, 0, 0.063, 0.097],
    [-0.452, -0.468, 0, 0.29, 0.355],
    [-0.3, -0.65, 0, 0.378, 0.418],
    [-0.208, -0.878, 0, 0.311, 0.381],
    [-0.246, -1.048, 0, 0.268, 0.332],
    [-0.389, -1.253, 0, 0.229, 0.286],
    [-0.469, -1.4, 0, 0.163, 0.218],
    [-0.503, -1.47, 0, 0.087, 0.135],
    [-0.517, -1.491, 0, 0.008, 0.011],
  ]
  sweep(m, torso, (x, y, z) => polish(x + 0.18, y + 0.8, z).multiplyScalar(0.76), n)
  for (const d of sides) {
    const z = d * 0.347
    m.oval([-0.122, -0.862, z], [0.101, 0.169, 0.036], polish, [0, 0, 0.251], 17)
    m.oval([-0.111, -0.859, z + d * 0.034], [0.019, 0.019, 0.01], edge, [], 9)
    for (let i = 0; i < 4; i++) {
      const x = -0.462 + 0.019 * i,
        y = -0.624 - 0.173 * i
      m.oval([x, y, d * (0.345 - 0.009 * i)], [0.018, 0.023, 0.018], i === 2 ? 0x8c6344 : edge, [], 8)
    }
    const a = d > 0 ? -0.83 : 0.046,
      v = 0.431 * d
    const ground = floor(a, v)
    const knee = a + 0.309
    const hip = d > 0 ? -0.72 : -0.15
    const skin = (x, y, z) => {
      const pale = clamp((y + 1.24) * 4.9) * (0.61 + 0.36 * Math.cos(4.7 * (x - knee) + 0.2))
      const grain = 0.075 * fb(x * 20 + y * 11, z * 24) + 0.032 * Math.sin(64 * (x + z) - 15 * y)
      const tendon = Math.exp(-80 * (x - a - 0.16) ** 2 - 19 * (y + 1.29) ** 2)
      return color(hide)
        .lerp(color(d === 1 ? 0xe6d6b9 : 0x8b7355), clamp(pale + 0.35 * tendon))
        .multiplyScalar(0.96 + grain)
    }
    sweep(
      m,
      [
        [hip, -0.404, v * 0.49, 0.058],
        [hip, -0.571, v * 0.684, 0.229, 0.222],
        [hip + 0.013, -0.737, v * 0.859, 0.271, 0.242],
        [knee - 0.12, -0.889, v, 0.223, 0.206],
        [knee - 0.034, -0.998, v, 0.186, 0.164],
        [knee, -1.063, v, 0.163, 0.151],
        [knee - 0.011, -1.144, v, 0.142, 0.132],
        [a + 0.227, (ground + 0.406 - 1.144) * 0.51, v, 0.144, 0.128],
        [a + 0.178, ground + 0.406, v, 0.133, 0.099],
        [a + 0.078, ground + 0.302, v, 0.115, 0.101],
        [a, ground + 0.218, v, 0.086, 0.084],
        [a, ground + 0.105, v, 0.09],
        [a + 0.052, ground + 0.072, v, 0.066, 0.104],
        [a + 0.182, floor(a + 0.182, v) + 0.052, v, 0.053, 0.136],
        [a + 0.241, floor(a + 0.241, v) + 0.051, v, 0.018, 0.11],
      ],
      skin,
      n
    )
    const plate = [
      [0.001, 0.208],
      [0.112, 0.192],
      [0.226, 0.131],
      [0.284, 0.052],
      [0.3, -0.031],
      [0.303, -0.05],
      [0.286, -0.066],
      [0.268, -0.043],
      [0.262, 0.013],
      [0.001, 0.04],
    ]
    const shoulder = ([r, y], t) => [
      hip + r * Math.sin(t),
      -0.59 + y + 0.49 * r * Math.sin(t) - 0.44 * r * Math.cos(t) * d,
      v * 0.81 + 1.02 * r * Math.cos(t),
    ]
    rings(
      m,
      plate.length,
      n,
      (j, t) => shoulder(plate[j], -t),
      (x, y, z, i) => {
        const row = Math.floor(i / n)
        const metal = polish((x - hip) * 2.1, y + 0.69, z)
        if (row >= 7) return metal.multiplyScalar(0.54)
        return row === 5 ? metal.lerp(color(edge), 0.66) : metal
      }
    )
    for (const t of [-0.9, -0.27, 0.38, 1.27]) {
      const p = shoulder(plate[3], d > 0 ? t : Math.PI - t)
      m.oval([p[0], p[1] + 0.014, p[2]], [0.017, 0.018, 0.017], edge, [], 8)
    }
    for (let j = -1; j <= 1; j++) {
      const px = a + 0.483 - 0.047 * j * j,
        pz = v + 0.182 * j
      const h = floor(px, pz)
      m.curl(
        [
          [a + 0.117, floor(a + 0.117, v) + 0.057, v + j * 0.066],
          [a + 0.282, floor(a + 0.282, v + j * 0.107) + 0.045, v + j * 0.107],
          [px - 0.083, floor(px - 0.083, pz) + 0.048, pz],
          [px - 0.032, h + 0.034, pz],
          [px, h + 0.004, pz],
        ],
        [0.049, 0.041, 0.033, 0.018, 0.001],
        (x, y, z) => color(0x231b19).lerp(skin(x, y, z), clamp((px - x) * 3.8 + 0.17 * Math.cos(65 * z))),
        16,
        7
      )
    }
  }
  // The shaft disappears into the exposed thigh. Its feathering begins well behind the leg.
  const wound = [-0.752, -0.827, 0.616],
    nock = [-2.034, -0.736, 0.879]
  m.oval([-0.756, -0.827, 0.608], [0.025, 0.055, 0.012], 0x97624d, [0, 0, -0.1], 12)
  m.rod(wound, nock, 0.017, 0.012, (x, y, z) =>
    color(0x846247).lerp(color(0xe5cfaa), 0.38 + 0.34 * Math.cos(133 * z + 31 * x))
  )
  for (const [y, z] of [
    [1, 0],
    [-0.51, 0.87],
    [-0.51, -0.87],
  ]) {
    sweep(
      m,
      [
        [-2.008, -0.738, 0.874, 0.002, 0.001],
        [-1.959, -0.741 + 0.031 * y, 0.864 + 0.031 * z, 0.027, 0.008],
        [-1.864, -0.748 + 0.041 * y, 0.844 + 0.041 * z, 0.034, 0.006],
        [-1.745, -0.756 + 0.031 * y, 0.82 + 0.031 * z, 0.025, 0.005],
        [-1.662, -0.762, 0.802, 0.003, 0.002],
      ],
      (x, y, z) => color(0xb7a181).lerp(color(ivory), 0.55 + 0.27 * Math.sin(105 * x + 48 * y + 21 * z)),
      8,
      [0, -z, y]
    )
  }
}

function bottle(m) {
  for (const d of sides)
    m.curl(
      [
        [0, 0, 0],
        [0.095 * d, -0.083, 0],
        [0.08 * d, -0.154, 0],
        [0.06 * d, -0.172, 0],
      ],
      [0.009, 0.008, 0.008, 0.011],
      0x60412b,
      11,
      6
    )
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.342],
      [0.074, -0.342],
      [0.107, -0.326],
      [0.123, -0.302],
      [0.13, -0.273],
      [0.127, -0.245],
      [0.114, -0.221],
      [0.095, -0.202],
      [0.066, -0.182],
      [0.061, -0.139],
      [0.066, -0.132],
      [0.063, -0.125],
      [0.046, -0.128],
      [0.045, -0.207],
      [0, -0.211],
    ],
    (x, y, z) => {
      const streak = Math.exp(-740 * (x + 0.053 + 0.16 * (y + 0.23)) ** 2 - 114 * (y + 0.247) ** 2)
      const rim = 0.47 * Math.exp(-7600 * (y + 0.32) ** 2 - 170 * (z - 0.062) ** 2)
      return color(black).lerp(color(0x9b9a8d), 0.62 * streak + rim)
    },
    32
  )
  for (const [r, y] of [
    [0.113, -0.31],
    [0.067, -0.174],
    [0.062, -0.13],
  ])
    m.ring([0, y, 0], r, 0.006, y === -0.174 ? 0x9c7a4d : 0x696963, undefined, 24)
  m.oval([0, -0.155, 0], [0.048, 0.004, 0.048], 0x0c080e, [], 16)
  m.curl(
    [
      [-0.037, -0.153, -0.014],
      [-0.031, -0.152, 0.017],
      [-0.009, -0.153, 0.033],
    ],
    [0.001, 0.002, 0.001],
    0x655c62,
    10,
    5
  )
  m.rod([0.057, -0.112, 0], [0.111, -0.072, 0], 0.05, 0.044, ink, 17)
  m.oval([0.11, -0.071, 0], [0.028, 0.046, 0.045], polish, [0, 0, 0.67], 16)
  m.ring([0.056, -0.111, 0], 0.052, 0.006, 0x8d714e, [1.57, 0, -0.9], 16)
  m.curl(
    [
      [0.073, -0.128, 0.029],
      [0.126, -0.15, 0.043],
      [0.151, -0.115, 0.045],
      [0.113, -0.092, 0.028],
    ],
    [0.006, 0.009, 0.008, 0.005],
    0x85674c,
    15,
    7
  )
}

function tassel(m) {
  m.rod([0, 0, 0], [0, -0.408, 0], 0.012, 0.01, ink)
  m.oval([0, -0.444, 0], [0.076, 0.107, 0.076], black, [], 13)
  m.ring([0, -0.498, 0], 0.064, 0.009, gold, undefined, 16)
  m.rod([0, -0.505, 0], [0, -1.164, 0], 0.058, 0.048, black)
  for (let j = 0; j < 11; j++) {
    const a = (TAU * j) / 11,
      x = Math.cos(a),
      z = Math.sin(a)
    m.curl(
      [
        [0.043 * x, -0.469, 0.043 * z],
        [0.05 * x, -0.654, 0.05 * z],
        [0.051 * x, -1.032, 0.051 * z],
        [0.061 * x, -1.226 + 0.04 * x, 0.063 * z],
      ],
      [0.012, 0.021, 0.018, 0.005],
      (px, y, pz) =>
        color(j % 3 ? ink : 0x503832).lerp(
          color(0x796136),
          0.14 + 0.1 * Math.sin(63 * y + 31 * px - 17 * pz)
        ),
      11,
      5
    )
  }
}

export function inkwell(w) {
  const mount = (build, name) => {
    const m = new Model(w, 1742, 949, name)
    build(m)
    return m.place()
  }
  const body = mount(haunches, 'Лапы чернильщика')
  body.position.x -= 4.5
  body.position.y += 1.4
  body.position.z -= 0.68
  w.block(body.position.x - 0.225, body.position.z, 0.894)
  // Cover the projecting arrow and the curved point at walking height.
  for (const [x, z, r] of [
    [-1.037, 0.654, 0.35],
    [-1.645, 0.772, 0.341],
    [-2.141, 0.689, 0.313],
    [-2.697, 0.574, 0.275],
  ]) {
    w.block(body.position.x + x, body.position.z + z, r)
  }
  const head = mount(helm, 'Забрало чернильщика')
  const hang = (fn, name, x, y, z) => {
    const o = mount(fn, name)
    head.add(o)
    o.position.set(x, y, z)
    return o
  }
  const pot = hang(bottle, 'Чернильница', 1.032, 0.376, 0.039)
  const silk = hang(tassel, 'Кисть на шнуре', 0.828, 0.312, 0.037)
  const ankle = hang(foot, 'Стопа на крюке', -0.99, 1.029, 0.08)
  const chime = accents(w, 'ink', pot, 21, [5.25, 15.75], [0, -0.15, 0])
  const move = (t) => {
    const beat = ((t % 21) + 21) % 21,
      a = (beat * TAU) / 21
    const inhale = pulse(beat, 2.04, 3.25, 3.42, 4.1) + 0.76 * pulse(beat, 12.39, 13.55, 13.79, 14.58)
    const reach = pulse(beat, 3.5, 5.12, 5.44, 7.81) + 0.88 * pulse(beat, 14, 15.58, 15.93, 18.58)
    const recoil = pulse(beat, 5.19, 5.45, 5.54, 6.23) + 0.81 * pulse(beat, 15.67, 15.95, 16.02, 16.69)
    const breath = 0.008 * Math.sin(5 * a) + 0.021 * inhale - 0.014 * recoil
    head.position.copy(body.position)
    head.position.y += breath
    head.position.x += 0.061 * reach - 0.018 * recoil
    const nod = 0.75 * breath - 0.085 * reach + 0.023 * recoil + 0.018 * Math.sin(3 * a)
    const roll = 0.013 * Math.sin(4 * a) + 0.017 * reach * Math.cos(a)
    head.rotation.set(roll, -0.295 + 0.042 * Math.sin(a) + 0.019 * reach * Math.sin(a), nod, 'YXZ')
    // The small bottle checks first. The longer cord and heavier foot lag as the head settles.
    const ring =
      pulse(beat, 5.02, 5.25, 5.32, 7.19) * Math.cos(12 * (beat - 5.25)) +
      pulse(beat, 15.49, 15.75, 15.82, 17.66) * Math.cos(12 * (beat - 15.75))
    const drag = pulse(beat, 4.02, 5.33, 5.56, 6.91) + 0.8 * pulse(beat, 14.51, 15.83, 16.05, 17.74)
    pot.rotation.set(
      -0.64 * roll + 0.033 * reach * Math.cos(a),
      0,
      -nod + 0.05 * ring - 0.031 * drag + 0.017 * Math.sin(7 * a - 0.3)
    )
    silk.rotation.set(
      -0.7 * roll + 0.039 * drag * Math.cos(a),
      0,
      -nod - 0.076 * drag + 0.035 * Math.sin(8 * a - 0.7)
    )
    ankle.rotation.set(
      -0.58 * roll - 0.032 * drag * Math.cos(a),
      0,
      -nod + 0.052 * drag - 0.028 * Math.sin(6 * a - 0.41)
    )
    chime(t)
  }
  move(0)
  w.animate.push(move)
  return head
}
