import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
import { color } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { digit } from './extremities.js'
import { armRoll } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { lawnSupports } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'

const period = 19
const breathAt = 8.32
const skin = 0xcda982
const radius = 0.042
const { clamp, lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Tile 139. The lower edge is in shadow against the thumb. A small
// ochre patch catches light just beyond the lip, below the stem.
function apple(w) {
  const m = new Model(w, 1269, 564, 'Красное яблоко у губ')
  const n = w.cpu ? 24 : 40
  rings(
    m,
    n / 2 + 1,
    n,
    (j, a) => {
      const angle = Math.PI * ((2 * j) / n - 0.5)
      const y = Math.sin(angle)
      const r = radius * Math.cos(angle) * (1 + 0.057 * y + 0.012 * Math.sin(5 * a) * y * y)
      return [r * Math.sin(a), radius * (0.967 * y - 0.156 * y ** 15), r * Math.cos(a)]
    },
    (x, y, z) => {
      const glint = bell((x + 0.026) / 0.01) * bell((y - 0.019) / 0.014) * bell((z + 0.02) / 0.019)
      const stripe = Math.sin(522 * x + 283 * z + 42 * y + 1.6 * Math.sin(222 * y))
      return color(0x741e10)
        .lerp(color(0xd34d21), clamp(0.42 + 11 * y - 5 * x + 0.052 * stripe, 0, 1))
        .lerp(color(0xedbb73), 0.59 * glint)
    }
  )
  m.curl(
    [
      [0, 0.033, 0],
      [0.001, 0.039, -0.007],
      [0.004, 0.044, -0.014],
    ],
    [0.003, 0.002, 0.0013],
    0x666022,
    7,
    6
  )
  return m.place()
}

// Sculpt the right palm and fingertips in the fruit's frame. The thumb
// comes round the near side, leaving the red cheek visible in profile.
function grasp(m, arm) {
  const start = m.shapes.length
  const back = [0, 0, 1]
  const wrist = [-0.024, -0.096, 0.035]
  sweep(
    m,
    [
      [-0.028, -0.111, 0.031, 0.015, 0.012],
      [...wrist, 0.025, 0.021],
      [-0.016, -0.072, 0.044, 0.031, 0.021],
      [-0.008, -0.053, 0.049, 0.036, 0.019],
      [-0.003, -0.037, 0.054, 0.038, 0.017],
      [0, -0.019, 0.057, 0.039, 0.015],
      [0, -0.009, 0.056, 0.037, 0.012],
      [0, -0.003, 0.054, 0.029, 0.004],
    ],
    skin,
    m.world.cpu ? 14 : 20,
    back
  )
  nativePalm(m.shapes[start], casting(m), m.world.cpu ? 14 : 20, arm.d)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.0188
    const length = [0.083, 0.088, 0.081, 0.071][j]
    const r = Math.sqrt((radius + 0.0081) ** 2 - x * x)
    digit(
      m,
      (t) => {
        const a = -0.295 + (length / r) * t
        const d = r + (0.055 - r) * (1 - smoothstep(t, 0, 0.54))
        return [x, Math.sin(a) * d, Math.cos(a) * d]
      },
      0.0105 - 0.0005 * j,
      skin,
      back,
      0.86,
      1,
      j + 1
    )
  }
  sweep(
    m,
    [
      [-0.024, -0.076, 0.042, 0.017, 0.015],
      [-0.031, -0.058, 0.034, 0.019, 0.017],
      [-0.036, -0.043, 0.02, 0.014, 0.013],
      [-0.039, -0.035, 0.012, 0.009, 0.01],
    ],
    skin,
    12,
    [-1, 0, 0]
  )
  digit(
    m,
    (t) => {
      const a = 0.6 - 1.12 * t
      return [-0.04 + 0.007 * t, -0.036 + 0.002 * t, 0.018 - 0.042 * t + 0.003 * Math.sin(a)]
    },
    0.013,
    skin,
    [-1, -0.3, 0],
    0.86,
    1,
    0
  )
  const up = new Vector3(...arm.wrist).sub(new Vector3(...arm.elbow)).normalize()
  const across = new Vector3().crossVectors(up, new Vector3(-1, 0, -0.18)).normalize()
  const bind = new Matrix4()
    .makeBasis(across, up, across.clone().cross(up))
    .setPosition(...arm.wrist)
    .multiply(new Matrix4().makeTranslation(...wrist.map((v) => -v)))
  // Flatten the finger pads where they bear against the skin of the apple.
  const p = new Vector3()
  for (const g of m.shapes.slice(start)) {
    const { position } = g.attributes
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i)
      if (p.length() < radius + 0.00105) {
        p.setLength(radius + 0.00105)
        position.setXYZ(i, p.x, p.y, p.z)
      }
    }
    g.applyMatrix4(bind)
  }
  assign(m, start, arm.id + 2)
  arm.knuckle = new Vector3(0, -0.014, 0.054).applyMatrix4(bind).toArray()
  return bind.invert()
}

