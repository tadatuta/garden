import { nativePalm } from '../nativeHand.js'
import { nativeTrunk } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { Euler, MathUtils, Vector3 } from 'three'
import { TAU, color, fb } from '../../paint.js'
import { expression, plant } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { digit, foot } from '../extremities.js'
import { modelJoint } from '../figurePlanes.js'
import { terrainY } from '../grove.js'
import { sitter } from '../sitter.js'
import { assign, attach, bind, blink, chain, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'

const skin = 0xe7c7a1
const period = 21
const { smoothstep } = MathUtils
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const throat = [-1.929, 2.339, -0.035]
const raisedShoulder = [-2.041, 2.091, 0.069]
const elbow = [-1.59, 1.578, 0.602]
const wrist = [-1.277, 2.205, 0.531]
const knuckle = [-1.125, 2.304, 0.543]
const row = (a, b, t, r, h = r) => [...blend(a, b, t), r, h]

// The pelvis faces down the long leg. The shoulders turn almost square
// to the observer, the right one reaching in front of his own sternum.
function trunk(m) {
  const course = [
    [1.294, -1.354, 0.406, 0.292],
    [1.362, -1.364, 0.383, 0.286],
    [1.454, -1.391, 0.349, 0.271],
    [1.552, -1.424, 0.308, 0.244],
    [1.628, -1.459, 0.296, 0.23],
    [1.711, -1.503, 0.311, 0.24],
    [1.795, -1.557, 0.341, 0.242],
    [1.862, -1.61, 0.371, 0.245],
    [1.92, -1.649, 0.39, 0.246],
    [1.981, -1.674, 0.409, 0.247],
    [2.042, -1.694, 0.426, 0.241],
    [2.094, -1.707, 0.428, 0.221],
    [2.135, -1.722, 0.418, 0.204],
    [2.171, -1.741, 0.403, 0.19],
    [2.207, -1.762, 0.376, 0.177],
    [2.241, -1.79, 0.328, 0.163],
    [2.267, -1.815, 0.237, 0.15],
    [2.292, -1.862, 0.158, 0.134],
    [2.35, -1.927, 0.131, 0.139],
    [2.425, -1.995, 0.12, 0.127],
    [2.498, -2.038, 0.079, 0.083],
  ]
  const torso = rings(
    m,
    course.length,
    24,
    (j, t) => {
      const [y, x, r, h] = course[j]
      const s = Math.sin(t),
        f = Math.cos(t)
      const twist = smoothstep(y, 1.298, 2.19)
      const yaw = -1.41 + 1.53 * twist
      const u = Math.abs(s)
      const sternum =
        0.023 * bell(u - 0.51, 0.36) * bell(y - 1.971, 0.119) - 0.012 * bell(u, 0.14) * bell(y - 2, 0.134)
      const collar = 0.018 * bell(y - 2.122 - 0.071 * u, 0.028) * bell(u - 0.47, 0.39)
      const rib = 0.014 * bell(y - 1.867 + 0.167 * u, 0.062) - 0.011 * bell(y - 1.884, 0.039)
      const hollow = 0.019 * bell(s, 0.16) * bell(y - 1.561, 0.038)
      // The lifted arm brings its shoulder blade around the ribs.
      const blade = bell(y - 2.05 + 0.094 * u - 0.026 * s, 0.127) * bell(u - 0.59, 0.28)
      const spine = bell(s, 0.123) * bell(y - 1.825, 0.33)
      const waist = bell(u - 0.43, 0.27) * bell(y - 1.595, 0.14)
      const oblique = bell(u - 0.72, 0.239) * bell(y - 1.72 + 0.049 * s, 0.18)
      const neck = bell(u - 0.46, 0.245) * bell(y - 2.329 + 0.051 * s, 0.099)
      const front = sternum + collar + rib - hollow + 0.018 * oblique + 0.015 * neck
      const back = (0.039 + 0.017 * s) * blade - 0.022 * spine + 0.021 * waist + 0.011 * neck
      const depth = f * (h + (f > 0 ? front : back))
      return [
        x + r * s * Math.cos(yaw) + depth * Math.sin(yaw),
        y + 0.119 * r * s * twist + 0.039 * f * (1 - twist) - 0.014 * blade * Math.min(0, f),
        r * s * -Math.sin(yaw) + depth * Math.cos(yaw) - 0.034 * twist + 0.059 * twist * s * s,
      ]
    },
    skin
  )
  bind(torso, 1, 2, (_, y) => smoothstep(y, 1.403, 2.069))
  return torso
}

const saddle = [
  [-1.656, 1.19, 0],
  [-1.587, 1.063, 0],
  [-1.495, 0.95, 0],
  [-1.299, 0.923, 0],
  [-1.12, 0.958, 0],
  [-1.035, 1.125, 0],
]

function leg(m, near) {
  const d = near ? 1 : -1
  const hip = near ? [-1.36, 1.18, 0.21] : [-1.358, 1.17, -0.207]
  const knee = near ? [-2.19, 1.29, 0.37] : [-2.207, 0.82, -0.21]
  const ankle = near ? [-1.902, 0.18, 0.438] : [-3.031, 0.184, -0.17]
  const thigh = near ? 22 : 19
  const calf = row(knee, ankle, 0.31, 0.136, 0.139)
  calf[0] += 0.038
  const g = sweep(
    m,
    [
      row(hip, knee, 0.217, 0.233, 0.249),
      row(hip, knee, 0.337, 0.222, 0.237),
      row(hip, knee, 0.523, 0.201, 0.214),
      row(hip, knee, 0.687, 0.171, 0.192),
      row(hip, knee, 0.803, 0.154, 0.174),
      row(hip, knee, 0.918, 0.14, 0.161),
      [...knee, 0.137, 0.157],
      row(knee, ankle, 0.109, 0.116, 0.137),
      row(knee, ankle, 0.201, 0.129, 0.13),
      calf,
      row(knee, ankle, 0.441, 0.129, 0.133),
      row(knee, ankle, 0.562, 0.109, 0.113),
      row(knee, ankle, 0.699, 0.091, 0.092),
      row(knee, ankle, 0.844, 0.068, 0.075),
      row(knee, ankle, 0.929, 0.065, 0.067),
      [...ankle, 0.078, 0.079],
      row(knee, ankle, 1.055, 0.061, 0.066),
      row(knee, ankle, 1.091, 0.014),
    ],
    skin,
    20,
    [0, 1, 0]
  )
  modelJoint(g, 20, 6, true)
  chain(g, 20, [thigh, thigh + 1, thigh + 2], [0.265, 0.415, 0.897])
  // The long foot rests on the heel. The nearer sole lies flat with the
  // toes turned out so the two shins cross only in the painted projection.
  const start = m.shapes.length
  foot(m, [0, 0.08, 0], false, d, skin, false)
  for (const piece of m.shapes.slice(start)) piece.translate(0, -0.08, 0)
  placeParts(m, start, ankle, near ? [0, -1.163, 0] : [-0.47, -1.337, 0.117], [2.28, 2.28, 2.28])
  for (const piece of m.shapes.slice(start)) {
    const p = piece.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0.0001, p.getY(i)))
    piece.computeVertexNormals()
    bind(piece, thigh + 2)
  }
  return { g, n: 20, cut: 0, side: d, curve: saddle }
}

