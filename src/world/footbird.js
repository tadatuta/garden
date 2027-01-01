import { BufferGeometry, MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { birdRig } from './fauna.js'
import { assign, bind, blink, pivot, pulse } from './rig.js'
import { rings, surfaceSampler, sweep } from './sculpt.js'
import { alert } from './wildlife.js'

const { lerp, smoothstep } = MathUtils
const eye = [0.313, 0.391]
const perchHalfWidth = 0.034
const dark = 0x0c2024
const cobalt = 0x3b6b89
const coverts = 0x0e242a
const bill = 0x142021
const scaleGrey = 0x243f48

// Atlas 14400-187, continuing across 188 and down to 204. One skin from
// forehead to rump, including the concave line under the bowed throat.
function mantle(m) {
  const rows = [
    [0.361, 0.369, 0.349, 0.009],
    [0.356, 0.394, 0.335, 0.028],
    [0.339, 0.418, 0.337, 0.048],
    [0.318, 0.439, 0.347, 0.061],
    [0.29, 0.462, 0.361, 0.072],
    [0.258, 0.479, 0.368, 0.078],
    [0.225, 0.491, 0.371, 0.081],
    [0.19, 0.5, 0.367, 0.085],
    [0.152, 0.503, 0.351, 0.096],
    [0.122, 0.502, 0.318, 0.105],
    [0.098, 0.5, 0.249, 0.114],
    [0.079, 0.493, 0.211, 0.118],
    [0.05, 0.483, 0.187, 0.121],
    [0.02, 0.466, 0.168, 0.118],
    [-0.018, 0.438, 0.148, 0.108],
    [-0.055, 0.401, 0.126, 0.094],
    [-0.087, 0.354, 0.1, 0.079],
    [-0.119, 0.294, 0.071, 0.063],
    [-0.154, 0.203, 0.045, 0.046],
    [-0.179, 0.138, 0.022, 0.034],
    [-0.202, 0.068, 0.005, 0.02],
    [-0.216, 0.004, -0.006, 0.007],
    [-0.22, -0.009, -0.01, 0.0005],
  ]
  const n = m.world.cpu ? 18 : 32
  const body = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [x, top, base, r] = rows[j]
      return [x, lerp(base, top, 0.5 + 0.5 * Math.cos(a)), -r * Math.sin(a)]
    },
    (x, y, z) => {
      const breast = smoothstep(x - 0.55 * y, -0.263, -0.09) * (1 - smoothstep(y, 0.29, 0.414))
      const hatch = Math.cos(141 * x - 68 * y + 3 * Math.sin(55 * z + 20 * x))
      return color(dark)
        .lerp(color(cobalt), breast * (0.78 + 0.16 * hatch))
        .multiplyScalar(0.96 + 0.1 * hatch)
    }
  )
  bind(body, 1, 3, (x) => smoothstep(x, 0.112, 0.246))
  return surfaceSampler(body, 0.08, 0.47)
}

function face(m, surface) {
  const start = m.shapes.length
  // Hooked upper bill, with a separate, much shorter lower jaw.
  bind(
    sweep(
      m,
      [
        [0.326, 0.374, 0, 0.028, 0.034],
        [0.34, 0.358, 0, 0.025, 0.031],
        [0.351, 0.339, 0, 0.018, 0.024],
        [0.357, 0.318, 0, 0.011, 0.017],
        [0.358, 0.296, 0, 0.006, 0.009],
        [0.354, 0.268, 0, 0.0006, 0.001],
      ],
      (x, y, z) => color(bill).lerp(color(0x455251), 0.43 * (1 - smoothstep(Math.abs(z), 0, 0.013))),
      m.world.cpu ? 8 : 16
    ),
    3
  )
  bind(
    sweep(
      m,
      [
        [0.268, 0.377, 0, 0.019, 0.026],
        [0.293, 0.351, 0, 0.014, 0.021],
        [0.307, 0.332, 0, 0.009, 0.015],
        [0.315, 0.316, 0, 0.006, 0.009],
        [0.316, 0.301, 0, 0.001, 0.001],
      ],
      0x1a2929,
      m.world.cpu ? 8 : 14
    ),
    10
  )
  const [x, y] = eye
  const depth = surface(x, y)
  for (const d of [-1, 1]) {
    m.oval([0.345, 0.361, d * 0.03], [0.006, 0.003, 0.003], 0x080f10, [0, 0, -0.56], 10)
    m.oval([x, y, d * depth], [0.019, 0.016, 0.007], 0x283836, [0, 0.35 * d, -0.17], 16)
  }
  assign(m, start, 3)
  for (const d of [-1, 1]) {
    const iris = m.shapes.length
    m.oval([x + 0.002, y, d * (depth + 0.004)], [0.015, 0.0135, 0.007], 0x0b1416, [0, 0.35 * d], 16)
    m.oval(
      [x + 0.007, y + 0.004, d * (depth + 0.008)],
      [0.0036, 0.0054, 0.003],
      0xe4edd8,
      [0, 0.35 * d, -0.24],
      10
    )
    assign(m, iris, 6)
  }
}

