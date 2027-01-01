import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { Euler, MathUtils, Matrix4, Object3D, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { digit, foot, hand } from '../extremities.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, bind, palette, pivot, pulse } from '../rig.js'
import { blend, placeParts, sweep } from '../sculpt.js'

const back = [-0.9, 1.61, -0.88]
const head = [-1.515, 1.358, -0.652]
const tilt = [0.29, -0.77, -0.26]
const headSize = 0.211
const skin = 0xc8926c
const period = 21
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const { smoothstep } = MathUtils
const faceFrame = new Matrix4()
  .makeRotationFromEuler(new Euler(...tilt, 'YXZ'))
  .scale(new Vector3().setScalar(headSize))
  .setPosition(...head)
const facePoint = (point) => new Vector3(...point).applyMatrix4(faceFrame).toArray()
const row = (a, b, t, r, h = r) => [...blend(a, b, t), r, h]

function flesh(x, y, z) {
  const shoulder = bell(x + 0.908, 0.24) * bell(y - 1.493, 0.16) * bell(z + 0.73, 0.32)
  const side = bell(y - 1.27, 0.33) * bell(z + 1.15, 0.27)
  const glazed = fb(23 * x + 12 * y, 31 * z - 8 * x)
  return color(skin)
    .lerp(color(0xe3b691), 0.39 * shoulder)
    .lerp(color(0x9b664d), 0.22 * side)
    .multiplyScalar(0.94 + 0.17 * glazed + 0.024 * Math.sin(87 * x + 37 * z - 14 * y))
}

function trunk(m, n) {
  const stations = [
    [-0.482, 1.154, -1.268, 0.001, 0.001],
    [-0.456, 1.194, -1.258, 0.123, 0.171],
    [-0.449, 1.259, -1.237, 0.19, 0.213],
    [-0.473, 1.318, -1.206, 0.21, 0.214],
    [-0.526, 1.356, -1.168, 0.199, 0.207],
    [-0.59, 1.381, -1.118, 0.189, 0.201],
    [-0.66, 1.391, -1.067, 0.184, 0.203],
    [-0.729, 1.405, -1.016, 0.18, 0.219],
    [-0.81, 1.411, -0.975, 0.183, 0.237],
    [-0.886, 1.412, -0.937, 0.187, 0.247],
    [-0.963, 1.413, -0.9, 0.185, 0.24],
    [-1.036, 1.411, -0.859, 0.181, 0.224],
    [-1.098, 1.409, -0.824, 0.164, 0.202],
    [-1.153, 1.415, -0.794, 0.143, 0.169],
    [-1.205, 1.417, -0.756, 0.124, 0.138],
    [-1.257, 1.413, -0.728, 0.108, 0.113],
    [-1.306, 1.402, -0.704, 0.103, 0.098],
    [-1.349, 1.391, -0.681, 0.08, 0.085],
    [-1.402, 1.371, -0.651, 0.034, 0.057],
  ]
  const form = sweep(m, stations, flesh, n)
  // Transport around the flexed hip rolls the chest roughly 45 degrees.
  // At the sternum the downward axis is the difference of the two sweep
  // axes. Keep the belly against the board and the spine on the upper arc.
  const front = -Math.PI / 4
  modelTrunk(form, n, { hip: 3, chest: 10, front, reach: 0.08, strength: 0.44, support: 1 })
  const p = form.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const [cx, cy] = stations[Math.floor(i / n)]
    const outward = Math.sin(((i % n) * 2 * Math.PI) / n - front)
    const dorsal = smoothstep(y - cy, 0.01, 0.17)
    const blades = bell(cx + 0.985 - 0.031 * outward, 0.175) * bell(Math.abs(outward) - 0.51, 0.24)
    const spine = bell(outward + 0.066, 0.12) * bell(cx + 0.775, 0.3)
    const ribs = bell(cx + 0.72, 0.127) * bell(outward - 0.76, 0.28) * Math.cos(65 * cx - y * 20)
    p.setXYZ(
      i,
      x,
      y + dorsal * (0.02 * blades - 0.011 * spine) - 0.006 * ribs,
      Math.min(z + 0.008 * ribs, -0.674 + 3.7 * Math.max(0, y - 1.338))
    )
  }
  return form
}

