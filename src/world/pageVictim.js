import { supporting } from './cast.js'
import { nativeSpan } from './nativeSpan.js'
import { nativePalm } from './nativeHand.js'
import { modelJoint } from './figurePlanes.js'
import * as T from 'three'
import { terrainY } from './grove.js'
import { color } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { digit, foot } from './extremities.js'
import { sitter as studyHead } from './sitter.js'
import { blink, palette, pulse } from './rig.js'
import { blend, join, rings, sweep } from './sculpt.js'

const skin = 0xe6c4a5
const ochre = color(0xb58a68)
const rose = color(0xc17c64)
const light = color(0xffdfb5)
const flesh = color(skin)
const bell = (x) => Math.exp(-x * x)
const smooth = T.MathUtils.smoothstep
const period = 12.8
const sighAt = 7.05

const pageY = (x, z) => 0.51 - 0.16 * (z - 0.28) + 0.066 * Math.abs(x + 0.21)
const onPage = (x, y, z) => {
  // Round the contact into the fore-edge beyond the leaf.
  const margin = (1 - smooth(x, 1.364, 1.419)) * smooth(x, -1.83, -1.785)
  return y + margin * Math.max(0, pageY(x, z) + 0.002 - y)
}
const pigment = (x, y, z) => {
  const brush = 0.04 * Math.sin(28 * x + 5 * z) * Math.cos(9 * y - 14 * z)
  const warm = 0.11 + 0.08 * Math.sin(4 * x - 6 * z) + 0.035 * Math.cos(17 * y + 10 * x)
  const ground = 1 - smooth(y, 0.09, 0.9)
  return flesh
    .clone()
    .lerp(rose, warm)
    .lerp(ochre, 0.26 * ground + 0.13 * bell((z - 0.04) / 0.24))
    .lerp(light, 0.13 + 0.11 * Math.cos(6 * z - y * 2))
    .multiplyScalar(0.96 + brush)
}

// The profile runs from nape and shoulders to the crease between the
// haunches. The ribs descend toward the book while the sacrum rolls up.
const torso = [
  [-1.94, 0.777, 0.329, 0.092, 0.119],
  [-1.77, 0.812, 0.326, 0.128, 0.24],
  [-1.61, 0.83, 0.318, 0.184, 0.39],
  [-1.36, 0.822, 0.303, 0.222, 0.419],
  [-1.04, 0.812, 0.292, 0.242, 0.407],
  [-0.71, 0.787, 0.294, 0.242, 0.369],
  [-0.37, 0.764, 0.308, 0.232, 0.305],
  [-0.02, 0.759, 0.342, 0.224, 0.276],
  [0.34, 0.765, 0.39, 0.23, 0.318],
  [0.69, 0.788, 0.423, 0.243, 0.374],
  [1.01, 0.798, 0.446, 0.257, 0.426],
  [1.22, 0.782, 0.462, 0.275, 0.456],
  [1.4, 0.751, 0.474, 0.271, 0.423],
  [1.56, 0.698, 0.479, 0.222, 0.333],
  [1.65, 0.649, 0.483, 0.136, 0.205],
  [1.716, 0.61, 0.482, 0.004, 0.006],
]
function surface(x, angle, lift = 0) {
  const j = torso.findIndex((p) => p[0] >= x)
  const a = torso[Math.max(0, j - 1)]
  const b = torso[Math.max(0, j)]
  const c = torso[Math.max(0, j - 2)]
  const d = torso[Math.min(torso.length - 1, j + 1)]
  const size = b[0] - a[0]
  const f = (x - a[0]) / (size || 1)
  const [y, z, ry, rz] = a.slice(1).map((v, k) => {
    const w = b[k + 1]
    return (
      T.MathUtils.lerp(v, w, f * f * (3 - 2 * f)) +
      size *
        f *
        (1 - f) *
        (((1 - f) * (w - c[k + 1])) / (b[0] - c[0] || 1) - (f * (d[k + 1] - v)) / (d[0] - a[0] || 1))
    )
  })
  const s = Math.sin(angle)
  const up = Math.cos(angle)
  const side = Math.abs(s)
  const blade = bell((x + 1.29 + 0.36 * side) / 0.31) * bell((side - 0.57) / 0.21)
  const lumbar = bell((x + 0.08) / 0.59) * bell((side - 0.23) / 0.17)
  const spine = bell((x + 0.77) / 0.88) * bell(s / 0.1)
  const hip = bell((x - 1.22) / 0.29) * bell((side - 0.44) / 0.34)
  const cleft = smooth(x, 0.97, 1.43) * bell(s / (0.16 + 0.33 * smooth(x, 1.48, 1.71)))
  // The inscription and the back share this exact surface.
  const sacrum = bell((x - 0.795 - 0.17 * side) / 0.19) * bell((side - 0.31) / 0.159)
  const iliac = bell((x - 0.91 + 0.18 * side) / 0.263) * bell((side - 0.73) / 0.146)
  const taper = bell((x - 1.418 - 0.114 * s) / 0.093) * bell((side - 0.62) / 0.258)
  const relief =
    Math.max(0, up) *
    (0.05 * blade +
      0.033 * lumbar -
      0.018 * spine +
      0.062 * hip -
      0.143 * cleft -
      0.016 * sacrum +
      0.019 * iliac -
      0.019 * taper)
  // Beyond the last ink stroke the section closes inside the thighs.
  // Fade the groove and shear with its radius so the upper arc cannot
  // fold through the underside of the pelvis at the final rings.
  const taperEnd = x > 1.56 ? smooth(ry, 0, 0.21) : 1
  const depth = z + s * (rz + lift) + taperEnd * 0.017 * up * Math.sin(x * 2.7)
  const height = y + up * (ry + lift) + taperEnd * (relief - 0.036 * s)
  return [x, onPage(x, height, depth), depth]
}

