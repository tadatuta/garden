import { DynamicDrawUsage, CatmullRomCurve3, Group, MathUtils, Object3D, Vector3 } from 'three'
import { color, fb, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-(x ** 2))
const coal = color(0x171813)
const hide = color(0x433b2e)
const grey = color(0x64675a)
const flax = color(0xa7a791)
const horn = color(0x352d24)
const poll = [-0.66, 0.754, 0]
const jawHinge = [-0.717, 0.569, 0]

// The long ears and bowed muzzle lead the visible contour. Past the
// saddle, the crowded bridge hides most of the croup and the far legs.
const profile = [
  [-0.922, 0.416, 0.414, 0.001],
  [-0.908, 0.462, 0.385, 0.05],
  [-0.881, 0.51, 0.358, 0.073],
  [-0.841, 0.593, 0.39, 0.079],
  [-0.794, 0.731, 0.447, 0.093],
  [-0.74, 0.834, 0.5, 0.107],
  [-0.68, 0.85, 0.529, 0.11],
  [-0.595, 0.837, 0.499, 0.111],
  [-0.505, 0.807, 0.444, 0.13],
  [-0.407, 0.778, 0.385, 0.159],
  [-0.318, 0.754, 0.315, 0.203],
  [-0.227, 0.78, 0.285, 0.229],
  [-0.122, 0.798, 0.261, 0.241],
  [0.0, 0.8, 0.247, 0.249],
  [0.174, 0.803, 0.253, 0.253],
  [0.314, 0.8, 0.292, 0.225],
  [0.422, 0.766, 0.311, 0.225],
  [0.525, 0.701, 0.367, 0.178],
  [0.602, 0.64, 0.41, 0.128],
  [0.639, 0.584, 0.446, 0.067],
  [0.657, 0.523, 0.52, 0.001],
]

function coat(x, y, z) {
  const hair = Math.sin(105 * (x + 0.29 * y) + 33 * z + 2.4 * Math.sin(25 * y - 6 * x))
  const mottle = fb(22 * x - 8 * y, 24 * y + 19 * z)
  const crest = bell((x + 0.578) / 0.184) * bell((y - 0.671 + 0.24 * (x + 0.57)) / 0.073)
  const tornStroke = 0.48 + 0.3 * hair + 0.3 * mottle
  const muzzle = bell((x + 0.879) / 0.065) * bell((y - 0.416) / 0.083)
  const breast = bell((x + 0.337) / 0.093) * bell((y - 0.46) / 0.145)
  const flank = bell((x - 0.123) / 0.4) * bell((y - 0.5) / 0.19)
  return coal
    .clone()
    .lerp(hide, 0.15 + 0.26 * flank + 0.19 * mottle)
    .lerp(grey, 0.34 * muzzle + 0.23 * breast + 0.63 * crest * tornStroke)
    .lerp(flax, 0.24 * crest * tornStroke * (z > 0 ? 1 : 0.75))
    .multiplyScalar(0.85 + 0.2 * y + 0.08 * hair + 0.12 * mottle)
}

function smoothProfile(i, steps) {
  const k = Math.min(profile.length - 2, Math.floor(i / steps))
  const t = i / steps - k
  const a = profile[Math.max(0, k - 1)]
  const b = profile[k]
  const c = profile[k + 1]
  const d = profile[Math.min(profile.length - 1, k + 2)]
  const dx = c[0] - b[0]
  return b.map((start, j) => {
    const end = c[j]
    const rise = (dx * (end - a[j])) / (c[0] - a[0])
    const fall = (dx * (d[j] - start)) / (d[0] - b[0])
    return mix(start, end, t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * rise - t * fall)
  })
}

