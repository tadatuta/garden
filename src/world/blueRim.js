import { Matrix4, Quaternion, Sphere, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, TAU } from '../paint.js'
import { expression, eyes, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { individuality } from './individuality.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait, skins } from './portrait.js'
import { assign, blink, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const blueRimPeriod = 15.2
const scale = 2.2
const yaw = -0.57
const name = 'Собеседник у верхнего края синей кожуры'
const identity = new Matrix4()
const tint = skins[0]
const wristOnRim = [-5.37, 5.187, 36.285]

function rimHand(m, arm, handTurn) {
  // The wrist stays outside the skin. The heel of the hand rolls over
  // the return of the peel and the fingers drop into the opening.
  const first = m.shapes.length
  const bind = handTurn
    .clone()
    .invert()
    .multiply(new Matrix4().makeRotationY(-yaw))
    .scale(new Vector3().setScalar(1 / scale))
  const wrist = new Vector3(...arm.wrist)
  const back = new Vector3(0, 0, 1).transformDirection(bind).toArray()
  const handPoint = (x, y, z) =>
    new Vector3(x - wristOnRim[0], y - wristOnRim[1], z - wristOnRim[2])
      .applyMatrix4(bind)
      .add(wrist)
      .toArray()

  const palm = [
    [-5.385, 5.215, 36.28, 0.041, 0.04],
    [...wristOnRim, 0.048, 0.041],
    [-5.343, 5.158, 36.299, 0.057, 0.043],
    [-5.307, 5.126, 36.315, 0.074, 0.042],
    [-5.266, 5.092, 36.333, 0.083, 0.041],
    [-5.225, 5.067, 36.346, 0.081, 0.037],
    [-5.187, 5.04, 36.35, 0.07, 0.031],
    [-5.158, 5.023, 36.346, 0.052, 0.019],
    [-5.144, 5.015, 36.343, 0.027, 0.011],
  ]
  sweep(
    m,
    palm.map(([x, y, z, r, d]) => [...handPoint(x, y, z), r / scale, d / scale]),
    tint,
    m.world.cpu ? 13 : 20,
    back
  )

  for (const [j, length] of [0.123, 0.181, 0.167, 0.126].entries()) {
    const spread = (j - 1.5) * 0.038
    digit(
      m,
      (t) =>
        handPoint(
          -5.18 + 0.53 * spread + (0.083 + 0.008 * j) * t - 0.015 * t * t,
          5.032 + 0.83 * spread - length * (0.65 * t + 0.35 * t * t),
          36.359 + 0.012 * t - 0.049 * t * t + 0.006 * j
        ),
      (0.0211 - 0.00115 * j) / scale,
      tint,
      back
    )
  }
  digit(
    m,
    (t) =>
      handPoint(
        -5.287 - 0.022 * t + 0.118 * t * t,
        5.059 - 0.125 * t + 0.028 * t * t,
        36.372 + 0.026 * Math.sin(Math.PI * t)
      ),
    0.0275 / scale,
    tint,
    back
  )
  assign(m, first, arm.id + 2)
  return handPoint(-5.184, 5.031, 36.348)
}

export function blueRim(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, false)
  const body = { ...reference.actor.body }
  const [free, hold] = body.arms.map((arm) => ({ ...arm }))
  body.arms = [free, hold]
  const m = new Model(w, 827, 831, name)
  const { origin } = body.face
  portrait(m, origin, 0, [0, 0, 0], {
    size: 0.137,
    length: 0.99,
    wig: 0x766346,
    skin: tint,
  })
  m.wash(m.shapes[0], [823, 799, 14, 21], 0.11)
  const handAxis = new Vector3(...hold.wrist).sub(new Vector3(...hold.elbow)).normalize()
  const palmAxis = new Vector3(0.79, -0.57, 0.16).applyAxisAngle(new Vector3(0, 1, 0), -yaw).normalize()
  const handTurn = new Matrix4().makeRotationFromQuaternion(
    new Quaternion().setFromUnitVectors(handAxis, palmAxis)
  )
  hold.knuckle = rimHand(m, hold, handTurn)
  const sculpture = m.place()
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([portraitBody(reference.geometry, hold), sculpture.geometry])
  sculpture.removeFromParent()
  body.face = m.faces[0]
  Object.assign(body.face, {
    voice: ['sigh', 5.7, 0.065, blueRimPeriod, 0.95],
    breathPeriod: blueRimPeriod,
    breathAt: 6.08,
  })
  o.geometry.sitter = body
  o.name = name
  a.body = body
  a.carrier = true
  individuality(a)

  o.position.set(-6.6, 2.04, 35.22)
  o.rotation.set(0, yaw, 0)
  o.scale.setScalar(scale)
  o.boundingSphere = new Sphere(new Vector3(0.14, 0.94, 0.1), 1.22)
  if (w.blocks?.[a.collider]) {
    w.blocks[a.collider][0] = o.position.x
    w.blocks[a.collider][1] = o.position.z
  }

  const { b } = a
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.137, origin[2] - 0.031]
  const p = new Vector3()
  const inverse = new Matrix4()
  const wrist = new Matrix4()
  const handOrigin = new Vector3(...hold.wrist).applyMatrix4(handTurn)
  const rearHand = new Matrix4()
  const leftElbow = [0.76, 1.86, 0.84]
  const rightElbow = [-0.8, -0.34, -0.51]
  const fixation = new Vector3()
  const visitor = new Vector3()
  const bindWrist = new Vector3()
  const anchor = new Vector3(-7.15, 3.75, 35.45)
  const footBases = body.legs.map(() => new Matrix4())
  const { position, joints } = o.geometry.attributes

  function fitGround() {
    o.updateWorldMatrix(true, false)
    for (const [i, leg] of body.legs.entries()) {
      const { ankle, thigh, d } = leg
      const front = d > 0
      const foot = footBases[i]
      pivot(
        foot,
        identity,
        ankle,
        0,
        front ? -0.05 : -0.32,
        0,
        (front ? 0.057 : -0.128) - ankle[0],
        0,
        (front ? -0.208 : -0.205) - ankle[2]
      )
      let low = Infinity
      for (let j = 0; j < position.count; j++) {
        if (joints.getX(j) !== thigh + 2 || position.getY(j) > 0.049) continue
        p.fromBufferAttribute(position, j).applyMatrix4(foot)
        low = Math.min(low, p.y)
      }
      foot.elements[13] = 0.0012 - low
    }
  }

  const neighbour = w.cast.find((actor) => actor?.id === 497 && actor.body?.face)
  function target(out) {
    return neighbour ? eyes(neighbour, out) : out.copy(anchor)
  }

  function pose(actor, t, eye) {
    const s = t % blueRimPeriod
    const lean = pulse(s, 1.2, 3.0, 5.21, 8.86)
    const reply = pulse(s, 4.54, 5.88, 6.46, 7.83)
    const breath = 0.39 * Math.sin((3 * TAU * s) / blueRimPeriod) + 0.52 * reply
    b[31].elements[7] = breath
    pivot(
      b[1],
      identity,
      pelvis,
      -0.018,
      -0.045,
      -0.071 - 0.019 * lean,
      -0.116 - 0.009 * lean,
      0.003,
      -0.085
    )
    pivot(
      b[2],
      b[1],
      pelvis,
      0.32 + 0.024 * lean,
      0.119,
      -0.055 + 0.032 * lean,
      0.122 - 0.009 * lean,
      0.005 * breath,
      0.175
    )

    inverse.copy(o.matrixWorld).invert()
    const look = target(fixation).applyMatrix4(inverse).sub(p.fromArray(origin).applyMatrix4(b[2]))
    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.015, 0.23, 1.48, 2.16)
    const follow = pulse(noticed, 0.15, 0.57, 1.49, 2.22)
    if (glance) visitor.copy(eye).applyMatrix4(inverse).sub(p)
    const turn = clamp(Math.atan2(visitor.x, visitor.z), -0.72, 0.72)
    const raise = clamp(-Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.5, 0.46)
    const lookYaw = clamp(Math.atan2(look.x, look.z), -0.96, 0.45)
    const lookPitch = clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)), -0.39, 0.81)
    pivot(
      b[3],
      b[2],
      neck,
      0.3 + 0.15 * lookPitch + 0.041 * lean + (raise - 0.46) * 0.53 * follow,
      0.66 * lookYaw - 0.068 * lean + (turn - 0.66 * lookYaw) * 0.78 * follow,
      0.231 + 0.042 * lean - 0.11 * follow
    )
    expression(
      b,
      body.face,
      blink(t, actor.id),
      clamp(0.48 * lookYaw - 0.12 * lean + (0.68 * turn - 0.48 * lookYaw) * glance, -1, 1),
      clamp(-0.28 - 0.39 * lookPitch + 0.14 * reply + (0.3 - 0.88 * raise) * glance, -1, 1),
      0.14 + 0.18 * reply + 0.17 * glance,
      0.075 + 0.17 * reply,
      0.11 + 0.2 * reply,
      0.12 + 0.09 * lean
    )
    actor.fixation = (0.64 + 0.2 * lean) * (1 - glance)

    for (const [i, leg] of body.legs.entries()) {
      const { thigh, ankle, hip, knee, d } = leg
      b[thigh + 2].copy(footBases[i])
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [d > 0 ? -0.44 : 0.12, 0, 1])
    }

    p.fromArray(wristOnRim).applyMatrix4(inverse).sub(handOrigin)
    wrist.copy(handTurn).setPosition(p)
    plant(b, hold.id, hold.shoulder, hold.elbow, hold.wrist, b[2], wrist, leftElbow)
    b[hold.id + 2].copy(wrist)
    p.set(-0.483 + 0.015 * reply, 1.078 + 0.028 * reply, -0.295 - 0.015 * lean)
      .applyMatrix4(b[2])
      .sub(bindWrist.fromArray(free.wrist))
    rearHand.makeTranslation(...p)
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], rearHand, rightElbow)
    b[free.id + 2].copy(b[free.id + 1])
    pivot(b[free.finger], b[free.id + 2], free.knuckle, 0.12 + 0.09 * reply, 0, -0.035)
  }

  a.focusTarget = () => target(fixation)
  a.fitGround = fitGround
  a.update = pose
  fitGround()
  pose(a, 0)
  supportedPose(w, a, () => {})
}