function trunk(w, parent) {
  const m = new Model(w, 1420, 778, 'Спина на раскрытом листе')
  const rows = w.cpu ? 65 : 104
  const sides = w.cpu ? 36 : 56
  const shell = rings(
    m,
    rows,
    sides,
    (j, angle) => surface(T.MathUtils.lerp(torso[0][0], torso.at(-1)[0], j / (rows - 1)), angle),
    (x, y, z, i) => {
      const angle = (i % sides) * ((2 * Math.PI) / sides)
      const up = Math.max(0, Math.cos(angle))
      const s = Math.sin(angle)
      const crease = up * bell(s / 0.15) * smooth(x, 0.99, 1.48)
      const lumbar = up * bell((x + 0.06) / 0.52) * bell((Math.abs(s) - 0.23) / 0.19)
      const blade = up * bell((x + 1.33 + Math.abs(s) * 0.3) / 0.46)
      return pigment(x, y, z)
        .lerp(
          rose,
          0.28 * crease + 0.17 * up * bell((x - 0.82) / 0.24) * bell((Math.abs(s) - 0.38) / 0.18)
        )
        .lerp(light, 0.16 * blade + 0.15 * lumbar)
        .multiplyScalar(1 - 0.19 * crease)
    }
  )
  nativeSpan(shell, supporting(), 4, sides)
  const ribcage = mount(m, parent, [0, 0, 0])
  const p = ribcage.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const rest = shell.attributes.position.array
  const moving = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const rise = smooth(p.getY(i) - pageY(x, p.getZ(i)), 0.02, 0.36)
    const ribs = (1 - smooth(x, -0.53, 0.78)) * smooth(x, -1.94, -1.23)
    if (rise * ribs > 0.001) moving.push([i, rise * ribs])
  }
  return (air) => {
    for (const [i, weight] of moving) p.setY(i, rest[3 * i + 1] + 0.027 * air * weight)
    p.needsUpdate = true
  }
}

