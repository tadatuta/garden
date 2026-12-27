import { CatmullRomCurve3, Object3D, Vector3 } from 'three'
import { clamp, color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const catches = [0.961, 6.041, 12.691, 15.891]
const bell = (x) => Math.exp(-x * x)

function pelt(x, y, z) {
  const grain = fb(32 * x - 10 * y, 34 * z + 4 * y)
  const strands = Math.sin(113 * z - 13 * x + 18 * y + 4 * grain)
  const green = bell((y - 2.19) / 0.36)
  const shade = color(0x141210).lerp(color(0x38352d), clamp(0.34 + 0.28 * grain + 0.095 * strands))
  return shade.lerp(color(0x35392f), 0.19 * green)
}

function shoulder(x, y, z) {
  const ridge = bell((x + 0.777 + 0.28 * z) / 0.153) * bell((y - 2.323 - 0.45 * z) / 0.085)
  const stroke = 0.46 + 0.24 * Math.cos(118 * y - 22 * x - 42 * z) + 0.2 * fb(37 * x, 35 * z)
  return pelt(x, y, z).lerp(color(0x777969), ridge * stroke)
}

// Densify the irregular sections without adding seams at ankle or neck joints.
function sections(m, stops) {
  const path = new CatmullRomCurve3(stops.map(([x, y, z]) => new Vector3(x, y, z)))
  const widths = new CatmullRomCurve3(stops.map(([, , , a, b = a]) => new Vector3(a, b, 0)))
  const steps = (stops.length - 1) * (m.world.cpu ? 2 : 4)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const { x: a, y: b } = widths.getPoint(t)
    return [...path.getPoint(t).toArray(), Math.max(0.001, a), Math.max(0.001, b)]
  })
}

function contour(m, stops, dye, axis) {
  return sweep(m, sections(m, stops), dye, m.world.cpu ? 14 : 27, axis)
}

function torso(m) {
  const stations = sections(m, [
    [-0.741, 0.694, -0.029, 0.008, 0.009],
    [-0.71, 0.824, -0.035, 0.141, 0.176],
    [-0.682, 1.025, -0.066, 0.217, 0.236],
    [-0.658, 1.249, -0.086, 0.202, 0.189],
    [-0.673, 1.476, -0.07, 0.177, 0.174],
    [-0.708, 1.687, -0.06, 0.207, 0.202],
    [-0.69, 1.908, -0.051, 0.243, 0.239],
    [-0.645, 2.078, -0.057, 0.251, 0.251],
    [-0.674, 2.211, -0.084, 0.211, 0.221],
    [-0.755, 2.32, -0.109, 0.143, 0.159],
    [-0.836, 2.365, -0.102, 0.023, 0.04],
    [-0.855, 2.366, -0.096, 0.002, 0.002],
  ])
  function bodyAt(i, a) {
    const [x, y, z, r, depth] = stations[i]
    const s = Math.sin(a)
    const c = Math.cos(a)
    const spine = 0.052 * Math.max(0, s) ** 11 * bell((y - 1.62) / 0.45)
    const flank = (0.009 * Math.sin(5 * a + 7 * y) + 0.005 * Math.cos(11 * a - 9 * y)) * r * 4
    return [x + s * (r + flank) + spine, y + 0.026 * c * r, z + c * (depth + flank)]
  }
  rings(m, stations.length, m.world.cpu ? 35 : 63, bodyAt, shoulder)
  // Small broken ridges lie along the back, between the raised blades.
  for (let j = 0; j < (m.world.cpu ? 4 : 7); j++) {
    const start = Math.floor(stations.length * (0.31 + 0.058 * j))
    const path = Array.from({ length: 5 }, (_, k) => {
      const a = 1.47 + 0.098 * j + 0.078 * k
      const p = bodyAt(start + k, a)
      p[0] += 0.005 + 0.012 * Math.sin((Math.PI * k) / 4)
      p[2] -= 0.009
      return p
    })
    m.curl(
      path,
      [0.001, 0.009, 0.016, 0.009, 0.001],
      (x, y, z) => pelt(x, y, z).lerp(color(0x68594a), 0.26),
      14,
      7
    )
  }
  contour(
    m,
    [
      [-0.744, 1.921, -0.034, 0.163, 0.196],
      [-0.808, 2.037, -0.037, 0.168, 0.191],
      [-0.865, 2.111, -0.011, 0.144, 0.165],
      [-0.927, 2.161, 0.007, 0.107, 0.133],
      [-0.965, 2.224, 0.009, 0.094, 0.125],
      [-0.991, 2.286, 0.003, 0.071, 0.093],
    ],
    shoulder
  )
}