function arm(m, near) {
  const shoulder = near ? raisedShoulder : [-1.359, 2.164, -0.076]
  m.body.arms.push({ shoulder })
  const bend = near ? elbow : [-1.021, 1.688, -0.414]
  const end = near ? wrist : [-1.509, 1.565, -0.456]
  const id = near ? 13 : 16
  const sections = [
    row(shoulder, bend, 0.075, 0.152, 0.149),
    row(shoulder, bend, 0.212, 0.145, 0.141),
    row(shoulder, bend, 0.361, 0.123, 0.128),
    row(shoulder, bend, 0.537, 0.109, 0.12),
    row(shoulder, bend, 0.744, 0.096, 0.102),
    row(shoulder, bend, 0.904, 0.085, 0.089),
    [...bend, 0.093, 0.097],
    row(bend, end, 0.148, 0.101, 0.106),
    row(bend, end, 0.314, 0.1, 0.101),
    row(bend, end, 0.553, 0.078, 0.082),
    row(bend, end, 0.813, 0.059, 0.061),
    row(bend, end, 0.954, 0.054, 0.046),
    [...end, 0.056, 0.045],
    row(bend, end, 1.054, 0.031),
  ]
  const g = sweep(m, sections, skin, 20, [0, 0, 1])
  // A rounded triceps and a raised forearm tendon run on different sides
  // of the bent elbow. Taper both out before the socket and the wrist.
  const p = g.attributes.position
  for (let j = 1; j < sections.length - 2; j++) {
    const [x, y, z, radius] = sections[j]
    for (let i = 0; i < 20; i++) {
      const a = (TAU * i) / 20
      const back = Math.cos(a),
        side = Math.sin(a) * (near ? 1 : -1)
      const triceps = bell(j - 2.8, 1.64) * bell(side + 0.45, 0.56) * (1 + back) * 0.006
      const flexor = bell(j - 7.9, 1.73) * bell(side - 0.56, 0.47) * (1 - back) * 0.0072
      const tendon = bell(j - 9.2, 1.35) * bell(side + 0.27, 0.25) * (1 + back) * 0.004
      const notch = bell(j - 6.14, 0.76) * bell(side - 0.76, 0.38) * (1 + back) * 0.0053
      const gain = 1 + (triceps + flexor + tendon - notch) / radius
      const k = j * 20 + i
      p.setXYZ(k, x + (p.getX(k) - x) * gain, y + (p.getY(k) - y) * gain, z + (p.getZ(k) - z) * gain)
    }
  }
  modelJoint(g, 20, 6)
  chain(g, 20, [id, id + 1, id + 2], [0.331, 0.558, 0.884])
  return { g, n: 20, cut: 0, port: near ? 0 : 1 }
}

