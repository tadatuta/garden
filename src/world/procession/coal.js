import { CatmullRomCurve3, DynamicDrawUsage, Group, MathUtils, Object3D, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const { lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const period = 21.8
const charcoal = color(0x211c1b)
const umber = color(0x4b392e)
const warm = color(0x8e6445)
const hide = color(0x2b211c)
const brass = color(0x654c34)
const muzzle = color(0x302826)
const poll = new Vector3(-0.718, 0.724, 0)

// The lowered profile and the round croup are legible in the paint. Below
// the saddle the dark mass merges with the bridge and the rest of the file.
const topline = [
  [-1.051, 0.494, 0.493, 0.001],
  [-1.045, 0.531, 0.475, 0.033],
  [-1.018, 0.573, 0.466, 0.057],
  [-0.975, 0.604, 0.474, 0.068],
  [-0.922, 0.637, 0.489, 0.065],
  [-0.861, 0.691, 0.517, 0.073],
  [-0.794, 0.743, 0.526, 0.103],
  [-0.725, 0.773, 0.521, 0.109],
  [-0.653, 0.786, 0.49, 0.1],
  [-0.56, 0.815, 0.421, 0.123],
  [-0.463, 0.856, 0.354, 0.16],
  [-0.369, 0.858, 0.319, 0.181],
  [-0.268, 0.818, 0.291, 0.207],
  [-0.141, 0.79, 0.287, 0.228],
  [0, 0.787, 0.292, 0.235],
  [0.155, 0.792, 0.328, 0.233],
  [0.275, 0.811, 0.367, 0.222],
  [0.406, 0.841, 0.337, 0.225],
  [0.521, 0.82, 0.34, 0.217],
  [0.62, 0.774, 0.366, 0.186],
  [0.704, 0.714, 0.425, 0.135],
  [0.759, 0.64, 0.477, 0.083],
  [0.784, 0.574, 0.508, 0.044],
  [0.792, 0.542, 0.541, 0.001],
]

function coat(x, y, z) {
  const n = fb(25 * x + 2 * y, 47 * y + 15 * z)
  const grain = Math.sin(267 * y + 94 * z + 30 * x + 4 * n)
  const curl = Math.sin(111 * y + 15 * z + 28 * Math.sin(3.2 * x - 1.7 * y))
  const shoulder = bell((x + 0.406 - 0.18 * (y - 0.63)) / 0.112) * bell((y - 0.703) / 0.151)
  const cheek = bell((x + 0.778) / 0.082) * bell((y - 0.629) / 0.084)
  const croup = bell((x - 0.495) / 0.164) * bell((y - 0.744) / 0.087)
  const flank = bell((x - 0.069) / 0.295) * bell((y - 0.518) / 0.107)
  const shade = bell((x + 0.639) / 0.138) * bell((y - 0.579) / 0.092)
  const reflection = (0.13 * shoulder + 0.1 * cheek + 0.16 * croup + 0.05 * flank) * (z > 0 ? 1 : 0.38)
  return charcoal
    .clone()
    .lerp(umber, 0.1 + 0.17 * n + 0.22 * shoulder + 0.19 * cheek + 0.15 * flank)
    .lerp(muzzle, 0.54 * bell((x + 1.027) / 0.07))
    .lerp(warm, reflection * (0.54 + 0.34 * curl ** 2 + 0.11 * grain))
    .multiplyScalar(0.86 + 0.08 * n + 0.05 * grain - 0.21 * shade)
}

function leather(x, y, z) {
  const grain = fb(84 * x + 44 * z, 72 * y)
  return hide
    .clone()
    .lerp(umber, 0.22 + 0.52 * grain)
    .multiplyScalar(0.87 + 0.09 * Math.sin(160 * y + 95 * x))
}

function skinSections(cpu) {
  const edge = new CatmullRomCurve3(
    topline.map(([x, top, bottom]) => new Vector3(x, top, bottom)),
    false,
    'catmullrom'
  )
  const steps = cpu ? 3 : 7
  const count = (topline.length - 1) * steps
  return Array.from({ length: count + 1 }, (_, i) => {
    const k = Math.min(topline.length - 2, Math.floor(i / steps))
    const { x, y: top, z: bottom } = edge.getPoint(i / count)
    return [x, top, bottom, lerp(topline[k][3], topline[k + 1][3], i / steps - k)]
  })
}

function skinPoint([x, top, bottom, width], angle) {
  const c = Math.cos(angle)
  const y = lerp(bottom, top, (1 + c) * 0.5)
  const jaw = bell((x + 0.779) / 0.076) * bell((y - 0.57) / 0.056)
  const channel = bell((x + 0.679) / 0.071) * bell((y - 0.584) / 0.047)
  const blade = bell((x + 0.394 - 0.26 * (y - 0.59)) / 0.113) * bell((y - 0.582) / 0.139)
  const hip = bell((x - 0.496) / 0.152) * bell((y - 0.549) / 0.13)
  const flank = bell((x - 0.274) / 0.105) * bell((y - 0.426) / 0.087)
  const rib = bell((x - 0.021) / 0.172) * bell((y - 0.49) / 0.12)
  const shaping = 0.17 * jaw - 0.19 * channel + 0.14 * blade + 0.17 * hip - 0.135 * flank
  const grain = 0.014 * rib * Math.sin(47 * x - 12 * y)
  return [x, y, width * Math.sin(angle) * (1 + 0.052 * c + shaping + grain)]
}

function sectionAt(sections, x) {
  const i = sections.findIndex((s) => s[0] >= x)
  const a = sections[i - 1],
    b = sections[i]
  const u = (x - a[0]) / (b[0] - a[0])
  return [x, lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]
}

function saddle(m, sections) {
  const n = m.world.cpu ? 18 : 34
  const bars = (from, to, open, thickness, dye) =>
    rings(
      m,
      n + 1,
      n,
      (j, a) => {
        const u = j / n
        const t = open ? 0.85 * Math.sin(a) * (0.8 + 0.2 * Math.sin(Math.PI * u)) : a
        const x = lerp(from, to, u) + 0.018 * (1 - Math.cos(t))
        const p = skinPoint(sectionAt(sections, x), t)
        const cushion = open ? 0.015 * bell((x - 0.02) / 0.105) * bell(t / 0.66) : 0
        const relief = (thickness + cushion) * Math.sin(Math.PI * u) ** 0.65
        p[1] += relief * Math.cos(t) * (open ? 0.94 + 0.06 * Math.cos(a) : 1)
        p[2] += relief * Math.sin(t)
        return p
      },
      dye
    )
  // Flat black leather breaks the back above the dock. The seat is shared
  // with the rider; the cutaway leaves his knees against the nearer flank.
  bars(-0.222, 0.241, true, 0.014, leather)
  bars(0.126, 0.164, false, 0.005, leather)
  for (const side of [-1, 1]) {
    const rim = Array.from({ length: 8 }, (_, i) => {
      const u = i / 7
      const a = side * (0.75 + 0.15 * Math.sin(Math.PI * u))
      const p = skinPoint(sectionAt(sections, lerp(-0.218, 0.23, u)), a)
      p[1] += 0.011
      p[2] += side * 0.009
      return p
    })
    m.curl(rim, [0.001, 0.002, 0.0028, 0.0027, 0.002, 0.0025, 0.0018, 0.001], leather, n, 6)
  }
}

function pliableTube(m, stations, dye, sides) {
  const steps = m.world.cpu ? 3 : 5
  const count = (stations.length - 1) * steps
  const path = new CatmullRomCurve3(
    stations.map((p) => new Vector3(...p)),
    false,
    'catmullrom'
  )
  const radius = new CatmullRomCurve3(
    stations.map(([, , , r, d], i) => new Vector3(i, r, d)),
    false,
    'catmullrom'
  )
  return sweep(
    m,
    Array.from({ length: count + 1 }, (_, i) => {
      const u = i / count
      const { y: r, z: d } = radius.getPoint(u)
      return [...path.getPoint(u).toArray(), Math.max(0.001, r), Math.max(0.001, d)]
    }),
    dye,
    m.world.cpu ? Math.ceil(sides / 2) : sides
  )
}

const stance = [
  { hind: false, side: -1, end: -0.363, lane: 0.145, stagger: 0.043 },
  { hind: false, side: 1, end: -0.489, lane: 0.184, stagger: -0.033 },
  { hind: true, side: -1, end: 0.602, lane: 0.153, stagger: 0.029 },
  { hind: true, side: 1, end: 0.464, lane: 0.19, stagger: -0.031 },
]

function legs(m, sample) {
  const n = new Vector3(),
    v = new Vector3()
  for (const { side, hind, end, lane, stagger } of stance) {
    const p = (x, y, z, w, d) => [x, y, side * z, w, d]
    const joints = hind
      ? [
          p(0.452, 0.755, 0.115, 0.004, 0.008),
          p(0.516, 0.643, 0.133, 0.135, 0.111),
          p(0.481, 0.524, 0.151, 0.141, 0.097),
          p(0.381 + stagger * 0.4, 0.403, lane, 0.082, 0.064),
          p(0.421 + stagger, 0.327, lane, 0.057, 0.052),
          p(0.548 + stagger, 0.22, lane, 0.039, 0.036),
          p(0.554 + stagger, 0.174, lane, 0.029, 0.032),
          p(end + 0.018, 0.103, lane, 0.024, 0.026),
        ]
      : [
          p(-0.333, 0.751, 0.102, 0.004, 0.007),
          p(-0.386, 0.634, 0.111, 0.113, 0.091),
          p(-0.438, 0.515, 0.123, 0.081, 0.082),
          p(-0.369 + stagger, 0.393, lane - 0.02, 0.071, 0.056),
          p(-0.447 + stagger, 0.281, lane - 0.009, 0.048, 0.041),
          p(-0.453 + stagger, 0.238, lane, 0.04, 0.036),
          p(-0.446 + stagger, 0.179, lane, 0.03, 0.027),
          p(end + 0.02, 0.102, lane, 0.029, 0.028),
        ]
    joints.push(
      p(end + 0.014, 0.073, lane, 0.034, 0.033),
      p(end, 0.046, lane, 0.031, 0.033),
      p(end - 0.016, 0.03, lane, 0.021, 0.024)
    )
    const limb = pliableTube(
      m,
      joints,
      (x, y, z) => {
        const tendon = bell((x - end + 0.011) / 0.022) * bell((y - 0.15) / 0.092)
        return coat(x, y, z)
          .lerp(charcoal, 0.52 * (1 - smoothstep(y, 0.09, 0.42)))
          .lerp(umber, 0.17 * tendon)
      },
      26
    )
    const { position, normal } = limb.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      if (y < 0.32 || side * z < 0.055) continue
      const skin = sample(x, y, NaN)
      const gap = Math.abs(skin - side * z)
      if (!(gap < 0.041)) continue
      const dx = sample(x + 0.008, y, skin) - sample(x - 0.008, y, skin)
      const dy = sample(x, y + 0.008, skin) - sample(x, y - 0.008, skin)
      n.set(-dx, -dy, side * 0.016).normalize()
      v.fromBufferAttribute(normal, i)
        .lerp(n, 0.91 * (1 - smoothstep(gap, 0.004, 0.041)))
        .normalize()
      normal.setXYZ(i, v.x, v.y, v.z)
    }
    const hoof = [
      [0, 0.001, 0.001],
      [0, 0.053, 0.037],
      [0.006, 0.054, 0.038],
      [0.017, 0.05, 0.036],
      [0.036, 0.037, 0.032],
      [0.05, 0.027, 0.028],
      [0.052, 0.001, 0.001],
    ]
    rings(
      m,
      hoof.length,
      m.world.cpu ? 20 : 36,
      (i, a) => {
        const [y, length, width] = hoof[i]
        const toe = Math.sin(a)
        return [
          end - 0.024 + 0.56 * y + length * toe * (1 - 0.23 * Math.max(0, toe)),
          y,
          side * lane + width * Math.cos(a),
        ]
      },
      (x, y, z) => {
        const wall = 0.1 * Math.sin(146 * x + 190 * z + 6 * y) ** 2
        const rim = 0.21 * bell((y - 0.01) / 0.006)
        return charcoal
          .clone()
          .lerp(umber, 0.19 + wall + rim)
          .multiplyScalar(0.77)
      }
    )
  }
}

function mane(m, sections) {
  const spine = [
    [-0.797, 0.744, -0.007, 0.004, 0.011],
    [-0.736, 0.776, 0.002, 0.014, 0.029],
    [-0.655, 0.786, -0.01, 0.017, 0.032],
    [-0.566, 0.816, -0.014, 0.018, 0.028],
    [-0.479, 0.85, -0.009, 0.016, 0.026],
    [-0.408, 0.86, 0.002, 0.011, 0.019],
    [-0.349, 0.852, 0.008, 0.004, 0.008],
  ]
  const hair = (x, y, z) =>
    charcoal.clone().lerp(umber, 0.15 + 0.24 * Math.sin(128 * z + 38 * y + 24 * x) ** 2)
  pliableTube(m, spine, hair, 22)
  const n = m.world.cpu ? 9 : 23
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const x = lerp(-0.748, -0.436, u) + 0.006 * Math.sin(i * 2.4)
    const lock = (0.31 + 0.42 * Math.sin(Math.PI * u) + 0.18 * Math.sin(7.6 * i)) * (i % 4 ? 1 : -0.74)
    const path = [0, 0.34, 0.72, 1].map((t) => {
      const p = skinPoint(sectionAt(sections, x + (0.024 + 0.037 * u) * t * t), lock * t)
      p[1] += 0.008 * (1 - t) + 0.004 * Math.sin(Math.PI * t)
      p[2] += 0.002 * Math.sign(lock) * t
      return p
    })
    m.curl(path, [0.0048, 0.0047, 0.0024, 0.0004], hair, 11, 7)
  }
  pliableTube(
    m,
    [
      [-0.724, 0.767, 0.015, 0.006, 0.016],
      [-0.766, 0.768, 0.024, 0.014, 0.025],
      [-0.806, 0.745, 0.03, 0.012, 0.022],
      [-0.839, 0.716, 0.038, 0.004, 0.01],
      [-0.867, 0.692, 0.048, 0.001, 0.002],
    ],
    hair,
    18
  )
}

