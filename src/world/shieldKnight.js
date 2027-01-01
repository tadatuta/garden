import { nativePad } from './nativeHand.js'
import { nativeSpan, tubeDigit } from './nativeSpan.js'
import { supporting } from './cast.js'
import { modelJoint } from './figurePlanes.js'
import * as T from 'three'
import { Model } from './art.js'
import { assign, attach, bind, pivot, pulse } from './rig.js'
import { sitter as studyHead } from './sitter.js'
import { expression } from './acting.js'
import { foot } from './extremities.js'
import { placeParts, rings, sweep } from './sculpt.js'
import { color, clamp } from '../paint.js'

const dark = 0x241e18
const brass = 0xc5963e
const skin = 0xb47950
const black = (x, y, z) =>
  color(0x1f2321).lerp(
    color(0x88938b),
    clamp(
      0.12 +
        0.08 * Math.cos(99 * x - 41 * z) +
        0.049 * Math.cos(171 * y + 23 * z) +
        0.35 * Math.pow(Math.max(0, Math.sin(13 * x - 11 * y + 3 * z)), 8)
    )
  )
const gold = (x, y, z) =>
  color(0xc78933).lerp(color(0xffdf7d), clamp(0.71 + 0.18 * Math.sin(82 * x) + 0.16 * Math.cos(32 * z)))

function legs(m) {
  for (const sign of [-1, 1]) {
    const hip = -0.17 + 0.087 * sign
    const ankle = [hip - 0.33, -0.948, 0.145 + 0.035 * sign]
    const start = m.shapes.length
    const g = sweep(
      m,
      [
        [hip, -0.052, 0.138, 0.075, 0.083],
        [hip, -0.117, 0.145, 0.094, 0.102],
        [hip, -0.189, 0.178, 0.09, 0.091],
        [hip - 0.017, -0.34, 0.222, 0.076, 0.089],
        [hip - 0.046, -0.49, 0.249, 0.061, 0.064],
        [hip - 0.05, -0.556, 0.247, 0.062, 0.068],
        [hip - 0.083, -0.614, 0.221, 0.054, 0.056],
        [hip - 0.14, -0.678, 0.197, 0.063, 0.061],
        [hip - 0.197, -0.759, 0.182, 0.05, 0.052],
        [hip - 0.281, -0.89, 0.15, 0.034, 0.037],
        [...ankle, 0.035, 0.032],
        [hip - 0.337, -0.958, 0.136, 0.016, 0.014],
      ],
      (x, y, z) => color(skin).lerp(color(0x77331d), 0.31 * Math.exp(-(((y + 0.56) / 0.059) ** 2))),
      m.world.cpu ? 16 : 29
    )
    modelJoint(g, m.world.cpu ? 16 : 29, 5, true)
    const k = m.shapes.length
    foot(m, [0, 0, 0], false, sign, skin)
    placeParts(m, k, ankle, [1.052, -0.83, 0.31], [0.92, 0.92, 0.92])
    const joint = sign > 0 ? 13 : 14
    bind(g, 0, joint, (_, y) => clamp((-y - 0.47) / 0.16))
    assign(m, start, joint)
  }
}