function figure(m) {
  m.body = { arms: [] }
  const torso = trunk(m)
  skinCage(
    m,
    nativeTrunk(torso, supporting()),
    24,
    0,
    20,
    [
      [15, 8, 6, 7],
      [3, 8, 6, 7],
    ],
    [leg(m, true), leg(m, false), arm(m, true), arm(m, false)],
    (p, c, bones) => {
      const arm = bones[0][0] >= 13 && bones[0][0] <= 18
      const seat = bell(p.x + 1.332, 0.248) * bell(p.y - 1.05, 0.157)
      const knee = bell(p.x + 2.19, 0.134) * bell(p.y - (p.z > 0 ? 1.29 : 0.82), 0.14)
      const joint = bell(p.x + 1.57, 0.129) * bell(p.y - 1.71, 0.09) * bell(p.z - 0.344, 0.11)
      const shadow = 0.193 * bell(p.y - 2.29, 0.104) * bell(p.x + 1.924, 0.19) + 0.224 * seat
      const chest = bell(p.x + 1.761, 0.25) * bell(p.y - 2.034, 0.13)
      const back = (1 - smoothstep(p.z, -0.226, -0.114)) * bell(p.y - 1.9, 0.42) * bell(p.x + 1.63, 0.36)
      const scapula = back * bell(p.x + 1.703 + 0.62 * (p.y - 1.99), 0.107) * bell(p.y - 2.086, 0.15)
      // Both ischia take weight. The raised thigh folds against the
      // flank much higher on the near side. Carry the colour under the
      // seat but keep the bearing surface flat and clear of the deed.
      const u = Math.abs(p.z)
      const lift = smoothstep(p.z, -0.112, 0.145)
      const hip = bell(p.x + 1.279, 0.236) * bell(p.y - 1.234, 0.174)
      const seatBack = smoothstep(p.x, -1.376, -1.101) * smoothstep(p.y, 0.937, 1.09)
      const cheek = seatBack * bell(p.y - 1.146 - 0.079 * lift, 0.165) * bell(u - 0.167, 0.139)
      const cleft = seatBack * bell(p.z + 0.017, 0.047) * bell(p.y - 1.132, 0.164)
      const crease =
        bell(p.y - 1.129 - 0.246 * lift + 0.344 * (p.x + 1.567), 0.048) *
        bell(p.x + 1.586, 0.147) *
        bell(u - 0.153, 0.115)
      const crest = hip * bell(p.y - 1.351 + 0.204 * (p.x + 1.246), 0.071) * bell(u - 0.288, 0.094)
      if (!arm) {
        p.x += 0.023 * cheek - 0.026 * cleft + 0.009 * crease
        p.z += p.z * (0.062 * crest - 0.029 * crease)
      }
      const grain = fb(p.x * 28 + p.z * 13 - p.y * 8, p.y * 9 + p.z * 11)
      const wash = 0.956 + 0.083 * grain - shadow - 0.124 * chest + 0.103 * scapula - 0.076 * back
      c.multiplyScalar(wash + (arm ? 0 : 0.108 * crest + 0.092 * cheek - 0.143 * crease - 0.194 * cleft))
      c.y *= 1 - 0.109 * (joint + knee) + 0.025 * back
      c.z *= 1 - 0.165 * (joint + knee) + 0.1 * back
      // Flatten the weight-bearing arc over the seat. Leave the hanging
      // thigh free beyond its edge.
      const support = smoothstep(p.x, -1.704, -1.393)
      p.y += support * (Math.max(0.929, p.y - 0.153 * seat) - p.y)
      p.x -= 0.056 * smoothstep(p.x, -1.276, -1.01) * bell(p.y - 1.289, 0.08)
      if (arm) c.multiplyScalar(1.064)
    }
  )
}