function profile(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, false, 'sit')
  const body = reference.actor.body
  const m = new Model(w, a.u, a.v, 'В тени деревьев · надкусывает яблоко')
  portrait(m, body.face.origin, 0, [-0.133, 0.032, -0.04], {
    skin,
    wig: 0x241d12,
    sitter: true,
    size: 0.137,
    length: 0.62,
  })
  const grip = grasp(m, body.arms[0])
  replacePortrait(w, o, m, body, { reference, skin, arm: body.arms[0] })
  const { face } = body
  Object.assign(face, { voice: ['sigh', 4.9, 0.048, period, 0.92], breathAt, breathPeriod: period })
  const { position, joints, color: tint } = o.geometry.attributes
  const ochre = color(skin)
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let light = 1,
      rose = 0
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const lock = Math.sin(23 * x + 14 * z + 4 * y + 1.2 * Math.sin(9 * y + 3 * x))
        const edge = smoothstep(z, 0.24, 0.61) * bell((y - 0.36) / 0.31)
        p.y += 0.18 * edge - 0.049 * lock * smoothstep(-y, -0.67, 0.34)
        p.z -= 0.13 * edge
        p.x *= 1.05 + 0.023 * lock
        light = 0.97 + 0.25 * lock + 0.23 * y
      } else {
        const front = smoothstep(z, 0.21, 0.58)
        const ridge = front * bell(x / 0.102) * bell((y + 0.173) / 0.246)
        const eye = front * bell((Math.abs(x) - 0.248) / 0.18) * bell((y - 0.061) / 0.116)
        const lip = front * bell(x / 0.194) * bell((y + 0.498) / 0.082)
        const chin = front * bell(x / 0.18) * bell((y + 0.751) / 0.104)
        const cheek = front * bell((Math.abs(x) - 0.38) / 0.205) * bell((y + 0.229) / 0.146)
        p.z += 0.039 * ridge + 0.04 * lip + 0.029 * chin
        p.x *= 1 - 0.071 * smoothstep(-y, 0.24, 0.72)
        light = 0.94 + 0.097 * front + 0.11 * ridge - 0.25 * eye + 0.065 * chin
        rose = 0.23 * lip + 0.062 * cheek
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      // The bright plane runs from the knuckle to the elbow. Feather
      // its edge on the upper arm where the deltoid meets the back.
      const arm = bone === 15 || bone === 14 ? 1 : smoothstep(-p.x, 0.11, 0.27)
      const crease =
        0.82 * bell((p.y - body.pelvis + 0.036) / 0.128) * (1 - smoothstep(p.z, -0.102, 0.075))
      if (bone === 1 || bone === 19 || bone === 22) {
        tint.setXYZ(
          i,
          lerp(tint.getX(i), ochre.r * 0.94, crease),
          lerp(tint.getY(i), ochre.g * 0.92, crease),
          lerp(tint.getZ(i), ochre.b * 0.93, crease)
        )
      }
      const stroke = Math.sin(137 * p.x + 66 * p.z - 24 * p.y + Math.sin(43 * p.y))
      const glow = bell((p.z - 0.057) / 0.111) * smoothstep(p.y, 0.29, 0.62)
      light = 0.78 + 0.028 * stroke + 0.15 * glow + 0.043 + 0.119 * arm
      rose = bone === 15 ? 0.069 : 0.019
    }
    tint.setXYZ(
      i,
      tint.getX(i) * (light + 0.33 * rose),
      tint.getY(i) * (light - rose),
      tint.getZ(i) * (light - rose)
    )
  }
  // Keep the modelled profile, especially the short distance from the
  // lower lip to the apple, independent of the original crowd slot.
  a.b[27].elements.splice(0, 8, 0.18, -0.14, 0.05, 0.1, -0.19, 0.08, 0.11, 0.04)
  a.b[30].fromArray([
    0.14, -0.08, 0.02, 0.11, -0.12, 0.18, -0.08, 0.04, 0.16, -0.06, 0.13, 0.07, 0.19, 0.06, -0.09, 0.17,
  ])
  a.b[31].elements.splice(0, 7, -0.15, -0.12, 0.04, -0.06, 0.03, -0.06, 0.09)
  return grip
}