function leg(m, near, n) {
  const side = near ? 1 : -1
  const hip = near ? [-0.48, 1.245, -1.102] : [-0.584, 1.225, -1.388]
  const knee = near ? [-0.835, 0.679, -1.105] : [-0.956, 0.61, -1.547]
  const ankle = near ? [-0.565, 0.134, -1.325] : [-1.013, 0.135, -1.663]
  const g = sweep(
    m,
    [
      row(hip, knee, -0.27, 0.065, 0.069),
      row(hip, knee, -0.11, 0.151, 0.14),
      row(hip, knee, 0.1, 0.168, 0.156),
      row(hip, knee, 0.28, 0.16, 0.145),
      row(hip, knee, 0.47, 0.142, 0.127),
      row(hip, knee, 0.66, 0.119, 0.108),
      row(hip, knee, 0.86, 0.089, 0.086),
      [...knee, 0.083, 0.084],
      row(knee, ankle, 0.13, 0.076, 0.076),
      row(knee, ankle, 0.285, 0.103, 0.086),
      row(knee, ankle, 0.45, 0.105, 0.087),
      row(knee, ankle, 0.6, 0.087, 0.074),
      row(knee, ankle, 0.78, 0.066, 0.057),
      row(knee, ankle, 0.95, 0.053, 0.048),
      [...ankle, 0.049, 0.049],
      row(knee, ankle, 1.12, 0.038, 0.048),
    ],
    (x, y, z) => flesh(x, y, z).multiplyScalar(0.88 + 0.095 * bell(y - knee[1], 0.059)),
    n
  )
  modelJoint(g, n, 7, true)
  const start = m.shapes.length
  foot(m, [0, 0, 0], false, side, skin, false)
  placeParts(m, start, [ankle[0], 0.119, ankle[2]], [0, near ? -0.48 : -0.63, 0], [1.32, 1.53, 1.49])
  const pad = m.shapes[start]
  for (const g of m.shapes.slice(start)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(0.0002, p.getY(i) - 0.004))
    g.computeVertexNormals()
    bind(g, 0)
  }
  bind(g, 0)
  return { g, n, cut: 3, port: near ? 2 : 3, foot: pad }
}

const wrist = [0.628, -0.862, 0.481]
const fingerPaths = [
  [
    [0.006, -0.293, 0.819],
    [-0.297, -0.155, 1.008],
    [-0.457, -0.041, 0.884],
    [-0.509, 0.053, 0.667],
  ],
  [
    [-0.047, -0.379, 0.841],
    [-0.381, -0.308, 0.934],
    [-0.538, -0.196, 0.779],
    [-0.562, -0.079, 0.565],
  ],
  [
    [-0.069, -0.472, 0.811],
    [-0.348, -0.463, 0.835],
    [-0.51, -0.365, 0.722],
    [-0.547, -0.273, 0.515],
  ],
  [
    [-0.009, -0.548, 0.768],
    [-0.25, -0.602, 0.727],
    [-0.398, -0.549, 0.636],
    [-0.457, -0.449, 0.507],
  ],
  [
    [0.268, -0.564, 0.816],
    [0.417, -0.306, 0.723],
    [0.478, -0.025, 0.58],
    [0.473, 0.19, 0.574],
  ],
]