// The little finger catches the raised hem while the thumb stands away.
function protest(m) {
  const start = m.shapes.length
  const palm = color(skin),
    crease = color(0xa07864),
    pad = color(0xc19068)
  const point = (l, w, h) => [
    wrist[0] + 0.842 * l - 0.539 * w,
    wrist[1] + 0.539 * l + 0.842 * w,
    wrist[2] + 0.048 * l + h,
  ]
  const back = [-0.035, -0.022, 1]
  sweep(
    m,
    [
      [-0.023, 0.042, 0.038],
      [0.001, 0.055, 0.045],
      [0.041, 0.066, 0.048],
      [0.089, 0.082, 0.043],
      [0.131, 0.087, 0.036],
      [0.165, 0.087, 0.031],
      [0.185, 0.076, 0.022],
      [0.198, 0.044, 0.007],
    ].map(([l, r, h]) => [...point(l, 0, 0.006 * Math.sin(l * 16)), r, h]),
    (x, y, z, i) => {
      const l = (x - wrist[0]) * 0.842 + (y - wrist[1]) * 0.539
      const w = (y - wrist[1]) * 0.842 - (x - wrist[0]) * 0.539
      const dorsal = 0.5 + 0.5 * Math.cos(((i % 20) * TAU) / 20)
      const tendons = bell(l - 0.109, 0.086) * (0.5 + 0.5 * Math.cos(150 * w + 15 * l)) * dorsal
      const fold = bell(l - 0.125 + 0.41 * w + 1.9 * w * w, 0.012) * (1 - dorsal)
      const press = bell(l - 0.147, 0.049) * bell(w + 0.049, 0.034)
      return palm
        .clone()
        .lerp(pad, 0.24 * press)
        .lerp(crease, 0.3 * fold)
        .multiplyScalar(0.98 + 0.083 * tendons + 0.049 * fb(70 * l + 18 * z, 95 * w))
    },
    20,
    back
  )
  nativePalm(m.shapes.at(-1), supporting(), 20)
  for (let j = 0; j < 4; j++) {
    const length = [0.181, 0.197, 0.183, 0.146][j]
    const start = 0.167 - 0.005 * (j - 1) ** 2
    const flex = [0.044, 0.035, 0.014, 0][j]
    digit(
      m,
      (t) =>
        point(
          start + length * t,
          (1.5 - j) * (0.04 + 0.009 * t),
          0.012 * Math.sin(t * 3.46) - 0.012 * t * t - flex * smoothstep(t, 0.18, 1)
        ),
      0.024 - 0.0012 * j,
      skin,
      back,
      0.86,
      1,
      j + 1
    )
  }
  digit(
    m,
    (t) => point(0.034 + 0.143 * t, 0.032 + 0.118 * t - 0.033 * t * t, -0.007 - 0.032 * t * t),
    0.0324,
    skin,
    back,
    0.86,
    1,
    0
  )
  for (const part of m.shapes.slice(start))
    bind(part, 15, 25, (x, y) =>
      smoothstep((x - wrist[0]) * 0.842 + (y - wrist[1]) * 0.539, 0.134, 0.231)
    )
}