function hindLegs(m) {
  const legs = [
    [
      [-0.677, 1.047, 0.075, 0.128, 0.119],
      [-0.792, 0.854, 0.168, 0.157, 0.129],
      [-0.928, 0.644, 0.198, 0.096, 0.089],
      [-0.872, 0.482, 0.228, 0.068, 0.061],
      [-0.713, 0.339, 0.243, 0.051, 0.052],
      [-0.73, 0.244, 0.256, 0.046, 0.044],
      [-0.837, 0.085, 0.221, 0.052, 0.053],
      [-0.888, 0.046, 0.219, 0.048, 0.063],
    ],
    [
      [-0.652, 1.035, -0.187, 0.125, 0.11],
      [-0.694, 0.829, -0.229, 0.135, 0.109],
      [-0.774, 0.622, -0.235, 0.094, 0.077],
      [-0.688, 0.495, -0.249, 0.064, 0.058],
      [-0.584, 0.381, -0.274, 0.051, 0.05],
      [-0.603, 0.277, -0.274, 0.041, 0.045],
      [-0.675, 0.091, -0.251, 0.05, 0.054],
      [-0.727, 0.045, -0.244, 0.046, 0.059],
    ],
  ]
  for (const leg of legs) {
    contour(m, leg, pelt)
    const [x, , z] = leg.at(-1)
    m.oval([x - 0.028, 0.044, z], [0.079, 0.044, 0.068], pelt, [0, 0.14, 0], m.world.cpu ? 12 : 22)
    for (const toe of [-1, 0, 1]) {
      const f = z + 0.044 * toe
      const reach = x - 0.177 + 0.026 * Math.abs(toe)
      m.curl(
        [
          [x - 0.037, 0.049, z + 0.028 * toe],
          [reach + 0.073, 0.038, f],
          [reach + 0.029, 0.026, f + 0.015 * toe],
          [reach + 0.014, 0.017, f + 0.019 * toe],
        ],
        [0.022, 0.027, 0.019, 0.011],
        pelt,
        11,
        8
      )
      m.curl(
        [
          [reach + 0.044, 0.032, f + 0.017 * toe],
          [reach + 0.013, 0.027, f + 0.018 * toe],
          [reach - 0.006, 0.006, f + 0.015 * toe],
        ],
        [0.01, 0.007, 0.001],
        0x665744,
        8,
        7
      )
    }
  }
}

function arms(make, parent) {
  const wrists = [
    [-1.064, 1.484, 0.321],
    [-1.016, 1.521, -0.241],
  ]
  const upper = make('Локти чёрного зверя')
  const arms = [
    [
      [-0.689, 2.177, 0.07, 0.081, 0.085],
      [-0.685, 2.057, 0.175, 0.117, 0.105],
      [-0.655, 1.867, 0.226, 0.089, 0.068],
      [-0.652, 1.653, 0.285, 0.059, 0.06],
      [-0.727, 1.569, 0.315, 0.067, 0.064],
      [-0.883, 1.536, 0.322, 0.049, 0.051],
      [...wrists[0], 0.039, 0.032],
    ],
    [
      [-0.782, 2.085, -0.178, 0.089, 0.085],
      [-0.779, 1.928, -0.241, 0.105, 0.102],
      [-0.72, 1.753, -0.296, 0.073, 0.06],
      [-0.735, 1.562, -0.307, 0.057, 0.055],
      [-0.806, 1.47, -0.299, 0.064, 0.053],
      [-0.899, 1.481, -0.269, 0.049, 0.046],
      [...wrists[1], 0.034, 0.028],
    ],
  ]
  for (const arm of arms) contour(upper, arm, shoulder)
  const shoulders = mount(upper, parent, [0, 0, 0])
  return wrists.map((wrist, i) => {
    const palm = make(i === 0 ? 'Ближняя передняя лапка' : 'Дальняя передняя лапка')
    const s = i === 0 ? 1 : -1
    palm.oval([-0.034, -0.025, 0.003 * s], [0.061, 0.038, 0.047], pelt, [0, 0.23 * s, 0.38], 18)
    for (const d of [-1, 0, 1]) {
      const x = -0.116 + 0.012 * Math.abs(d)
      const z = s * (0.035 + 0.027 * d)
      palm.curl(
        [
          [-0.05, -0.024, 0.026 * d],
          [-0.082, -0.035, z],
          [x, -0.072 - 0.009 * d, z],
          [x + 0.008, -0.091, z - 0.009 * s],
        ],
        [0.017, 0.016, 0.012, 0.007],
        pelt,
        10,
        7
      )
      palm.curl(
        [
          [x + 0.003, -0.072, z],
          [x + 0.004, -0.09, z - 0.008 * s],
          [x + 0.018, -0.1, z - 0.014 * s],
        ],
        [0.009, 0.006, 0.001],
        0x6d5e4b,
        8,
        6
      )
    }
    return mount(palm, shoulders, wrist)
  })
}

