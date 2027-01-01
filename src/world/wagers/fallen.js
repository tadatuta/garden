import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model, gold, ivory } from '../art.js'
import { mount } from '../chorus.js'
import { digit, foot, hand } from '../extremities.js'
import { terrainY } from '../grove.js'
import { base, height, X, Z } from '../map.js'
import { sitter as studyHead } from '../sitter.js'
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
const ribBase = [1.032, 0.924, 0.541]
const boardLift = (y, z) => Math.max(0, 0.148 + 0.008 * smoothstep(y, 0.34, 1.1) + s * (y - 1.56) - c * z)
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
      const pec = (0.059 - 0.016 * u) * bell(width - 0.49, 0.33) * bell(x - 0.29 + 0.09 * u, 0.24)
      const sternum = 0.023 * bell(u, 0.18) * bell(x - 0.26, 0.24)
      const ribs = 0.039 * bell(x - 0.505 - width * 0.38, 0.135)
      const ribHollows =
        0.014 * bell(width - 0.65, 0.29) * bell(x - 0.76, 0.24) * Math.cos(32 * x - 7 * width)
      const collar = 0.042 * bell(x - 0.079 + width * 0.215, 0.082) * bell(width - 0.5, 0.41)
      const navel = 0.052 * bell(u, 0.147) * bell(x - 1.24, 0.106)
      const abdomen = 0.039 * bell(width - 0.29, 0.22) * bell(x - 1.17 - 0.24 * u, 0.37)
      const tendon = 0.041 * bell(width - 0.39 - 0.63 * (x + 0.44), 0.15) * bell(x + 0.404, 0.178)
      // The shoulder blades, lumbar groove and iliac crest turn with the back.
      const blade =
        (0.077 + 0.023 * u) * bell(width - 0.59 - 0.51 * (x - 0.24), 0.23) * bell(x - 0.27, 0.33)
      const spine = 0.046 * bell(u, 0.16) * bell(x - 0.83, 0.73)
      const back = 0.042 * bell(width - 0.29, 0.19) * bell(x - 1.13, 0.57)
      const crest = 0.069 * bell(width - 0.59, 0.32) * bell(x - 1.68 - 0.17 * u, 0.32)
      const depth =
        f *
        (h +
          (f > 0
            ? pec + sternum + ribs + ribHollows + collar + abdomen + tendon - navel
            : blade - spine + back + crest))
      const across = r * u * Math.cos(roll) + depth * Math.sin(roll)
      return [x + 0.406 * across, y + 0.914 * across, z + depth * Math.cos(roll) - r * u * Math.sin(roll)]
    },
    skin
  )
  modelTrunk(g, 28, { hip: 0, chest: 10, reach: -0.119, strength: 0.34, support: -1 })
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
      row(hip, knee, 0.334, 0.423, 0.348),
      row(hip, knee, 0.517, 0.392, 0.316),
      row(hip, knee, 0.724, 0.322, 0.27),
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
  modelJoint(g, 20, 6, true)
  bind(g, 1)
  const start = m.shapes.length
  foot(m, [0, 0, 0], false, d, skin, false)
  placeParts(m, start, ankle, [0, near ? 1.646 : 1.424, 0], [4.18, 4.18, 4.18])
  assign(m, start, 1)
  return { g, n: 20, cut: 0, side: d, curve: saddle }
}