// An inkwell's worth of separate pen strokes, projected over the back
// with the small changes in pressure of a hand-ruled manuscript.
function inscription(w, parent) {
  const m = new Model(w, 1420, 778, 'Чернильные знаки')
  const dye = (x, y, z) =>
    color(0x302119).lerp(color(0x795434), 0.23 + 0.16 * Math.sin(73 * x - 11 * y + 81 * z))
  function stroke(path, weight = 0.005) {
    const points = path.map(([x, angle]) => surface(x, angle, 0.0055))
    m.curl(
      points,
      [weight * 0.44, weight, weight * 0.83, weight * 0.57],
      dye,
      Math.max(7, 3 * path.length),
      5
    )
  }
  for (const [band, start, end, stagger] of [
    [0, 0.933, 1.465, -0.195],
    [1, 1.005, 1.477, 0.724],
  ]) {
    const at = (u, v) => [
      T.MathUtils.lerp(start, end, u) + (band ? -0.036 : 0.018) * v,
      stagger + 0.132 * v + 0.4 * (u - 0.49) + 0.029 * Math.sin(3 * u + band),
    ]
    const draw = (points, width) =>
      stroke(
        points.map(([u, v]) => at(u, v)),
        width
      )
    for (let line = 0; line < 4; line++) {
      const path = Array.from({ length: 16 }, (_, i) => [
        i / 15,
        line + 0.045 * Math.sin(i * 1.42 + line) + 0.039 * Math.cos(i * 0.59 + band),
      ])
      draw(path, 0.003)
    }
    draw(
      [
        [0.06, 0.69],
        [0.11, 1.31],
        [0.064, 1.82],
        [0.045, 2.62],
      ],
      0.0063
    )
    draw(
      [
        [0.07, 1.79],
        [0.155, 1.68],
        [0.164, 1.09],
        [0.09, 0.94],
      ],
      0.0052
    )
    for (let j = 0; j < 9; j++) {
      const u = 0.203 + j * 0.078
      const v = 1.55 + 0.88 * Math.sin(j * 1.98 + 4.2 * band) + 0.24 * Math.sin(j * j + band)
      const d = j % 4 === 2 ? -1 : 1
      draw(
        [
          [u - 0.026, v - 0.06],
          [u, v + 0.21],
          [u + 0.043, v],
          [u + 0.007, v - 0.23],
          [u - 0.015, v],
        ],
        0.008
      )
      if (j % 3 !== 1)
        draw(
          [
            [u + 0.028, v],
            [u + 0.038, v + d * 0.53],
            [u + 0.044, v + d * 0.89],
          ],
          0.0048
        )
      if ((j + band) % 3 === 1)
        draw(
          [
            [u + 0.018, v - 0.13],
            [u - 0.02, v - 0.65],
            [u - 0.051, v - 0.62],
          ],
          0.004
        )
    }
  }
  mount(m, parent, [0, 0, 0])
}