function face(m) {
  const profile = sections(m, [
    [-1.371, 2.239, 0.075, 0.006, 0.012],
    [-1.351, 2.249, 0.072, 0.029, 0.057],
    [-1.321, 2.258, 0.073, 0.037, 0.071],
    [-1.27, 2.279, 0.06, 0.047, 0.09],
    [-1.2, 2.32, 0.036, 0.071, 0.104],
    [-1.131, 2.368, 0.007, 0.109, 0.144],
    [-1.051, 2.407, -0.015, 0.155, 0.169],
    [-0.973, 2.432, -0.036, 0.153, 0.166],
    [-0.896, 2.405, -0.037, 0.138, 0.15],
    [-0.841, 2.36, -0.036, 0.115, 0.108],
    [-0.813, 2.298, -0.03, 0.006, 0.008],
  ])
  const muzzle = rings(
    m,
    profile.length,
    m.world.cpu ? 37 : 65,
    (i, a) => {
      const [x, y, z, h, d] = profile[i]
      const s = Math.sin(a)
      const c = Math.cos(a)
      const hair = 0.007 * Math.sin(6 * a + 21 * x) * bell((x + 0.98) / 0.18)
      return [x + hair * c, y - s * (h + hair) + 0.012 * c, z + (d + hair) * c]
    },
    (x, y, z) => {
      const cheek = bell((x + 1.034) / 0.098) * bell((y - 2.292 - 0.38 * (x + 1.09)) / 0.032)
      const nose = bell((x + 1.362) / 0.045)
      return pelt(x, y, z)
        .lerp(color(0x62645b), cheek * 0.68)
        .lerp(color(0x161012), nose * 0.67)
    }
  )
  const surface = surfaceSampler(muzzle, 2.23, 2.53)
  for (let j = 0; j < (m.world.cpu ? 5 : 10); j++) {
    const path = Array.from({ length: 4 }, (_, i) => {
      const t = i / 3
      const x = -1.208 + 0.017 * j + t * (0.119 - 0.006 * j)
      const y = 2.236 + 0.0077 * j + 0.044 * t + 0.015 * t * t
      return [x, y, surface(x, y, 0.103) + 0.003 * Math.sin(Math.PI * t)]
    })
    m.curl(
      path,
      [0.001, 0.0026, 0.0031, 0.001],
      (x, y, z) => pelt(x, y, z).lerp(color(0x5a594a), 0.34),
      10,
      6
    )
  }
  m.oval([-1.363, 2.252, 0.073], [0.012, 0.019, 0.037], 0x1c1717, [0, -0.13, 0.33], 16)
  m.oval([-1.36, 2.251, 0.105], [0.008, 0.008, 0.004], 0x100d0c, [0, -0.34, -0.5], 11)
  m.oval([-1.367, 2.255, 0.09], [0.004, 0.01, 0.009], 0x615442, [0, 0, -0.26], 9)
}

function jaw(m) {
  contour(
    m,
    [
      [-1.361, 2.218, 0.074, 0.002, 0.005],
      [-1.331, 2.216, 0.07, 0.016, 0.058],
      [-1.273, 2.211, 0.053, 0.024, 0.076],
      [-1.211, 2.211, 0.034, 0.033, 0.081],
      [-1.151, 2.22, 0.012, 0.036, 0.099],
      [-1.086, 2.239, -0.002, 0.046, 0.103],
      [-1.035, 2.264, -0.006, 0.006, 0.068],
    ],
    (x, y, z) => pelt(x, y, z).lerp(color(0x2b1718), 0.25)
  )
  m.oval([-1.224, 2.227, 0.038], [0.136, 0.012, 0.085], 0x140d0d, [0, 0.19, 0.083], 20)
  for (const s of [-1, 1]) {
    m.curl(
      [
        [-1.352, 2.22, 0.073 + 0.039 * s],
        [-1.295, 2.225, 0.058 + 0.073 * s],
        [-1.207, 2.233, 0.031 + 0.083 * s],
        [-1.113, 2.254, 0.009 + 0.093 * s],
      ],
      [0.002, 0.006, 0.007, 0.002],
      0x2d211f,
      17,
      7
    )
  }
}