function feather(m, start, tip, width, depth, arch, pigment, rim = 0, camber = 0) {
  const dx = tip[0] - start[0]
  const dy = tip[1] - start[1]
  const length = Math.hypot(dx, dy)
  const rows = m.world.cpu ? 8 : 15,
    sides = m.world.cpu ? 6 : 10
  return rings(
    m,
    rows,
    sides,
    (i, a) => {
      const t = i / (rows - 1)
      const edge = t === 1 ? 0.002 : Math.sin(Math.PI * (0.104 + 0.896 * t)) ** 0.69
      const ridge = Math.sin(a) * width * edge + arch * Math.sin(Math.PI * t)
      return [
        start[0] + dx * t + (dy / length) * ridge,
        start[1] + dy * t - (dx / length) * ridge,
        lerp(start[2], tip[2], t) + Math.cos(a) * depth * edge + camber * Math.sin(Math.PI * t),
      ]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / sides) / (rows - 1)
      const lane = Math.abs(Math.sin((TAU * (i % sides)) / sides))
      const barbs = Math.sin(34 * t + 3.8 * lane)
      return color(pigment)
        .multiplyScalar(1.18 - 0.46 * lane + 0.095 * barbs)
        .lerp(color(0xc5cbae), rim * smoothstep(t, 0.76, 0.97))
    }
  )
}

function wings(m, d, surface) {
  const root = d < 0 ? 4 : 5
  const tip = d < 0 ? 7 : 8
  const wing = (g) => bind(g, root, tip, (x) => smoothstep(-x, 0.038, 0.224))
  wing(
    sweep(
      m,
      [
        [0.086, 0.419, d * 0.073, 0.011, 0.012],
        [0.055, 0.393, d * 0.082, 0.048, 0.034],
        [0.015, 0.34, d * 0.091, 0.075, 0.042],
        [-0.03, 0.269, d * 0.097, 0.086, 0.039],
        [-0.076, 0.206, d * 0.088, 0.078, 0.036],
        [-0.112, 0.155, d * 0.076, 0.056, 0.029],
        [-0.153, 0.105, d * 0.062, 0.018, 0.012],
        [-0.164, 0.089, d * 0.06, 0.001, 0.001],
      ],
      (x, y, z) => color(coverts).multiplyScalar(0.88 + 0.13 * Math.cos(155 * x - 98 * y + 31 * z)),
      m.world.cpu ? 10 : 18
    )
  )
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    wing(
      feather(
        m,
        [0.018 - 0.101 * t, 0.299 + 0.028 * t, d * (0.118 - 0.025 * t)],
        [-0.189 - 0.083 * t, 0.051 - 0.074 * t, d * (0.06 - 0.033 * t)],
        0.021,
        0.012,
        0.016,
        i % 2 ? dark : coverts,
        0,
        d * 0.018
      )
    )
  }
  // A short crescent of pale brush tips is visible on the folded wing.
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    wing(
      feather(
        m,
        [0.062 - 0.105 * t, 0.405 - 0.054 * t, d * (0.095 + 0.014 * t)],
        [
          -0.013 - 0.095 * t,
          0.219 - 0.012 * Math.sin(Math.PI * t) + 0.027 * t * t,
          d * (0.13 + 0.006 * Math.sin(Math.PI * t) - 0.011 * t),
        ],
        0.014,
        0.007,
        0.009,
        i % 2 ? coverts : dark,
        i < 5 ? 0.67 - 0.25 * t : 0,
        d * 0.022
      )
    )
  }
  // Cobalt streaks continue down the breast, underneath the wing.
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    const x = 0.109 - 0.068 * t,
      y = 0.337 + 0.039 * t
    const u = 0.054 - 0.074 * t,
      v = 0.199 - 0.043 * t
    const plume = feather(
      m,
      [x, y, d * (surface(x, y) - 0.009)],
      [u, v, d * surface(u, v)],
      0.013,
      0.007,
      -0.008,
      i % 2 ? 0x477899 : cobalt,
      i === 5 ? 0.53 : 0.11,
      d * 0.022
    )
    bind(plume, 1)
  }
}