function arm(m, near, n) {
  const shoulder = near ? [-0.953, 1.405, -0.778] : [-1.02, 1.392, -1.052]
  const elbow = near ? [-0.982, 0.926, -0.922] : [-0.962, 0.934, -1.153]
  const end = near ? facePoint(wrist) : [-0.569, 0.897, -1.376]
  const forearm = row(elbow, end, 0.372, 0.079, 0.076)
  forearm[2] -= near ? 0.039 : 0.008
  const palm = [
    [0.477, -0.768, 0.636, 0.23, 0.145],
    [0.336, -0.652, 0.756, 0.27, 0.141],
    [0.194, -0.516, 0.847, 0.29, 0.129],
    [0.079, -0.431, 0.88, 0.255, 0.096],
    [-0.023, -0.407, 0.895, 0.208, 0.065],
    [-0.105, -0.412, 0.884, 0.172, 0.024],
  ].map(([x, y, z, r, d]) => [...facePoint([x, y, z]), r * headSize, d * headSize])
  const g = sweep(
    m,
    [
      row(shoulder, elbow, 0.24, 0.13, 0.128),
      row(shoulder, elbow, 0.35, 0.118, 0.119),
      row(shoulder, elbow, 0.48, 0.11, 0.103),
      row(shoulder, elbow, 0.61, 0.099, 0.096),
      row(shoulder, elbow, 0.76, 0.088, 0.081),
      row(shoulder, elbow, 0.9, 0.077, 0.075),
      [...elbow, 0.075, 0.072],
      row(elbow, end, 0.119, 0.074, 0.079),
      row(elbow, end, 0.217, 0.077, 0.079),
      forearm,
      row(elbow, end, 0.53, 0.072, 0.069),
      row(elbow, end, 0.685, 0.068, 0.062),
      row(elbow, end, 0.816, 0.053, 0.051),
      row(elbow, end, 0.925, 0.045, 0.041),
      [...end, 0.044, 0.035],
      ...(near ? palm : [row(elbow, end, 1.066, 0.035, 0.025)]),
    ],
    (x, y, z) => {
      const sinew = Math.cos(147 * y + 122 * x) * bell(x + 1.39, 0.127)
      return flesh(x, y, z).multiplyScalar(0.88 + 0.14 * bell(x + 1.14, 0.36) + 0.032 * sinew)
    },
    n
  )
  modelJoint(g, n, 6, false, undefined, near ? 14 : undefined)
  bind(g, 1)
  if (!near) {
    const start = m.shapes.length
    hand(m, elbow, end, -1, 0xb78060, true, 0.6, -0.16)
    assign(m, start, 1)
  }
  m.body.arms.push({ shoulder })
  return { g, n, cut: 0, port: near ? 0 : 1 }
}

function knuckle(w, parent, points, finger) {
  const m = new Model(w, 1490, 840, `Пальцы игрока ${finger + 1}`)
  const [a, b, c, d] = points
  digit(
    m,
    (t) => blend(blend(blend(a, b, t), blend(b, c, t), t), blend(blend(b, c, t), blend(c, d, t), t), t),
    [0.071, 0.073, 0.061, 0.053, 0.091][finger],
    finger === 0 || finger === 4 ? 0xd7a882 : 0xc8916b,
    [0, 0, 1],
    0.78,
    1,
    finger === 4 ? 0 : finger + 1
  )
  const pivot = facePoint(a)
  placeParts(
    m,
    0,
    facePoint([0, 0, 0]).map((v, i) => v - pivot[i]),
    tilt,
    [headSize, headSize, headSize]
  )
  const joint = mount(m, parent, pivot)
  const tip = new Object3D()
  tip.position.set(...facePoint(d).map((v, i) => v - pivot[i]))
  joint.add(tip)
  return [joint, tip]
}

function articulated(mesh, material, bones) {
  if (!material) return
  mesh.material = material
  mesh.onBeforeRender = (_renderer, _scene, _camera, _geometry, paint) => {
    if (!paint.defines?.ARTICULATED) return
    paint.uniforms.bones.value = bones
    paint.uniformsNeedUpdate = true
  }
}