function skin(m) {
  const steps = m.world.cpu ? 3 : 6
  const rows = Array.from({ length: (profile.length - 1) * steps + 1 }, (_, i) => smoothProfile(i, steps))
  return rings(
    m,
    rows.length,
    m.world.cpu ? 28 : 64,
    (i, a) => {
      const [x, top, bottom, radius] = rows[i]
      const up = Math.cos(a)
      const y = (top + bottom + (top - bottom) * up) / 2
      const cheek = bell((x + 0.748) / 0.054) * bell((y - 0.592) / 0.089)
      const tendon = bell((x + 0.45 + 0.41 * (y - 0.5)) / 0.12) * bell((y - 0.5) / 0.17)
      const blade = bell((x + 0.245 - 0.23 * (y - 0.5)) / 0.1) * bell((y - 0.55) / 0.15)
      const ribs = bell((x - 0.01) / 0.235) * bell((y - 0.43) / 0.133)
      const hip = bell((x - 0.424) / 0.139) * bell((y - 0.55) / 0.095)
      const hollow = bell((x - 0.278) / 0.113) * bell((y - 0.388) / 0.09)
      const z =
        radius *
        Math.sin(a) *
        (0.97 +
          0.081 * up +
          0.128 * cheek +
          0.11 * tendon +
          0.13 * blade +
          0.15 * hip -
          0.16 * hollow +
          0.021 * ribs * Math.cos(49 * x + 6.4 * y))
      return [x, y, z]
    },
    coat
  )
}

function taper(m, stations, dye, steps = 5, sides = 24) {
  const density = m.world.cpu ? Math.max(2, Math.ceil(steps / 2)) : steps
  const count = (stations.length - 1) * density
  const path = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  return sweep(
    m,
    Array.from({ length: count + 1 }, (_, i) => {
      const k = Math.min(stations.length - 2, Math.floor(i / density))
      const t = i / density - k
      return [
        ...path.getPoint(i / count).toArray(),
        mix(stations[k][3], stations[k + 1][3], t),
        mix(stations[k][4], stations[k + 1][4], t),
      ]
    }),
    dye,
    m.world.cpu ? Math.ceil(sides / 2) : sides
  )
}

const legs = [
  [
    [-0.257, 0.628, -0.121, 0.015, 0.017],
    [-0.264, 0.514, -0.137, 0.119, 0.096],
    [-0.248, 0.38, -0.161, 0.078, 0.066],
    [-0.267, 0.272, -0.167, 0.044, 0.048],
    [-0.292, 0.182, -0.171, 0.035, 0.032],
    [-0.277, 0.061, -0.175, 0.026, 0.029],
    [-0.295, 0.039, -0.176, 0.03, 0.031],
  ],
  [
    [-0.287, 0.665, 0.133, 0.011, 0.012],
    [-0.287, 0.552, 0.149, 0.122, 0.098],
    [-0.297, 0.407, 0.192, 0.092, 0.064],
    [-0.427, 0.28, 0.207, 0.05, 0.047],
    [-0.595, 0.185, 0.206, 0.04, 0.037],
    [-0.587, 0.132, 0.205, 0.037, 0.032],
    [-0.539, 0.077, 0.204, 0.027, 0.028],
    [-0.562, 0.06, 0.204, 0.027, 0.03],
  ],
  [
    [0.406, 0.666, -0.106, 0.017, 0.017],
    [0.408, 0.548, -0.133, 0.128, 0.103],
    [0.338, 0.389, -0.159, 0.101, 0.068],
    [0.492, 0.232, -0.176, 0.052, 0.039],
    [0.475, 0.127, -0.182, 0.028, 0.031],
    [0.432, 0.057, -0.184, 0.027, 0.027],
    [0.412, 0.039, -0.184, 0.03, 0.031],
  ],
  [
    [0.453, 0.693, 0.099, 0.013, 0.016],
    [0.457, 0.58, 0.124, 0.121, 0.098],
    [0.379, 0.409, 0.165, 0.107, 0.077],
    [0.514, 0.265, 0.178, 0.062, 0.051],
    [0.534, 0.176, 0.179, 0.031, 0.03],
    [0.523, 0.058, 0.182, 0.028, 0.026],
    [0.505, 0.039, 0.184, 0.03, 0.031],
  ],
]