// Work in the tangent plane of each pad. The outside foot hooks round the
// medial edge. Sample the actual triangles once, before merging the claws.
function instep(foot, anchor, yaw, tilt) {
  const {
    index,
    attributes: { position, joints },
  } = foot.geometry
  const frame = new Matrix4()
    .makeRotationY(yaw)
    .setPosition(anchor)
    .multiply(new Matrix4().makeRotationX(tilt - Math.PI / 2))
    .invert()
    .multiply(foot.matrixWorld)
  const blend = new Vector3()
  const vertices = [],
    triangles = [],
    map = new Map()
  for (let i = 0; i < index.count; i += 3) {
    const bone = joints.getX(index.getX(i))
    if (bone !== 24 && bone !== 23) continue
    for (let k = 0; k < 3; k++) {
      const j = index.getX(i + k)
      if (!map.has(j)) {
        map.set(j, vertices.length)
        const p = new Vector3().fromBufferAttribute(position, j)
        blend.copy(p).applyMatrix4(foot.actor.b[joints.getY(j)])
        p.applyMatrix4(foot.actor.b[joints.getX(j)]).lerp(blend, joints.getZ(j) / 255)
        vertices.push(p.applyMatrix4(frame))
      }
      triangles.push(map.get(j))
    }
  }
  return surfaceSampler(new BufferGeometry().setFromPoints(vertices).setIndex(triangles), -0.045, 0.045)
}

function paw(m, d, grip, yaw) {
  const joint = d < 0 ? 11 : 12
  const lateral = d * perchHalfWidth
  const tilt = d < 0 ? 0.25 : 0.85
  const height = instep(grip.foot, grip.perch(new Vector3(), -d), yaw, tilt)
  // The softer side of the instep rises slightly when the ankle flexes.
  const allowance = 0.002
  const hip = [0.012 + 0.02 * d, 0.232, d * 0.053]
  const leg = m.curl(
    [
      hip,
      [0.035 + 0.018 * d, 0.151, d * 0.051],
      [-0.011, 0.102, d * 0.045],
      [-0.002, 0.054, lateral + (d > 0 ? 0.013 : 0)],
      [0, d > 0 ? 0.015 : 0.01, lateral + (d > 0 ? 0.015 : 0)],
    ],
    [0.035, 0.021, 0.012, 0.009, 0.0075],
    (x, y) =>
      color(scaleGrey)
        .lerp(color(coverts), smoothstep(y, 0.09, 0.145))
        .multiplyScalar(0.94 + 0.09 * Math.cos(570 * y)),
    24,
    10
  )
  bind(leg, joint, 1, (_, y) => smoothstep(y, 0.026, 0.134))
  const start = m.shapes.length
  m.oval([0, 0.009, 0], [0.017, 0.008, 0.014], scaleGrey, [], 12)
  for (const finger of [-1, 0, 1, 2]) {
    const back = finger === 2
    const x = back ? -0.038 : finger ? 0.043 : 0.059
    const z = d * (back ? 0.009 : 0.023 * finger + 0.004)
    const toe = [x, 0.006, z]
    m.curl(
      [[0, 0.009, 0], [x * 0.39, 0.0086, z * 0.53], [x * 0.72, 0.0077, z * 0.82], toe],
      [0.0074, 0.0066, 0.0056, 0.0046],
      scaleGrey,
      12,
      8
    )
    m.curl(
      [toe, [x * 1.13, 0.0068, z * 1.1], [x * 1.24, 0.0046, z * 1.15], [x * 1.29, 0.0013, z * 1.16]],
      [0.0049, 0.0037, 0.0022, 0.0005],
      bill,
      8,
      6
    )
  }
  for (const g of m.shapes.slice(start)) {
    const p = g.attributes.position
    // At the edge of the toes a ray can miss the instep and hit the
    // shin below it. The claws bridge this edge instead of following it.
    for (let i = 0; i < p.count; i++) {
      const support = Math.max(-0.003, height(p.getX(i), -p.getZ(i), 0))
      p.setY(i, p.getY(i) + support + allowance)
    }
    g.rotateX(tilt).translate(0, 0, lateral)
    g.computeVertexNormals()
  }
  assign(m, start, joint)
}