export function player(w, root) {
  const part = (name) => new Model(w, 1490, 840, name)
  const n = w.cpu ? 20 : 32
  const lo = part('Игрок')
  lo.body = { arms: [] }
  const torso = trunk(lo, n)
  bind(torso, 0, 1, (x, y) => smoothstep(-x, 0.56, 1.032) * smoothstep(y, 1.02, 1.29))
  const q = n / 4
  skinCage(
    lo,
    torso,
    n,
    0,
    torso.attributes.position.count / n - 1,
    [
      [-Math.round(0.75 * q), 8, q, 5],
      [2 * q, 8, q, 5],
      [3 * q, 1, q, 4],
      [2 * q, 1, q, 4],
    ],
    [arm(lo, true, n), arm(lo, false, n), leg(lo, true, n), leg(lo, false, n)]
  )
  assign(lo, 0, 0)
  const body = mount(lo, root, [0, 0, 0])
  const bodyBones = palette()
  articulated(body, w.flesh, bodyBones)
  const shoulders = new Object3D()
  shoulders.name = 'Лопатки игрока'
  shoulders.rotation.order = 'YXZ'
  shoulders.position.set(...back)
  body.add(shoulders)
  const upper = new Object3D()
  upper.position.set(...back.map((v) => -v))
  shoulders.add(upper)
  const hi = part('Лицо игрока')
  studyHead(
    hi,
    head,
    1,
    tilt,
    { size: headSize, skin: 0xd0a17a, wig: 0x573d24, length: 0.38 },
    { tension: 0.68, lean: -0.38, flush: 0.49 }
  )
  // The short cut ends at the cap. Remove the lower locks, each of
  // which the portrait draws as a swept core and two fine highlights.
  const locks = w.cpu ? 32 : 42
  hi.shapes.splice(-3 * locks)
  assign(hi, 0, 0)
  hi.wing = 2
  for (const shape of hi.shapes) shape.deleteAttribute('art')
  const faceBones = palette()
  articulated(mount(hi, upper, [0, 0, 0]), w.flesh, faceBones)
  const palm = new Object3D()
  palm.position.set(...facePoint([0.19, -0.52, 0.847]))
  upper.add(palm)
  const fingers = fingerPaths.map((points, i) => knuckle(w, upper, points, i))
  const mouth = new Object3D()
  mouth.position.set(...facePoint([0, -0.492, 0.701]))
  upper.add(mouth)
  Object.assign(body.userData, { shoulders, mouth, palm, fingertips: fingers.map(([, tip]) => tip) })

  // Lift the rib cage at the shoulder anchor, above the stationary legs.
  const move = (time) => {
    const t = ((time % period) + period) % period
    const breath = pulse(t, 0.69, 0.961, 1.37, 2.94) + 0.61 * pulse(t, 11.6, 12.691, 13.13, 14.72)
    const recoil = pulse(t, 5.79, 6.041, 6.28, 7.52)
    const grip = pulse(t, 15.62, 15.891, 16.33, 17.71)
    shoulders.rotation.set(
      0.015 * breath - 0.025 * recoil,
      0.013 * recoil,
      0.015 * recoil - 0.008 * breath
    )
    shoulders.position.set(back[0] + 0.012 * recoil, back[1] + 0.009 * breath, back[2] - 0.01 * recoil)
    pivot(
      bodyBones[1],
      bodyBones[0],
      back,
      shoulders.rotation.x,
      shoulders.rotation.y,
      shoulders.rotation.z,
      shoulders.position.x - back[0],
      shoulders.position.y - back[1],
      shoulders.position.z - back[2]
    )
    const blink = pulse(t, 3.13, 3.22, 3.25, 3.49) + pulse(t, 13.85, 13.94, 13.97, 14.17)
    expression(
      faceBones,
      hi.faces[0],
      blink,
      -0.22 + 0.62 * recoil,
      -0.31,
      0.15 + 0.4 * recoil,
      -0.12,
      0.21 * breath,
      0.12
    )
    for (let i = 0; i < fingers.length; i++) {
      const [joint] = fingers[i]
      joint.rotation.y = (0.045 + 0.013 * i) * grip - 0.036 * recoil
      joint.rotation.z = (i === 4 ? -0.043 : 0.02 + 0.009 * i) * grip
    }
  }
  w.animate.push(move)
  move(0)
  return body
}