// He keeps the other hand closed behind the hip, out of reach of the pen.
function fist(m) {
  const start = m.shapes.length
  const point = (l, w, h) => [-1.509 - l, 1.565 + w - 0.153 * l, -0.456 + h + 0.14 * l]
  const back = [-0.14, 0, -1]
  sweep(
    m,
    [
      [-0.025, 0.043, 0.035],
      [0.006, 0.056, 0.047],
      [0.054, 0.073, 0.049],
      [0.127, 0.09, 0.047],
      [0.162, 0.093, 0.041],
      [0.183, 0.073, 0.029],
      [0.195, 0.042, 0.006],
    ].map(([l, r, h]) => [...point(l, 0, 0), r, h]),
    skin,
    16,
    back
  )
  nativePalm(m.shapes.at(-1), supporting(), 16)
  for (let j = 0; j < 4; j++) {
    digit(
      m,
      (t) =>
        point(
          0.145 + 0.074 * Math.sin(t * 2.97),
          (0.063 - 0.042 * j) * (1 - 0.16 * t),
          0.049 - 0.079 * Math.cos(t * 2.5)
        ),
      0.024 - 0.0012 * j,
      skin,
      back,
      0.86,
      1,
      j + 1
    )
  }
  digit(
    m,
    (t) => point(0.043 + 0.111 * t, 0.041 + 0.092 * t - 0.11 * t * t, 0.016 + 0.123 * t),
    0.032,
    skin,
    back,
    0.86,
    1,
    0
  )
  for (const part of m.shapes.slice(start)) bind(part, 18, 26, (x) => smoothstep(-x, 1.589, 1.721))
}

