import { MathUtils, Matrix4, Ray, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xdac5a3
const period = 18.26
const breathAt = 9.32
const rest = new Matrix4()
const vec = (x, y, z) => new Vector3(x, y, z)

function crownPerch(actor) {
  const { b, o } = actor
  const { origin } = actor.body.face
  const { smoothstep } = MathUtils
  const weights = b[30].elements
  const features = b[27].elements
  const crown = []

  // The upper cap has only the skull joint. Include its fixed shader
  // shaping so the toes can reach the same surface in both detail modes.
  const capPoint = (position, id) => {
    const p = vec().fromBufferAttribute(position, id).applyMatrix4(b[29])
    const { y, z } = p
    const cap = smoothstep(y, 0.26, 0.88)
    const fringe = smoothstep(z, 0.23, 0.6) * smoothstep(y, 0.12, 0.53) * (1 - smoothstep(y, 0.62, 0.91))
    p.x *= 1 + 0.069 * weights[0]
    p.y += 0.063 * y * weights[3] + 0.021 * p.x * weights[7]
    p.x *= 1 + 0.058 * features[4] * cap
    p.x += 0.031 * cap * weights[8]
    p.y += fringe * (0.039 * weights[11] + 0.05 * features[0])
    p.z += cap * (0.026 * weights[10] + 0.018)
    return p.applyMatrix4(b[28])
  }
  const above = origin[1] + 0.086
  const {
    index,
    attributes: { joints, position },
  } = o.geometry
  const points = new Map()
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (ids.some((id) => joints.getX(id) !== 3 || joints.getY(id) !== 2 || position.getY(id) < above))
      continue
    crown.push(
      ids.map((id) => {
        if (!points.has(id)) points.set(id, capPoint(position, id))
        return points.get(id)
      })
    )
  }
  const ray = new Ray()
  const hit = vec()
  function cast() {
    let closest = Infinity
    for (const [first, second, third] of crown)
      if (ray.intersectTriangle(first, second, third, false, hit))
        closest = Math.min(closest, hit.distanceTo(ray.origin))
    return closest
  }
  function level(x, z) {
    ray.origin.set(x, origin[1] + 0.25, z)
    ray.direction.set(0, -1, 0)
    return ray.origin.y - cast()
  }

  const x = origin[0] + 0.009
  const z = origin[2] - 0.014
  const step = 0.016
  const point = vec(x, level(x, z), z)
  const across = vec(2 * step, level(x + step, z) - level(x - step, z), 0).normalize()
  const slope = vec(0, level(x, z + step) - level(x, z - step), 2 * step).normalize()
  const up = vec().crossVectors(slope, across).normalize()
  const forward = vec().crossVectors(across, up)
  const localFrame = new Matrix4().makeBasis(across, up, forward).setPosition(point)

  // X crosses the skull, Z points toward the brow and Y is the crown normal.
  // The world frame retains the actor's scale. Offsets remain in bind units.
  return {
    // Bind-space hair vertices with the portrait shader displacement.
    crownPoint: (id) => points.get(id),
    width: 0.08,
    depth: 0.09,
    frame(out = new Matrix4()) {
      return out.multiplyMatrices(o.matrixWorld, b[3]).multiply(localFrame)
    },
    heightAt(x, z) {
      ray.origin
        .copy(point)
        .addScaledVector(across, x)
        .addScaledVector(forward, z)
        .addScaledVector(up, 0.1)
      ray.direction.copy(up).negate()
      const distance = cast()
      return Number.isFinite(distance) ? 0.1 - distance : null
    },
  }
}

