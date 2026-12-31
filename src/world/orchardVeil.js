import { BufferAttribute, BufferGeometry, Color, MathUtils, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { expression, plant } from './acting.js'
import { fitEggShoulders } from './eggShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { base, height, X, Z } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const { smoothstep, lerp, clamp } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Tiles 138 and 154. Warm reflected light on the lower lip and chin,
// a cool shadow under the veil and a long highlight down the near thigh.
function paint(w, o) {
  const tint = sitterPigment(w, o)
  const { face, hips, pelvis } = o.actor.body
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const bone = joints.getX(i)
    let light = 1,
      rose = 0
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.24, 0.56)
      if (bone === 3 && joints.getY(i) === 2) {
        // Gather the locks under the folded back edge.
        p.x *= 1 - 0.07 * smoothstep(-y, 0.01, 0.8)
        p.z *= 1 - 0.09 * smoothstep(-y, 0.01, 0.8)
        p.y *= 0.996
        light = 0.51
      } else {
        const nose = front * bell(x / 0.123) * bell((y + 0.17) / 0.245)
        const chin = front * bell(x / 0.31) * bell((y + 0.755) / 0.152)
        const mouth = front * bell(x / 0.195) * bell((y + 0.485) / 0.089)
        p.x *= 1 - 0.085 * smoothstep(-y, 0.28, 0.81)
        p.z += 0.033 * nose + 0.047 * chin + 0.029 * mouth
        light = 0.87 + 0.16 * chin + 0.08 * nose - 0.27 * smoothstep(y, -0.31, 0.39)
        rose = 0.36 * mouth + 0.08 * nose
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const h = p.y - pelvis
      const flank = bell((p.x - hips - 0.116) / 0.052)
      const rim = flank * bell((h - 0.223 + 0.41 * p.z) / 0.195)
      const thigh = bell((p.x - 0.202 + 0.032 * h) / 0.052) * bell((h + 0.269) / 0.211)
      const crease = flank * bell((h - 0.116 + 0.35 * p.z) / 0.033)
      light = 0.998 + 0.137 * rim + 0.119 * thigh - 0.13 * crease - 0.13 * smoothstep(-p.x, 0.02, 0.23)
      rose = 0.052 * bell((h + 0.43) / 0.092)
      if (bone === 1 || bone === 2) {
        p.x += (p.x - hips) * 0.072 * bell((h - 0.065) / 0.157)
        p.z -= 0.01 * flank * bell(h / 0.128) * smoothstep(-p.z, 0.015, 0.095)
        position.setXYZ(i, p.x, p.y, p.z)
      }
    }
    tint.setXYZ(
      i,
      tint.getX(i) * light,
      tint.getY(i) * (light * 1.113 - rose),
      tint.getZ(i) * (light * 1.23 - rose)
    )
  }
}