function ear(m, side) {
  const near = side === 1
  const p = (x, y, z) => [x, y, side * z]
  const sections = near
    ? [
        [0.005, -0.012, 0.001, 0.021, 0.02],
        [0.009, 0.024, 0.014, 0.029, 0.023],
        [0.025, 0.057, 0.031, 0.023, 0.016],
        [0.047, 0.088, 0.044, 0.015, 0.011],
        [0.06, 0.105, 0.052, 0.007, 0.006],
        [0.066, 0.113, 0.056, 0.001, 0.001],
      ]
    : [
        [0, -0.012, -0.002, 0.019, 0.019],
        [-0.007, 0.024, 0.01, 0.029, 0.021],
        [-0.011, 0.063, 0.023, 0.021, 0.017],
        [-0.018, 0.097, 0.036, 0.014, 0.011],
        [-0.023, 0.115, 0.046, 0.006, 0.005],
        [-0.026, 0.122, 0.048, 0.001, 0.001],
      ]
  pliableTube(
    m,
    sections.map(([x, y, z, r, d]) => [...p(x, y, z), r, d]),
    (x, y, z) => {
      const inner = bell((y - 0.066) / 0.045) * bell((x - (near ? 0.001 + y * 0.5 : -0.017)) / 0.022)
      const edge = smoothstep(-x, near ? -0.034 : 0.025, near ? -0.013 : 0.035)
      return charcoal
        .clone()
        .lerp(umber, 0.33 * inner + 0.12 * edge)
        .multiplyScalar(0.85 + 0.11 * Math.sin(128 * z + 79 * y) ** 2)
    },
    24
  )
  const fold = near
    ? [p(-0.015, 0.021, 0.013), p(0.001, 0.051, 0.03), p(0.022, 0.08, 0.044), p(0.055, 0.104, 0.051)]
    : [p(-0.008, 0.025, 0.005), p(-0.027, 0.055, 0.018), p(-0.03, 0.093, 0.03), p(-0.028, 0.112, 0.044)]
  m.curl(fold, [0.002, 0.005, 0.003, 0.001], 0x201b19, 16, 8)
}