function leg(m, stations, raised) {
  const [x, crown, z] = stations.at(-1)
  const floor = raised ? 0.021 : 0
  taper(
    m,
    stations,
    (a, y, c) => {
      const tendon = bell((a - x - 0.12 * y) / 0.036) * bell((y - 0.134) / 0.131)
      const ring = bell((y - crown - 0.013) / 0.012)
      return coat(a, y, c).lerp(grey, 0.18 * tendon + 0.21 * ring)
    },
    6
  )
  const sections = [
    [0.0, 0.0005, 0.0005],
    [0.001, 0.044, 0.033],
    [0.006, 0.047, 0.036],
    [0.015, 0.046, 0.034],
    [0.029, 0.04, 0.032],
    [0.04, 0.032, 0.03],
    [0.043, 0.002, 0.003],
  ]
  rings(
    m,
    sections.length,
    m.world.cpu ? 18 : 38,
    (i, a) => {
      const [h, fore, width] = sections[i]
      const heel = 1 - 0.14 * ease(Math.sin(a), 0, 1)
      return [x - 0.018 + 0.37 * h + fore * Math.sin(a) * heel, floor + h, z + Math.cos(a) * width]
    },
    (a, y, c) => {
      const edge = bell((y - floor - 0.008) / 0.003)
      const stria = 0.5 + 0.5 * Math.sin(190 * c + 51 * a)
      return horn
        .clone()
        .lerp(grey, 0.18 * stria + 0.16 * edge)
        .multiplyScalar(0.88 + 0.22 * fb(71 * a, 55 * c))
    }
  )
}

function mane(m, sample) {
  taper(
    m,
    [
      [-0.779, 0.787, 0.008, 0.003, 0.014],
      [-0.731, 0.835, 0.001, 0.022, 0.059],
      [-0.655, 0.841, 0.008, 0.024, 0.071],
      [-0.569, 0.82, 0.016, 0.017, 0.058],
      [-0.476, 0.792, 0.014, 0.023, 0.052],
      [-0.386, 0.766, 0.005, 0.016, 0.036],
      [-0.29, 0.762, 0.001, 0.013, 0.027],
      [-0.232, 0.782, 0.0, 0.002, 0.004],
    ],
    (x, y, z) => coat(x, y, z).lerp(hide, 0.22 + 0.16 * Math.sin(123 * x + 100 * z))
  )
  // Short uneven locks carry the slanted pale marks down the nearest neck.
  for (const side of [-1, 1]) {
    const count = m.world.cpu ? 8 : 18
    for (let i = 0; i < count; i++) {
      const at = i / (count - 1)
      const x = mix(-0.713, -0.452, at)
      const y = 0.772 - 0.125 * at
      const reach = (0.065 + 0.023 * Math.sin(9 * i)) * (1 - 0.24 * at)
      const points = [0, 0.28, 0.62, 1].map((p) => {
        const a = x + reach * (0.45 * p + 0.57 * p * p)
        const b = y - reach * (1.75 * p + 0.26 * p * p)
        return [a, b, side * (sample(a, b, 0.091) + 0.003 + 0.005 * Math.sin(Math.PI * p))]
      })
      const light = (side === 1 ? 1 : 0.67) * (0.24 + 0.29 * Math.sin(2.89 * i + 0.4) ** 2)
      m.curl(
        points,
        [0.001, 0.006 + 0.003 * Math.sin(i) ** 2, 0.004, 0.0004],
        (a, b, c) => coat(a, b, c).lerp(flax, light * bell((b - y + 0.059) / 0.057)),
        12,
        7
      )
    }
  }
}