function ocularRim(m, [x, y, z], s) {
  const r = s > 0 ? 1 : 0.76
  m.oval(
    [x + 0.015, y + 0.003, z - 0.032 * s],
    [0.084 * r, 0.058 * r, 0.039],
    pelt,
    [0, -0.35 * s, 0.54],
    22
  )
  m.curl(
    [
      [x - 0.044 * r, y - 0.017, z - 0.01 * s],
      [x - 0.02 * r, y + 0.026 * r, z + 0.012 * s],
      [x + 0.019 * r, y + 0.037 * r, z + 0.006 * s],
      [x + 0.062 * r, y + 0.019 * r, z - 0.017 * s],
    ],
    [0.002, 0.014, 0.018, 0.003],
    (x, y, z) => pelt(x, y, z).lerp(color(0x3e3025), 0.34),
    18,
    9
  )
  m.curl(
    [
      [x - 0.04 * r, y - 0.012, z - 0.006 * s],
      [x - 0.009 * r, y - 0.028 * r, z + 0.012 * s],
      [x + 0.023 * r, y - 0.022 * r, z + 0.006 * s],
      [x + 0.052 * r, y - 0.009, z - 0.01 * s],
    ],
    [0.003, 0.009, 0.011, 0.002],
    (x, y, z) => pelt(x, y, z).lerp(color(0x78786b), s > 0 ? 0.34 : 0.16),
    16,
    8
  )
}

function eye(m, s) {
  const r = s > 0 ? 1 : 0.74
  m.oval([0.003, 0.005, -0.004 * s], [0.037 * r, 0.024 * r, 0.017], 0x141011, [0, -0.31 * s, 0.42], 22)
  m.oval(
    [-0.013 * r, -0.002, 0.01 * s],
    [0.012 * r, 0.017 * r, 0.008],
    0x977d4e,
    [0, -0.24 * s, 0.46],
    17
  )
  m.oval([-0.017 * r, -0.002, 0.016 * s], [0.006, 0.013 * r, 0.004], 0x201a16, [0, 0, 0.49], 12)
  const gleam = m.oval(
    [-0.021 * r, 0.004, 0.019 * s],
    [0.006 * r, 0.011 * r, 0.0025],
    s > 0 ? 0xf1e1a8 : 0xb9a67b,
    [0, 0, 0.49],
    14
  )
  m.luminous(gleam)
}

function tuft(m, path, s) {
  const stops = sections(m, path)
  function at(i, a) {
    const [x, y, z, r, d] = stops[i]
    const prev = stops[Math.max(0, i - 1)]
    const next = stops[Math.min(stops.length - 1, i + 1)]
    const dx = next[0] - prev[0]
    const dy = next[1] - prev[1]
    const l = Math.hypot(dx, dy)
    const fold = 1 + 0.16 * Math.cos(3 * a + i * 0.28)
    return [
      x + (dy / l) * r * Math.sin(a) * fold,
      y - (dx / l) * r * Math.sin(a) * fold,
      z + d * Math.cos(a),
    ]
  }
  function dye(x, y, z) {
    const line = Math.max(0, Math.cos(112 * (y - 0.92 * x) + 5 * Math.sin(9 * x))) ** 4
    return pelt(x, y, z).lerp(color(0x6c5d4b), (0.09 + 0.17 * line) * bell((y - 2.57) / 0.145))
  }
  rings(m, stops.length, m.world.cpu ? 23 : 41, at, dye)
  for (let j = 0; j < (m.world.cpu ? 5 : 11); j++) {
    const a = -0.9 + 0.17 * j
    const start = 1 + Math.floor((j % 3) * stops.length * 0.08)
    const end = stops.length - 2 - Math.floor((j % 4) * stops.length * 0.095)
    const lock = Array.from({ length: 6 }, (_, i) => {
      const t = i / 5
      const p = at(Math.round(start + t * (end - start)), a + 0.28 * t)
      p[2] += 0.009 * Math.sin(Math.PI * t)
      p[1] += s * 0.007 * Math.sin(Math.PI * t)
      return p
    })
    m.curl(lock, [0.002, 0.006, 0.008, 0.006, 0.003, 0.001], dye, 17, 7)
  }
}

function hinge(m, parent, anchor, from = [0, 0, 0]) {
  for (const g of m.shapes) g.translate(-anchor[0], -anchor[1], -anchor[2])
  return mount(
    m,
    parent,
    anchor.map((a, i) => a - from[i])
  )
}