function facePoint(sample, side, x, y, lift = 0) {
  return [x, y, side * (sample(x, y, 0.035) + lift)]
}

function eye(m, sample, side, x, y) {
  const n = m.world.cpu ? 20 : 40
  const p = (a, b, lift) => facePoint(sample, side, x + a, y + b, lift)
  const orbit = (i, a) => {
    const r = i / 12
    const dx = -side * 0.025 * Math.cos(a) * r
    const dy = 0.011 * Math.sin(a) * (1 - 0.38 * Math.abs(Math.cos(a))) * r - 0.18 * dx
    return p(dx, dy, 0.0008 + 0.0053 * (1 - r * r))
  }
  const deep = color(0x0e0b0a),
    iris = color(0x4b3021),
    rim = color(0x2a211c)
  rings(m, 13, n, orbit, (a, b) => {
    const dx = a - x,
      dy = b - y
    const pupil = bell((dx + 0.006) / 0.009) * bell((dy - 0.001) / 0.0038)
    const ochre = bell((dx + 0.007) / 0.013) * bell((dy + 0.001) / 0.009)
    return deep
      .clone()
      .lerp(rim, 0.28)
      .lerp(iris, 0.68 * ochre * (1 - 0.95 * pupil))
  })
  m.oval(
    p(-0.011, 0.004, 0.0061),
    [0.0027, 0.0016, 0.0012],
    side > 0 ? 0xa77d4c : 0x65473a,
    [0, 0, -0.16],
    12
  )
  for (const v of [-1, 1]) {
    const points = Array.from({ length: 9 }, (_, i) => {
      const s = i / 4 - 1,
        dx = 0.024 * s
      return p(dx, v * 0.012 * Math.sqrt(1 - s * s) * (1 - 0.38 * Math.abs(s)) - 0.18 * dx, 0.0026)
    })
    m.curl(
      points,
      [0.0005, 0.0017, 0.0021, 0.0025, 0.0027, 0.0026, 0.0021, 0.0013, 0.0005],
      (a, b, c) => coat(a, b, c).lerp(umber, v > 0 ? 0.22 : 0.07),
      22,
      7
    )
  }
}

