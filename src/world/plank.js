import { modelTrunk, modelJoint } from './figurePlanes.js'
import * as T from 'three'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { hand, foot } from './extremities.js'
import { sitter as studyHead } from './sitter.js'
import { assign, bind, palette, pivot, pulse } from './rig.js'
import { expression } from './acting.js'
import { placeParts, rings, sweep, join } from './sculpt.js'

// At (1687,510) in tiles 126/127 and 142/143. Anchor the short end on
// the flat rail pad on the right launch rather than on the painted horizon.
const u = 1631.596,
  v = 517.51,
  y = 0.78185,
  tilt = -0.092,
  yaw = -0.333
const period = 19.7
const iron = 0x393839,
  pale = 0xd0cdb3
const { sin, cos, PI } = Math
const bell = (a, b = 0) => Math.exp(-a * a - b * b)
const linen = (x, y, z) =>
  color(0xbcbdb1)
    .lerp(color(0xf0edcf), clamp(0.27 + 0.61 * x - 0.37 * z))
    .multiplyScalar(0.91 + 0.08 * cos(72 * x + 21 * z + 8 * y) + 0.032 * sin(113 * z + 39 * x))
const timber = (x, y, z) =>
  color(0x645e51).multiplyScalar(
    0.8 +
      0.13 * cos(y * 86 - 9 * x) +
      0.11 * sin(z * 110 + x * 4) +
      0.062 * cos(z * 304 + 17 * x) +
      0.09 * cos(13 * x)
  )
const steel = (x, y, z) =>
  color(0x585754).lerp(color(0xd9d5bb), clamp(0.34 - 0.33 * cos(z * 94 - 23 * x + 7 * y)))

function oak(m) {
  const sections = [
    [-0.153, 0.117, 0.04],
    [-0.141, 0.124, 0.037],
    [-0.083, 0.127, 0.037],
    [0, 0.134, 0.037],
    [0.138, 0.147, 0.037],
    [0.155, 0.149, 0.008],
    [0.175, 0.15, 0.003],
    [0.35, 0.153, 0],
    [0.597, 0.155, -0.002],
    [0.838, 0.158, 0],
    [1.054, 0.156, 0.002],
    [1.259, 0.154, 0.002],
    [1.52, 0.15, 0],
    [1.76, 0.145, 0.001],
    [1.839, 0.14, 0.001],
    [1.866, 0.137, 0.006],
  ]
  const profile = [
    [0, 1],
    [0.87, 1],
    [0.96, 0.98],
    [1, 0.89],
    [1, 0.133],
    [0.94, 0.022],
    [0.88, 0],
    [0, 0],
    [-0.88, 0],
    [-0.96, 0.022],
    [-1, 0.136],
    [-1, 0.908],
    [-0.955, 0.985],
    [-0.87, 1],
  ]
  const n = profile.length
  rings(
    m,
    sections.length,
    n,
    (j, t) => {
      const [x, h, b] = sections[j],
        [z, f] = profile[Math.round((t * n) / (2 * PI))]
      return [x, b + f * (0.084 - b), h * z]
    },
    timber
  )
  // Close the sawn ends with shallow, dark end grain.
  for (const [x, h, b] of [sections[0], sections.at(-1)])
    m.box([x, (b + 0.084) / 2, 0], [0.006, 0.078 - b, (0.269 * h) / 0.14], timber)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const h = 0.02 + i * 0.019
      const grain = sections.slice(6).map(([x, b]) => [x, h + 0.003 * sin(7 * x + i), b * d])
      m.curl(grain, [0.001, 0.002, 0.001], i === 1 ? 0x978767 : 0x38332b, 23, 5)
    }
    m.rod([0.046, 0.067, 0.061 * d], [0.046, 0.085, 0.061 * d], 0.012, 0.011, iron, 10)
    m.rod([1.76, 0.057, 0.072 * d], [1.76, 0.085, 0.072 * d], 0.006, 0.007, iron, 10)
  }
  // A recessed heel rests flat while the top of the plank slopes. The
  // narrow tenon sits inside the flattened pad, clear of the round gunwale.
  m.box([0, 0.03085, 0.055], [0.076, 0.061, 0.08], timber, [0, 0, -tilt])
  m.box([0.217, 0.001, 0], [0.119, 0.012, 0.155], iron)
  // The thin hook is not a painted line. Carry its loop back through the
  // iron eye at the bottom of the plank, with a hooked point facing up.
  m.rod([1.264, -0.051, 0.062], [1.264, 0.024, 0.062], 0.013, 0.016, iron)
  m.ring([1.264, -0.076, 0.062], 0.031, 0.008, iron, [0, PI / 2, 0], 20)
}