function legs(w, parent) {
  const m = new Model(w, 1420, 778, 'Колени за краем книги')
  for (const near of [false, true]) {
    const z = near ? 0.67 : 0.22
    const offset = near ? 0 : 0.073
    const spread = near ? 0.2 : -0.075
    const ankle = [2.738 + offset, 0.149, z + spread * 0.62]
    const kneeY = near ? 0.281 : 0.317
    const stations = [
      [0.98, 0.754, z, 0.03, 0.052],
      [1.16, 0.744, z, 0.196, 0.196],
      [1.32, 0.699, z + spread * 0.15, 0.234, 0.209],
      [1.48, 0.632, z + spread * 0.29, 0.21, 0.19],
      [1.68 + offset * 0.5, 0.531, z + spread * 0.55, 0.164, 0.147],
      [1.837 + offset, kneeY + 0.102, z + spread * 0.81, 0.13, 0.113],
      [2.002 + offset, kneeY, z + spread, 0.127, 0.097],
      [2.11 + offset, kneeY - 0.052, z + spread * 0.95, 0.109, 0.098],
      [2.237 + offset, kneeY - 0.06, z + spread * 0.86, 0.118, 0.105],
      [2.377 + offset, 0.22, z + spread * 0.67, 0.095, 0.097],
      [2.536 + offset, 0.183, z + spread * 0.52, 0.063, 0.068],
      [...ankle, 0.056, 0.062],
      [ankle[0] + 0.071, 0.123, ankle[2], 0.032, 0.044],
    ]
    const path = stations.flatMap((p, i) => (i ? [blend(stations[i - 1], p, 0.5), p] : [p]))
    const leg = sweep(
      m,
      path,
      (x, y, z) =>
        pigment(x, y, z).lerp(
          rose,
          0.19 * bell((x - 2.01 - offset) / 0.13) + 0.09 * bell((x - 2.76) / 0.086)
        ),
      w.cpu ? 18 : 28
    )
    // There is one interpolated section between consecutive landmarks.
    modelJoint(leg, w.cpu ? 18 : 28, 2 * 6, true)
    const p = leg.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, onPage(p.getX(i), p.getY(i), p.getZ(i)))
    leg.computeVertexNormals()
    join(leg, [1.28, 0.747, 0.46], [0.36, 0.33, 0.46], 0.71)

    const first = m.shapes.length
    foot(m, [0, 0, 0], false, near ? -1 : 1, skin, false)
    for (const shape of m.shapes.slice(first)) {
      shape
        .scale(1.69, 1.8, 1.94)
        .rotateY(near ? 1.42 : 1.69)
        .rotateZ(near ? -0.71 : -0.45)
        .translate(...ankle)
      const p = shape.attributes.position
      for (let i = 0; i < p.count; i++) {
        const contact = smooth(p.getX(i) - ankle[0], 0.07, 0.31)
        p.setY(i, p.getY(i) - 0.013 * contact)
      }
      shape.computeVertexNormals()
    }
  }
  const lower = mount(m, parent, [0, 0, 0])
  if (!w.ground) return
  // Slide the extended shins down the actual bank. At each foot the
  // deformation becomes a rigid translation, preserving the toe arches.
  lower.updateWorldMatrix(true, false)
  const v = new T.Vector3()
  const pos = lower.geometry.attributes.position
  for (const side of [-1, 1]) {
    let gap = Infinity
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) < 2.5 || side * (pos.getZ(i) - 0.44) < 0) continue
      v.fromBufferAttribute(pos, i).applyMatrix4(lower.matrixWorld)
      gap = Math.min(gap, v.y - terrainY(w.ground, v.x, v.z))
    }
    for (let i = 0; i < pos.count; i++) {
      if (side * (pos.getZ(i) - 0.44) < 0) continue
      const along = smooth(pos.getX(i), 1.54, 2.49)
      pos.setY(i, pos.getY(i) - (gap - 0.002) * along)
    }
  }
  lower.geometry.computeVertexNormals()
}

function hand(w, parent, wrist, elbow, near) {
  const pivot = new T.Group()
  parent.add(pivot)
  pivot.name = near ? 'Перехваченное запястье' : 'Дальнее запястье'
  pivot.position.set(...wrist)
  pivot.quaternion.setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    new T.Vector3(...wrist).sub(new T.Vector3(...elbow)).normalize()
  )
  const m = new Model(w, 1420, 778, 'Ладонь')
  sweep(
    m,
    [
      [0, -0.033, 0, 0.046, 0.045],
      [0, 0, 0, 0.052, 0.049],
      [0.001, 0.054, -0.002, 0.069, 0.039],
      [0.004, 0.099, 0, 0.083, 0.035],
      [0.005, 0.143, 0.005, 0.081, 0.029],
      [0.004, 0.165, 0.008, 0.073, 0.019],
      [0.004, 0.176, 0.007, 0.053, 0.006],
    ],
    (x, y, z) => flesh.clone().lerp(rose, 0.1 + 0.18 * smooth(z, 0.005, 0.049)),
    16
  )

  const sign = near ? -1 : 1
  nativePalm(m.shapes.at(-1), supporting(), 16, sign)
  m.oval([sign * 0.049, 0.063, -0.014], [0.047, 0.063, 0.028], 0xd8ad8e, [0, 0, -sign * 0.36], 14)
  mount(m, pivot, [0, 0, 0])
  const digits = []
  for (let j = 0; j < 5; j++) {
    const thumb = j === 4
    const x = sign * (thumb ? 0.072 : (1.5 - j) * 0.034)
    const y = thumb ? 0.073 : 0.158 - 0.005 * Math.abs(j - 1)
    const length = [0.139, 0.159, 0.145, 0.118, 0.122][j]
    const finger = new Model(w, 1420, 778, 'Палец')
    digit(
      finger,
      (t) => [
        (thumb ? sign * 0.061 : x * 0.16) * t - (thumb ? sign * 0.015 * t * t : 0),
        length * (t - 0.12 * t ** 3),
        -(0.028 + 0.008 * j) * t * t,
      ],
      thumb ? 0.024 : 0.019 - 0.0012 * j,
      skin,
      [0, 0, 1],
      0.86,
      1,
      thumb ? 0 : j + 1
    )
    digits.push(mount(finger, pivot, [x, y, thumb ? -0.012 : 0.012]))
  }
  return (dx, dy, dz, curl, t) => {
    pivot.position.set(wrist[0] + dx, wrist[1] + dy, wrist[2] + dz)
    for (const [j, finger] of digits.entries()) {
      finger.rotation.x = -curl * (0.58 + 0.14 * j) + 0.031 * Math.sin(t * 2.9 - 0.63 * j)
      finger.rotation.z = 0.015 * curl * (j - 2)
    }
  }
}

