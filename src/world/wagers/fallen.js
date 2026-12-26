import { MathUtils, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model, gold, ivory } from '../art.js'
import { mount } from '../chorus.js'
import { digit, foot, hand } from '../extremities.js'
import { terrainY } from '../grove.js'
import { base, height, X, Z } from '../map.js'
import { portrait } from '../portrait.js'
import { assign, bind, blink, chain, palette, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'

const skin = 0xe0ae81
const { smoothstep } = MathUtils
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const row = (a, b, t, r, d = r) => [...blend(a, b, t), r, d]
const c = Math.cos(0.34),
  s = Math.sin(0.34)
// Distances along the face of the board, then out from its surface.
const board = (x, y, z) => [x, 1.56 + c * y - s * z, s * y + c * z]
const wrist = board(-1.79, -1.11, 0.241)
const throat = [-0.375, 1.625, 0.672]
const floor = (w, x, z) => {
  const u = X(1483) + x * Math.cos(0.11) + z * Math.sin(0.11)
  const v = Z(936) - x * Math.sin(0.11) + z * Math.cos(0.11)
  return (w.ground ? terrainY(w.ground, u, v) : height(u, v)) - base(1483, 936)
}

// The knees turn up together while the shoulders open towards the viewer.
// Each section gives the spine, breadth, depth and twist around that spine.
function trunk(m) {
  const rows = [
    [1.91, 0.531, 1.167, 0.652, 0.583, 1.453],
    [1.787, 0.564, 1.129, 0.651, 0.543, 1.399],
    [1.656, 0.61, 1.063, 0.613, 0.502, 1.329],
    [1.464, 0.676, 0.924, 0.563, 0.46, 1.125],
    [1.236, 0.784, 0.734, 0.532, 0.436, 0.871],
    [1.058, 0.864, 0.571, 0.547, 0.418, 0.703],
    [0.88, 0.965, 0.482, 0.586, 0.421, 0.493],
    [0.71, 1.074, 0.469, 0.651, 0.436, 0.326],
    [0.555, 1.155, 0.498, 0.704, 0.446, 0.135],
    [0.413, 1.23, 0.52, 0.733, 0.446, -0.063],
    [0.251, 1.314, 0.547, 0.766, 0.427, -0.198],
    [0.111, 1.374, 0.572, 0.788, 0.396, -0.293],
    [0.011, 1.426, 0.59, 0.788, 0.365, -0.317],
    [-0.088, 1.47, 0.599, 0.747, 0.342, -0.323],
    [-0.153, 1.515, 0.608, 0.677, 0.306, -0.317],
    [-0.219, 1.552, 0.624, 0.524, 0.278, -0.271],
    [-0.274, 1.595, 0.65, 0.352, 0.254, -0.254],
    [...throat, 0.263, 0.247, -0.21],
    [-0.496, 1.721, 0.712, 0.241, 0.23, -0.18],
    [-0.62, 1.804, 0.761, 0.193, 0.171, -0.16],
  ]
  const g = rings(
    m,
    rows.length,
    28,
    (i, a) => {
      const [x, y, z, r, h, roll] = rows[i]
      const u = Math.sin(a),
        f = Math.cos(a),
        width = Math.abs(u)
      const sternum = 0.045 * bell(width - 0.51, 0.35) * bell(x - 0.34, 0.24)
      const ribs = 0.033 * bell(x - 0.505 - width * 0.38, 0.117)
      const collar = 0.037 * bell(x - 0.079 + width * 0.215, 0.071) * bell(width - 0.5, 0.41)
      const navel = 0.04 * bell(u, 0.114) * bell(x - 1.24, 0.087)
      const depth = f * (h + (f > 0 ? sternum + ribs + collar - navel : -0.026 * bell(u, 0.17)))
      const across = r * u * Math.cos(roll) + depth * Math.sin(roll)
      return [x + 0.406 * across, y + 0.914 * across, z + depth * Math.cos(roll) - r * u * Math.sin(roll)]
    },
    skin
  )
  chain(g, 28, [1, 2, 3], [0.157, 0.633, 1])
  return g
}

const saddle = [
  [2.219, 0.975, 1.171],
  [2.356, 0.864, 1.158],
  [2.497, 0.599, 1.146],
  [2.48, 0.397, 1.131],
  [2.31, 0.164, 1.115],
  [2.047, 0.059, 1.091],
]

function leg(m, d) {
  const near = d < 0
  const hip = near ? [2.076, 0.496, 1.498] : [2.091, 0.548, 0.83]
  const knee = near ? [3.23, 1.42, 1.415] : [3.34, 1.765, 0.652]
  const ankle = near ? [4.472, 0.326, 1.328] : [4.659, 0.334, 0.55]
  const calf = row(knee, ankle, 0.341, 0.256, 0.231)
  calf[1] -= 0.069
  const g = sweep(
    m,
    [
      row(hip, knee, 0.191, 0.417, 0.348),
      row(hip, knee, 0.334, 0.409, 0.344),
      row(hip, knee, 0.517, 0.367, 0.312),
      row(hip, knee, 0.724, 0.31, 0.27),
      row(hip, knee, 0.879, 0.279, 0.249),
      row(hip, knee, 0.957, 0.263, 0.245),
      [...knee, 0.276, 0.246],
      row(knee, ankle, 0.074, 0.257, 0.231),
      row(knee, ankle, 0.159, 0.218, 0.213),
      row(knee, ankle, 0.24, 0.232, 0.226),
      calf,
      row(knee, ankle, 0.464, 0.228, 0.209),
      row(knee, ankle, 0.601, 0.181, 0.181),
      row(knee, ankle, 0.746, 0.151, 0.142),
      row(knee, ankle, 0.873, 0.127, 0.119),
      row(knee, ankle, 0.955, 0.118, 0.12),
      [...ankle, 0.128, 0.138],
      row(knee, ankle, 1.047, 0.101, 0.101),
      row(knee, ankle, 1.091, 0.043),
    ],
    skin,
    20
  )
  bind(g, 1)
  const start = m.shapes.length
  foot(m, [0, 0, 0], false, d, skin, false)
  placeParts(m, start, ankle, [0, near ? 1.646 : 1.424, 0], [4.18, 4.18, 4.18])
  assign(m, start, 1)
  return { g, n: 20, cut: 0, side: d, curve: saddle }
}

function arm(m, near) {
  const shoulder = near ? [-0.244, 0.809, 0.385] : [0.279, 2.074, 0.823]
  const elbow = near ? [-0.945, 0.348, 0.019] : [0.882, 2.968, 0.975]
  const end = near ? wrist : [-0.047, 2.845, 0.8]
  m.body.arms.push({ shoulder })
  const g = sweep(
    m,
    [
      row(shoulder, elbow, 0.085, 0.263, 0.256),
      row(shoulder, elbow, 0.222, 0.247, 0.245),
      row(shoulder, elbow, 0.379, 0.212, 0.205),
      row(shoulder, elbow, 0.571, 0.193, 0.199),
      row(shoulder, elbow, 0.811, 0.161, 0.164),
      row(shoulder, elbow, 0.932, 0.151, 0.153),
      [...elbow, 0.162, 0.158],
      row(elbow, end, 0.124, 0.161, 0.166),
      row(elbow, end, 0.297, 0.167, 0.163),
      row(elbow, end, 0.497, 0.146, 0.145),
      row(elbow, end, 0.713, 0.119, 0.123),
      row(elbow, end, 0.899, 0.098, 0.098),
      [...end, 0.101, 0.087],
      row(elbow, end, 1.06, 0.074, 0.062),
    ],
    skin,
    20,
    [0, -s, c]
  )
  chain(g, 20, [2, 13, 0], [0.04, 0.47, 0.861])
  if (!near) {
    const start = m.shapes.length
    hand(m, [0.21, 0.16, 0], [0, 0.16, 0], 1, skin, true, 1, 0.18)
    for (const part of m.shapes.slice(start)) part.translate(0, -0.16, 0)
    placeParts(m, start, end, [0, 0, 0.207], [3.89, 3.89, 3.89])
  }
  return { g, n: 20, cut: 0, port: near ? 0 : 1 }
}

// The palm faces the spectator. The knuckles and fingertips rest on the
// boards, with a separate arched path for every phalanx and thumb.
function palm(m) {
  const point = (l, w, z) => board(-1.79 - 0.658 * l - 0.753 * w, -1.11 - 0.753 * l + 0.658 * w, z)
  const back = [0, s, -c]
  sweep(
    m,
    [
      [-0.047, 0.248, 0.086, 0.074],
      [0, 0.241, 0.101, 0.089],
      [0.087, 0.239, 0.122, 0.088],
      [0.162, 0.231, 0.145, 0.082],
      [0.239, 0.22, 0.161, 0.074],
      [0.294, 0.212, 0.163, 0.067],
      [0.334, 0.207, 0.139, 0.047],
      [0.359, 0.207, 0.087, 0.009],
    ].map(([l, z, r, h]) => [...point(l, 0, z), r, h]),
    skin,
    20,
    back
  )
  for (let j = 0; j < 4; j++) {
    const length = [0.309, 0.354, 0.322, 0.248][j]
    const spread = [0.118, 0.034, -0.026, -0.092][j]
    digit(
      m,
      (t) =>
        point(
          0.294 - 0.012 * (j - 1) ** 2 + length * t,
          (1.5 - j) * 0.074 + t * spread,
          0.207 - 0.034 * t + 0.013 * Math.sin(5 * t) + 0.014 * t ** 4
        ),
      0.044 - 0.002 * j,
      skin,
      back
    )
  }
  digit(
    m,
    (t) => point(0.068 + 0.202 * t, 0.074 + 0.318 * t - 0.052 * t * t, 0.241 - 0.048 * t),
    0.063,
    skin,
    back
  )
  for (let i = 0; i < 2; i++) {
    m.curl(
      [
        point(0.156 + i * 0.043, 0.104, 0.281),
        point(0.172 + i * 0.047, 0.048, 0.307 - i * 0.014),
        point(0.193 + i * 0.048, -0.021, 0.304 - i * 0.014),
        point(0.221 + i * 0.042, -0.091, 0.275 - i * 0.009),
      ],
      [0.001, 0.004, 0.004, 0.001],
      0xb37e56,
      9,
      5
    )
  }
}

function knife(m) {
  const along = (t) => board(-2.938 + t, -1.596 + 0.157 * t, 0.14 + 0.413 * t)
  const steel = 0xa8a89a
  sweep(
    m,
    [
      [...along(0), 0.002, 0.002],
      [...along(0.347), 0.024, 0.009],
      [...along(0.897), 0.051, 0.014],
      [...along(1.316), 0.071, 0.018],
    ],
    (x, y, z, i) => color([ivory, steel, 0x757576, 0x46474a, steel, ivory, ivory, steel][i % 8]),
    8,
    [0, -s, c]
  )
  for (const [a, b, r, h, col] of [
    [1.29, 1.334, 0.143, 0.143, steel],
    [1.334, 1.385, 0.092, 0.075, gold],
    [1.385, 1.818, 0.073, 0.067, 0x85572c],
    [1.818, 1.855, 0.077, 0.084, gold],
    [1.855, 1.883, 0.124, 0.124, steel],
    [1.883, 1.921, 0.122, 0.061, ivory],
  ])
    m.rod(along(a), along(b), r, h, col, 20)
  for (let j = 0; j < 9; j++)
    m.rod(along(1.403 + 0.048 * j), along(1.419 + 0.048 * j), 0.074, 0.074, 0xbd9053, 14)
}

function likeness(m) {
  const start = m.shapes.length
  portrait(m, [-0.74, 1.91, 0.813], 1, [0.526, -0.368, 1.047], {
    size: 0.529,
    skin,
    wig: 0x442c20,
    length: 0.538,
  })
  const f = m.faces[0],
    p = new Vector3()
  for (const g of m.shapes.slice(start)) {
    const { position: v, color: j, joints } = g.attributes
    if (joints.getY(0) === 2) continue
    for (let i = 0; i < v.count; i++) {
      p.fromBufferAttribute(v, i).applyMatrix4(f.inverse).divideScalar(f.h)
      const { x, y, z } = p,
        a = Math.abs(x),
        front = smoothstep(z, 0.21, 0.55)
      const brow = front * bell(a - 0.142, 0.144) * bell(y - 0.192, 0.066)
      const mouth = front * bell(y + 0.496, 0.13) * bell(a - 0.199, 0.1)
      const lids = front * bell(y + 0.062, 0.054) * bell(a - 0.264, 0.209)
      const stubble = front * smoothstep(-y, 0.332, 0.656) * (1 - bell(x, 0.229) * bell(y + 0.486, 0.092))
      p.y += 0.047 * brow - (0.045 - 0.111 * x) * mouth
      p.z += 0.059 * front * bell(x, 0.112) * bell(y + 0.244, 0.123)
      p.x *= 1 - 0.105 * smoothstep(-y, 0.391, 0.887)
      p.multiplyScalar(f.h).applyMatrix4(f.frame)
      v.setXYZ(i, p.x, p.y, p.z)
      const shade = 1 - 0.37 * lids - stubble * (0.274 + 0.17 * fb(47 * x, 73 * y))
      j.setXYZ(
        i,
        j.getX(i) * shade,
        j.getY(i) * (shade + 0.035 * stubble),
        j.getZ(i) * (shade + 0.108 * stubble + 0.102 * lids)
      )
    }
    g.computeVertexNormals()
  }
  return f
}

export function fallen(w) {
  const m = new Model(w, 1483, 936, 'Игрок у опрокинутого стола')
  m.body = { arms: [] }
  skinCage(
    m,
    trunk(m),
    28,
    0,
    19,
    [
      [18, 8, 6, 7],
      [4, 8, 6, 7],
    ],
    [leg(m, -1), leg(m, 1), arm(m, true), arm(m, false)],
    (p, col) => {
      const joint = bell(p.x - 3.29, 0.291) * bell(p.y - 1.63, 0.409)
      const under = bell(p.x + 0.227, 0.362) * bell(p.y - 1.614, 0.352)
      col.multiplyScalar(
        0.994 - 0.23 * under - 0.145 * bell(p.x - 1.643, 0.737) + 0.042 * fb(p.x * 8, p.y * 14)
      )
      col.y *= 1 - 0.092 * joint
      col.z *= 1 - 0.184 * joint
    }
  )
  palm(m)
  const face = likeness(m)
  assign(m, 0, 0)
  const mesh = m.place(1, 0.11)
  mesh.material = w.flesh
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (x > 1.1 && y < 1.3) {
      const ground = floor(w, x, z)
      p.setY(i, Math.max(ground, y + ground * (1 - smoothstep(y, 0.378, 1.3))))
    } else if (x < 1.15) {
      const limit = 0.148 + 0.008 * smoothstep(y, 0.34, 1.1)
      const lift = Math.max(0, limit + s * (y - 1.56) - c * z)
      p.setY(i, y - s * lift)
      p.setZ(i, z + c * lift)
    }
  }
  mesh.geometry.computeVertexNormals()
  const blade = new Model(w, 1483, 936, 'Нож в доске')
  knife(blade)
  mount(blade, mesh, [0, 0, 0])
  const b = palette()
  mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const move = (time) => {
    const t = time % 21
    const lift = pulse(t, 2.71, 3.62, 4.21, 6.069)
    const look = pulse(t, 8.17, 8.69, 12.18, 13.89)
    const close = pulse(t, 13.47, 13.83, 14.35, 15.24)
    const breath = 0.5 - 0.5 * Math.cos((5 * TAU * t) / 21)
    const air = 0.019 * breath + 0.029 * lift
    pivot(b[2], b[1], [1.032, 0.924, 0.541], 0, -0.004 * breath, -0.011 * lift, 0, 0.008 * breath, air)
    pivot(b[13], b[0], wrist, 0, 0, 0, 0, 0, air * 0.25)
    pivot(
      b[3],
      b[2],
      throat,
      0.038 * look - 0.091 * lift,
      0.091 * look + 0.103 * lift,
      0.021 * close - 0.042 * lift
    )
    expression(
      b,
      face,
      Math.max(close, blink(t, 1483) * pulse(t, 0, 0.39, 20.6, 21)),
      -0.719 + 1.246 * look,
      -0.273 - 0.417 * look + 0.572 * lift,
      0.19 + 0.504 * lift,
      -0.539,
      0.311 + 0.213 * breath + 0.362 * lift
    )
  }
  move(0)
  w.animate.push(move)
  return mesh
}