export function orchardVeil(w, o) {
  const a = o.actor
  a.body = {
    ...a.body,
    face: { ...a.body.face, voice: ['sigh', 5.7, 0.055, 17, 1.04], breathAt: 6.4, breathPeriod: 17 },
  }
  const { body, b } = a
  const { face, hips, pelvis, legs, arms } = body
  o.name = 'Под колпаком · фигура в светлом покрывале'
  a.carrier = true
  o.rotation.y = -Math.PI / 2
  o.position.set(X(1139) + 0.55, base(1139, 612), Z(612) - hips * o.scale.x)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = Z(612)
  }
  paint(w, o)
  b[27].elements.splice(0, 8, 0.13, -0.065, 0.04, -0.11, 0.14, 0.13, -0.09, 0.12)
  b[30].fromArray([
    -0.04, -0.15, 0.08, 0.01, -0.23, 0.22, 0.12, 0.03, 0.11, -0.14, 0.03, 0.01, -0.2, 0.06, 0.18, 0.18,
  ])
  b[31].elements.splice(0, 7, 0.06, 0.23, 0.18, -0.06, 0.04, 0.15, 0.03)
  const waist = [hips, pelvis, 0]
  const neck = [face.origin[0], face.origin[1] - 0.104, face.origin[2] - 0.03]
  const soles = [[], []]
  const { position, joints } = o.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 21 || bone === 24) soles[(bone - 21) / 3].push(i)
  }
  const feet = [new Matrix4(), new Matrix4()]
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const point = new Vector3()
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    for (const [i, { d, ankle }] of legs.entries()) {
      const foot = feet[i]
      const dx = hips + 0.082 * d - ankle[0]
      const dz = 0.057 * d + 0.021 - ankle[2]
      const yaw = d * 0.085
      pivot(foot, b[0], ankle, 0, yaw, 0, dx, 0, dz)
      const level = (x, z) => {
        point
          .set(ankle[0] + x, ankle[1], ankle[2] + z)
          .applyMatrix4(foot)
          .applyMatrix4(o.matrixWorld)
        return ground(point.x, point.z)
      }
      const pitch = Math.atan2(level(0, -0.04) - level(0, 0.166), 0.206 * o.scale.z)
      const roll = Math.atan2(level(0.048, 0.05) - level(-0.048, 0.05), 0.096 * o.scale.x)
      pivot(foot, b[0], ankle, pitch, yaw, roll, dx, 0, dz)
      let gap = Infinity
      for (const index of soles[i]) {
        point
          .fromBufferAttribute(o.geometry.attributes.position, index)
          .applyMatrix4(foot)
          .applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - ground(point.x, point.z))
      }
      foot.elements[13] += (0.003 - gap) / o.scale.y
    }
  }
  a.fitGround()
  // The forearms disappear behind the near figure. Fold them across
  // the front at different heights, leaving room for the other elbow.
  const hands = [
    palmTarget(arms[0], 0, [-0.041, 1.302, 0.247], [0.97, 0.25, 0.056], [0, 0, -1]),
    palmTarget(arms[1], 0, [0.071, 1.119, 0.247], [-1, -0.304, 0.092], [0, 0, -1]),
  ]
  const elbows = [
    [-0.49, -1, -0.36],
    [0.38, -1, -0.33],
  ]
  const knees = [
    [-0.09, 0, 1],
    [0.04, 0, 1],
  ]
  const visitor = new Vector3()
  const inverse = new Matrix4()
  const pose = (actor, t, eye) => {
    const s = t % 17
    const glance = pulse(s, 2.9, 3.52, 5.41, 6.95)
    const listen = pulse(s, 3.28, 4.82, 5.64, 7.58)
    const sigh = pulse(s, 5.81, 6.4, 6.74, 8.2)
    const sink = pulse(s, 9.66, 11.93, 12.76, 15.92)
    const air = 0.47 * Math.sin((8 * Math.PI * s) / 17) + 0.44 * listen - 0.42 * sigh
    b[31].elements[7] = air
    pivot(b[1], b[0], waist, 0.122, 0, 0, 0, -0.066 - 0.014 * sink, 0.012 * sink)
    pivot(b[2], b[1], waist, 0.19 + 0.021 * sink - 0.014 * listen, -0.118, -0.039 + 0.006 * air)
    for (const [i, { thigh, hip, knee, ankle }] of legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], knees[i], true)
    }
    for (const [i, { id, shoulder, elbow, wrist, finger, knuckle, d }] of arms.entries()) {
      b[id + 2].multiplyMatrices(b[2], hands[i])
      pivot(b[finger], b[id + 2], knuckle, 0, -d * (0.042 + 0.076 * sigh + 0.061 * sink), 0)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], elbows[i])
    }
    const elapsed = t - (actor.noticedAt ?? -20)
    const look = pulse(elapsed, 0.04, 0.25, 0.85, 1.52)
    const turn = pulse(elapsed, 0.17, 0.57, 0.96, 1.96)
    const pitch = -0.451 - 0.073 * listen + 0.057 * sink + 0.008 * air
    const yaw = -0.186 + 0.094 * listen
    pivot(b[3], b[2], neck, pitch, yaw, 0.018)
    let vx = 0,
      vy = 0
    if (eye && (look || turn)) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      vx = clamp(Math.atan2(visitor.x, visitor.z), -0.74, 0.74)
      vy = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.65, 0.65)
      pivot(b[3], b[2], neck, pitch - 0.13 * turn * vy, yaw + 0.15 * turn * vx, 0.018)
    }
    expression(
      b,
      face,
      blink(s, actor.id),
      lerp(0.24 + 0.28 * glance, vx, look),
      lerp(0.09 + 0.13 * glance - 0.21 * sink, vy, look),
      0.07 + 0.16 * listen,
      0.057 + 0.085 * listen,
      0.09 + 0.21 * sigh + 0.027 * air,
      0.38 - 0.19 * listen
    )
  }
  supportedPose(w, a, pose, [0, 0.12, -0.024, 0.0, -0.012])
  pose(a, 0, o.position)
  fitEggShoulders(o, w.cpu ? 20 : 28)
  drape(w, o)
  return o
}

