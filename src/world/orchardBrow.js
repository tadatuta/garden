import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { armRoll } from './fairShoulders.js'
import { lawnSupports, palmTarget } from './lawnSupports.js'
import { X, Z } from './map.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'

const period = 17
const breathAt = 8.36
const skin = 0xe6c4a7
const { smoothstep, clamp, lerp } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Tiles 138 and 154. The dark eye, short red lip and straight bridge
// stand out against the green. The hair behind the near head is inferred.
function profile(w, o) {
  const a = o.actor
  const body = { ...a.body }
  const model = new Model(w, a.u, a.v, 'Под колпаком · ладонь у лба')
  portrait(model, body.face.origin, 2, [0, 0, 0], {
    size: 0.126,
    length: 1.08,
    wig: 0x805738,
    sitter: true,
    skin,
  })
  replacePortrait(w, o, model, body, { skin })
  const { face, hips, pelvis } = body
  Object.assign(face, {
    voice: ['sigh', 5.32, 0.048, period, 1.09],
    breathPeriod: period,
    breathAt,
  })
  const { position, color, joints } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const bone = joints.getX(i)
    let light = 1,
      rose = 0,
      cool = 0
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const fall = smoothstep(-y, 0.03, 1.14)
        const wave = Math.sin(19 * x + 7 * z + 1.6 * Math.sin(6 * y + 4 * x))
        p.x *= 1 + fall * (0.045 + 0.033 * wave)
        p.y += fall * (0.054 * wave - 0.067 * x)
        light = 0.81 + 0.13 * wave + 0.22 * smoothstep(y, -0.23, 0.86)
        cool = 0.09
      } else {
        const front = smoothstep(z, 0.23, 0.58)
        const bridge = front * bell(x / 0.092) * bell((y + 0.14) / 0.212)
        const eye = front * bell((Math.abs(x) - 0.253) / 0.174) * bell((y - 0.053) / 0.101)
        const mouth = front * bell(x / 0.17) * bell((y + 0.49) / 0.071)
        const cheek = front * bell((Math.abs(x) - 0.367) / 0.181) * bell((y + 0.17) / 0.154)
        const chin = front * bell(x / 0.196) * bell((y + 0.75) / 0.142)
        const brow = front * smoothstep(y, 0.14, 0.57)
        p.z += 0.057 * bridge + 0.03 * mouth + 0.032 * chin
        p.x *= 1 - 0.054 * smoothstep(-y, 0.26, 0.71)
        light = 1 + 0.14 * bridge + 0.09 * chin - 0.24 * eye - 0.19 * brow + 0.052 * cheek
        rose = 0.21 * mouth + 0.061 * cheek
        cool = 0.038 * eye + 0.051 * brow
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      // A narrow warm band down the forearm carries into the fingertips.
      const h = p.y - pelvis
      const arm = smoothstep(hips - p.x, 0.125, 0.275) * smoothstep(h, 0.18, 0.3)
      const stripe = arm * bell((h - 0.349 + 0.047 * p.x) / 0.027)
      const knee = bell((h + 0.44) / 0.082)
      const thigh = bell((p.x - hips - 0.091 + 0.056 * h) / 0.042) * bell((h + 0.186) / 0.235)
      const stroke = Math.sin(104 * p.x + 7 * h + 1.9 * Math.sin(19 * h - 4 * p.z))
      light = 0.956 + 0.086 * arm + 0.091 * stripe + 0.113 * thigh + 0.021 * stroke
      rose = 0.069 * stripe + 0.045 * knee
      cool = 0.054 * smoothstep(h, -0.09, 0.29)
    }
    color.setXYZ(
      i,
      color.getX(i) * (light + rose * 0.36),
      color.getY(i) * (light - rose),
      color.getZ(i) * (light - rose + cool)
    )
  }
  const { b } = a
  b[27].elements.splice(0, 8, 0.08, -0.22, -0.07, 0.11, -0.11, 0.09, 0.01, 0)
  b[30].fromArray([
    -0.07, -0.08, 0.13, 0.02, 0.05, 0.17, 0.11, -0.13, 0.04, 0, 0.12, -0.04, 0.17, -0.08, 0.27, 0.14,
  ])
  b[31].elements.splice(0, 7, -0.09, -0.12, -0.07, 0.13, 0.02, 0.08, 0.12)
}

