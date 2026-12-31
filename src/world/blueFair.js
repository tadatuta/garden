import { BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { individuality } from './individuality.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait } from './portrait.js'
import { pivot, pulse } from './rig.js'
import { settleSeat, fairSeat } from './blueSeat.js'
import { supportedPose } from './supportedPose.js'

export const blueFairPeriod = 16.4
const breathAt = 8.34
const identity = new Matrix4()
const scale = 1.99
const headAt = new Vector3(-1.9, 8.083, 31.25)
const profile = new Vector3(-2.76, 7.57, 33.86)
const cherry = new Vector3(-2.993, 7.475, 33.877)
const up = new Vector3(0, 1, 0)

function palmFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  const normal = new Vector3().crossVectors(across, along).normalize()
  return new Matrix4().makeBasis(across, along, normal).setPosition(at)
}

export function blueFair(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, true, 'sit')
  const body = { ...reference.actor.body }
  const model = new Model(w, a.u, a.v, 'Синий плод · светлая голова за профилем')
  const { origin } = body.face
  // In the painting the foreground profile hides the eyes and jaw. The
  // exposed forehead turns left below a softly rounded cap of ochre hair.
  portrait(model, origin, 0, [0, 0, 0], {
    size: 0.132,
    wig: 0xb19a70,
    skin: 0xf0ddbf,
    length: 0.98,
  })
  const face = model.faces[0]
  face.voice = ['sigh', 5.6, 0.045, blueFairPeriod, 1.015]
  face.breathPeriod = blueFairPeriod
  face.breathAt = breathAt
  model.wash(model.shapes[0], [905.2, 772.4, 2.3, 3.1], 0.05)
  body.face = face
  for (const shape of model.shapes)
    if (!shape.hasAttribute('art'))
      shape.setAttribute(
        'art',
        new BufferAttribute(new Float32Array(3 * shape.attributes.position.count), 3)
      )
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([portraitBody(reference.geometry), model.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.24
  o.name = model.name
  a.body = body
  a.carrier = true
  individuality(a)

  const { b } = a
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.123, origin[2] - 0.036]
  // Both heels and the compressed seat share the upper face of the fold.
  // Keep the native sitting legs, including the raised left knee.
  const hands = body.arms.map((arm, i) => {
    const wrist = new Vector3(...arm.wrist)
    const planted = i === 1
    const bindAlong = planted
      ? new Vector3(0.26, -0.172, 0.95).normalize()
      : wrist
          .clone()
          .sub(new Vector3(...arm.elbow))
          .normalize()
    const bindBack = planted ? up.clone() : new Vector3(arm.d, 0, -0.18)
    bindBack.addScaledVector(bindAlong, -bindBack.dot(bindAlong)).normalize()
    bindBack.applyAxisAngle(bindAlong, planted ? -0.07 : -1.48)
    const bind = palmFrame(wrist, bindAlong, bindBack).invert()
    const rests = planted ? [0.184, 0.397, 0.293] : [-0.21, 0.567, 0.29]
    const along = new Vector3(planted ? -0.14 : 0.13, -0.13, 1).normalize()
    const hand = b[arm.id + 2]
    hand.copy(palmFrame(new Vector3(...rests), along, up)).multiply(bind)
    b[arm.finger].copy(hand)
    return hand
  })
  const look = new Vector3()
  const centre = new Vector3(...origin)
  const headInverse = new Matrix4()
  const worldHead = new Matrix4()
  const near = new Vector3()
  const blinkAt = (t, start) => pulse(t, start, start + 0.081, start + 0.126, start + 0.268)

  function update(actor, t, eye) {
    const phase = t % blueFairPeriod
    const listening = pulse(phase, 2.1, 3.46, 5.89, 8.01)
    const follow = pulse(phase, 2.42, 3.98, 6.18, 8.37)
    const exhale = pulse(phase, breathAt - 0.08, breathAt + 0.28, breathAt + 0.44, breathAt + 0.95)
    const breath =
      0.32 * Math.sin((3 * TAU * phase) / blueFairPeriod) +
      0.25 * pulse(phase, 7.32, 8.16, breathAt, 9.21)
    const noticed = eye ? t - (actor.noticedAt ?? -50) : -1
    const notice = pulse(noticed, 0.06, 0.29, 1.19, 1.98)
    const turn = pulse(noticed, 0.24, 0.61, 1.31, 2.18)
    if (notice) near.copy(eye).applyMatrix4(headInverse.copy(o.matrixWorld).invert()).sub(centre)
    const yaw = notice ? clamp(Math.atan2(near.x, near.z) + 1.34, -0.29, 0.31) : 0
    const pitch = notice ? clamp(-Math.atan2(near.y, Math.hypot(near.x, near.z)) - 0.19, -0.25, 0.27) : 0

    pivot(b[2], identity, pelvis, 0.046 + 0.014 * follow, -0.245 - 0.03 * follow, 0.004 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      0.12 + 0.027 * follow + 0.35 * pitch * turn,
      -1.11 + 0.09 * follow + 0.45 * yaw * turn,
      -0.021 - 0.024 * follow
    )
    for (const [i, arm] of body.arms.entries()) {
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], hands[i], [0.94 * arm.d, -0.45, 0.04])
      b[arm.finger].copy(hands[i])
    }

    look.copy(profile).lerp(cherry, listening * 0.73)
    if (notice) look.lerp(eye, notice * 0.62)
    worldHead.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    look.applyMatrix4(headInverse.copy(worldHead).invert())
    const pupilX = clamp(1.25 * Math.atan2(look.x, Math.max(0.18, look.z)), -0.88, 0.88)
    const pupilY = clamp(1.54 * (look.y / Math.max(0.18, look.z) + 0.09), -0.8, 0.81)
    const blink = Math.max(
      blinkAt(phase, 0.96),
      blinkAt(phase, 5.02),
      blinkAt(phase, 9.33),
      blinkAt(phase, 13.78)
    )
    b[31].elements[7] = breath
    a.fixation = (0.42 + 0.19 * listening) * (1 - notice)
    expression(b, face, blink, pupilX, pupilY, 0.06 * listening, 0.022, 0.02 + 0.08 * exhale, 0.09)
  }

  o.rotation.set(0, 0.58, 0, 'YXZ')
  o.scale.setScalar(scale)
  update(a, 0)
  o.position
    .copy(headAt)
    .sub(centre.clone().applyMatrix4(b[3]).multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  if (a.collider === w.blocks?.length - 1) w.blocks.pop()
  delete a.collider
  a.focusTarget = profile
  a.update = update
  supportedPose(w, a, () => {})
  a.update(a, 0)
  settleSeat(o, fairSeat)
  return a
}