export function edgeBirdSeat(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false)
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У края сада · человек с птицей на макушке')
  portrait(model, origin, 4, [0, 0, 0], {
    skin,
    size: 0.124,
    wig: 0x71634b,
    length: 0.51,
    sitter: true,
  })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 4.8, 0.036, period, 0.91],
    breathAt,
    breathPeriod: period,
  })

  o.position.set(-31.45, 0, 38.72)
  o.rotation.set(0, 0.14, 0)
  o.scale.setScalar(2.5)
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.27 })
  a.birdPerch = crownPerch(a)

  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
  }
  const point = vec()
  const feet = [new Matrix4(), new Matrix4()]
  const stance = [
    [-0.109, -0.142, 0.18, -0.22, 0],
    [0.149, -0.005, 0.27, 0.15, 0.01],
  ]
  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = floor(x, z) + 0.018
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle }] of body.legs.entries()) {
      const [fx, fz, pitch, yaw, roll] = stance[i]
      const foot = pivot(feet[i], rest, ankle, pitch, yaw, roll, fx - ankle[0], 0, fz - ankle[2])
      let gap = Infinity
      for (const j of soles[i]) {
        point.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      foot.elements[13] += (0.0025 - gap) / o.scale.y
    }
    const collider = w.blocks?.[a.collider]
    if (collider) {
      collider[0] = x
      collider[1] = z
    }
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.126, origin[2] - 0.022]
  const aim = vec()
  const inverse = new Matrix4()
  const hand = new Matrix4()
  a.focusTarget = (out = vec()) => out.set(-30.91, o.position.y + 3.92, 42.52)
  a.study = (t) => ({
    fix:
      0.55 * pulse(t % period, 0.24, 1.25, 16.9, 18.02) +
      0.11 * pulse(t % period, 2.24, 3.71, 5.08, 6.62),
  })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const listen = pulse(phase, 2.24, 3.71, 5.08, 6.62)
    const shift = pulse(phase, 12.02, 13.08, 14.13, 15.92)
    const inhale = pulse(phase, 7.74, 8.91, 9.12, 9.55)
    const exhale = pulse(phase, breathAt - 0.29, 9.46, 9.91, 10.57)
    const breath = 0.25 * Math.sin((3 * TAU * phase) / period) + 0.36 * inhale - 0.22 * exhale
    b[31].elements[7] = breath
    pivot(
      b[1],
      rest,
      pelvis,
      -0.012,
      -0.034,
      0.021 + 0.012 * shift,
      0.013 - 0.018 * shift,
      -0.007,
      -0.006
    )
    for (const [i, { hip, knee, ankle, thigh, d }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [d * 0.1, 0, 1])
    }
    pivot(b[2], b[1], pelvis, -0.014 + 0.011 * listen, 0.041 - 0.027 * shift, 0.023, 0, 0.0028 * breath)

    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.03, 0.17, 1.31, 2.01)
    const turn = pulse(noticed, 0.21, 0.59, 1.37, 2.2)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    const head = point.fromArray(origin)
    a.focusTarget(aim).applyMatrix4(inverse).sub(head)
    const aimYaw = Math.atan2(aim.x, aim.z)
    const aimPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(head)
      visitorYaw = clamp(Math.atan2(aim.x, aim.z) - aimYaw, -0.67, 0.67)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - aimPitch, -0.39, 0.47)
    }
    const yaw = 0.104 + 0.027 * listen - 0.013 * shift + 0.31 * turn * visitorYaw
    const pitch = 0.067 + 0.012 * exhale + 0.11 * turn * visitorPitch
    pivot(b[3], b[2], neck, pitch, yaw, -0.028 + 0.013 * shift)
    const blink = (at) => pulse(phase, at, at + 0.074, at + 0.13, at + 0.245)
    expression(
      b,
      face,
      Math.max(blink(1.29), blink(5.81), blink(9.22), blink(14.47), blink(16.74)),
      clamp(1.86 * (aimYaw + glance * visitorYaw - yaw), -1, 1),
      clamp(-1.87 * (aimPitch + glance * visitorPitch - pitch), -1, 1),
      0.07 + 0.17 * listen + 0.13 * glance,
      0.028 + 0.065 * shift,
      0.11 + 0.46 * exhale,
      0.052 + 0.09 * listen,
      -0.037 - 0.12 * listen
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    // The foreground shoulders cover this figure's torso and arms. Let
    // both hands hang, with just a small transfer of weight in the wrists.
    for (const { d, id, shoulder, elbow, wrist, finger, knuckle } of body.arms) {
      pivot(
        hand,
        rest,
        wrist,
        -0.065 + 0.067 * shift,
        -d * 0.055,
        -d * 0.028,
        d * 0.041 + 0.027 * Math.max(0, d),
        0.008 + 0.016 * shift,
        d * 0.052
      )
      b[id + 2].multiplyMatrices(b[2], hand)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], [d * 0.83, -0.31, -0.24])
      pivot(b[finger], b[id + 2], knuckle, 0.026 + 0.06 * shift, 0, d * 0.024)
    }
  }
  a.update = pose
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
