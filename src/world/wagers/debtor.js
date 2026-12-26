import { MathUtils, Vector3 } from 'three'
import { fb } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { digit, foot } from '../extremities.js'
import { fitPads } from '../footing.js'
import { portrait } from '../portrait.js'
import { assign, attach, bind, blink, chain, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'

const skin = 0xe7c7a1
const period = 21
const { smoothstep } = MathUtils
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const throat = [-1.929, 2.339, -0.035]
const elbow = [-1.577, 1.704, 0.333]
const wrist = [-1.277, 2.205, 0.487]
const knuckle = [-1.125, 2.304, 0.498]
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
      const back = 0.02 * bell(u - 0.57, 0.33) * bell(y - 2.079, 0.182) - 0.018 * bell(s, 0.15)
      const depth = f * (h + (f > 0 ? sternum + collar + rib - hollow : back))
      return [
        x + r * s * Math.cos(yaw) + depth * Math.sin(yaw),
        y + 0.119 * r * s * twist + 0.039 * f * (1 - twist),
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
  const shoulder = near ? [-2.041, 2.091, 0.069] : [-1.359, 2.164, -0.076]
  m.body.arms.push({ shoulder })
  const bend = near ? elbow : [-1.021, 1.688, -0.414]
  const end = near ? wrist : [-1.509, 1.565, -0.456]
  const id = near ? 13 : 16
  const g = sweep(
    m,
    [
      row(shoulder, bend, 0.075, 0.152, 0.149),
      row(shoulder, bend, 0.212, 0.145, 0.141),
      row(shoulder, bend, 0.361, 0.116, 0.121),
      row(shoulder, bend, 0.537, 0.109, 0.116),
      row(shoulder, bend, 0.744, 0.096, 0.102),
      row(shoulder, bend, 0.904, 0.085, 0.089),
      [...bend, 0.093, 0.097],
      row(bend, end, 0.148, 0.098, 0.104),
      row(bend, end, 0.314, 0.099, 0.098),
      row(bend, end, 0.553, 0.079, 0.084),
      row(bend, end, 0.813, 0.059, 0.061),
      row(bend, end, 0.954, 0.054, 0.046),
      [...end, 0.056, 0.045],
      row(bend, end, 1.054, 0.031),
    ],
    skin,
    20,
    [0, 0, 1]
  )
  chain(g, 20, [id, id + 1, id + 2], [0.331, 0.558, 0.884])
  return { g, n: 20, cut: 0, port: near ? 0 : 1 }
}

function figure(m) {
  m.body = { arms: [] }
  const torso = trunk(m)
  skinCage(
    m,
    torso,
    24,
    0,
    20,
    [
      [15, 8, 6, 7],
      [3, 8, 6, 7],
    ],
    [leg(m, true), leg(m, false), arm(m, true), arm(m, false)],
    (p, c, bones) => {
      const arm = bones[0][0] === 13 || bones[0][0] === 16
      const seat = bell(p.x + 1.332, 0.248) * bell(p.y - 1.05, 0.157)
      const knee = bell(p.x + 2.19, 0.134) * bell(p.y - (p.z > 0 ? 1.29 : 0.82), 0.14)
      const joint = bell(p.x + 1.57, 0.129) * bell(p.y - 1.71, 0.09) * bell(p.z - 0.344, 0.11)
      const shadow = 0.193 * bell(p.y - 2.29, 0.104) * bell(p.x + 1.924, 0.19) + 0.224 * seat
      const chest = bell(p.x + 1.761, 0.25) * bell(p.y - 2.034, 0.13)
      const wash = 0.983 + 0.045 * fb(p.x * 15 + p.z * 5, p.y * 7 - p.x) - shadow - 0.124 * chest
      c.multiplyScalar(wash)
      c.y *= 1 - 0.086 * (joint + knee)
      c.z *= 1 - 0.14 * (joint + knee)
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
  const point = (l, w, h) => [
    wrist[0] + 0.842 * l - 0.539 * w,
    wrist[1] + 0.539 * l + 0.842 * w,
    wrist[2] + 0.041 * l + h,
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
    skin,
    20,
    back
  )
  for (let j = 0; j < 4; j++) {
    const length = [0.181, 0.197, 0.183, 0.146][j]
    const start = 0.167 - 0.005 * (j - 1) ** 2
    digit(
      m,
      (t) =>
        point(
          start + length * t,
          (1.5 - j) * (0.04 + 0.009 * t),
          0.012 * Math.sin(t * 3.46) - 0.012 * t * t
        ),
      0.024 - 0.0012 * j,
      skin,
      back
    )
  }
  digit(
    m,
    (t) => point(0.034 + 0.143 * t, 0.032 + 0.118 * t - 0.033 * t * t, -0.007 - 0.032 * t * t),
    0.0324,
    skin,
    back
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
      back
    )
  }
  digit(
    m,
    (t) => point(0.043 + 0.111 * t, 0.041 + 0.092 * t - 0.11 * t * t, 0.016 + 0.123 * t),
    0.032,
    skin,
    back
  )
  for (const part of m.shapes.slice(start)) bind(part, 18, 26, (x) => smoothstep(-x, 1.589, 1.721))
}

function likeness(m) {
  const start = m.shapes.length
  portrait(m, [-2.07, 2.58, 0], 1, [0.231, -0.332, 0.518], {
    size: 0.315,
    skin,
    wig: 0x453323,
    length: 0.851,
  })
  const face = m.faces[0]
  const q = new Vector3()
  // Widen the eyes under lifted inner brows. Draw a cool half-tone along
  // the unshaven jaw and pull down one corner of the mouth.
  for (const g of m.shapes.slice(start)) {
    const { position: p, color: c, joints } = g.attributes
    if (joints.getY(0) === 2) continue
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = q
      const u = Math.abs(x),
        front = smoothstep(z, 0.17, 0.5)
      const orbit = front * bell(u - 0.259, 0.21) * bell(y - 0.032, 0.117)
      const fatigue = front * bell(u - 0.254, 0.171) * bell(y + 0.06 + 0.14 * (u - 0.255), 0.047)
      const furrow = front * bell(u - 0.071, 0.038) * bell(y - 0.237, 0.085)
      const jaw = front * smoothstep(-y, 0.308, 0.691) * (1 - bell(x, 0.207) * bell(y + 0.502, 0.085))
      const mouth = front * bell(y + 0.495, 0.124) * bell(u - 0.218, 0.099)
      q.x *= 1 - 0.134 * smoothstep(-y, 0.428, 0.91)
      q.y += 0.386 * (y - 0.024) * orbit + 0.046 * front * bell(y - 0.185, 0.081) * bell(u - 0.143, 0.18)
      q.y -= mouth * (0.036 + 0.061 * x)
      q.z += 0.054 * front * bell(x, 0.096) * bell(y + 0.216, 0.137) - 0.012 * furrow
      q.multiplyScalar(face.h).applyMatrix4(face.frame)
      p.setXYZ(i, q.x, q.y, q.z)
      const light = 1 - 0.258 * fatigue - 0.17 * furrow - jaw * (0.177 + 0.116 * fb(64 * x, 72 * y))
      c.setXYZ(
        i,
        c.getX(i) * light,
        c.getY(i) * (light + 0.026 * jaw),
        c.getZ(i) * (light + 0.095 * jaw + 0.09 * fatigue)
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
  const pressure = pulse(t, 1.76, 2.59, 3.26, 5.8)
  const recoil = pulse(t, 2.641, face.breathAt, 3.18, 4.52)
  const draw = pulse(t, 2.33, face.breathAt, 3.35, 5.67)
  const read = pulse(t, 6.53, 8.42, 11.71, 14.55)
  const glance = pulse(t, 6.09, 6.46, 11.42, 12.26)
  const refusal = pulse(t, 12.421, 13.44, 14.51, 16.21)
  const shake = refusal * Math.sin(7.2 * (t - 12.41))
  const breath = 0.012 * Math.sin((8 * Math.PI * t) / period) + 0.029 * draw
  pivot(b[2], b[1], [-1.41, 1.435, 0], breath, 0.021 * refusal, 0.013 * recoil, 0, breath * 0.49)
  // The elbow follows the chest but the palm and paper stay pinned.
  b[13].copy(b[2])
  pivot(b[14], b[0], wrist, -0.034 * draw, 0, -0.022 * draw)
  pivot(b[25], b[15], knuckle, 0.015 * pressure, 0.018 * pressure, 0.013 * shake)
  b[16].copy(b[2])
  pivot(b[17], b[16], [-1.021, 1.688, -0.414], 0, -0.029 * pressure, 0.069 * recoil)
  b[18].copy(b[17])
  pivot(b[26], b[18], [-1.662, 1.54, -0.445], 0, 0.177 * pressure)
  pivot(
    b[face.slot],
    b[2],
    throat,
    0.179 * read - 0.076 * recoil,
    0.097 * read - 0.091 * recoil + 0.078 * shake,
    0.043 * pressure - 0.048 * read
  )
  expression(
    b,
    face,
    Math.max(
      blink(t, id) * pulse(t, 0.11, 0.5, 20.1, 20.8),
      pulse(t, 2.53, 2.627, 2.702, 2.904),
      0.31 * read
    ),
    -0.38 + 0.891 * glance + 0.18 * pressure - 0.34 * refusal,
    0.174 - 0.857 * glance + 0.282 * recoil,
    0.284 + 0.473 * pressure - 0.543 * read,
    -0.422 - 0.251 * recoil,
    0.129 + 0.679 * draw + 0.166 * read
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
  if (w.ground) fitPads(w.ground, mesh, 0.245, 0.866, 0)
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