function reach(w, parent, stations, near) {
  const m = new Model(w, 1420, 778, near ? 'Ближняя рука' : 'Дальняя рука')
  const sides = w.cpu ? 14 : 22
  const path = stations.flatMap((p, i) => (i ? [blend(stations[i - 1], p, 0.5), p] : [p]))
  const wrist = stations.at(-2).slice(0, 3)
  // The captured wrist follows the final forearm segment beyond the bend.
  const forearm = stations.at(-4).slice(0, 3)
  const arm = sweep(m, path, pigment, sides)
  modelJoint(arm, sides, 2 * 4)
  join(arm, stations[0].slice(0, 3), [0.22, 0.23, 0.29], 0.7)
  const mesh = mount(m, parent, [0, 0, 0])
  const p = mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const rest = arm.attributes.position.array
  const fingers = hand(w, parent, wrist, forearm, near)
  return (t, air, strain) => {
    const offset = near ? 0.46 : 2.34
    const dx = 0.009 * Math.sin(t * 1.21 + offset) + 0.019 * strain
    const dy = 0.014 * air + 0.023 * strain
    const dz = 0.015 * Math.sin(t * 0.82 + offset) - 0.012 * strain
    for (let i = 0; i < p.count; i++) {
      const k = Math.floor(i / sides) / (path.length - 1)
      const f = smooth(k, 0.12, 0.875)
      p.setXYZ(i, rest[3 * i] + f * dx, rest[3 * i + 1] + f * dy, rest[3 * i + 2] + f * dz)
    }
    p.needsUpdate = true
    fingers(dx, dy, dz, 0.19 + (near ? 0.36 : 0.22) * strain + 0.1 * Math.sin(t * 1.01 + offset), t)
  }
}

