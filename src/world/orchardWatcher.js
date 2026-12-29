import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const { clamp, lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const period = 19
const breathAt = 9.73

// Atlas 139 and 155. A short, dark forelock cuts into the pale brow.
// The patch of red under the near eye catches more light than the jaw.
function study(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 1, false, 'bend')
  const body = reference.actor.body
  const model = new Model(w, a.u, a.v, 'У правой яблони · лицо в тени развилки')
  const skin = 0xa37b59
  portrait(model, body.face.origin, 1, [0.133, 0.647, 0.172], {
    skin,
    wig: 0x2e241c,
    length: 0.66,
    size: 0.139,
    sitter: true,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.39 })
  const { face } = body
  Object.assign(face, { voice: ['sigh', 4.9, 0.046, period, 0.87], breathAt, breathPeriod: period })
  a.b[27].elements.splice(0, 8, 0.08, -0.09, 0.21, -0.17, 0.16, 0.22, -0.12, 0.04)
  a.b[30].fromArray([
    0.121, -0.13, 0.17, 0.048, -0.18, 0.21, 0.14, 0.18, 0.05, 0.06, -0.03, -0.08, 0.11, 0.16, 0.08, 0.02,
  ])
  a.b[31].elements.splice(0, 7, 0.03, -0.11, 0.18, 0.143, -0.06, -0.08, 0.14)
  const { position, color, joints } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let r = 1,
      g = 1,
      b = 1
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const comb = Math.sin(29 * x + 8 * z + 3 * Math.sin(4 * y + x))
        const lock = bell((x + 0.24) / 0.15) * smoothstep(z, 0.29, 0.66) * smoothstep(-y, -0.85, -0.42)
        p.y -= 0.194 * lock
        p.z += 0.063 * lock
        const sheen = 0.77 + 0.42 * smoothstep(y, -0.25, 0.84) + 0.14 * comb + 0.22 * lock
        r = sheen
        g = sheen * 1.09
        b = sheen * 1.04
      } else {
        const front = smoothstep(z, 0.19, 0.58)
        const cheek = front * bell((x - 0.367) / 0.227) * bell((y + 0.135) / 0.116)
        const lid = front * bell((Math.abs(x) - 0.24) / 0.19) * bell((y - 0.074) / 0.099)
        const bridge = front * bell((x + 0.031) / 0.081) * bell((y + 0.117) / 0.239)
        const lip = front * bell(x / 0.184) * bell((y + 0.492) / 0.068)
        const light =
          0.18 * front * smoothstep(y, -0.4, 0.41) + 0.22 * bridge - 0.15 * smoothstep(-y, 0.34, 0.89)
        p.z += 0.049 * bridge + 0.013 * cheek
        p.x *= 1 - 0.079 * smoothstep(-y, 0.16, 0.91)
        r += light + 0.27 * cheek - 0.29 * lid - 0.14 * lip
        g += light - 0.13 * cheek - 0.31 * lid - 0.29 * lip
        b += light - 0.15 * cheek - 0.29 * lid - 0.33 * lip
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const stroke = 0.031 * Math.sin(97 * p.x + 12 * p.z - 7 * p.y + 1.41 * Math.sin(14 * p.y))
      const shin =
        bone >= 22 && bone <= 24 ? 0.48 * bell((p.y - 0.254) / 0.091) * smoothstep(p.x, 0.096, 0.166) : 0
      const shade = 0.24 * smoothstep(-p.x, -0.103, 0.132) + 0.11 * smoothstep(p.y, 0.48, 0.91)
      r += stroke + shin - shade
      g += stroke + shin - 0.91 * shade
      b += stroke + shin - 0.79 * shade
    }
    color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b)
  }
}

// The lit shin runs back from the knee to a foot pointing left.
// The fork hides the other foot. Set it farther down the bank.
function stance(w, o) {
  const a = o.actor
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const fixed = a.b.slice(0, 25).map(() => new Matrix4())
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 21 || bone === 24) soles[(bone - 21) / 3].push(i)
  }
  const p = new Vector3(),
    up = new Vector3(0, 1, 0)
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z) - 0.184
    o.updateWorldMatrix(true, false)
    for (const [i, { hip, knee, ankle, thigh }] of a.body.legs.entries()) {
      const [x, z, yaw] = i ? [0.183, 0.292, 0.128] : [-0.187, 0.207, -0.252]
      const level = (u, v) => {
        p.set(u, 0, v).applyAxisAngle(up, yaw)
        p.set(x + p.x, 0, z + p.z).applyMatrix4(o.matrixWorld)
        return ground(p.x, p.z)
      }
      const pitch = Math.atan2(level(0, -0.045) - level(0, 0.156), 0.201 * o.scale.y)
      const roll = Math.atan2(level(0.043, 0.048) - level(-0.043, 0.048), 0.086 * o.scale.y)
      const foot = pivot(
        fixed[thigh + 2],
        fixed[0],
        ankle,
        pitch,
        yaw,
        roll,
        x - ankle[0],
        0,
        z - ankle[2]
      )
      let gap = Infinity
      for (const j of soles[i]) {
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (0.003 - gap) / o.scale.y
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [Math.sin(yaw), 0, Math.cos(yaw)], true)
    }
  }
  a.fitGround()
  return fixed
}