function likeness(m) {
  const start = m.shapes.length
  const size = 0.315
  const angles = [0.475, -0.415, 0.577]
  // Lower the face about the ear that the snout approaches.
  const ear = new Vector3(0.744 * 1.014, -0.09, 0).multiplyScalar(size)
  const origin = ear
    .clone()
    .applyEuler(new Euler(0.231, -0.332, 0.518, 'YXZ'))
    .add(new Vector3(-2.129, 2.58, 0))
    .sub(ear.applyEuler(new Euler(...angles, 'YXZ')))
  sitter(
    m,
    origin.toArray(),
    1,
    angles,
    {
      size,
      skin,
      wig: 0x453323,
      length: 0.851,
    },
    { tension: 0.98, lean: -0.64, flush: 0.63 }
  )
  const face = m.faces[0]
  const q = new Vector3()
  // Draw the cheek up beneath the near eye. The far cheek falls into
  // half-tone as the mouth tightens to one side.
  for (const g of m.shapes.slice(start)) {
    const { position: p, color: c, joints } = g.attributes
    const hair = joints.getY(0) === 2
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = q
      const u = Math.abs(x),
        front = smoothstep(z, 0.17, 0.5)
      if (hair) {
        const crown = 0.043 * bell(x + 0.24, 0.39) * bell(y - 0.72, 0.53)
        const strand = fb(53 * x - 12 * y, 11 * y + 20 * z)
        const tone = 0.92 + crown + 0.121 * strand
        c.setXYZ(i, c.getX(i) * tone, c.getY(i) * (tone + 0.028), c.getZ(i) * (tone + 0.071))
        continue
      }
      const orbit = front * bell(u - 0.259, 0.21) * bell(y - 0.032, 0.117)
      const fatigue = front * bell(u - 0.254, 0.171) * bell(y + 0.06 + 0.14 * (u - 0.255), 0.047)
      const furrow = front * bell(u - 0.071, 0.038) * bell(y - 0.237, 0.085)
      const jaw = front * smoothstep(-y, 0.308, 0.691) * (1 - bell(x, 0.207) * bell(y + 0.502, 0.085))
      const mouth = front * bell(y + 0.495, 0.124) * bell(u - 0.218, 0.099)
      const cheek = front * bell(u - 0.383, 0.185) * bell(y + 0.162 - 0.053 * x, 0.102)
      const fold = front * bell(u - 0.155 + 0.29 * (y + 0.32), 0.037) * bell(y + 0.388, 0.102)
      const ear = bell(u - 0.722, 0.051) * bell(y + 0.087, 0.138)
      const chin = front * bell(x - 0.025, 0.18) * bell(y + 0.712, 0.096)
      q.x *= 1 - 0.107 * smoothstep(-y, 0.428, 0.91)
      q.y += 0.284 * (y - 0.024) * orbit + 0.035 * front * bell(y - 0.185, 0.081) * bell(u - 0.143, 0.18)
      q.y -= mouth * (0.036 + 0.061 * x)
      q.z +=
        0.054 * front * bell(x, 0.096) * bell(y + 0.216, 0.137) -
        0.012 * furrow +
        (0.033 + 0.013 * x) * cheek -
        0.027 * fold +
        0.025 * chin
      q.multiplyScalar(face.h).applyMatrix4(face.frame)
      p.setXYZ(i, q.x, q.y, q.z)
      const stubble = fb(73 * x + 19 * y, 66 * y + 23 * z)
      const grain = fb(34 * x - 7 * z, 15 * y + 12 * x)
      const light =
        0.977 +
        0.066 * grain +
        0.094 * cheek +
        0.048 * chin -
        0.229 * fatigue -
        0.157 * furrow -
        0.103 * fold -
        jaw * (0.144 + 0.142 * stubble)
      c.setXYZ(
        i,
        c.getX(i) * light,
        c.getY(i) * (light + 0.031 * jaw - 0.062 * ear),
        c.getZ(i) * (light + 0.12 * jaw + 0.075 * fatigue - 0.117 * ear)
      )
    }
    g.computeVertexNormals()
  }
  face.voice = ['sigh', 8.4, 0.139, period, 0.831, 'groan']
  face.breathAt = 2.964
  face.breathPeriod = period
  return face
}