function face(m, sample) {
  for (const side of [-1, 1]) {
    const depth = (x, y, lift = 0) => side * (sample(x, y, 0.07) + lift)
    const x = -0.769
    const y = 0.687
    const z = depth(x, y, 0.001)
    m.oval([x, y, z], [0.026, 0.014, 0.008], 0x302b20, [0, 0, -0.25], 18)
    m.oval([x - 0.001, y, z + 0.006 * side], [0.012, 0.009, 0.003], 0x665039, [0, 0, -0.28], 16)
    m.oval([x - 0.002, y + 0.001, z + 0.009 * side], [0.007, 0.004, 0.002], 0x14140e)
    m.oval([x - 0.005, y + 0.002, z + 0.01 * side], [0.002, 0.0015, 0.001], 0x8d816b)
    m.curl(
      [
        [x - 0.026, y - 0.002, depth(x - 0.026, y - 0.002, 0.002)],
        [x - 0.009, y + 0.012, z + 0.008 * side],
        [x + 0.011, y + 0.011, z + 0.006 * side],
        [x + 0.022, y - 0.006, depth(x + 0.022, y - 0.006, 0.003)],
      ],
      [0.001, 0.004, 0.004, 0.001],
      0x4b493d,
      16,
      7
    )

    const nostrilX = -0.887
    const nostrilY = 0.466
    const nostrilZ = depth(nostrilX, nostrilY, 0.002)
    m.oval([nostrilX, nostrilY, nostrilZ], [0.009, 0.015, 0.007], 0x1c1915, [0, side * 0.25, -0.44], 16)
    m.curl(
      [
        [-0.895, 0.451, depth(-0.895, 0.451, 0.003)],
        [-0.896, 0.467, depth(-0.896, 0.467, 0.007)],
        [-0.888, 0.481, depth(-0.888, 0.481, 0.006)],
        [-0.876, 0.478, depth(-0.876, 0.478, 0.002)],
      ],
      [0.0007, 0.003, 0.004, 0.001],
      0x554e40,
      13,
      7
    )

    const lip = [
      [-0.911, 0.413],
      [-0.885, 0.397],
      [-0.863, 0.417],
      [-0.843, 0.453],
    ]
    m.curl(
      lip.map(([a, b]) => [a, b, depth(a, b, 0.002)]),
      [0.001, 0.003, 0.0027, 0.0007],
      0x211d18,
      16,
      6
    )
    if (!m.world.cpu)
      for (let i = 0; i < 5; i++) {
        const a = -0.878 + i * 0.006
        const b = 0.392 + i * 0.006
        const c = depth(a, b)
        m.curl(
          [
            [a, b, c],
            [a - 0.009, b - 0.006, c + 0.013 * side],
            [a - 0.021, b - 0.014, c + 0.026 * side],
          ],
          [0.0007, 0.0005, 0.0001],
          0x665a46,
          6,
          5
        )
      }
  }
}

function jaw(m) {
  taper(
    m,
    [
      [-0.9, 0.375, 0, 0.001, 0.001],
      [-0.877, 0.376, 0, 0.018, 0.057],
      [-0.85, 0.398, 0, 0.025, 0.062],
      [-0.821, 0.438, 0, 0.029, 0.066],
      [-0.767, 0.493, 0, 0.047, 0.08],
      [-0.726, 0.538, 0, 0.045, 0.071],
      [-0.706, 0.565, 0, 0.001, 0.001],
    ],
    (x, y, z) => coat(x, y, z).lerp(hide, 0.2)
  )
}

const earBases = [
  [-0.735, 0.793, -0.061],
  [-0.753, 0.747, 0.059],
]
const earTips = [
  [-0.842, 0.979, -0.092],
  [-0.952, 0.998, 0.095],
]

function ear(m, i) {
  const base = earBases[i],
    tip = earTips[i]
  const side = i ? 1 : -1
  const top = tip[1] - base[1]
  const n = m.world.cpu ? 18 : 37
  const steps = m.world.cpu ? 10 : 24
  rings(
    m,
    steps,
    n,
    (j, a) => {
      const p = j / (steps - 1)
      const round = Math.sin(Math.PI * p) ** 0.88
      const width = (0.018 * (1 - p) + 0.026 * round) * (1 - 0.38 * p)
      const u = Math.sin(a)
      const opening = Math.max(0, Math.cos(a) * side)
      const cup = round * opening ** 5 * 0.02
      return [
        mix(base[0], tip[0], p ** 1.27) + width * u,
        base[1] + top * p + width * u * 0.28,
        mix(base[2], tip[2], p) + (0.011 * (1 - p) + 0.012 * round) * Math.cos(a) - side * cup,
      ]
    },
    (x, y, z, k) => {
      const p = Math.floor(k / n) / (steps - 1)
      const facing = Math.max(0, Math.cos(((k % n) * TAU) / n) * side)
      const rim = bell((facing - 0.58) / 0.12) * Math.sin(Math.PI * p)
      return coat(x, y, z)
        .lerp(hide, facing ** 4 * 0.71)
        .lerp(grey, rim * 0.43 + 0.13 * p)
        .multiplyScalar(0.94 + 0.08 * Math.sin(147 * x - 99 * y))
    }
  )
}