function head(w, parent) {
  const neck = new Model(w, 1420, 778, 'Шея')
  sweep(
    neck,
    [
      [-2.09, 0.74, 0.414, 0.071, 0.066],
      [-2.0, 0.761, 0.387, 0.13, 0.115],
      [-1.86, 0.79, 0.358, 0.139, 0.122],
      [-1.72, 0.817, 0.345, 0.151, 0.151],
      [-1.61, 0.825, 0.337, 0.134, 0.151],
    ],
    pigment,
    21
  )
  mount(neck, parent, [0, 0, 0])
  const m = new Model(w, 1420, 778, 'Лицо у края книги')
  studyHead(
    m,
    [0, 0, 0],
    1,
    [0, 0, 0],
    { size: 0.302, skin, wig: 0x49342a, length: 0.65 },
    { tension: 0.67, lean: -0.22, flush: 0.34 }
  )
  const face = m.faces[0]
  const o = mount(m, parent, [-2.045, 0.78, 0.439])
  o.rotation.order = 'YXZ'

  // Apply only the expressive joints. The head turn carries all the
  // features and the sound source together.
  const { position: p, joints } = o.geometry.attributes
  const rest = p.array.slice()
  p.setUsage(T.DynamicDrawUsage)
  const bones = palette()
  const moving = []
  for (let i = 0; i < p.count; i++) {
    const a = joints.getX(i)
    const b = joints.getY(i)
    const weight = joints.getZ(i) / 255
    if (a > face.slot || b > face.slot) moving.push([i, a, b, weight])
  }
  const from = new T.Vector3()
  const to = new T.Vector3()
  resonator(w, 'pageBreath', o, [0, -0.148, 0.212])
  return (t, air, strain, sigh) => {
    o.rotation.set(0.94 - 0.081 * sigh + 0.018 * air, 0.042 * Math.sin(t * 0.49), 1.51 - 0.054 * strain)
    o.position.y = 0.78 + 0.015 * strain + 0.009 * air
    expression(
      bones,
      face,
      blink(t, 154),
      -0.26 + 0.25 * strain,
      -0.41,
      0.29 + 0.37 * strain,
      -0.43,
      0.11 + 0.79 * sigh,
      0.49 - 0.17 * strain,
      0.21
    )
    for (const [i, a, b, weight] of moving) {
      from.fromArray(rest, 3 * i)
      to.copy(from).applyMatrix4(bones[b])
      from.applyMatrix4(bones[a]).lerp(to, weight)
      p.setXYZ(i, from.x, from.y, from.z)
    }
    p.needsUpdate = true
  }
}

export function pageVictim(w, parent) {
  const figure = new T.Group()
  figure.name = 'На книге под лютней'
  parent.add(figure)
  const breathe = trunk(w, figure)
  legs(w, figure)
  inscription(w, figure)
  const look = head(w, figure)
  const near = reach(
    w,
    figure,
    [
      [-1.49, 0.816, 0.63, 0.063, 0.063],
      [-1.63, 0.861, 0.72, 0.151, 0.151],
      [-1.77, 0.971, 0.847, 0.139, 0.12],
      [-1.929, 1.142, 0.967, 0.096, 0.092],
      [-1.978, 1.295, 1.113, 0.084, 0.079],
      [-1.909, 1.462, 1.301, 0.085, 0.078],
      [-1.766, 1.666, 1.498, 0.064, 0.06],
      [-1.603, 1.896, 1.58, 0.052, 0.048],
      [-1.58, 1.927, 1.592, 0.041, 0.04],
    ],
    true
  )
  const far = reach(
    w,
    figure,
    [
      [-1.529, 0.83, 0.004, 0.073, 0.058],
      [-1.646, 0.903, -0.079, 0.125, 0.122],
      [-1.694, 0.94, -0.249, 0.116, 0.121],
      [-1.69, 0.92, -0.41, 0.1, 0.101],
      [-1.619, 0.865, -0.531, 0.086, 0.081],
      [-1.477, 0.832, -0.572, 0.087, 0.074],
      [-1.286, 0.82, -0.581, 0.064, 0.057],
      [-1.065, 0.8, -0.584, 0.053, 0.046],
      [-1.021, 0.799, -0.587, 0.041, 0.04],
    ],
    false
  )
  function pose(t) {
    const cycle = T.MathUtils.euclideanModulo(t, period)
    const strain = pulse(cycle, sighAt - 1.28, sighAt - 0.29, sighAt + 0.33, sighAt + 1.89)
    const sigh = pulse(cycle, sighAt - 0.15, sighAt + 0.3, sighAt + 0.72, sighAt + 1.58)
    const air = 0.32 * Math.sin(t * 1.74 + 0.23 * Math.sin(t * 0.91)) + 0.57 * strain - 0.49 * sigh
    breathe(air)
    // Carry the bowl on the ribs. The heel sits just above the mapped
    // shoulder patch, which lifts 24 mm with the breath.
    w.resonators.lute.parent.position.y = parent.position.y + (w.cpu ? 1.621 : 1.626) + 0.024 * air
    near(t, air, strain)
    far(t, air, strain)
    look(t, air, strain, sigh)
  }
  pose(0)
  w.animate.push(pose)
  return figure
}