function hook(w, board) {
  const m = new Model(w, u, v, 'Крюк под скамьёй')
  m.curl(
    [
      [0.027, -0.012, 0],
      [0.011, 0.023, 0],
      [-0.021, 0.004, 0],
      [-0.015, -0.046, 0],
      [-0.069, -0.115, 0],
      [-0.122, -0.209, 0.019],
      [-0.111, -0.268, 0.026],
      [-0.067, -0.301, 0.023],
      [-0.009, -0.302, 0.015],
      [0.028, -0.261, 0],
      [0.034, -0.238, 0],
    ],
    [0.003, 0.009, 0.011, 0.013, 0.013, 0.011, 0.009, 0.007, 0.005, 0.004, 0.0003],
    steel,
    45,
    9
  )
  const o = m.place()
  board.add(o)
  o.position.set(1.264, -0.102, 0.062)
  return o
}

function leg(m, d, colour, covered = false) {
  const x = d * 0.089
  const ankle = [x + 0.035, -0.297, -0.377 + d * 0.051]
  const path = [
    [x, 0.115, -0.014, 0.09, 0.083],
    [x, 0.113, -0.085, 0.082, 0.094],
    [x + 0.025, 0.122, -0.205, 0.073, 0.088],
    [x + 0.048, 0.126, -0.315, 0.064, 0.072],
    [x + 0.06, 0.102, -0.38, 0.067, 0.064],
    [x + 0.056, 0.053, -0.406, 0.059, 0.059],
    [x + 0.051, -0.029, -0.39, 0.055, 0.062],
    [x + 0.044, -0.102, -0.389 + d * 0.014, 0.049, 0.053],
    [x + 0.032, -0.226, -0.379 + d * 0.04, 0.035, 0.042],
    [...ankle, 0.032, 0.038],
    [ankle[0], ankle[1] - 0.039, ankle[2], 0.021, 0.026],
  ]
  const joint = d === 1 ? 16 : 17
  // Inside the robe the knee is carried by the linen folds. Only the
  // shins below the hem need a second surface.
  const thigh = sweep(m, covered ? path.slice(6) : path, colour, m.world.cpu ? 15 : 24, [1, 0, 0])
  if (!covered) modelJoint(thigh, m.world.cpu ? 15 : 24, 4, true)
  bind(thigh, 0, joint, (_, h, z) => clamp((0.126 - h) / 0.145) * clamp((-z - 0.17) / 0.176))
  const first = m.shapes.length
  foot(m, [0, 0, 0], false, -d, colour)
  placeParts(m, first, ankle, [0.61, PI - 0.116 * d, 0])
  assign(m, first, joint)
}

