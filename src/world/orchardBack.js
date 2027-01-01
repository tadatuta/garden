import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const period = 17
const breathAt = 5.17
const skin = 0xe9d9bc
const { smoothstep, clamp, lerp } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Tiles 138 and 154. Short dark waves end just above the nape.
// The face hidden by the turn is inferred from the adjacent profiles.
function backStudy(w, o) {
  const a = o.actor
  const body = { ...a.body }
  const model = new Model(w, a.u, a.v, 'Под колпаком · тёмные волосы над светлой спиной')
  portrait(model, body.face.origin, 1, [0, 0, 0], {
    size: 0.129,
    length: 0.92,
    wig: 0x3e3730,
    sitter: true,
    skin,
  })
  replacePortrait(w, o, model, body, { skin })
  const { face, hips, pelvis } = body
  Object.assign(face, {
    voice: ['sigh', 5.6, 0.054, period, 0.96],
    breathPeriod: period,
    breathAt,
  })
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
      const front = smoothstep(z, 0.23, 0.58)
      if (bone === 3 && joints.getY(i) === 2) {
        const wave = Math.sin(16 * x + 5 * z - 3.7 * y + 1.3 * Math.sin(7 * y - 2 * x))
        const fall = smoothstep(-y, -0.06, 1.08)
        const lock = fall * (0.1 + 0.061 * wave)
        p.x *= 1.1 + lock
        p.z += 0.034 * lock - 0.059 * fall
        p.y += 0.065 * fall * wave - 0.122 * fall * smoothstep(x, 0.25, 0.72)
        const sheen = 0.9 + 0.18 * wave + 0.45 * smoothstep(y, -0.67, 0.92)
        r = sheen
        g = sheen * 1.09
        b = sheen * 1.21
      } else {
        const cheek = front * bell((Math.abs(x) - 0.34) / 0.19) * bell((y + 0.18) / 0.23)
        const lid = front * bell((Math.abs(x) - 0.25) / 0.17) * bell((y - 0.04) / 0.062)
        const bridge = front * bell(x / 0.084) * bell((y + 0.13) / 0.25)
        const lip = front * bell(x / 0.19) * bell((y + 0.49) / 0.075)
        p.z += 0.033 * bridge + 0.032 * cheek
        p.x *= 1 - 0.05 * smoothstep(-y, 0.32, 0.8)
        const light = 1 + 0.12 * bridge - 0.19 * lid
        r = light + 0.1 * cheek + 0.13 * lip
        g = light - 0.12 * lip
        b = light + 0.064 * lid - 0.12 * cheek - 0.08 * lip
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
    } else {
      // The light follows the long diagonal from the right scapula
      // to the narrow waist, leaving a cool shadow on the far flank.
      const h = p.y - pelvis
      const x = p.x - hips - 0.088 * h
      const back = smoothstep(-p.z, 0.025, 0.088)
      const blade = back * bell((h - 0.373) / 0.106) * bell((Math.abs(x) - 0.082) / 0.036)
      const spine = back * bell(x / 0.017) * bell((h - 0.287) / 0.226)
      const high = bell((x + 0.08 + 0.071 * h) / 0.062)
      const stroke = Math.sin(104 * x + 8 * h + 1.6 * Math.sin(18 * h + 13 * p.z))
      const shade = smoothstep(x, 0.015, 0.183)
      const glow = 0.087 * blade - 0.086 * spine + 0.058 * high + 0.021 * stroke
      p.z += 0.0024 * spine - 0.0035 * blade
      r += glow - 0.115 * shade
      g += glow - 0.061 * shade
      b += glow + 0.036 * shade
    }
    position.setXYZ(i, p.x, p.y, p.z)
    color.setXYZ(i, r * color.getX(i), g * color.getY(i), b * color.getZ(i))
  }
  const { b } = a
  b[27].elements.splice(0, 8, 0.18, 0.13, -0.07, 0.11, 0.19, 0.08, -0.12, 0)
  b[30].fromArray([
    0.12, -0.08, 0.21, 0.05, -0.12, 0.11, -0.22, 0.14, 0.22, 0, 0.15, -0.09, 0.02, -0.15, 0.32, 0.07,
  ])
  b[31].elements.splice(0, 7, 0.12, -0.23, -0.21, 0.18, 0.04, 0.06, -0.08)
}

// Set each heel on the bank and roll its sole to match the ground
// under the ball and outside edge of that foot. The right leg opens out.
function stance(w, o, waist) {
  const a = o.actor
  const { b, body } = a
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const p = new Vector3()
  const feet = body.legs.map(({ d, thigh, ankle }) => {
    const sole = []
    for (let i = 0; i < position.count; i++) if (joints.getX(i) === thigh + 2) sole.push(i)
    return { sole, at: new Vector3(d < 0 ? -0.358 : 0.028, ankle[1], d < 0 ? -0.046 : 0.018) }
  })
  const fixed = b.slice(0, 25).map(() => new Matrix4())
  const up = new Vector3(0, 1, 0)
  const scale = o.scale.y
  const centre = new Vector3(body.hips * scale, 0, 0).applyQuaternion(o.quaternion)
  o.position.set(X(1139) - 0.49 - centre.x, 0, Z(612) + 0.46 - centre.z)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
  }
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z) - 0.019
    o.updateWorldMatrix(true, false)
    pivot(fixed[1], fixed[0], waist, 0, 0, 0.107)
    for (const [i, { d, ankle, hip, knee, thigh }] of body.legs.entries()) {
      const { at, sole } = feet[i]
      const foot = fixed[thigh + 2]
      const yaw = d < 0 ? -0.19 : 0.34
      const level = (x, z) => {
        p.set(x, 0, z).applyAxisAngle(up, yaw).add(at).applyMatrix4(o.matrixWorld)
        return ground(p.x, p.z)
      }
      const base = level(0, -0.047)
      const pitch = Math.atan2(base - level(0, 0.167), 0.214 * scale)
      const roll = Math.atan2(level(0.05, 0.04) - level(-0.05, 0.04), 0.1 * scale)
      pivot(foot, fixed[0], ankle, pitch, yaw, roll, at.x - ankle[0], 0, at.z - ankle[2])
      let gap = Infinity
      for (const j of sole) {
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (0.003 - gap) / scale
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [Math.sin(yaw), 0, Math.cos(yaw)], true)
    }
  }

  a.fitGround()
  return fixed
}