// The leading edge curls round the temples. From the crown it opens
// over the shoulders and falls clear of the hip. The far hem is inferred.
// Each station gives the centre and edge in (height, depth), then half-width.
const folds = [
  [1.594, 0.38, 1.447, 0.337, 0.118],
  [1.685, 0.344, 1.431, 0.319, 0.137],
  [1.714, 0.258, 1.418, 0.297, 0.157],
  [1.704, 0.177, 1.392, 0.27, 0.191],
  [1.64, 0.096, 1.355, 0.229, 0.238],
  [1.514, 0.065, 1.33, 0.174, 0.253],
  [1.397, 0.012, 1.311, 0.09, 0.24],
  [1.246, -0.054, 1.229, 0.015, 0.193],
  [1.097, -0.123, 1.096, -0.059, 0.182],
  [0.934, -0.22, 0.934, -0.15, 0.204],
  [0.78, -0.257, 0.783, -0.178, 0.207],
  [0.58, -0.292, 0.653, -0.199, 0.219],
  [0.36, -0.349, 0.464, -0.231, 0.246],
  [0.176, -0.428, 0.316, -0.264, 0.259],
]
function drape(w, o) {
  const { b, body } = o.actor
  const n = w.cpu ? 26 : 56
  const steps = w.cpu ? 2 : 5
  const rows = steps * (folds.length - 1)
  const count = (rows + 1) * (n + 1)
  const g = new BufferGeometry()
  const attr = (name, k, T = Float32Array) => {
    const a = new BufferAttribute(new T(k * count), k)
    g.setAttribute(name, a)
    return a
  }
  const pos = attr('position', 3)
  const tint = attr('color', 3)
  const skin = attr('joints', 3, Uint8Array)
  const art = attr('art', 3)
  attr('wind', 1)
  const triangles = []
  const ivory = new Color(0xe7e6d9)
  const ochre = new Color(0xc19b7c)
  const paint = new Color()
  const rim = (base(1139, 612) + 1.62 - o.position.y) / o.scale.y
  for (let j = 0; j <= rows; j++) {
    const v = j / steps
    const l = Math.min(folds.length - 2, Math.floor(v))
    const t = v - l
    const [cy, cz, ey, ez, width] = folds[l].map((a, i) => {
      const prev = (folds[l - 1] ?? folds[l])[i]
      const next = folds[l + 1][i]
      const after = (folds[l + 2] ?? folds[l + 1])[i]
      return (
        lerp(a, next, t * t * (3 - 2 * t)) +
        0.5 * t * (1 - t) * ((next - prev) * (1 - t) - (after - a) * t)
      )
    })
    for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i
      const u = (2 * i) / n - 1
      const curve = lerp(1.55, 0.64, smoothstep(v, 5, 10))
      const angle = u * curve
      const edge = (1 - Math.cos(angle)) / (1 - Math.cos(curve))
      const q = 9 * u + 0.61 * Math.sin(0.7 * v + 2 * u) - 0.21 * v
      const fold = 0.72 * Math.sin(q) + 0.28 * Math.sin(2.1 * q + 0.25 * v)
      const free = smoothstep(v, 6, 13)
      const seam = i === 0 || i === n || j === 0 || j === rows
      const depth = fold * (0.0018 + 0.011 * free) + (seam ? 0.003 : 0)
      const x =
        lerp(-0.006, 0.036, smoothstep(v, 3, 10)) +
        (width * Math.sin(angle)) / Math.sin(curve) +
        depth * Math.sin(angle)
      const y =
        lerp(cy, ey, edge) +
        depth * Math.cos(angle) * (1 - smoothstep(v, 1, 5)) +
        0.037 * free * u +
        0.023 * free * fold
      const z = lerp(cz, ez, edge) - depth * Math.cos(angle) * smoothstep(v, 1, 5)
      pos.setXYZ(k, x, y, z)
      const below = 1 - smoothstep(y, rim - 0.048, rim + 0.06)
      const light =
        0.94 +
        0.045 * fold +
        0.016 * Math.sin(71 * u + 0.8 * v) +
        0.052 * Math.sin(6 * u - v * 0.33) -
        0.16 * edge * free
      paint
        .copy(ivory)
        .lerp(ochre, below)
        .multiplyScalar(seam ? 0.74 : light)
      tint.setXYZ(k, paint.r, paint.g, paint.b)
      art.setXYZ(k, u, v / 13, -0.38)
      // Keep the top in the head frame without treating it as a hair lock
      // in the figure shader. Let the trailing hem follow less of the hip.
      if (y < 0.78) skin.setXYZ(k, 1, 0, Math.round(128 * (1 - smoothstep(y, 0.18, 0.78))))
      else if (y < 1.329) skin.setXYZ(k, 2, 1, Math.round(255 * (1 - smoothstep(y, 0.918, 1.287))))
      else skin.setXYZ(k, 2, 3, Math.round(255 * smoothstep(y, 1.329, 1.51)))
      if (i && j) triangles.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2)
    }
  }
  g.setIndex(triangles)
  g.computeVertexNormals()
  const normal = g.attributes.normal
  const at = new Vector3()
  const inv = new Matrix4()
  // Store the surface in bind space so the veil moves with head, back
  // and pelvis through the same two-joint skin as the rest of the figure.
  for (let k = 0; k < count; k++) {
    const a = b[skin.getX(k)].elements
    const c = b[skin.getY(k)].elements
    for (let i = 0; i < 16; i++) inv.elements[i] = lerp(a[i], c[i], skin.getZ(k) / 255)
    inv.invert()
    at.fromBufferAttribute(pos, k).applyMatrix4(inv)
    pos.setXYZ(k, at.x, at.y, at.z)
    at.fromBufferAttribute(normal, k).transformDirection(inv)
    normal.setXYZ(k, at.x, at.y, at.z)
  }
  o.geometry = mergeGeometries([o.geometry, g])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.18
}