function armour(m) {
  // One continuous waist passes through the break in the thin red wafer.
  // The bent legs behind it belong to this same figure.
  const shell = sweep(
    m,
    [
      [-0.17, -0.167, 0.157, 0.089, 0.046],
      [-0.17, -0.112, 0.162, 0.163, 0.114],
      [-0.17, -0.047, 0.166, 0.165, 0.129],
      [-0.17, 0.047, 0.183, 0.142, 0.101],
      [-0.17, 0.159, 0.24, 0.151, 0.113],
      [-0.17, 0.23, 0.328, 0.18, 0.123],
      [-0.17, 0.237, 0.414, 0.204, 0.133],
      [-0.17, 0.235, 0.492, 0.189, 0.119],
      [-0.17, 0.231, 0.535, 0.111, 0.076],
      [-0.17, 0.199, 0.59, 0.074, 0.075],
      [-0.17, 0.186, 0.65, 0.066, 0.063],
    ],
    black,
    m.world.cpu ? 20 : 35,
    [0, 1, 0]
  )
  bind(shell, 0, 15, (_, y, z) => clamp(y / 0.22) * clamp(z / 0.45))
  m.curl(
    [
      [-0.17, 0.369, 0.425],
      [-0.17, 0.354, 0.301],
      [-0.17, 0.321, 0.224],
      [-0.17, 0.231, 0.149],
    ],
    [0.002, 0.005, 0.007, 0.004],
    0xa3a18a,
    15,
    6
  )
  for (const d of [-1, 1]) {
    const x = -0.17 + 0.179 * d
    const elbow = [x + 0.123 * d, 0.119, 0.694]
    const wrist = d < 0 ? [-0.546, 0.074, 0.972] : [-0.044, 0.062, 0.936]
    sweep(
      m,
      [
        [x, 0.241, 0.417, 0.061, 0.05],
        [x, 0.24, 0.465, 0.102, 0.11],
        [x + 0.03 * d, 0.216, 0.535, 0.095, 0.089],
        [x + 0.084 * d, 0.166, 0.594, 0.067, 0.068],
        [...elbow, 0.06, 0.059],
      ],
      black,
      19,
      [0, 1, 0]
    )
    nativeSpan(m.shapes.at(-1), supporting(), 7, 19)
    m.oval(elbow, [0.079, 0.079, 0.085], black, [], 17)
    for (let i = 0; i < 3; i++) {
      const q = i * 0.029
      m.curl(
        [
          [x - 0.052, 0.263, 0.491 + q],
          [x - 0.031, 0.325, 0.471 + q],
          [x, 0.349, 0.455 + q],
          [x + 0.066, 0.304, 0.435 + q],
          [x + 0.093, 0.212, 0.422 + q],
        ],
        [0.001, 0.006, 0.005, 0.003, 0.001],
        i === 0 ? 0x969981 : 0x343630,
        12,
        7
      )
    }
    for (const j of [0.67, 0.759]) {
      const s = j < 0.7 ? elbow[0] : elbow[0] - 0.018
      m.curl(
        [
          [s - 0.078, 0.115, j],
          [s - 0.047, 0.174, j + 0.009],
          [s, 0.191, j + 0.011],
          [s + 0.051, 0.176, j + 0.009],
          [s + 0.078, 0.112, j],
        ],
        [0.002, 0.007, 0.008, 0.006, 0.002],
        0x797e6a,
        13,
        7
      )
    }
    m.oval([elbow[0] + 0.075 * d, 0.135, 0.683], [0.011, 0.019, 0.021], 0x96794b, [], 11)
    sweep(
      m,
      [
        [...elbow, 0.034, 0.036],
        [elbow[0], 0.117, 0.736, 0.081, 0.081],
        [elbow[0] - 0.017, 0.11, 0.761, 0.074, 0.072],
        [wrist[0] + 0.043, 0.092, 0.857, 0.053, 0.057],
        [wrist[0] + 0.018, 0.074, 0.927, 0.044, 0.042],
        [...wrist, 0.036, 0.036],
      ],
      black,
      19,
      [0, 1, 0]
    )
    nativeSpan(m.shapes.at(-1), supporting(), 8, 19)
    const palm = d < 0 ? [-0.556, 0.073, 1.044] : [-0.097, 0.053, 0.999]
    m.oval(palm, [0.057, 0.04, 0.092], black, [0.081, -0.61, 0.02], 17)
    nativePad(m.shapes.at(-1), supporting())
    for (let j = 0; j < 4; j++) {
      const x = palm[0] + (j - 1.5) * 0.018
      m.curl(
        d > 0
          ? [
              [x, palm[1], palm[2] + 0.038],
              [x - 0.035, 0.066, palm[2] + 0.077],
              [x - 0.068, 0.047, palm[2] + 0.094],
              [x - 0.077, 0.018, palm[2] + 0.082],
            ]
          : [
              [x, 0.089, 1.082],
              [x - 0.011, 0.118, 1.119],
              [x - 0.017, 0.118, 1.15],
              [x - 0.013, 0.092, 1.167],
              [x - 0.008, 0.073, 1.153],
            ],
        [0.013, 0.012, 0.011, 0.006],
        j % 2 ? 0x49504c : 0x353b38,
        12,
        7
      )
      tubeDigit(m.shapes.at(-1), supporting(), 4 - j)
    }
    m.curl(
      [
        [palm[0] + 0.017, 0.079, palm[2] + 0.015],
        [palm[0] + 0.043, 0.066, palm[2] + 0.041],
        [palm[0] + 0.026, 0.043, palm[2] + 0.069],
      ],
      [0.021, 0.017, 0.011],
      black,
      11,
      7
    )
    tubeDigit(m.shapes.at(-1), supporting(), 0)
  }
}