// The rounded shoulders are above a narrower, turned lumbar section.
// A little elevation on the near scapula catches the reflected firelight.
function back(m) {
  const skin = 0x9b6745
  const course = [
    [0.0008, 0.008, 0.008, 0.007, 0.016],
    [0.001, 0.107, 0.061, 0.006, 0.017],
    [0.006, 0.135, 0.079, 0.005, 0.019],
    [0.018, 0.159, 0.092, 0.006, 0.019],
    [0.042, 0.172, 0.101, 0.006, 0.016],
    [0.071, 0.178, 0.109, 0.005, 0.013],
    [0.096, 0.177, 0.116, 0.005, 0.009],
    [0.13, 0.169, 0.114, 0.004, 0.008],
    [0.17, 0.152, 0.108, 0.004, 0.003],
    [0.227, 0.121, 0.088, 0.013, 0.007],
    [0.285, 0.114, 0.092, 0.025, 0.004],
    [0.357, 0.126, 0.103, 0.031, -0.004],
    [0.421, 0.15, 0.11, 0.047, -0.029],
    [0.49, 0.179, 0.123, 0.074, -0.061],
    [0.553, 0.189, 0.111, 0.087, -0.101],
    [0.606, 0.159, 0.089, 0.093, -0.124],
    [0.646, 0.092, 0.071, 0.113, -0.132],
    [0.68, 0.059, 0.065, 0.127, -0.135],
    [0.73, 0.053, 0.059, 0.137, -0.152],
    [0.769, 0.03, 0.025, 0.151, -0.167],
  ]
  const n = m.world.cpu ? 34 : 54
  const trunk = rings(
    m,
    course.length,
    n,
    (j, t) => {
      const [h, w, r, x, z] = course[j],
        s = sin(t),
        c = cos(t)
      const blade = bell((Math.abs(s) - 0.59) / 0.26, (h - 0.487) / 0.108)
      const mid = bell(s / 0.161, (h - 0.398) / 0.281)
      // Compress the seat against the wood. The paired lobes share one
      // continuous contour with the sacrum and the small of the back.
      const seat =
        bell((h - 0.082) / 0.079) * (0.021 * bell((Math.abs(s) - 0.52) / 0.356) - 0.026 * bell(s / 0.128))
      const contour =
        c > 0 ? 0.017 * blade - 0.009 * mid + 0.006 * bell(s / 0.36, (h - 0.585) / 0.086) + seat : 0
      return [
        x + s * w,
        h + 0.019 * s * bell((h - 0.554) / 0.063),
        z + c * r + contour + 0.031 * s * bell((h - 0.5) / 0.17),
      ]
    },
    (x, h, z, i) => {
      const a = (2 * PI * i) / n
      const fire = bell((sin(a) - 0.687) / 0.41, (h - 0.535) / 0.083)
      const shade = bell(sin(a) / 0.14, (h - 0.37) / 0.231)
      return color(skin)
        .lerp(color(0xd59670), 0.51 * fire)
        .multiplyScalar(0.939 - 0.151 * shade + 0.043 * sin(a * 7 - h * 19) + 0.028 * cos(h * 171))
    }
  )
  modelTrunk(trunk, n, { hip: 6, chest: 13, front: Math.PI, reach: 0.12, strength: 0.61 })
  bind(trunk, 0, 13, (_, h) => clamp((h - 0.184) / 0.386))
  for (const d of [-1, 1]) {
    leg(m, d, skin)
  }
  // Elbows stay clear of the companion's cloak. Fingers curl above the
  // far knee while the left palm bears on the plank beside the thigh.
  const left = [-0.27, 0.033, -0.055],
    elbow = [-0.214, 0.314, -0.078]
  const raised = [0.184, 0.301, -0.461]
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    const a = d < 0 ? [-0.049, 0.541, -0.102] : [0.218, 0.56, -0.094]
    const b = d < 0 ? elbow : [0.261, 0.33, -0.211],
      c = d < 0 ? left : raised
    const arm = sweep(
      m,
      [
        [a[0] - d * 0.023, a[1] + 0.032, a[2], 0.016, 0.021],
        [...a, 0.048, 0.048],
        [a[0] + d * 0.024, a[1] - 0.015, a[2], 0.061, 0.056],
        [a[0] + d * 0.039, 0.496, a[2], 0.066, 0.064],
        [a[0] + d * 0.049, 0.443, a[2] - 0.015, 0.055, 0.05],
        [...b, 0.042, 0.041],
        [(b[0] + c[0]) * 0.5, (b[1] + c[1]) * 0.5, (b[2] + c[2]) * 0.5, 0.046, 0.042],
        [...c, 0.026, 0.023],
      ],
      skin,
      m.world.cpu ? 13 : 21
    )
    for (const g of [trunk, arm]) join(g, a, [0.143, 0.129, 0.124])
    if (d < 0) bind(arm, 0, 13, (_, h) => clamp((h - 0.148) / 0.338))
    else bind(arm, 13, 14, (_, h, z) => clamp((-z - 0.201) / 0.19))
    hand(m, d < 0 ? [-0.239, 0.217, -0.005] : b, c, -d, skin, d > 0, 0.91, d === 1 ? 0.82 : -0.042)
    assign(m, start, d > 0 ? 14 : 0)
  }
}

function cloth(m, rows, n, amount, bottom = 0) {
  const g = rings(
    m,
    rows.length,
    n,
    (j, t) => {
      const [h, r, b, x, z] = rows[j]
      const fold =
        amount * (sin(12 * t + 3 * h) + 0.42 * sin(19 * t - h * 5) + 0.27 * cos(7 * t + 14 * h))
      return [
        x + (r + fold) * sin(t),
        h - bottom * (1 - j / (rows.length - 1)) * Math.max(0, cos(t)) ** 4,
        z + (b + fold) * cos(t),
      ]
    },
    linen
  )
  bind(g, 0, 13, (_, h) => clamp((h - 0.145) / 0.431))
  return g
}