function resist({ b, id, face }, seconds) {
  const t = seconds % period
  const brace = pulse(t, 1.62, 2.52, 3.26, 5.8) + 0.5 * pulse(t, 11.56, 12.73, 13.38, 15.54)
  const recoil = pulse(t, 2.641, face.breathAt, 3.18, 4.52)
  const draw = pulse(t, 2.33, face.breathAt, 3.35, 5.67)
  const swallow = pulse(t, 4.15, 4.48, 4.64, 5.33) + 0.62 * pulse(t, 16.44, 17.07, 17.39, 18.02)
  const read = pulse(t, 6.53, 8.42, 11.71, 14.55)
  const glance = pulse(t, 6.09, 6.46, 11.42, 12.26)
  const refusal = pulse(t, 12.421, 13.44, 14.51, 16.21)
  const shake = refusal * Math.sin(5.7 * (t - 12.41))
  const phase = (TAU * t) / period
  const breath = 0.011 * Math.sin(4 * phase) + 0.004 * Math.sin(7 * phase) + 0.029 * draw
  const balance = 0.009 * Math.sin(2 * phase) + 0.005 * Math.sin(3 * phase)
  pivot(
    b[2],
    b[1],
    [-1.41, 1.435, 0],
    breath,
    balance + 0.021 * refusal,
    0.018 * recoil - 0.009 * swallow,
    0,
    breath * 0.49
  )
  // The shoulder and elbow yield to the breath while the wrist stays
  // planted. Only the fingers squeeze against the veil.
  plant(b, 13, raisedShoulder, elbow, wrist, b[2], b[0])
  pivot(b[25], b[15], knuckle, -0.012 * brace, 0.017 * brace, 0.007 * shake)
  pivot(b[16], b[2], [-1.359, 2.164, -0.076], 0.023 * draw - 0.021 * swallow, 0, 0.037 * brace)
  pivot(b[17], b[16], [-1.021, 1.688, -0.414], 0, -0.029 * brace, 0.062 * recoil)
  b[18].copy(b[17])
  pivot(b[26], b[18], [-1.662, 1.54, -0.445], 0, 0.153 * brace + 0.028 * swallow)
  pivot(
    b[face.slot],
    b[2],
    throat,
    0.141 * read - 0.051 * recoil + 0.033 * swallow - 0.43 * breath,
    0.094 * read - 0.077 * recoil + 0.058 * shake - 0.73 * balance,
    0.025 * brace - 0.032 * read - 0.008 * swallow,
    -0.031 * recoil
  )
  expression(
    b,
    face,
    Math.max(
      blink(t, id) * pulse(t, 0.11, 0.5, 20.1, 20.8),
      pulse(t, 2.53, 2.627, 2.702, 2.904),
      0.19 * read
    ),
    -0.406 + 0.881 * glance + 0.18 * brace - 0.28 * refusal,
    -0.22 - 0.538 * glance + 0.244 * recoil,
    0.29 + 0.46 * brace - 0.512 * read,
    -0.39 - 0.19 * recoil - 0.17 * swallow,
    0.101 + 0.63 * draw + 0.102 * read - 0.08 * swallow,
    0.063 + 0.15 * read + 0.14 * refusal,
    0.2 + 0.33 * brace - 0.22 * read
  )
}

export function debtor(w) {
  const m = new Model(w, 1742, 949, 'Должник · отказ от подписи')
  figure(m)
  protest(m)
  fist(m)
  const face = likeness(m)
  assign(m, 0, 0)
  const mesh = m.place()
  mesh.material = w.flesh
  if (w.ground) {
    // Ease along the extended leg, not vertically through its calf. Both
    // sides of each section should rise together on the steep bank.
    const { x, y, z } = mesh.position
    const { position: p, joints } = mesh.geometry.attributes
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i)
      const bone = joints.getX(i)
      if (bone < 19 || bone > 24) continue
      const u = p.getX(i),
        v = p.getZ(i)
      const lift = terrainY(w.ground, x + u, z + v) - y
      const weight = bone < 22 ? smoothstep(-u, 1.66, 2.87) : 1 - smoothstep(h, 0.245, 0.866)
      p.setY(i, h + lift * weight)
    }
    mesh.geometry.computeVertexNormals()
  }
  mesh.actor = attach(w, mesh, resist, {
    face,
    u: 1703,
    v: 955,
    pose: 'sit',
    k: 1,
    collider: w.blocks?.length,
  })
  w.block(mesh.position.x - 1.58, mesh.position.z, 0.599)
  w.block(mesh.position.x - 2.19, mesh.position.z + 0.174, 0.434)
  return mesh
}