// The right leg extends past the raised knee of the seated rig. Smooth
// the compressed folds on the near side of the pelvis in the planted pose.
function seat(o, passes) {
  const {
    geometry,
    actor: { b },
  } = o
  const { position, joints, normal } = geometry.attributes
  const posed = position.clone()
  const p = new Vector3(),
    matrix = new Matrix4()
  const patch = new Map()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone > 2 && (bone < 19 || bone > 24)) continue
    const a = b[bone].elements,
      c = b[joints.getY(i)].elements
    const weight = joints.getZ(i) / 255
    for (let k = 0; k < 16; k++) matrix.elements[k] = lerp(a[k], c[k], weight)
    p.fromBufferAttribute(position, i).applyMatrix4(matrix)
    posed.setXYZ(i, p.x, p.y, p.z)
    const hip = (1 - smoothstep(p.y, 0.24, 0.385)) * (1 - smoothstep(p.z, 0.13, 0.36))
    const knee = bell((p.z - 0.51) / 0.12) * smoothstep(-p.x, 0, 0.127)
    const gain = 0.63 * hip + 0.35 * knee
    if (gain > 0.001)
      patch.set(i, { inverse: matrix.clone().invert(), gain, links: new Set(), next: new Vector3() })
  }
  const ids = geometry.index.array
  for (let k = 0; k < ids.length; k += 3)
    for (let j = 0; j < 3; j++)
      patch
        .get(ids[k + j])
        ?.links.add(ids[k + ((j + 1) % 3)])
        .add(ids[k + ((j + 2) % 3)])
  for (let pass = 0; pass < passes; pass++) {
    for (const [i, { links, next, gain }] of patch) {
      next.set(0, 0, 0)
      for (const j of links) next.add(p.fromBufferAttribute(posed, j))
      next.divideScalar(links.size).lerp(p.fromBufferAttribute(posed, i), 1 - gain)
    }
    for (const [i, { next }] of patch) posed.setXYZ(i, next.x, next.y, next.z)
  }
  const surface = new BufferGeometry().setIndex(geometry.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, { inverse }] of patch) {
    p.fromBufferAttribute(posed, i).applyMatrix4(inverse)
    position.setXYZ(i, p.x, p.y, p.z)
    p.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(i, p.x, p.y, p.z)
  }
}