function mantle(m) {
  const n = m.world.cpu ? 42 : 70
  // The cloth gathers over both knees and falls in front of the plank,
  // with a separate pointed shoulder cloth resting on the rounded back.
  cloth(
    m,
    [
      [0.005, 0.139, 0.139, 0.009, -0.003],
      [0.018, 0.205, 0.153, 0.006, -0.009],
      [0.08, 0.221, 0.183, 0.011, -0.021],
      [0.152, 0.25, 0.212, 0.015, -0.036],
      [0.248, 0.257, 0.234, 0.019, -0.041],
      [0.357, 0.252, 0.213, 0.026, -0.026],
      [0.482, 0.237, 0.19, 0.029, -0.041],
      [0.551, 0.225, 0.154, 0.033, -0.074],
      [0.614, 0.187, 0.117, 0.05, -0.096],
      [0.663, 0.084, 0.087, 0.057, -0.118],
      [0.68, 0.043, 0.028, 0.06, -0.134],
    ],
    n,
    0.009
  )
  cloth(
    m,
    [
      [0.543, 0.247, 0.194, 0.031, -0.042],
      [0.559, 0.248, 0.194, 0.032, -0.046],
      [0.601, 0.222, 0.163, 0.034, -0.069],
      [0.628, 0.192, 0.131, 0.046, -0.094],
      [0.668, 0.113, 0.101, 0.062, -0.121],
      [0.695, 0.044, 0.042, 0.061, -0.131],
    ],
    n,
    0.004,
    0.142
  )
  cloth(
    m,
    [
      [-0.17, 0.178, 0.109, 0.049, -0.393],
      [-0.145, 0.192, 0.12, 0.051, -0.397],
      [-0.049, 0.212, 0.127, 0.056, -0.386],
      [0.08, 0.219, 0.149, 0.054, -0.353],
      [0.16, 0.222, 0.171, 0.052, -0.336],
      [0.218, 0.206, 0.161, 0.046, -0.283],
      [0.263, 0.198, 0.132, 0.032, -0.206],
      [0.29, 0.15, 0.092, 0.028, -0.128],
    ],
    n,
    0.012
  )
  for (const d of [-1, 1]) leg(m, d, 0xbd8c6b, true)
  const sleeve = sweep(
    m,
    [
      [0.214, 0.508, -0.123, 0.054, 0.074],
      [0.236, 0.401, -0.117, 0.087, 0.076],
      [0.245, 0.283, -0.154, 0.081, 0.077],
      [0.257, 0.268, -0.218, 0.077, 0.074],
      [0.26, 0.297, -0.279, 0.079, 0.072],
      [0.273, 0.344, -0.378, 0.066, 0.06],
      [0.288, 0.357, -0.399, 0.069, 0.063],
      [0.286, 0.368, -0.414, 0.05, 0.045],
    ],
    linen,
    m.world.cpu ? 18 : 31
  )
  bind(sleeve, 13, 14, (_, h, z) => clamp((-z - 0.158) / 0.22))
  const first = m.shapes.length
  m.rod([0.284, 0.357, -0.402], [0.311, 0.384, -0.455], 0.032, 0.028, 0xb07c51, 12)
  hand(m, [0.192, 0.303, -0.368], [0.311, 0.384, -0.455], -1, 0xbb865c, false, 1.37, 1.28)
  assign(m, first, 14)
}

// Open hood. Each successive ring runs from one side of the face,
// around the nape, to the opposite cheek.
function cowl(m, head, angles) {
  const start = m.shapes.length
  const levels = [
    [-0.168, 0.101, 0.124, 0.56],
    [-0.117, 0.118, 0.148, 0.782],
    [-0.045, 0.127, 0.145, 0.887],
    [0.042, 0.126, 0.151, 0.817],
    [0.093, 0.114, 0.147, 0.624],
    [0.122, 0.095, 0.12, 0.252],
    [0.144, 0.066, 0.087, 0.079],
    [0.154, 0.033, 0.055, 0.011],
    [0.161, 0.002, 0.002, 0],
  ]
  const n = m.world.cpu ? 24 : 48
  const p = [],
    idx = [],
    lip = [[], []]
  for (let i = 0; i < levels.length; i++)
    for (let j = 0; j <= n; j++) {
      const [y, rx, rz, edge] = levels[i],
        t = edge + ((2 * PI - 2 * edge) * j) / n
      const fold = 0.004 * sin(11 * t - 5 * y)
      const q = [(rx + fold) * sin(t), y, -0.017 + (rz + fold) * cos(t)]
      p.push(...q)
      if (j === 0 || j === n) lip[j === 0 ? 0 : 1].push(q)
      const b = i * (n + 1) + j
      if (i < levels.length - 1 && j < n) idx.push(b, b + 1, b + n + 1, b + 1, b + n + 2, b + n + 1)
    }
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  m.ink(geo, linen)
  for (const edge of lip) m.curl(edge, [0.003, 0.004, 0.005, 0.004, 0.002], 0xe1ddbf, 22, 7)
  // Visible on the summit are a silver crescent and a long pointed shaft.
  // Keep both on the same mounting. The concealed fastening is conjecture.
  m.oval([0, 0.16, 0], [0.032, 0.019, 0.033], pale, [], 15)
  m.curl(
    [
      [-0.109, 0.203, 0],
      [-0.052, 0.163, 0],
      [0, 0.162, 0],
      [0.059, 0.164, 0],
      [0.105, 0.197, 0],
    ],
    [0.001, 0.009, 0.01, 0.009, 0.001],
    steel,
    21,
    8
  )
  m.rod([0, 0.16, 0], [-0.07, 0.48, 0.066], 0.011, 0.0008, steel, 12)
  placeParts(m, start, head, angles)
  assign(m, start, 3)
}