function nostril(m, sample, side, x, y) {
  const p = (dx, dy, lift = 0) => facePoint(sample, side, x + dx, y + dy, lift)
  const n = m.world.cpu ? 16 : 32
  rings(
    m,
    10,
    n,
    (i, a) => {
      const r = i / 9,
        c = -side * r * Math.cos(a)
      return p(0.018 * c, 0.011 * r * Math.sin(a) + 0.01 * c, 0.0006 + 0.003 * r)
    },
    (a, b, c) =>
      charcoal
        .clone()
        .lerp(coat(a, b, c), smoothstep(Math.abs(a - x), 0.011, 0.018))
        .multiplyScalar(0.38)
  )
  m.curl(
    [
      p(-0.017, -0.012),
      p(-0.016, -0.005, 0.003),
      p(-0.003, 0.006, 0.005),
      p(0.011, 0.014, 0.003),
      p(0.023, 0.013),
    ],
    [0.0008, 0.003, 0.005, 0.003, 0.001],
    (a, b, c) => coat(a, b, c).lerp(umber, 0.17),
    18,
    8
  )
}

function muzzleLines(m, sample) {
  for (const side of [-1, 1]) {
    const p = (x, y, lift) => facePoint(sample, side, x, y, lift)
    m.curl(
      [
        p(-1.047, 0.495),
        p(-1.026, 0.491, 0.002),
        p(-0.99, 0.49, 0.003),
        p(-0.963, 0.499, 0.002),
        p(-0.936, 0.52),
      ],
      [0.001, 0.003, 0.0026, 0.0029, 0.001],
      0x171312,
      25,
      7
    )
    m.curl(
      [p(-1.042, 0.485), p(-1.021, 0.482, 0.002), p(-0.995, 0.48, 0.002), p(-0.969, 0.49)],
      [0.001, 0.0033, 0.003, 0.001],
      (x, y, z) => coat(x, y, z).lerp(warm, 0.08),
      19,
      7
    )
    if (m.world.cpu) continue
    for (let j = 0; j < 5; j++) {
      const x = -1.029 + 0.01 * j,
        y = 0.505 - 0.0025 * j
      const z = p(x, y, 0.001)[2]
      m.curl(
        [
          [x, y, z],
          [x - 0.008, y - 0.004, z + side * 0.008],
          [x - 0.019, y - 0.011, z + side * 0.014],
        ],
        [0.0007, 0.00055, 0.0001],
        0x4c3b2e,
        7,
        5
      )
    }
  }
}