function tail(m) {
  taper(
    m,
    [
      [0.544, 0.629, -0.022, 0.007, 0.009],
      [0.609, 0.566, -0.048, 0.036, 0.03],
      [0.632, 0.486, -0.061, 0.029, 0.024],
      [0.622, 0.402, -0.068, 0.022, 0.02],
      [0.593, 0.31, -0.078, 0.018, 0.021],
      [0.564, 0.248, -0.09, 0.028, 0.027],
      [0.538, 0.197, -0.107, 0.016, 0.018],
      [0.523, 0.175, -0.112, 0.001, 0.002],
    ],
    (x, y, z) => coat(x, y, z).lerp(hide, 0.2 + 0.17 * Math.sin(225 * z + 62 * x)),
    7,
    24
  )
}

function anchor(parent, name, p) {
  const item = new Object3D()
  item.position.set(...p)
  item.name = name
  parent.add(item)
  return item
}

function limbNormals(part, sample) {
  const { position, normal } = part.geometry.attributes
  normal.setUsage(DynamicDrawUsage)
  const seam = []
  const width = 0.008
  const n = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    if (y < 0.335 || Math.abs(z) < 0.08) continue
    const surface = sample(x, y, NaN)
    const distance = Math.abs(Math.abs(z) - surface)
    if (!(distance < 0.046)) continue
    const dx = (sample(x + width, y, surface) - sample(x - width, y, surface)) / (2 * width)
    const dy = (sample(x, y + width, surface) - sample(x, y - width, surface)) / (2 * width)
    const strength = 0.9 * (1 - ease(distance, 0.007, 0.046)) * ease(y, 0.335, 0.385)
    seam.push([i, new Vector3(-dx, -dy, Math.sign(z)).normalize(), strength])
  }
  return () => {
    for (const [i, outward, strength] of seam) {
      n.fromBufferAttribute(normal, i).lerp(outward, strength).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    normal.needsUpdate = true
  }
}

function deform(part, region, finish) {
  const g = part.geometry
  const vertices = g.attributes.position
  vertices.setUsage(DynamicDrawUsage)
  const rest = vertices.array.slice()
  const moving = []
  const p = new Vector3()
  for (let i = 0; i < vertices.count; i++) {
    p.fromArray(rest, 3 * i)
    const weight = region(p)
    if (weight) moving.push([3 * i, weight])
  }
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.09
  return (shape) => {
    for (const [i, weight] of moving) {
      p.fromArray(rest, i)
      shape(p, weight)
      p.toArray(vertices.array, i)
    }
    vertices.needsUpdate = true
    g.computeVertexNormals()
    finish?.()
  }
}

