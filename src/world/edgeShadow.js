import { Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xbdb9a6
const period = 17.62
const breathAt = 9.17
const rest = new Matrix4()
const stance = [
  [-0.087, -0.041, -0.26, [-0.17, 0, 1]],
  [0.194, 0.184, 0.13, [0.08, 0, 1]],
]
const bell = (x) => Math.exp(-x * x)

// Cool reflected colour travels with the temple and neck as the head turns.
function profileGlaze(mesh, { origin, h }) {
  const { position, color: pigment } = mesh.attributes
  const slate = color(0x73796e)
  const chalk = color(0xcac7b2)
  const shade = slate.clone()
  for (let i = 0; i < position.count; i++) {
    const x = (position.getX(i) - origin[0]) / h
    const y = (position.getY(i) - origin[1]) / h
    const z = (position.getZ(i) - origin[2]) / h
    const temple = bell((x - 0.47) / 0.295) * bell((y - 0.06) / 0.64)
    const lower = bell((y + 0.57) / 0.29) * clamp((0.64 - z) * 2.4)
    const brow = bell((x + 0.18) / 0.35) * bell((y - 0.46) / 0.31) * clamp(z * 1.5)
    shade.setRGB(pigment.getX(i), pigment.getY(i), pigment.getZ(i))
    shade.lerp(slate, 0.28 * temple + 0.12 * lower).lerp(chalk, 0.13 * brow)
    pigment.setXYZ(i, shade.r, shade.g, shade.b)
  }
}

export function edgeShadow(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 5, false)
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У края сада · серый профиль за поднятой ладонью')
  portrait(model, origin, 5, [0, 0, 0], {
    skin,
    size: 0.122,
    wig: 0x564d37,
    length: 0.4,
    sitter: true,
  })
  const face = model.faces[0]
  profileGlaze(model.shapes[0], face)
  Object.assign(face, {
    voice: ['sigh', 4.7, 0.039, period, 0.88],
    breathAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.32 })
  a.carrier = true
  o.position.set(-29.98, 0, 40.45)
  o.rotation.set(0, -0.26, 0)
  o.scale.setScalar(2.51)

  // The figure is visible above the front pair. The stances and hands
  // below that overlap are completed with the weight on planted soles.
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
  }
  const point = new Vector3()
  const feet = [new Matrix4(), new Matrix4()]
  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = floor(x, z) + 0.064
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle }] of body.legs.entries()) {
      const [fx, fz, yaw] = stance[i]
      const foot = pivot(feet[i], rest, ankle, 0, yaw, 0, fx - ankle[0], 0, fz - ankle[2])
      let gap = Infinity
      for (const j of soles[i]) {
        point.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      foot.elements[13] += (0.0035 - gap) / o.scale.y
    }
    const collider = w.blocks?.[a.collider]
    if (collider) {
      collider[0] = x
      collider[1] = z
      collider[2] = 0.34
    }
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.124, origin[2] - 0.025]
  const inverse = new Matrix4()
  const gaze = new Vector3()
  const wristPose = new Matrix4()
  const hands = [
    palmTarget(body.arms[0], -0.05, [-0.238, 0.836, 0.139], [0.07, -0.95, 0.18], [0.95, 0.04, -0.23]),
    palmTarget(body.arms[1], 0.03, [0.286, 0.833, -0.014], [0.075, -0.95, 0.15], [-0.95, 0.08, 0.19]),
  ]
  const poles = [
    [-0.96, -0.07, -0.31],
    [0.89, -0.05, -0.46],
  ]
  a.focusTarget = (out = new Vector3()) => out.set(-31.71, o.position.y + 4.25, 42.86)
  a.study = (t) => ({
    fix:
      0.56 * pulse(t % period, 0.22, 1.28, 16.16, 17.46) +
      0.23 * pulse(t % period, 2.19, 3.82, 5.36, 6.72),
  })

  function pose(actor, t, eye) {
    const frame = ((t % period) + period) % period
    const attend = pulse(frame, 2.19, 3.82, 5.36, 6.72)
    const settle = pulse(frame, 11.37, 12.68, 13.54, 15.91)
    const inhale = pulse(frame, 7.74, 8.7, 8.94, 9.42)
    const exhale = pulse(frame, breathAt - 0.29, 9.29, 9.68, 10.44)
    const breath = 0.25 * Math.sin((frame * 3 * TAU) / period) + 0.39 * inhale - 0.24 * exhale
    b[31].elements[7] = breath

    pivot(
      b[1],
      rest,
      pelvis,
      0.01,
      -0.045,
      -0.011 + 0.013 * settle,
      0.122,
      -0.024 + 0.007 * settle,
      0.146
    )
    for (const [i, { hip, knee, ankle, thigh }] of body.legs.entries()) {
      const foot = feet[i]
      b[thigh + 2].copy(foot)
      plant(b, thigh, hip, knee, ankle, b[1], foot, stance[i][3])
    }
    pivot(
      b[2],
      b[1],
      pelvis,
      0.099 + 0.02 * attend,
      -0.05 - 0.038 * attend,
      -0.067 - 0.022 * settle,
      0.014,
      0.003 * breath,
      0.026
    )

    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const firstLook = pulse(noticed, 0.024, 0.17, 1.23, 2.05)
    const turn = pulse(noticed, 0.15, 0.5, 1.32, 2.22)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    a.focusTarget(gaze).applyMatrix4(inverse).sub(point.fromArray(origin))
    const aimYaw = Math.atan2(gaze.x, gaze.z)
    const aimPitch = -Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z))
    let visitorYaw = 0
    let visitorPitch = 0
    if (firstLook || turn) {
      gaze.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      visitorYaw = clamp(Math.atan2(gaze.x, gaze.z) - aimYaw, -0.54, 1.14)
      visitorPitch = clamp(-Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)) - aimPitch, -0.24, 0.38)
    }
    const yaw = -0.28 + 0.32 * aimYaw - 0.055 * attend + 0.86 * turn * visitorYaw
    const pitch = -0.063 + 0.4 * aimPitch - 0.046 * attend + 0.57 * turn * visitorPitch
    pivot(b[3], b[2], neck, pitch, yaw, -0.169 - 0.039 * attend + 0.062 * turn)
    const blink = (at) => pulse(frame, at, at + 0.072, at + 0.122, at + 0.236)
    expression(
      b,
      face,
      Math.max(blink(1.27), blink(5.54), blink(9.82), blink(14.52)),
      clamp(1.9 * (aimYaw - yaw + firstLook * visitorYaw), -1, 1),
      clamp(-1.8 * (aimPitch - pitch + firstLook * visitorPitch), -1, 1),
      0.14 + 0.22 * attend + 0.17 * firstLook,
      0.045 + 0.063 * settle,
      0.092 + 0.48 * exhale,
      0.072 + 0.086 * attend,
      -0.12 - 0.08 * attend
    )
    actor.fixation = a.study(frame).fix * (1 - firstLook)

    for (const [i, { d, id, shoulder, elbow, wrist, knuckle, finger }] of body.arms.entries()) {
      const release = i === 0 ? exhale : settle
      pivot(wristPose, hands[i], wrist, 0.047 * release, 0.055 * d * release, 0.039 * d * release)
      wristPose.elements[13] += 0.012 * release
      wristPose.elements[14] += 0.016 * release
      b[id + 2].multiplyMatrices(b[2], wristPose)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i])
      pivot(b[finger], b[id + 2], knuckle, -0.055 * release, 0, 0.018 * d * release)
    }
  }
  a.update = pose
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