export function crest(w, parent) {
  const make = (name) => new Model(w, 1410, 802, name)
  const m = make('Чёрный зверь с двумя хохлами')
  torso(m)
  const root = mount(m, parent, [0, 0, 0])
  const legs = make('Согнутые задние лапы чёрного зверя')
  hindLegs(legs)
  mount(legs, root, [0, 0, 0])
  const paws = arms(make, root)

  const headAnchor = [-0.908, 2.288, -0.038]
  const eyes = [
    [-1.09, 2.366, 0.18],
    [-1.105, 2.388, -0.162],
  ]
  const headModel = make('Острая морда чёрного зверя')
  face(headModel)
  eyes.forEach((p, i) => ocularRim(headModel, p, i === 0 ? 1 : -1))
  const head = hinge(headModel, root, headAnchor)
  const lids = eyes.map((p, i) => {
    const m = make(i === 0 ? 'Светлый глаз чёрного зверя' : 'Дальний глаз чёрного зверя')
    eye(m, i === 0 ? 1 : -1)
    return mount(
      m,
      head,
      p.map((a, j) => a - headAnchor[j])
    )
  })
  const jawAnchor = [-1.079, 2.246, 0.006]
  const jawModel = make('Челюсть чёрного зверя')
  jaw(jawModel)
  const lower = hinge(jawModel, head, jawAnchor, headAnchor)
  lower.geometry.rotateZ(-0.046)
  const mouth = new Object3D()
  mouth.position.set(-0.219, -0.015, 0.111)
  lower.add(mouth)

  const near = make('Ближний загнутый хохол')
  tuft(
    near,
    [
      [-0.893, 2.432, 0.051, 0.054, 0.041],
      [-0.849, 2.492, 0.071, 0.075, 0.058],
      [-0.786, 2.571, 0.075, 0.064, 0.046],
      [-0.703, 2.623, 0.058, 0.045, 0.028],
      [-0.606, 2.652, 0.05, 0.024, 0.016],
      [-0.522, 2.65, 0.045, 0.014, 0.009],
      [-0.477, 2.62, 0.043, 0.001, 0.001],
    ],
    1
  )
  const nearAnchor = [-0.883, 2.473, 0.059]
  const ear = hinge(near, head, nearAnchor, headAnchor)

  const far = make('Дальний высокий хохол')
  tuft(
    far,
    [
      [-1.012, 2.47, -0.061, 0.036, 0.039],
      [-0.983, 2.537, -0.093, 0.069, 0.057],
      [-0.927, 2.615, -0.108, 0.065, 0.044],
      [-0.852, 2.672, -0.121, 0.04, 0.029],
      [-0.763, 2.709, -0.133, 0.021, 0.014],
      [-0.677, 2.734, -0.145, 0.009, 0.008],
      [-0.627, 2.75, -0.145, 0.001, 0.001],
    ],
    -1
  )
  const farEar = hinge(far, head, [-1.003, 2.504, -0.078], headAnchor)
  root.userData.mouth = mouth
  root.userData.ear = ear

  function move(time) {
    const t = ((time % 21) + 21) % 21
    const envelope = pulse(t, 0.16, 0.62, 20.14, 20.79)
    const breath = envelope * Math.sin(t * 2.6)
    const listen = pulse(t, 7.13, 8.35, 9.19, 11.1)
    const draw = catches.reduce((sum, at) => sum + pulse(t, at - 0.19, at, at + 0.1, at + 0.47), 0)
    const twitch = pulse(t, 3.04, 3.16, 3.24, 3.54) + 0.76 * pulse(t, 13.87, 14.02, 14.12, 14.48)
    const shut =
      pulse(t, 2.1, 2.175, 2.22, 2.35) +
      pulse(t, 10.57, 10.63, 10.71, 10.83) +
      pulse(t, 18.81, 18.89, 18.94, 19.09)
    head.rotation.set(
      0.015 * breath - 0.022 * draw,
      0.047 * listen + 0.019 * draw,
      -0.014 * breath + 0.031 * draw - 0.023 * listen
    )
    lower.rotation.z = 0.078 * draw + 0.015 * Math.max(0, breath)
    ear.rotation.set(0.09 * twitch + 0.034 * listen, -0.051 * twitch, 0.034 * twitch - 0.025 * draw)
    farEar.rotation.set(-0.058 * twitch, 0.022 * draw, -0.044 * twitch + 0.033 * listen)
    lids[0].scale.y = 1 - 0.92 * shut
    lids[1].scale.y = 1 - 0.85 * shut
    paws[0].rotation.z = 0.079 * draw + 0.018 * breath
    paws[1].rotation.x = 0.047 * listen - 0.012 * breath
  }
  w.animate.push(move)
  move(0)
  return root
}
