import { MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { hand } from './extremities.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { replacePortrait } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xead0ab
const period = 14.76
const breathAt = 6.19
const identity = new Matrix4()

export function lawnListener(w, o) {
  const a = o.actor
  const b = a.b
  const body = { ...a.body }
  const [upper, lower] = body.arms
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'На траве · слушатель с перекрещёнными руками')
  portrait(model, origin, 1, [0, 0, 0], { size: 0.136, length: 1.42, wig: 0x94724d, skin, sitter: true })
  body.face = model.faces[0]
  // Sweep the front wisps back from the high forehead. Move the cap and
  // individual strands together so the hairline stays closed on turns.
  const crown = new Vector3(...origin)
  const strand = new Vector3()
  for (const shape of model.shapes) {
    const { position, joints } = shape.attributes
    if (joints.getX(0) !== 3 || joints.getY(0) !== 2) continue
    for (let i = 0; i < position.count; i++) {
      strand.fromBufferAttribute(position, i).sub(crown).divideScalar(body.face.h)
      const sweep =
        MathUtils.smoothstep(strand.z, 0.37, 0.76) * (1 - MathUtils.smoothstep(strand.y, 0.55, 1.04))
      strand.y += 0.25 * sweep
      strand.z -= 0.12 * sweep
      strand.multiplyScalar(body.face.h).add(crown)
      position.setXYZ(i, ...strand)
    }
    shape.computeVertexNormals()
  }
  Object.assign(body.face, {
    voice: ['sigh', 5.4, 0.064, period, 0.94],
    breathPeriod: period,
    breathAt,
  })

  // The index of the higher hand lies across the lower forearm. The
  // middle fingers turn in towards the palm, leaving the knuckles visible.
  const first = model.shapes.length
  hand(model, upper.elbow, upper.wrist, upper.d, skin, false, 0.18, 0.23, true)
  for (const shape of model.shapes.slice(first)) {
    const [x, y, z] = upper.wrist
    bind(shape, upper.id + 2, upper.finger, (u, v, w) =>
      MathUtils.smoothstep(Math.hypot(u - x, v - y, w - z), 0.085, 0.147)
    )
  }
  replacePortrait(w, o, model, body, { arm: upper, skin, margin: 0.24 })
  o.position.set(-11.24, 0, 37.28)
  o.rotation.set(0, -0.04, 0)
  o.scale.setScalar(2.04)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
  }

  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const q = new Vector3()
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const legs = body.legs.map(({ thigh }) => ({ foot: [], bent: [], thigh }))
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    for (const { foot, bent, thigh } of legs) {
      if (joint === thigh + 2) foot.push(i)
      else if (joint === thigh || joint === thigh + 1) bent.push(i)
    }
  }
  const fixed = b.map((m) => m.clone())
  function gap(indices) {
    let min = Infinity
    for (const i of indices) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(fixed[joints.getY(i)])
      p.applyMatrix4(fixed[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      min = Math.min(min, p.y - floor(p.x, p.z))
    }
    return min
  }
  function fitGround() {
    const { x, z } = o.position
    o.position.y = floor(x, z) - 0.568
    o.updateWorldMatrix(true, false)
    for (const [i, { hip, knee, ankle, thigh, d }] of body.legs.entries()) {
      const { foot, bent } = legs[i]
      const plantFoot = fixed[thigh + 2]
      const heelX = d < 0 ? -0.23 : 0.158
      const pole = [d < 0 ? -0.13 : 0.012, -0.13, 1]
      let heelZ = d < 0 ? -0.091 : -0.073
      for (let pass = 0; pass < 8; pass++) {
        pivot(plantFoot, identity, ankle, 0.05, 0.14 * d, 0, heelX - ankle[0], 0, heelZ - ankle[2])
        plantFoot.elements[13] += (0.003 - gap(foot)) / o.scale.y
        plant(fixed, thigh, hip, knee, ankle, identity, plantFoot, pole)
        heelZ += clamp((0.004 - gap(bent)) * 0.36, -0.09, 0.09)
      }
    }
  }
  a.fitGround = fitGround
  fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.138, origin[2] - 0.025]
  const above = palmTarget(upper, 0.23, [0.061, 0.731, 0.304], [0.92, -0.36, 0.1], [0, -0.34, -1])
  const beneath = palmTarget(lower, 0.23, [0.065, 0.605, 0.218], [-0.56, -0.79, 0.25], [0.08, -0.04, -1])
  const target = new Vector3()
  const inverse = new Matrix4()
  const direction = new Vector3()
  const visitorDirection = new Vector3()
  const restTarget = new Vector3(-12.4985, 2.5838, 39.458)
  a.focusTarget = (out = target) => out.copy(restTarget)

  function pose(actor, t, visitor) {
    const frame = t % period
    const attend = pulse(frame, 1.12, 2.73, 4.31, 5.69)
    const exhale = pulse(frame, breathAt - 0.38, breathAt - 0.08, breathAt + 0.27, breathAt + 0.85)
    const breath = 0.43 * Math.sin((3 * TAU * frame) / period) - 0.25 * exhale
    b[31].elements[7] = breath
    b[1].identity()
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    // Breathe above the crossed arms. The right elbow stays on the
    // mottled shell while the head follows the offered cherry.
    pivot(
      b[2],
      b[1],
      pelvis,
      -0.052 + 0.008 * attend - 0.006 * breath,
      -0.018,
      0.013,
      0,
      0.0018 + 0.001 * breath
    )

    const noticed = visitor && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(noticed, 0.03, 0.24, 1.28, 1.93)
    const turn = pulse(noticed, 0.14, 0.54, 1.42, 2.08)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    direction.copy(actor.focusTarget(target)).applyMatrix4(inverse).sub(p.fromArray(origin))
    const fruitYaw = clamp(Math.atan2(direction.x, direction.z), -0.82, -0.14)
    const fruitPitch = clamp(-Math.atan2(direction.y, Math.hypot(direction.x, direction.z)), -0.18, 0.35)
    let glanceYaw = 0
    let glancePitch = 0
    if (eyes || turn) {
      visitorDirection.copy(visitor).applyMatrix4(inverse).sub(p.fromArray(origin))
      glanceYaw = clamp(Math.atan2(visitorDirection.x, visitorDirection.z) - fruitYaw, -0.31, 0.84)
      glancePitch = clamp(
        -Math.atan2(visitorDirection.y, Math.hypot(visitorDirection.x, visitorDirection.z)) - fruitPitch,
        -0.37,
        0.32
      )
    }
    const yaw = fruitYaw * (0.76 + 0.16 * attend) + 0.72 * glanceYaw * turn
    const pitch = 0.018 + 0.69 * fruitPitch + 0.025 * exhale + 0.64 * glancePitch * turn
    pivot(b[3], b[2], neck, pitch, yaw, 0.024 - 0.039 * attend - 0.029 * turn)
    const blinkAt = (at) => pulse(frame, at, at + 0.071, at + 0.128, at + 0.242)
    expression(
      b,
      body.face,
      Math.max(blinkAt(0.82), blinkAt(4.74), blinkAt(8.51), blinkAt(12.67)),
      clamp(2.3 * (fruitYaw - yaw + glanceYaw * eyes), -1, 1),
      clamp(-2.4 * (fruitPitch - pitch + glancePitch * eyes), -1, 1),
      0.21 + 0.24 * attend + 0.19 * eyes,
      0.21 + 0.085 * attend,
      0.64 + 0.3 * exhale + 0.071 * attend,
      0.09 + 0.065 * attend,
      -0.12 + 0.16 * attend
    )
    // The lower lip remains parted in the painted pose, with a second
    // small drop on the exhale. The lining shares the same jaw matrix.
    const drop = body.face.h * (0.044 + 0.024 * exhale)
    for (let i = 0; i < 3; i++) b[11].elements[12 + i] -= drop * b[3].elements[4 + i]
    actor.fixation = (0.64 + 0.24 * attend) * (1 - eyes)

    b[15].multiplyMatrices(b[2], above)
    b[18].multiplyMatrices(b[2], beneath)
    plant(b, upper.id, upper.shoulder, upper.elbow, upper.wrist, b[2], b[15], [-0.85, -1, 0.31])
    plant(b, lower.id, lower.shoulder, lower.elbow, lower.wrist, b[2], b[18], [0.81, -1, 0.58])
    pivot(b[25], b[15], upper.knuckle, 0.022 * attend, -0.024 * attend, 0)
    pivot(b[26], b[18], lower.knuckle, -0.039 * exhale, 0.017 * exhale, 0.028 * exhale)
  }

  a.update = pose
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