function bridle(m, sample, sections, bits) {
  const stitched = (angle, across) => {
    const points = Array.from({ length: 9 }, (_, i) => {
      const a = angle * (i / 4 - 1)
      const p = skinPoint(sectionAt(sections, across(a)), a)
      p[1] += 0.0028 * Math.cos(a)
      p[2] += 0.0028 * Math.sin(a)
      return p
    })
    m.curl(points, [0.004, 0.005, 0.004], leather, 24, 7)
  }
  stitched(0.54, (a) => -0.784 + 0.008 * (0.54 - Math.abs(a)))
  stitched(1.76, (a) => -0.935 + 0.083 * (Math.abs(a) / 1.76) ** 1.24)
  for (const side of [-1, 1]) {
    const p = (x, y, lift = 0.005) => facePoint(sample, side, x, y, lift)
    const cheek = [
      p(-0.786, 0.735),
      p(-0.778, 0.693),
      p(-0.794, 0.648),
      p(-0.831, 0.606),
      p(-0.886, 0.562),
      p(-0.937, 0.527),
    ]
    const n = m.world.cpu ? 18 : 30
    const path = new CatmullRomCurve3(
      cheek.map((v) => new Vector3(...v)),
      false,
      'catmullrom'
    )
    const band = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1)
      const at = path.getPoint(t)
      return [...p(at.x, at.y, 0.0045), 0.009 * (0.75 + 0.25 * Math.sin(Math.PI * t)), 0.0037]
    })
    sweep(m, band, leather, 12)
    // The far ring is supplied by the rein fitting.
    if (side > 0) m.ring(bits[1], 0.012, 0.0025, brass, [0, 0, 0], n)
    m.oval(p(-0.839, 0.598, 0.009), [0.007, 0.008, 0.0025], 0x67513d, [0, side * 0.21, -0.5], 14)
  }
}