export function footbird(w, grip) {
  const m = new Model(w, 1299, 786, 'Тёмно-синяя птица на ступне')
  const surface = mantle(m)
  face(m, surface)
  const toe = new Vector3(0, 0, 1)
    .transformDirection(grip.foot.actor.b[24])
    .transformDirection(grip.foot.matrixWorld)
  const yaw = Math.atan2(-toe.z, toe.x)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const tail = feather(
        m,
        [-0.113 - i * 0.004, 0.133 - i * 0.014, d * (0.009 + i * 0.01)],
        [-0.328 + i * 0.024, -0.367 + i * 0.074, d * (0.004 + i * 0.012)],
        0.012,
        0.009,
        0.018,
        i < 2 ? coverts : 0x1b3e50
      )
      bind(tail, 9)
    }
    wings(m, d, surface)
    paw(m, d, grip, yaw)
  }
  birdRig(m, 'jay')
  const o = m.place()
  const a = o.actor
  o.boundingSphere = new Sphere(new Vector3(-0.035, 0.14, 0), 0.6)
  const period = 9
  Object.assign(a.beast, {
    reach: eye[0],
    eye: eye[1],
    voicePoint: [0.359, 0.343, 0],
    voiceCue: [period, 3.21],
  })
  const near = new Vector3()
  const far = new Vector3()
  const fruit = new Vector3()
  const local = new Vector3()

  // Both tarsi follow the fitted foot after the human clearance pass.
  // The toes on the outer side turn around the rim of the instep.
  function plant() {
    grip.perch(near, 1)
    grip.perch(far, -1)
    grip.cherry(fruit)
    o.position.copy(near).lerp(far, 0.5)
    o.rotation.y = Math.atan2(o.position.z - fruit.z, fruit.x - o.position.x)
    o.updateMatrixWorld(true)
    for (const d of [-1, 1]) {
      o.worldToLocal(local.copy(d < 0 ? near : far))
      pivot(
        a.b[d < 0 ? 11 : 12],
        a.b[0],
        [0, 0, d * perchHalfWidth],
        0,
        yaw - o.rotation.y,
        0,
        local.x,
        local.y,
        local.z - d * perchHalfWidth
      )
    }
  }

  a.update = (_, t, observer) => {
    const { b, id } = a
    const beat = t % period
    const stoop = pulse(beat, 2.84, 3.56, 3.8, 4.56)
    const breath = pulse(beat, 3.1, 3.46, 3.73, 4.39)
    const flutter = pulse(beat, 3.15, 3.39, 3.53, 3.92)
    const ripple = 0.62 + 0.38 * Math.cos(29 * (beat - 3.39))
    const fan = flutter * (0.115 + 0.22 * ripple)
    a.breath = breath
    a.wing = flutter
    pivot(b[1], b[0], [-0.006, 0.14, 0], 0, 0, -0.1 * stoop, 0, 0.007 * breath)
    const look = observer ? alert(a, t, observer) * (1 - stoop) : 0
    const turn = 0.035 * Math.sin(((TAU * beat) / period) * 2) + 0.46 * look
    pivot(b[3], b[1], [0.178, 0.419, 0], 0, turn, -0.235 * stoop + 0.09 * Math.abs(look))
    const call = pulse(beat, 3.15, 3.24, 3.36, 3.57)
    pivot(b[10], b[3], [0.271, 0.373, 0], 0, 0, -0.23 * call)
    const shut = 0.89 * blink(t, id)
    b[6]
      .makeScale(1, 1 - shut, 1)
      .setPosition(0, eye[1] * shut, 0)
      .premultiply(b[3])
    for (const d of [-1, 1]) {
      const root = d < 0 ? 4 : 5
      pivot(b[root], b[1], [0.05, 0.38, d * 0.081], d * fan * 0.45, d * fan, -fan * 0.12)
      pivot(b[d < 0 ? 7 : 8], b[root], [-0.102, 0.22, d * 0.095], 0, d * fan * 0.39, 0)
    }
    pivot(b[9], b[1], [-0.165, 0.16, 0], 0, 0.04 * fan, 0.09 * stoop)
  }
  a.update(a, 0)
  plant()
  ;(w.afterHands ??= []).push(plant)
  return o
}