function face(m, covered) {
  const head = covered ? [0.079, 0.748, -0.19] : [0.154, 0.744, -0.159]
  const angles = covered ? [0.213, 2.869, 0.238] : [0.105, 2.03, 0.134]
  if (covered) cowl(m, head, angles)
  const first = m.shapes.length
  studyHead(
    m,
    head,
    covered ? 5 : 4,
    angles,
    {
      skin: covered ? 0xb78060 : 0xac7953,
      wig: 0x403327,
      size: 0.121,
      length: 0.15,
    },
    { tension: covered ? 0.39 : 0.63, lean: covered ? 0.17 : -0.28, flush: covered ? 0.23 : 0.52 }
  )
  // In the original an uncovered crown interrupts a thin ring of dark
  // hair. End the hair around the crown rather than painting over it.
  const hair = m.shapes.findIndex((g, i) => i >= first && g.attributes.joints?.getY(0) === 2)
  if (hair > first) m.shapes.splice(hair)
  if (!covered) {
    const lock = m.shapes.length
    for (let j = 0; j < 52; j++) {
      const t = 0.74 + (j * (2 * PI - 1.48)) / 51
      const dye = j % 3 === 0 ? 0x493525 : j % 3 === 1 ? 0x221f18 : 0x302816
      const line = (r, h, b) => [r * sin(t), h, -0.011 + b * cos(t)]
      m.curl(
        [
          line(0.044, 0.094, 0.05),
          line(0.073, 0.07, 0.081),
          line(0.086, 0.032, 0.096),
          line(0.074, -0.005 + 0.011 * cos(t * 19), 0.092),
        ],
        [0.003, 0.013, 0.013, 0.002],
        dye,
        12,
        7
      )
    }
    for (let j = -7; j <= 7; j++) {
      const x = 0.006 * j
      m.curl(
        [
          [x, -0.071 + Math.abs(x) * 0.01, 0.063],
          [x * 0.86, -0.079, 0.075 - 0.013 * (j / 7) ** 2],
          [x * 0.71, -0.103, 0.066],
          [x * 0.61, -0.132 + 0.009 * (j / 7) ** 2, 0.054],
        ],
        [0.004, 0.007, 0.006, 0.001],
        j % 2 ? 0x453325 : 0x5f4632,
        9,
        6
      )
    }
    placeParts(m, lock, head, angles)
    assign(m, lock, 3)
  }
  return m.faces[0]
}