export function orchardBrow(w) {
  const o = person(w, 1139, 610, 1.82, 0, 'open', 2, undefined, 0, 0, true, false, 'orchard-brow')
  profile(w, o)
  const a = o.actor
  const { b, body } = a
  const { face, arms, hips, pelvis } = body
  // The rear bank is lower. Keep the eye just above the dark locks
  // while leaving the two folded forearms in front of the waist.
  o.scale.y = 1.918
  o.rotation.y = -0.28
  const centre = new Vector3(hips * o.scale.x, 0, 0).applyQuaternion(o.quaternion)
  o.position.set(X(1139) - 0.21 - centre.x, 0, Z(612) - 0.795 - centre.z)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = X(1139) - 0.21
    block[1] = Z(612) - 0.795
  }
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.109, z - 0.029]
  // The right palm follows the brow even during the glance. The hidden
  // left forearm turns back, leaving the hand beside the outer thigh.
  const right = palmTarget(
    arms[0],
    0.56,
    [-0.016, 0.0545, 0.1525],
    [0.16, 0.76, -0.65],
    [0.06, -0.65, -0.76]
  )
  const left = palmTarget(
    arms[1],
    0.56,
    [0.213, 0.966, -0.144],
    [-0.14, -0.97, 0.08],
    [-0.95, 0.11, 0.34]
  )
  const poles = [
    [-1, -0.19, 1.55],
    [1, -0.44, -0.16],
  ]
  // Share the turn along the upper arm and forearm up to the planted wrist.
  const rolls = arms.map((arm, i) => [
    armRoll(arm, i ? 0.87 : 0.51),
    armRoll({ shoulder: arm.elbow, elbow: arm.wrist }, 1.32),
  ])
  const visitor = new Vector3()
  const inverse = new Matrix4()
  function pose(actor, t, eye) {
    const s = t % period
    const up = pulse(s, 1.37, 1.69, 3.23, 4.07)
    const rise = pulse(s, 1.62, 2.94, 3.5, 5.62)
    const sigh = pulse(s, breathAt - 0.49, breathAt, breathAt + 0.34, breathAt + 1.33)
    const down = pulse(s, 10.43, 10.77, 13.68, 14.41)
    const dip = pulse(s, 10.65, 12.24, 13.96, 15.95)
    const air = 0.49 * Math.sin((8 * Math.PI * s) / period) + 0.27 * rise - 0.42 * sigh
    b[31].elements[7] = air
    pivot(b[2], b[1], waist, 0.207 + 0.012 * dip - 0.011 * air, -0.134, 0.267 + 0.008 * rise)
    const elapsed = t - (actor.noticedAt ?? -20)
    const glance = pulse(elapsed, 0.03, 0.26, 1.18, 1.69)
    const turn = pulse(elapsed, 0.21, 0.62, 1.26, 2.05)
    const pitch = -0.442 - 0.093 * rise + 0.13 * dip + 0.015 * air
    const yaw = -0.922 + 0.13 * dip
    const tilt = -0.145 + 0.034 * dip
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let vx = 0,
      vy = 0
    if (eye && (turn || glance)) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      vx = clamp(Math.atan2(visitor.x, visitor.z), -0.79, 0.79)
      vy = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.77, 0.68)
      pivot(b[3], b[2], neck, pitch - 0.11 * turn * vy, yaw + 0.12 * turn * vx, tilt)
    }
    const blink = (at) => pulse(s, at, at + 0.078, at + 0.118, at + 0.284)
    expression(
      b,
      face,
      Math.max(blink(4.83), blink(8.56), blink(12.77), blink(16.1)),
      lerp(0.14 - 0.39 * up + 0.47 * down, vx, glance),
      lerp(0.29 + 0.36 * up - 0.79 * down, vy, glance),
      0.26 + 0.14 * up,
      0.065 + 0.047 * down,
      0.15 + 0.22 * sigh + 0.03 * air,
      0.14 + 0.21 * rise
    )
    b[15].multiplyMatrices(b[3], face.frame).multiply(right)
    b[18].copy(left)
    b[18].elements[13] += 0.013 * rise
    for (const [i, { id, shoulder, elbow, wrist, finger, knuckle }] of arms.entries()) {
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
      b[id].multiply(rolls[i][0])
      b[id + 1].multiply(rolls[i][1])
      pivot(b[finger], b[id + 2], knuckle, 0, i ? -0.14 * sigh : 0, 0)
    }
  }
  lawnSupports(w, o, pose, [1, -0.09, -0.004, 0.012])
  pose(a, 0)
  fitEggShoulders(o, w.cpu ? 19 : 27, arms[0])
  return o
}