export function orchardBack(w, o) {
  const a = o.actor
  o.rotation.y = Math.PI - 0.24
  o.scale.setScalar(1.84)
  backStudy(w, o)
  const { b, body } = a
  const { face, arms, pelvis, hips } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.118, z - 0.026]
  const fixed = stance(w, o, waist)
  // Both wrists disappear behind the figures. Continue the two
  // visible folded arms inward, with the right hand rising by the veil.
  const right = palmTarget(arms[0], 0.56, [-0.272, 1.162, 0.13], [0.073, 0.66, 0.81], [0.92, 0.12, -0.43])
  const left = palmTarget(arms[1], 0.56, [0.231, 1.188, 0.319], [-0.325, 0.365, 0.84], [-1, 0.1, 0.1])
  const poles = [
    [-0.58, -1, -0.565],
    [0.19, -1, -0.36],
  ]
  // Distribute the twist over the elbow and wrist without displacing either.
  const rolls = arms.map((arm, i) => [
    armRoll(arm, i ? 0.11 : -0.46),
    armRoll({ shoulder: arm.elbow, elbow: arm.wrist }, i ? -0.34 : 0.8),
  ])
  const inverse = new Matrix4()
  const visitor = new Vector3()
  function pose(actor, t, eye) {
    const phase = t % period
    const look = pulse(phase, 2.12, 2.41, 5.53, 6.47)
    const turn = pulse(phase, 2.32, 3.36, 5.88, 7.24)
    const lift = pulse(phase, 3.13, 4.73, 5.26, 6.91)
    const sigh = pulse(phase, breathAt - 0.13, breathAt + 0.21, breathAt + 0.5, breathAt + 1.26)
    const lower = pulse(phase, 10.32, 10.65, 12.57, 13.25)
    const nod = pulse(phase, 10.51, 11.58, 12.09, 13.86)
    const air = 0.49 * Math.sin((8 * Math.PI * phase) / period) + 0.33 * lift - 0.42 * sigh
    b[31].elements[7] = air
    b[1].copy(fixed[1])
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(
      b[2],
      b[1],
      waist,
      0.005 + 0.019 * nod - 0.008 * air,
      0.14 - 0.055 * turn,
      0.05 + 0.012 * lift,
      -0.073
    )
    b[15].copy(right)
    b[15].elements[12] -= 0.011 * lift
    b[15].elements[13] += 0.011 * lift
    b[15].elements[14] -= 0.009 * lift
    b[18].copy(left)
    b[18].elements[13] -= 0.019 * nod
    for (const [i, arm] of arms.entries()) {
      const { id, shoulder, elbow, wrist, finger, knuckle } = arm
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
      b[id].multiply(rolls[i][0])
      b[id + 1].multiply(rolls[i][1])
      pivot(b[finger], b[id + 2], knuckle, 0, 0.056 * (i ? nod : lift), 0)
    }

    const since = t - (actor.noticedAt ?? -20)
    const glance = pulse(since, 0.024, 0.27, 1.09, 1.85)
    const follow = pulse(since, 0.19, 0.72, 1.25, 2.28)
    const yaw = 0.53 - 0.39 * turn + 0.11 * nod
    const pitch = 0.033 - 0.041 * turn + 0.149 * nod + 0.012 * air
    const tilt = -0.041 + 0.034 * lift
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      vertical = 0
    if (eye && (glance || follow)) {
      inverse.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.91, 0.91)
      vertical = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.82, 0.65)
      pivot(b[3], b[2], neck, pitch - 0.28 * follow * vertical, yaw + 0.39 * follow * across, tilt)
    }
    const blink = (at) => pulse(phase, at, at + 0.076, at + 0.125, at + 0.285)
    expression(
      b,
      face,
      Math.max(blink(1.35), blink(5.65), blink(9.72), blink(14.94)),
      lerp(0.19 - 0.87 * look + 0.24 * lower, across, glance),
      lerp(-0.12 + 0.15 * look - 0.63 * lower, vertical, glance),
      0.11 + 0.18 * look + 0.09 * glance,
      0.096 + 0.12 * lift,
      0.069 + 0.26 * sigh + 0.024 * air,
      0.17 - 0.11 * look + 0.13 * nod
    )
  }
  supportedPose(w, a, pose, [1, 0.23])
  // Fit the armpit around the same elbow swivel used during playback.
  a.update(a, 0)
  // Keep the hand-painted eyelid normals when re-lighting the bent shoulders.
  const { joints, normal } = o.geometry.attributes
  const lids = []
  for (let i = 0; i < joints.count; i++) {
    const joint = joints.getY(i)
    if (joint >= 4 && joint <= 8) lids.push([i, normal.getX(i), normal.getY(i), normal.getZ(i)])
  }
  if (o.geometry.sitter?.nativeSkin) fairShoulders(o, 19, arms[0], 'axilla')
  else fitEggShoulders(o, w.cpu ? 19 : 26, arms[0])
  for (const [i, x, y, z] of lids) normal.setXYZ(i, x, y, z)
  return o
}