function tail(m) {
  const path = [
    [0.662, 0.717, -0.028, 0.012, 0.018],
    [0.723, 0.677, -0.04, 0.027, 0.031],
    [0.789, 0.61, -0.053, 0.039, 0.042],
    [0.839, 0.529, -0.063, 0.051, 0.046],
    [0.871, 0.432, -0.06, 0.056, 0.048],
    [0.894, 0.341, -0.047, 0.045, 0.041],
    [0.936, 0.269, -0.039, 0.031, 0.034],
    [0.995, 0.221, -0.043, 0.022, 0.024],
    [1.043, 0.194, -0.053, 0.012, 0.018],
    [1.078, 0.179, -0.061, 0.001, 0.002],
  ]
  const paint = (x, y, z) => {
    const n = fb(22 * x + 17 * y, 62 * z)
    const hairs = Math.sin(286 * z + 16 * y + 34 * x + 3 * n)
    const crest = bell((x - 0.885 + 0.42 * (y - 0.394)) / 0.035) * bell((y - 0.45) / 0.3)
    return charcoal
      .clone()
      .lerp(umber, 0.16 + 0.41 * crest + 0.18 * hairs ** 4)
      .multiplyScalar(0.79 + 0.24 * n)
  }
  pliableTube(m, path, paint, 36)
  const n = m.world.cpu ? 5 : 12
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1)
    const z = -0.098 + 0.072 * f
    const turn = Math.sin(i * 2.2)
    m.curl(
      [
        [0.827 + 0.038 * f, 0.495 - 0.073 * f, z],
        [0.887 + 0.025 * f, 0.353, z + 0.008 * turn],
        [0.942 + 0.028 * f, 0.258 - 0.042 * f, z + 0.013 * turn],
        [1.014 + 0.05 * f, 0.202 - 0.032 * f, z + 0.021 * turn],
      ],
      [0.004, 0.006, 0.004, 0.0008],
      paint,
      19,
      7
    )
  }
}