function helmet(m) {
  const begin = m.shapes.length
  // Open-faced steel skullcap. The shell wraps the cranium from the
  // occiput to the temples. Leave the cheeks and the mouth clear.
  const centre = [-0.17, 0.194, 0.674],
    angles = [-1.116, -0.092, 2.72]
  rings(
    m,
    19,
    m.world.cpu ? 24 : 45,
    (i, a) => {
      const t = (i / 18) * (Math.PI * 0.606 - 0.563 * Math.cos(a))
      return [
        0.111 * Math.sin(a) * Math.sin(t),
        0.152 * Math.cos(t),
        -0.022 + 0.132 * Math.sin(t) * Math.cos(a),
      ]
    },
    black
  )
  const edge = [],
    rad = []
  for (let j = 0; j <= 48; j++) {
    const a = (j / 48) * 2 * Math.PI,
      t = Math.PI * 0.606 - 0.563 * Math.cos(a)
    edge.push([
      0.111 * Math.sin(a) * Math.sin(t),
      0.152 * Math.cos(t),
      -0.022 + 0.132 * Math.sin(t) * Math.cos(a),
    ])
    rad.push(0.007)
  }
  m.curl(edge, rad, 0x79837c, 64, 7)
  for (let j = -4; j <= 4; j++) {
    const t = j * 0.179
    m.oval(
      [0.111 * Math.sin(t), 0.014, -0.022 + 0.132 * Math.cos(t)],
      [0.005, 0.005, 0.005],
      0xbaa67a,
      [],
      8
    )
  }
  placeParts(m, begin, centre, angles)
  assign(m, begin, 3)
  studyHead(
    m,
    centre,
    4,
    angles,
    { skin, size: 0.118, length: 0.17, wig: 0x37281e },
    { tension: 0.82, lean: -0.17, flush: 0.35 }
  )
}

function sacrament(m) {
  // Golden vessel on its side, fingers wrapped round the short stem.
  const start = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0, 0],
      [0.069, 0.001],
      [0.073, 0.012],
      [0.061, 0.022],
      [0.023, 0.039],
      [0.013, 0.058],
      [0.012, 0.087],
      [0.023, 0.099],
      [0.025, 0.112],
      [0.014, 0.12],
      [0.011, 0.156],
      [0.043, 0.164],
      [0.061, 0.184],
      [0.084, 0.231],
      [0.089, 0.249],
      [0.088, 0.256],
      [0.081, 0.257],
      [0.077, 0.24],
      [0.051, 0.191],
      [0.024, 0.173],
      [0, 0.171],
    ],
    gold,
    27
  )
  m.ring([0, 0.24, 0], 0.086, 0.0035, brass)
  m.ring([0, 0.021, 0], 0.061, 0.0035, 0xffe384)
  placeParts(m, start, [-0.674, 0.093, 1.134], [0, 0, -1.529])
  m.rod([-0.332, 0.001, 1.066], [-0.332, 0.009, 1.066], 0.039, 0.038, 0xe4d6ad, 23)
  for (const [x, z] of [
    [0.002, 0.025],
    [0.021, 0.005],
  ])
    m.rod([-0.332 - x, 0.01, 1.066 - z], [-0.332 + x, 0.01, 1.066 + z], 0.002, 0.002, 0x9c7447, 6)
}