export function longEars(w, root) {
  const animal = new Group()
  animal.name = 'Длинноухий верховой зверь'
  root.add(animal)
  const part = (name, sculpt, parent = animal, at = [0, 0, 0], origin = [0, 0, 0]) => {
    const m = new Model(w, 1462, 215, name)
    sculpt(m)
    for (const g of m.shapes) g.translate(-at[0], -at[1], -at[2])
    return mount(
      m,
      parent,
      at.map((a, i) => a - origin[i])
    )
  }

  let sample
  const coatMesh = part('Корпус, шея и морда', (m) => {
    sample = surfaceSampler(skin(m), 0.35, 0.83)
    mane(m, sample)
  })
  const head = part('Глаза и ноздри', (m) => face(m, sample), animal, poll)
  const mandible = part('Нижняя губа и челюсть', jaw, head, jawHinge, poll)
  const ears = earBases.map((b, i) =>
    part(i ? 'Ближнее ухо' : 'Дальнее ухо', (m) => ear(m, i), head, b, poll)
  )
  const raised = part('Подогнутая передняя нога', (m) => leg(m, legs[1], true))
  const planted = part('Опорные ноги', (m) => {
    for (const i of [0, 2, 3]) leg(m, legs[i], false)
  })
  const tailMesh = part('Прижатый хвост', tail)

  const mouth = anchor(mandible, 'Дыхание зверя', [-0.889 - jawHinge[0], 0.394 - jawHinge[1], 0])
  const seat = anchor(animal, 'Опора всадника', [0, 0.8, 0])
  const feet = legs.map((stations, i) => {
    const [x, , z] = stations.at(-1)
    return anchor(animal, `Копыто ${i + 1}`, [x - 0.018, i === 1 ? 0.021 : 0, z])
  })
  const bits = [-1, 1].map((side) =>
    anchor(head, side === 1 ? 'Ближний угол рта' : 'Дальний угол рта', [
      -0.843 - poll[0],
      0.453 - poll[1],
      0.077 * side,
    ])
  )
  animal.userData = { mouth, seat, feet, ears, bits, voiceCue: [period, 10.78] }

  const pivot = new Vector3(...poll)
  const bent = new Vector3()
  const raisedFoot = feet[1].position.clone()
  const flexNeck = deform(coatMesh, (p) => {
    const neck = 1 - ease(p.x, -0.66, -0.335)
    const ribs = bell((p.x - 0.074) / 0.26) * ease(p.y, 0.3, 0.44) * (1 - ease(p.y, 0.55, 0.72))
    return neck + ribs > 0.002 ? 1 : 0
  })
  const raisedNormals = limbNormals(raised, sample)
  raisedNormals()
  limbNormals(planted, sample)()
  const flexLeg = deform(raised, (p) => 1 - ease(p.y, 0.08, 0.435), raisedNormals)
  const swish = deform(tailMesh, (p) => 1 - ease(p.y, 0.19, 0.48))
  const centre = new Vector3()
  let previous = -Infinity
  let lastPhase = 0
  w.animate.push((t, eye) => {
    if (eye && t > previous && t - previous < 0.15) {
      const d = eye.distanceToSquared(animal.getWorldPosition(centre))
      if (d > 30 ** 2 || (d > 11 ** 2 && t - previous < 0.055)) return
    }
    previous = t
    const phase = MathUtils.euclideanModulo(t, period)
    if (phase === lastPhase) return
    lastPhase = phase
    const hear = pulse(phase, 4.16, 4.78, 5.76, 6.95)
    const rider = pulse(phase, 10.48, 10.73, 11.24, 12.18)
    const huff = pulse(phase, 10.67, 10.82, 10.96, 11.39)
    const lift = pulse(phase, 10.8, 11.29, 11.81, 13.04)
    const flick = pulse(phase, 15.23, 15.51, 15.76, 16.3)
    const breath = (1 - Math.cos((TAU * 4 * phase) / period)) * 0.5
    head.rotation.set(
      0.023 * hear,
      -0.032 * hear + 0.018 * rider,
      0.034 * rider - 0.025 * hear - 0.011 * breath
    )
    mandible.rotation.z = 0.113 * huff + 0.013 * breath
    ears[0].rotation.set(
      -0.17 * hear + 0.19 * rider,
      0.095 * hear - 0.2 * flick,
      -0.135 * hear + 0.08 * flick
    )
    ears[1].rotation.set(
      0.11 * hear - 0.15 * rider,
      0.17 * hear + 0.2 * flick,
      0.052 * hear - 0.105 * rider
    )
    flexNeck((p) => {
      const neck = 1 - ease(p.x, -0.66, -0.335)
      const rib = bell((p.x - 0.074) / 0.26) * ease(p.y, 0.3, 0.44) * (1 - ease(p.y, 0.55, 0.72))
      p.z *= 1 + 0.031 * rib * (0.76 * breath + 0.24 * huff)
      p.lerp(bent.copy(p).sub(pivot).applyQuaternion(head.quaternion).add(pivot), neck)
    })
    flexLeg((p, weight) => {
      p.x += 0.049 * weight * lift
      p.y += 0.055 * weight * lift
      p.z += 0.01 * weight * lift
    })
    feet[1].position.copy(raisedFoot)
    feet[1].position.x += 0.049 * lift
    feet[1].position.y += 0.055 * lift
    feet[1].position.z += 0.01 * lift
    swish((p, weight) => {
      p.y += 0.023 * weight * flick
      p.z += weight * (0.013 * breath + 0.046 * flick * Math.cos(9.0 * phase + 9.6 * p.y))
    })
  })
  return animal
}