export function orchardBite(w, o) {
  const grip = profile(w, o)
  const a = o.actor
  const { b, body } = a
  const { face, arms, pelvis } = body
  o.scale.setScalar(1.72)
  o.rotation.set(0, 1.93, 0, 'YXZ')
  o.position.set(X(1259), 0, Z(604.5))
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.184 * o.scale.x
  }
  const waist = [0, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.115, z - 0.027]
  const held = new Matrix4(),
    inverse = new Matrix4()
  const visitor = new Vector3()
  const poles = [
    [-0.48, -1, -0.25],
    [0.65, -0.1, -1],
  ]
  const turn = armRoll({ shoulder: arms[0].elbow, elbow: arms[0].wrist }, -0.52)
  const brace = new Matrix4()
  arms[1].knuckle = new Vector3(...arms[1].wrist)
    .addScaledVector(new Vector3(0.26, -0.172, 0.95).normalize(), 0.083)
    .toArray()
  function pose(actor, t, eye) {
    const s = t % period
    const lower = pulse(s, 1.54, 4.52, 11.68, 15.74)
    const look = pulse(s, 4.12, 4.59, 9.9, 10.48)
    const nod = pulse(s, 4.35, 5.69, 10.13, 11.34)
    const sigh = pulse(s, breathAt - 0.26, breathAt + 0.17, breathAt + 0.57, breathAt + 1.48)
    const air = 0.53 * Math.sin((8 * Math.PI * s) / period) - 0.38 * sigh
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const glance = pulse(elapsed, 0.04, 0.24, 0.92, 1.7)
    const follow = pulse(elapsed, 0.22, 0.72, 1.16, 2.09) * lower
    b[31].elements[7] = air
    pivot(b[2], b[1], waist, 0.143 - 0.012 * air + 0.046 * lower, -0.456 - 0.097 * nod, -0.033)
    const pitch = 0.109 * lower + 0.079 * nod
    const yaw = -0.31 * nod
    pivot(b[3], b[2], neck, pitch, yaw, 0.056 * nod)
    let vx = 0,
      vy = 0
    if (glance || follow) {
      inverse.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      vx = clamp(Math.atan2(visitor.x, visitor.z), -0.85, 0.85)
      vy = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.8, 0.76)
      pivot(b[3], b[2], neck, pitch - 0.23 * follow * vy, yaw + 0.32 * follow * vx, 0.056 * nod)
    }
    const blink = (at) => pulse(s, at, at + 0.08, at + 0.122, at + 0.293)
    const chew = pulse(s, 1.9, 2.61, 4.39, 5.25) * (0.5 + 0.5 * Math.sin(8 * s))
    expression(
      b,
      face,
      Math.max(blink(1.57), blink(4.39), blink(8.91), blink(13.2), blink(17.6)),
      lerp(-0.09 - 0.63 * look, vx, glance),
      lerp(-0.58 + 0.73 * look, vy, glance),
      0.113 + 0.21 * look,
      0.093 + 0.081 * nod,
      0.87 - 0.79 * lower + 0.31 * sigh + 0.18 * chew,
      0.36 + 0.09 * chew - 0.19 * look
    )
    held.multiplyMatrices(b[3], face.frame)
    pivot(
      b[15],
      held,
      [0, 0, 0],
      0.264 + 0.14 * lower,
      -0.115,
      0.144,
      -0.005,
      -0.076 - 0.095 * lower,
      0.157 + 0.098 * lower
    )
    b[15].multiply(grip)
    b[18].copy(brace)
    for (const [i, { id, shoulder, elbow, wrist, finger }] of arms.entries()) {
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
      if (!i) b[id + 1].multiply(turn)
      b[finger].copy(b[id + 2])
    }
  }
  lawnSupports(w, o, pose, [0, -0.62, 0.0, 0.0, -0.002], [1, -0.2, 0.016, -0.008, -0.064])
  // The far hand is hidden in the painting. Leave the palm flat on
  // the bank behind the hip and let the elbow adjust as the head turns.
  const fit = a.fitGround
  a.fitGround = () => {
    fit()
    const { joints, position } = o.geometry.attributes
    const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
    const p = new Vector3()
    let gap = Infinity
    for (let i = 0; i < position.count; i++)
      if (joints.getX(i) === 18) {
        p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
    brace.makeTranslation(0, (0.003 - gap) / o.scale.y, 0)
  }
  a.fitGround()
  a.update(a, 0)
  const { normal, joints } = o.geometry.attributes
  const original = normal.array.slice()
  fitEggShoulders(o, w.cpu ? 16 : 23, arms[0])
  for (let i = 0; i < joints.count; i++)
    if (joints.getX(i) >= 3 && joints.getX(i) <= 12)
      normal.setXYZ(i, original[3 * i], original[3 * i + 1], original[3 * i + 2])
  seat(o, w.cpu ? 14 : 22)
  a.fitGround()
  a.update(a, 0)
  const fruit = apple(w)
  fruit.matrixAutoUpdate = false
  o.add(fruit)
  const fromWrist = grip.clone().invert()
  function follow() {
    fruit.matrix.multiplyMatrices(b[15], fromWrist)
    fruit.matrixWorldNeedsUpdate = true
  }
  w.afterHands.push(follow)
  follow()
  return o
}