export function orchardWatcher(w, o) {
  study(w, o)
  const a = o.actor
  const { b, body } = a
  const { face, arms, pelvis } = body
  o.scale.setScalar(1.644)
  o.rotation.set(0, -1.055, 0, 'YXZ')
  o.position.set(X(1334), 0, Z(624))
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.154 * o.scale.x
  }
  const fixed = stance(w, o)
  const waist = [0, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.075, z - 0.104]
  const wrists = [
    palmTarget(arms[0], -0.07, [-0.197, 0.433, 0.685], [0.28, -1, 0.25], [1, 0.12, -0.33]),
    palmTarget(arms[1], -0.07, [0.214, 0.45, 0.632], [-0.36, -1, 0.23], [-1, 0.21, -0.41]),
  ]
  const poles = [
    [-0.91, 0, -0.39],
    [1, 0, -0.15],
  ]
  const visitor = new Vector3(),
    inverse = new Matrix4()
  function pose(actor, t, eye) {
    const s = t % period
    const look = pulse(s, 2.14, 2.41, 6.49, 7.12)
    const turn = pulse(s, 2.49, 4.17, 6.76, 8.79)
    const sigh = pulse(s, breathAt - 0.23, breathAt + 0.12, breathAt + 0.54, breathAt + 1.43)
    const lean = pulse(s, 11.8, 13.89, 14.57, 17.95)
    const air = 0.43 * Math.sin((8 * Math.PI * s) / period) + 0.27 * turn - 0.47 * sigh
    b[31].elements[7] = air
    b[1].copy(fixed[1])
    for (let j = 19; j <= 24; j++) b[j].copy(fixed[j])
    pivot(
      b[2],
      b[1],
      waist,
      0.328 - 0.064 * turn + 0.026 * lean - 0.008 * air,
      0.082 - 0.036 * turn,
      0.014
    )
    for (const [i, { id, shoulder, elbow, wrist, knuckle, finger }] of arms.entries()) {
      const hand = b[id + 2].copy(wrists[i])
      hand.elements[13] += 0.041 * turn - (i ? 0.026 : 0.011) * lean + 0.004 * air
      hand.elements[14] += 0.012 * lean
      plant(b, id, shoulder, elbow, wrist, b[2], hand, poles[i], true)
      pivot(b[finger], hand, knuckle, 0, 0, (i ? -1 : 1) * (0.057 + 0.095 * lean))
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const glance = pulse(elapsed, 0.024, 0.245, 0.94, 1.72)
    const follow = pulse(elapsed, 0.24, 0.672, 1.27, 2.27)
    const pitch = -0.219 * turn + 0.072 * lean + 0.026 * sigh
    const yaw = -0.335 * turn
    const tilt = -0.086 * turn
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      above = 0
    if (glance || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.95, 0.72)
      above = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.72, 0.82)
      pivot(b[3], b[2], neck, pitch - 0.24 * follow * above, yaw + 0.31 * follow * across, tilt)
    }
    const blink = (at) => pulse(s, at, at + 0.073, at + 0.127, at + 0.284)
    expression(
      b,
      face,
      Math.max(blink(2.32), blink(7.21), blink(10.17), blink(15.61)),
      lerp(-0.32 - 0.48 * look, across, glance),
      lerp(-0.57 + 0.81 * look, above, glance),
      -0.05 + 0.23 * turn,
      0.14 + 0.08 * turn,
      0.114 + 0.31 * sigh + 0.033 * air,
      0.48 - 0.32 * turn - 0.14 * glance
    )
  }
  a.update = pose
  pose(a, 0)
  const { joints, normal } = o.geometry.attributes
  // Keep the painted eyelid normals when smoothing the bent shoulders.
  const initial = normal.array.slice()
  fitEggShoulders(o, w.cpu ? 12 : 18)
  for (let i = 0; i < joints.count; i++)
    if (joints.getX(i) >= 3 && joints.getX(i) <= 12)
      normal.setXYZ(i, initial[3 * i], initial[3 * i + 1], initial[3 * i + 2])
  supportedPose(w, a, () => {})
  return o
}