function sitter(w, board, covered) {
  const m = new Model(w, u, v, covered ? 'Собеседник в белом' : 'Слушатель на доске')
  if (covered) mantle(m)
  else back(m)
  const mask = face(m, covered)
  assign(m, 0, 0)
  for (const mesh of m.shapes) {
    const p = mesh.attributes.position
    let lifted = false
    for (let i = 0; i < p.count; i++) {
      if (p.getZ(i) < -0.175 || p.getY(i) > 0.001) continue
      p.setY(i, 0.0008)
      lifted = true
    }
    if (lifted) mesh.computeVertexNormals()
  }
  const o = m.place()
  board.add(o)
  o.position.set(covered ? 1.187 : 0.632, 0.084, 0)
  const b = palette()
  const paint = w.flesh ?? w.tableau
  if (paint) {
    o.material = paint
    o.onBeforeRender = (_r, _s, _c, _g, material) => {
      if (material !== paint) return
      material.uniforms.bones.value = b
      material.uniformsNeedUpdate = true
    }
  }
  const hip = [0, 0.163, 0],
    neck = covered ? [0.06, 0.639, -0.11] : [0.123, 0.649, -0.123]
  const wrist = [0.27, 0.278, -0.216]
  const mouth = new T.Vector3(0, -0.49, 0.73).multiplyScalar(mask.h).applyMatrix4(mask.frame)
  function pose(t) {
    const turn = pulse(t, 1.87, 3.19, 5.76, 7.15),
      answer = pulse(t, 4.79, 5.62, 6.32, 7.81)
    const gesture = pulse(t, 2.24, 3.28, 3.87, 5.17),
      listen = pulse(t, 10.82, 12.16, 13.65, 15)
    const breath = covered ? pulse(t, 2.57, 3.18, 3.23, 4.11) : pulse(t, 5.24, 5.78, 5.91, 6.48)
    const close = covered ? pulse(t, 5.88, 5.98, 6.053, 6.21) : pulse(t, 2.67, 2.78, 2.86, 3.02)
    const blink = close + pulse(t, 12.09, 12.19, 12.25, 12.45)
    pivot(
      b[13],
      b[0],
      hip,
      -0.026 * breath,
      0.028 * turn,
      (covered ? 0.021 : -0.029) * turn,
      0,
      0.006 * breath
    )
    pivot(
      b[3],
      b[13],
      neck,
      0.13 * answer - 0.079 * listen,
      (covered ? 0.56 : -0.18) * turn + 0.167 * listen,
      (covered ? 0.082 : -0.045) * turn
    )
    if (covered) pivot(b[14], b[13], wrist, 0.296 * gesture, 0.107 * gesture, 0.191 * gesture)
    else pivot(b[14], b[13], [0.261, 0.33, -0.211], 0.132 * answer, -0.107 * answer, 0)
    for (const j of [16, 17]) {
      const foot = j === 16 ? 1 : -1
      const swing = covered ? listen : gesture
      pivot(
        b[j],
        b[0],
        [foot * 0.089, 0.103, -0.38],
        (0.082 + 0.018 * foot) * swing,
        0,
        0.02 * foot * swing
      )
    }
    expression(
      b,
      mask,
      blink,
      (covered ? -0.61 : 0.59) * turn,
      0.171 * answer - 0.41 * listen,
      0.216 * turn,
      0,
      0.027 + 0.48 * breath,
      0.116 * listen
    )
  }
  pose(0)
  return { o, b, pose, mouth }
}

export function plank(w) {
  const m = new Model(w, u, v, 'Доска на правом борту')
  oak(m)
  const board = m.place(1, yaw, 0, y)
  board.rotation.order = 'YXZ'
  board.rotation.z = tilt
  const point = new T.Vector3()
  const near = sitter(w, board, false),
    hood = sitter(w, board, true),
    crook = hook(w, board)
  const cues = [
    [3.03, 'linen', hood.o, [0.27, 0.295, -0.338], hood.b[14]],
    [3.29, 'shortGasp', hood.o, hood.mouth.toArray(), hood.b[3]],
    [5.85, 'caughtBreath', near.o, near.mouth.toArray(), near.b[3]],
    [11.62, 'rub', board, [1.263, 0.003, 0.046]],
  ]
  let last
  const tick = (seconds) => {
    const still = w.motion === 'still',
      t = still ? 0 : seconds % period
    near.pose(t)
    hood.pose(t)
    const gust = pulse(t, 11.32, 11.78, 11.94, 14.62)
    crook.rotation.z = gust * 0.167 * cos((t - 11.71) * 5.5)
    if (!still && w.pitSound && seconds > last && seconds - last < 0.45) {
      for (const [at, sound, o, p, bone] of cues) {
        if (t < at || seconds - t + at <= last) continue
        point.fromArray(p)
        if (bone) point.applyMatrix4(bone)
        o.updateWorldMatrix(true, false)
        point.applyMatrix4(o.matrixWorld)
        w.pitSound(point.x, point.z, sound, point.y)
      }
    }
    last = seconds
  }
  tick(0)
  w.animate.push(tick)
  board.updateWorldMatrix(true, false)
  for (const [x, z, r] of [
    [0.135, 0, 0.259],
    [0.586, -0.143, 0.462],
    [1.179, -0.154, 0.457],
    [1.678, 0, 0.237],
  ]) {
    point.set(x, 0, z).applyMatrix4(board.matrixWorld)
    w.block(point.x, point.z, r)
  }
  return board
}