function pennon(m) {
  // A wire-thin gold staff runs behind the cup. The white streamer folds
  // down over the rim, then rises to the fingertips on the other side.
  m.rod([-0.273, 0.033, 0.805], [-2.18, 0.033, 1.141], 0.008, 0.011, brass)
  const path = [
    [-1.598, 0.035, 1.039, 0.288],
    [-1.718, -0.156, 1.086, 0.225],
    [-1.796, -0.494, 1.17, 0.142],
    [-1.62, -0.672, 1.251, 0.091],
    [-1.381, -0.597, 1.341, 0.083],
    [-1.188, -0.36, 1.369, 0.076],
    [-0.972, -0.099, 1.53, 0.072],
    [-0.827, 0.018, 1.528, 0.071],
    [-0.652, 0.018, 1.478, 0.058],
    [-0.37, 0.018, 1.291, 0.051],
    [-0.143, 0.014, 1.076, 0.041],
  ]
  const c = new T.CatmullRomCurve3(path.map((q) => new T.Vector3(...q)))
  const g = new T.PlaneGeometry(1, 1, 8, 60),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / 9) / 60,
      j = Math.min(9, Math.floor(10 * t)),
      a = (i % 9) / 4 - 1
    const width = T.MathUtils.lerp(path[j][3], path[j + 1][3], 10 * t - j)
    const q = c.getPoint(t),
      d = a * width,
      angle = T.MathUtils.smoothstep(t, 0.13, 0.76) * 2.69 - 0.17
    q.x += d * Math.cos(angle) - 0.278 * (1 - T.MathUtils.smoothstep(t, 0.08, 0.31))
    q.z += d * Math.sin(angle) + 0.051 * (1 - T.MathUtils.smoothstep(t, 0.09, 0.33))
    q.y += 0.009 * Math.sin(6 * a + 8 * t)
    p.setXYZ(i, ...q.toArray())
  }
  g.computeVertexNormals()
  m.ink(g, (x, y, z) =>
    color(0xe5dbc0).multiplyScalar(0.84 + 0.09 * Math.sin(43 * x + 31 * z) + 0.066 * Math.cos(107 * y))
  )
  // Small dark red emblem on the pennon. Sample its actual cloth in bind pose.
  const at = (j, i) => new T.Vector3().fromBufferAttribute(p, 9 * j + i)
  const o = at(4, 4),
    x = at(4, 6).sub(o).normalize(),
    y = at(2, 4).sub(o).normalize()
  const mark = (a, b) => o.clone().addScaledVector(x, a).addScaledVector(y, b).toArray()
  m.oval(mark(0, 0), [0.054, 0.029, 0.023], 0x762113, [], 14)
  for (const d of [-1, 1]) {
    m.curl(
      [mark(-0.025, 0), mark(-0.043, 0.044 * d), mark(-0.026, 0.056 * d), mark(-0.059, 0.081 * d)],
      [0.014, 0.012, 0.008, 0.002],
      dark,
      12,
      6
    )
    m.curl(
      [mark(0.018, 0), mark(0.037, 0.061 * d), mark(0.076, 0.068 * d)],
      [0.016, 0.009, 0.006],
      dark,
      10,
      6
    )
  }
}

export function knight(w, root) {
  const m = new Model(w, 1701, 457, 'Рыцарь с опрокинутым потиром')
  legs(m)
  armour(m)
  helmet(m)
  sacrament(m)
  pennon(m)
  assign(m, 0, 0)
  const object = m.place()
  root.add(object)
  object.position.set(0, 0, 0)
  object.material = w.flesh
  const face = m.faces[0]
  Object.assign(face, { voice: ['groan', 10.6, 0.133, 17, 0.89], breathAt: 7.19, breathPeriod: 17 })
  attach(
    w,
    object,
    ({ b }, t) => {
      const s = t % 17,
        arch = pulse(s, 6.52, 6.93, 7.31, 8.2),
        distress = pulse(s, 2.31, 2.91, 3.64, 4.78)
      pivot(b[15], b[0], [-0.17, 0, 0.17], -0.043 * arch, 0, 0.016 * distress)
      pivot(b[3], b[15], [-0.17, 0.223, 0.595], 0.053 * distress, -0.145 * arch, 0.046 * distress)
      for (const [j, d] of [
        [13, 1],
        [14, -1],
      ]) {
        const twitch = pulse(s, 6.57 + 0.14 * d, 7.12 + 0.14 * d, 7.18 + 0.14 * d, 7.88 + 0.22 * d)
        pivot(
          b[j],
          b[0],
          [-0.22 + 0.087 * d, -0.55, 0.244],
          0.093 * twitch - 0.057 * distress,
          0,
          -0.126 * twitch
        )
      }
      expression(
        b,
        face,
        pulse(s, 6.72, 6.93, 7.66, 8.25),
        -0.51 * distress,
        -0.35,
        0.183 * arch,
        0,
        0.5 * arch,
        0.51
      )
    },
    { additional: true, face }
  )
}