function arm(m, near) {
  const shoulder = near ? [-0.244, 0.809, 0.385] : [0.279, 2.074, 0.823]
  const elbow = near ? [-0.945, 0.348, 0.019] : [0.63, 3.13, 0.952]
  const end = near ? wrist : [-0.676, 2.469, 0.618]
  m.body.arms.push({ shoulder })
  const forearm = (t, r, d) => {
    const section = row(elbow, end, t, r, d)
    // The raised forearm arches above the board before it folds into the hair.
    if (!near) section[2] += 0.082 * Math.sin(Math.PI * t) ** 2
    return section
  }
  const g = sweep(
    m,
    [
      row(shoulder, elbow, 0.085, 0.263, 0.256),
      row(shoulder, elbow, 0.222, 0.256, 0.248),
      row(shoulder, elbow, 0.379, 0.229, 0.219),
      row(shoulder, elbow, 0.571, 0.204, 0.207),
      row(shoulder, elbow, 0.811, 0.161, 0.164),
      row(shoulder, elbow, 0.932, 0.151, 0.153),
      [...elbow, 0.162, 0.158],
      forearm(0.124, 0.161, 0.166),
      forearm(0.297, 0.167, 0.163),
      forearm(0.497, 0.146, 0.145),
      forearm(0.713, 0.119, 0.123),
      forearm(0.899, 0.098, 0.098),
      [...end, 0.101, 0.087],
      forearm(1.06, 0.074, 0.062),
    ],
    skin,
    20,
    [0, -s, c]
  )
  modelJoint(g, 20, 6)
  if (near) chain(g, 20, [2, 13, 0], [0.04, 0.47, 0.861])
  else {
    // The hand lies over the crown, and the forearm yields when the head turns.
    chain(g, 20, [2, 3], [0.44, 0.916])
    const start = m.shapes.length
    hand(m, [0.21, 0.16, 0], [0, 0.16, 0], 1, skin, true, 1, 0.18)
    for (const part of m.shapes.slice(start)) part.translate(0, -0.16, 0)
    placeParts(m, start, end, [0, 0.137, 0.312], [3.89, 3.89, 3.89])
    assign(m, start, 3)
  }
  return { g, n: 20, cut: 0, port: near ? 0 : 1 }
}

// The palm faces the spectator. The knuckles and fingertips rest on the
// boards, with a separate arched path for every phalanx and thumb.
function palm(m) {
  const point = (l, w, z) => board(-1.79 - 0.658 * l - 0.753 * w, -1.11 - 0.753 * l + 0.658 * w, z)
  const back = [0, s, -c]
  const profile = [
    [-0.047, 0.248, 0.086, 0.074],
    [0, 0.241, 0.101, 0.089],
    [0.087, 0.239, 0.122, 0.088],
    [0.162, 0.231, 0.145, 0.082],
    [0.239, 0.22, 0.161, 0.074],
    [0.294, 0.212, 0.163, 0.067],
    [0.334, 0.207, 0.139, 0.047],
    [0.359, 0.207, 0.087, 0.009],
  ]
  const steps = m.world.cpu ? 3 : 5
  const sides = m.world.cpu ? 20 : 28
  const samples = profile.flatMap((p, j) =>
    j === profile.length - 1
      ? [p]
      : Array.from({ length: steps }, (_, i) => blend(p, profile[j + 1], i / steps))
  )
  const tone = color(skin)
  const palmCreases = (l, w) => {
    const life = bell(l - 0.104 - 0.81 * (w - 0.065) ** 2 * 10, 0.015) * bell(w - 0.042, 0.067)
    const head = bell(l - 0.201 + 0.25 * w + 1.95 * w * w, 0.018) * bell(w, 0.095)
    const heart = bell(l - 0.254 - 0.18 * w + 2.05 * w * w, 0.012) * bell(w + 0.058, 0.083)
    return 0.8 * life + 0.88 * head + heart
  }
  rings(
    m,
    samples.length,
    sides,
    (i, a) => {
      const [l, z, r, h] = samples[i]
      const w = r * Math.sin(a),
        face = Math.cos(a)
      const thenar = 0.035 * bell(w - 0.083, 0.049) * bell(l - 0.114, 0.083)
      const heel = 0.022 * bell(w + 0.071, 0.053) * bell(l - 0.103, 0.088)
      const pads = 0.019 * bell(l - 0.275, 0.064) * bell(w, 0.15)
      const hollow = 0.022 * bell(w + 0.009, 0.069) * bell(l - 0.193, 0.085)
      const fold = 0.011 * bell(w, 0.076) * bell(l - 0.026, 0.014)
      const relief = thenar + heel + pads - hollow - fold - 0.007 * palmCreases(l, w)
      return point(l, w, z + h * face + relief * Math.max(0, face) ** 0.7)
    },
    (_x, _y, _z, i) => {
      const [l, , r] = samples[Math.floor(i / sides)]
      const a = (TAU * (i % sides)) / sides
      const w = r * Math.sin(a),
        face = Math.max(0, Math.cos(a))
      const crease = face * palmCreases(l, w)
      const flush =
        face * (0.41 * bell(l - 0.278, 0.074) + 0.49 * bell(w - 0.089, 0.064) * bell(l - 0.145, 0.09))
      return tone
        .clone()
        .lerp(color(0xba6e4c), flush)
        .multiplyScalar(0.91 + 0.08 * face - 0.27 * crease + 0.056 * fb(w * 39, l * 16))
    }
  )
  nativePalm(m.shapes.at(-1), supporting(), sides)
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
      back,
      0.86,
      1,
      j + 1
    )
  }
  digit(
    m,
    (t) => point(0.068 + 0.202 * t, 0.074 + 0.318 * t - 0.052 * t * t, 0.241 - 0.048 * t),
    0.063,
    skin,
    back,
    0.86,
    1,
    0
  )
}