function mark(parent, name, point) {
  const child = new Object3D()
  child.position.fromArray(point)
  child.name = name
  parent.add(child)
  return child
}

function supple(mesh, weights, margin) {
  const g = mesh.geometry
  const p = g.attributes.position.setUsage(DynamicDrawUsage)
  const rest = p.array.slice()
  const affected = []
  for (let i = 0; i < p.count; i++) {
    const w = weights(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2])
    if (w) affected.push([i, w])
  }
  g.computeBoundingSphere()
  g.boundingSphere.radius += margin
  const v = new Vector3()
  return (pose) => {
    for (const [i, weight] of affected) {
      v.fromArray(rest, 3 * i)
      pose(v, weight)
      p.setXYZ(i, v.x, v.y, v.z)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
}

export function coal(w, root) {
  const animal = new Group()
  animal.name = 'Вороной в конце моста'
  root.add(animal)
  const part = (name, model, parent = animal, pivot = [0, 0, 0], origin = pivot) => {
    const m = new Model(w, 1512, 224, name)
    model(m)
    if (pivot.some(Boolean)) for (const g of m.shapes) g.translate(-pivot[0], -pivot[1], -pivot[2])
    return mount(m, parent, origin)
  }
  const sections = skinSections(w.cpu)
  let sample
  const trunk = part('Вороная шкура и грива', (m) => {
    sample = surfaceSampler(
      rings(m, sections.length, w.cpu ? 32 : 68, (i, a) => skinPoint(sections[i], a), coat),
      0.28,
      0.87
    )
    mane(m, sections)
  })
  part('Седло и подпруга вороного', (m) => saddle(m, sections))
  part('Четыре ноги вороного', (m) => legs(m, sample))
  const tailMesh = part('Низкий хвост вороного', tail)
  const head = mark(animal, 'Затылок вороного', poll.toArray())
  const local = (p) => p.map((v, i) => v - poll.getComponent(i))
  const skullParts = (name, model) => part(name, model, head, poll.toArray(), [0, 0, 0])
  const bitPoints = [-1, 1].map((side) => facePoint(sample, side, -0.936, 0.525, 0.012))
  skullParts('Налобник и удила вороного', (m) => bridle(m, sample, sections, bitPoints))
  const lips = skullParts('Губы вороного', (m) => muzzleLines(m, sample))
  const sides = [-1, 1]
  const ears = sides.map((side) => {
    const x = side > 0 ? -0.691 : -0.734
    const p = local([x, 0.749, 0.063 * side])
    return part(
      side > 0 ? 'Ближнее ухо вороного' : 'Дальнее ухо вороного',
      (m) => ear(m, side),
      head,
      [0, 0, 0],
      p
    )
  })
  const eyes = sides.map((side) => {
    const x = -0.819 + 0.004 * side,
      y = 0.676
    return part(
      side > 0 ? 'Ближнее веко вороного' : 'Дальнее веко вороного',
      (m) => eye(m, sample, side, x, y),
      head,
      [x, y, 0],
      local([x, y, 0])
    )
  })
  const nostrils = sides.map((side) => {
    const x = -1.013,
      y = 0.528
    return part(
      side > 0 ? 'Ближняя ноздря вороного' : 'Дальняя ноздря вороного',
      (m) => nostril(m, sample, side, x, y),
      head,
      [x, y, 0],
      local([x, y, 0])
    )
  })
  const bits = sides.map((side, i) =>
    mark(head, side > 0 ? 'Ближний угол рта' : 'Дальний угол рта', local(bitPoints[i]))
  )
  const feet = stance.map(({ side, end, lane }, i) =>
    mark(animal, `Копыто вороного ${i + 1}`, [end - 0.024, 0, side * lane])
  )
  const mouth = mark(head, 'Выдох вороного', local([-1.038, 0.497, 0.01]))
  const seat = mark(animal, 'Опора последнего всадника', [0, 0.8, 0])
  animal.userData = {
    seat,
    feet,
    ears,
    mouth,
    bits,
    harness: bits[1],
    voiceCue: [period, 4.6],
    harnessCue: [period, 3.9],
  }

  const neck = (x) => 1 - smoothstep(x, -0.724, -0.451)
  const flank = (x, y) => bell((x + 0.051) / 0.157) * pulse(y, 0.32, 0.42, 0.53, 0.656)
  const skin = supple(trunk, (x, y) => (neck(x) || flank(x, y) > 0.006 ? 1 : 0), 0.16)
  const wag = supple(tailMesh, (_, y) => 1 - smoothstep(y, 0.207, 0.689), 0.08)
  const hinge = supple(lips, (x) => 1 - smoothstep(x + poll.x, -1.011, -0.94), 0.025)
  const moved = new Vector3(),
    centre = new Vector3()
  let previous = -Infinity,
    lastPhase = -1
  w.animate.push((time, eyePosition) => {
    if (eyePosition && time > previous && time - previous < 0.15) {
      const distance = eyePosition.distanceToSquared(animal.getWorldPosition(centre))
      if (distance > 900 || (distance > 121 && time - previous < 0.052)) return
    }
    previous = time
    const t = MathUtils.euclideanModulo(time, period)
    if (t === lastPhase) return
    lastPhase = t
    const pull = pulse(t, 3.27, 3.9, 4.03, 4.49)
    const release = pulse(t, 4.21, 4.6, 4.79, 5.46)
    const listen = pulse(t, 9.96, 10.79, 11.8, 13.17)
    const shake = pulse(t, 14.13, 14.49, 14.76, 15.51)
    const breath = (1 - Math.cos((TAU * 4 * t) / period)) / 2
    const blink = Math.max(
      pulse(t, 4.28, 4.39, 4.42, 4.55),
      pulse(t, 12.12, 12.25, 12.28, 12.44),
      pulse(t, 18.91, 19, 19.04, 19.19)
    )
    let towards = 1
    if (eyePosition) {
      const distance = eyePosition.distanceToSquared(animal.getWorldPosition(centre))
      const localZ = animal.worldToLocal(moved.copy(eyePosition)).z
      towards = lerp(MathUtils.clamp(localZ / 0.9, -1, 1), 1, smoothstep(distance, 20, 52))
    }
    head.rotation.set(
      0.047 * shake,
      0.094 * listen * towards - 0.024 * pull,
      0.092 * pull - 0.051 * release - 0.016 * listen
    )
    head.position
      .copy(poll)
      .add(
        moved.set(
          0.028 * pull - 0.015 * release,
          0.046 * pull - 0.021 * release,
          0.014 * listen * towards
        )
      )
    ears[0].rotation.set(-0.23 * pull + 0.31 * shake, 0.19 * listen, 0.21 * pull - 0.18 * listen)
    ears[1].rotation.set(0.16 * pull - 0.22 * shake, -0.12 * listen, 0.27 * pull + 0.08 * release)
    for (const lid of eyes) lid.scale.y = 1 - 0.92 * blink
    for (const nose of nostrils) {
      nose.scale.x = 1 + 0.056 * release
      nose.scale.y = 1 + 0.18 * release + 0.035 * breath
    }
    mouth.position.y = 0.497 - poll.y - 0.008 * release
    hinge((p, weight) => {
      if (p.y + poll.y < 0.49) p.y -= 0.005 * weight * release
    })
    skin((p) => {
      p.z *= 1 + 0.032 * flank(p.x, p.y) * (0.68 * breath + 0.32 * release)
      p.lerp(moved.copy(p).sub(poll).applyQuaternion(head.quaternion).add(head.position), neck(p.x))
    })
    wag((p, weight) => {
      p.z += weight * (0.061 * shake - 0.016 * release + 0.014 * breath)
      p.y += weight * (0.029 * shake + 0.011 * release)
    })
  })
  return animal
}