function knife(m) {
  // Follow the board from the embedded point through the palm above the fingers.
  const along = (t) => board(-2.938 + t, -1.452 + 0.155 * t, 0.143 + 0.144 * t)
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
  studyHead(
    m,
    [-0.74, 1.91, 0.813],
    1,
    [0.526, -0.368, 1.047],
    {
      size: 0.529,
      skin,
      wig: 0x442c20,
      length: 0.538,
    },
    { tension: 0.63, lean: 0.29, flush: 0.22 }
  )
  const f = m.faces[0],
    p = new Vector3(),
    mouth = new Vector3()
  let mouthSamples = 0
  for (const g of m.shapes.slice(start)) {
    const { position: v, color: j, joints } = g.attributes
    if (joints.getY(0) === 2) continue
    for (let i = 0; i < v.count; i++) {
      p.fromBufferAttribute(v, i).applyMatrix4(f.inverse).divideScalar(f.h)
      const { x, y, z } = p,
        a = Math.abs(x),
        front = smoothstep(z, 0.21, 0.55)
      const brow = front * bell(a - 0.142, 0.144) * bell(y - 0.192, 0.066)
      const corners = front * bell(y + 0.496, 0.13) * bell(a - 0.199, 0.1)
      const lids = front * bell(y + 0.062, 0.054) * bell(a - 0.264, 0.209)
      const cheek = front * bell(a - 0.364, 0.14) * bell(y + 0.215, 0.11)
      const hollow = front * bell(a - 0.373 + 0.22 * (y + 0.41), 0.113) * bell(y + 0.41, 0.108)
      const stubble = front * smoothstep(-y, 0.332, 0.656) * (1 - bell(x, 0.229) * bell(y + 0.486, 0.092))
      p.y += (0.047 + 0.071 * x) * brow - (0.045 - 0.111 * x) * corners
      p.z += 0.059 * front * bell(x, 0.112) * bell(y + 0.244, 0.123) + 0.032 * cheek - 0.055 * hollow
      p.x *= 1 - 0.105 * smoothstep(-y, 0.391, 0.887)
      p.multiplyScalar(f.h).applyMatrix4(f.frame)
      v.setXYZ(i, p.x, p.y, p.z)
      if (joints.getX(i) === f.slot + 9 && joints.getZ(i) === 0) {
        mouth.add(p)
        mouthSamples++
      }
      const shade =
        1 - 0.37 * lids - 0.181 * hollow + 0.089 * cheek - stubble * (0.274 + 0.17 * fb(47 * x, 73 * y))
      j.setXYZ(
        i,
        j.getX(i) * shade,
        j.getY(i) * (shade + 0.035 * stubble),
        j.getZ(i) * (shade + 0.108 * stubble + 0.102 * lids)
      )
    }
    g.computeVertexNormals()
  }
  // The centre of the lip seam uses the same jaw matrix as its visible vertices.
  mouth.divideScalar(mouthSamples)
  const clearance = boardLift(mouth.y, mouth.z)
  mouth.y -= s * clearance
  mouth.z += c * clearance
  return { face: f, lipSeam: mouth }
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
      const { x, y, z } = p
      const joint = bell(x - 3.29, 0.291) * bell(y - 1.63, 0.409)
      const under = bell(x + 0.227, 0.362) * bell(y - 1.614, 0.352)
      const breast = bell(x - 0.42, 0.107) * bell(y - 0.98, 0.124) * smoothstep(z, 0.76, 0.917)
      const navel = bell(x - 1.35, 0.13) * bell(y - 0.9, 0.15) * smoothstep(z, 0.88, 1.02)
      const back = bell(x - 0.67, 0.68) * bell(y - 1.06, 0.37) * (1 - smoothstep(z, 0.31, 0.56))
      const shin = bell(y - 1.37 + 0.78 * (x - 3.37), 0.091) * bell(x - 3.87, 0.51)
      const strokes = fb(x * 11 + z * 3, y * 15 - z * 6)
      col.multiplyScalar(
        0.994 -
          0.23 * under -
          0.134 * bell(x - 1.643, 0.737) -
          0.285 * breast -
          0.143 * navel -
          0.14 * back +
          0.09 * shin +
          0.079 * strokes
      )
      col.y *= 1 - 0.105 * joint - 0.14 * breast
      col.z *= 1 - 0.188 * joint - 0.23 * breast + 0.044 * back
    }
  )
  palm(m)
  const { face, lipSeam } = likeness(m)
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
      const lift = boardLift(y, z)
      p.setY(i, y - s * lift)
      p.setZ(i, z + c * lift)
    }
  }
  mesh.geometry.computeVertexNormals()
  const blade = new Model(w, 1483, 936, 'Нож в доске')
  knife(blade)
  mount(blade, mesh, [0, 0, 0])
  const b = palette(),
    expansion = new Matrix4()
  const mouth = (mesh.userData.mouth = new Vector3())
  mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const move = (time) => {
    const t = time % 21
    const look = pulse(t, 8.17, 8.69, 12.18, 13.89)
    const close = pulse(t, 13.47, 13.83, 14.35, 15.24)
    const intake = pulse(t, 2.44, 3.06, 3.18, 3.87)
    const cry = pulse(t, 3.02, 3.21, 3.43, 4.04)
    const release = pulse(t, 3.43, 4.04, 4.58, 5.92)
    const recovery = pulse(t, 5.18, 5.47, 5.62, 6.41)
    const cycle = (TAU * t) / 21
    const breath = 0.5 - 0.5 * Math.cos(5 * cycle + 0.63 * Math.sin(cycle))
    const air = 0.018 * breath * (1 - 0.7 * intake) + 0.024 * intake - 0.011 * release + 0.01 * recovery
    pivot(
      b[2],
      b[1],
      ribBase,
      0.007 * release,
      -0.004 * breath,
      -0.016 * intake + 0.009 * release,
      0,
      0.008 * breath,
      air
    )
    const spread = 0.006 * breath + 0.011 * intake - 0.005 * release
    const depth = 0.008 * breath + 0.017 * intake - 0.006 * release
    expansion
      .makeScale(1, 1 + spread, 1 + depth)
      .setPosition(0, -ribBase[1] * spread, -ribBase[2] * depth)
    b[2].multiply(expansion)
    pivot(b[13], b[0], wrist, 0, 0, 0, 0, 0, Math.max(0, air) * 0.25)
    // Lift from the board as the head turns so the crown can roll clear.
    const lift = 0.028 * intake + 0.019 * cry + 0.018 * look + 0.008 * close
    pivot(
      b[3],
      b[2],
      throat,
      0.038 * look - 0.046 * intake - 0.05 * cry + 0.024 * release,
      0.091 * look + 0.092 * intake + 0.021 * cry,
      0.021 * close - 0.034 * intake - 0.022 * cry + 0.018 * release,
      0,
      -s * lift,
      c * lift
    )
    expression(
      b,
      face,
      Math.max(close, 0.69 * cry, blink(t, 1483) * pulse(t, 0, 0.39, 20.6, 21)),
      -0.719 + 1.246 * look,
      -0.273 - 0.417 * look + 0.569 * intake,
      0.19 + 0.37 * intake + 0.33 * cry,
      -0.539 - 0.193 * cry,
      0.16 + 0.17 * breath + 0.16 * intake + 0.61 * cry + 0.14 * recovery,
      0.19 + 0.15 * release,
      -0.22 - 0.26 * cry
    )
    mouth.copy(lipSeam).applyMatrix4(b[face.slot + 9])
  }
  move(0)
  w.animate.push(move)
  return mesh
}
