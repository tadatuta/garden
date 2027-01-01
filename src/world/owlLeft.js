import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { expression } from './acting.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, base, height } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const x0 = X(1268)
const z0 = Z(745)
const y0 = base(1268, 745)
const vec = (point) => new Vector3(...point)

function frame(start, end, normal) {
  const along = end.clone().sub(start).normalize()
  const across = new Vector3().crossVectors(normal, along).normalize()
  return new Matrix4()
    .makeBasis(across, along, new Vector3().crossVectors(across, along))
    .setPosition(start)
}

function hinge(start, joint, end) {
  return joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
}

function chain({ first, second, upper, lower, id }, b, start, end, direction) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (first * first - second * second + span * span) / (2 * span)
  const joint = direction
    .clone()
    .addScaledVector(axis, -direction.dot(axis))
    .setLength(Math.sqrt(Math.max(0, first * first - along * along)))
    .addScaledVector(axis, along)
    .add(start)
  const normal = hinge(start, joint, end)
  b[id].copy(frame(start, joint, normal)).multiply(upper)
  b[id + 1].copy(frame(joint, end, normal)).multiply(lower)
  return joint
}

function limb(points, id) {
  const [start, joint, end] = points.map(vec)
  const normal = hinge(start, joint, end)
  return {
    id,
    points: [start, joint, end],
    first: start.distanceTo(joint),
    second: joint.distanceTo(end),
    upper: frame(start, joint, normal).invert(),
    lower: frame(joint, end, normal).invert(),
  }
}

// Tiles 170–171, 187. Pale upper edge on the lifted thigh, a grey
// hollow under the knee and a warm heel. The head is hidden. Continue
// the rose reflection at the shoulder into the opening under the bird.
function underPetals(w, o, body) {
  const tint = sitterPigment(w, o)
  const { position, normal, joints } = o.geometry.attributes
  const { smoothstep } = MathUtils
  const bell = (x) => Math.exp(-x * x)
  const p = new Vector3()
  const elbows = body.arms.map((arm) => vec(arm.elbow))
  const { face, legs } = body
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const j = joints.getX(i)
    let light = 1
    let warm = 0
    if (j >= 19 && j <= 24) {
      const lifted = j >= 22
      const { knee, ankle } = legs[+lifted]
      const h = p.y - knee[1]
      const front = normal.getZ(i)
      const cap = bell(h / 0.08) * smoothstep(front, 0.03, 0.81)
      const fold = bell((h + 0.02) / 0.05) * smoothstep(-front, 0.1, 0.82)
      const calf = bell((h + 0.15) / 0.11) * smoothstep(-front, -0.35, 0.83)
      const heel = smoothstep(ankle[1] - p.y, -0.023, 0.052)
      light += 0.058 * cap - 0.22 * fold - 0.12 * calf - 0.13 * heel
      warm = 0.47 * cap + 0.85 * heel
      if (lifted) {
        // Keep the arc of the kneecap over the compressed joint.
        const ridge = bell((h + 0.18) / 0.13) * smoothstep(front, 0.52, 0.99)
        position.setZ(i, p.z + 0.008 * cap + 0.002 * ridge)
        light += 0.064 * ridge + 0.11 * front * bell((h - 0.23) / 0.165)
      }
    } else if (j >= 3 && j <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const cheek = bell((p.y + 0.17) / 0.21) * bell((p.x - 0.38) / 0.24)
      light = 0.45 + 0.34 * smoothstep(p.z, -0.42, 0.74)
      warm = 0.61 * cheek + 0.24
    } else {
      // One wash across the arm sockets, fading towards the wrists.
      const inside = smoothstep(p.y, 0.87, 1.23) * (1 - smoothstep(Math.abs(p.x), 0.12, 0.41))
      warm = 0.67 * inside
      light -= inside * (0.36 - 0.14 * smoothstep(p.z, -0.1, 0.14))
      if (j >= 13) {
        const elbow = elbows[p.x > 0 ? 1 : 0]
        warm += 0.69 * bell(p.distanceTo(elbow) / 0.086) + 0.34 * smoothstep(Math.abs(p.x), 0.54, 0.63)
      }
    }
    tint.setXYZ(
      i,
      tint.getX(i) * light * (0.94 + 0.11 * warm),
      tint.getY(i) * light * (1.03 - 0.115 * warm),
      tint.getZ(i) * light * (1.035 - 0.082 * warm)
    )
  }
}

export function owlLeft(w, o) {
  const a = o.actor
  const { b, body } = a
  underPetals(w, o, body)
  b[30].fromArray([
    -0.12, -0.24, 0.12, 0.17, 0.07, 0.15, -0.12, 0.09, -0.11, 0.12, -0.23, 0.18, -0.24, 0.13, 0.14, 0.21,
  ])
  b[31].elements.splice(0, 7, -0.11, -0.09, 0.1, 0.18, 0.08, 0.19, -0.25)
  const [standing, raised] = body.legs.map(({ hip, knee, ankle, thigh }) =>
    limb([hip, knee, ankle], thigh)
  )
  const arms = body.arms.map((arm) => ({
    ...arm,
    ...limb([arm.shoulder, arm.elbow, arm.wrist], arm.id),
  }))
  const { position, joints } = o.geometry.attributes
  const sole = []
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) === standing.id + 2 && joints.getY(i) === standing.id + 2) sole.push(i)
  }
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const inverse = new Matrix4()
  const toFace = new Matrix4()
  const fixed = b.slice(0, 27).map((m) => m.clone())
  const pelvis = [body.hips, body.pelvis, 0]
  const [fx, fy, fz] = body.face.origin
  const neck = [fx, fy - 0.108, fz - 0.018]
  const p = new Vector3()
  const own = (x, y, z) => new Vector3(x + x0, y + y0, z + z0).applyMatrix4(inverse)
  const direction = (x, y, z) => new Vector3(x, y, z).transformDirection(inverse)
  const toe = new Vector3(0, 0, 1)
  const up = new Vector3(0, 1, 0)
  const stand = new Vector3(x0 - 0.2, 0, z0 - 0.25)
  const foot = fixed[standing.id + 2]
  const armTarget = new Vector3()
  const handRay = new Vector3()
  const faceRay = new Vector3()
  const gripPoint = new Vector3()
  const cherryOffset = new Vector3(0.226, 0.1427, 0.0094)
  const fingers = arms[1]
  const bindAxis = vec(fingers.wrist).sub(vec(fingers.elbow)).normalize()
  const bindPalm = new Vector3(-fingers.d, 0, 0.18)
  bindPalm
    .addScaledVector(bindAxis, -bindAxis.dot(bindPalm))
    .normalize()
    .applyAxisAngle(bindAxis, 0.56 * fingers.d)
  const curlAxis = bindAxis.clone().cross(bindPalm).normalize()
  const curl = new Matrix4().makeRotationAxis(curlAxis, 0.76)
  const curlAt = vec(fingers.knuckle)
  curl.setPosition(curlAt.clone().sub(curlAt.clone().applyMatrix4(curl)))
  const pinch = vec(fingers.wrist).addScaledVector(bindAxis, 0.139).addScaledVector(bindPalm, 0.012)

  function stem(out) {
    p.copy(pinch).applyMatrix4(b[fingers.finger])
    return out
      .copy(pinch)
      .applyMatrix4(b[fingers.id + 2])
      .lerp(p, 0.92)
      .applyMatrix4(o.matrixWorld)
  }

  function cherry(out = new Vector3(), grip) {
    stem(out)
    grip?.copy(out)
    return out.add(cherryOffset)
  }

  function fitGround() {
    const { x, z } = stand
    o.position.y = ground(x, z) - 0.049
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    const ankle = standing.points[2]
    const dx = (ground(x + 0.025, z) - ground(x - 0.025, z)) / 0.05
    const dz = (ground(x, z + 0.025) - ground(x, z - 0.025)) / 0.05
    const axis = direction(-0.97, -0.97 * dx + 0.09 * dz, 0.09)
    const normal = direction(-dx, 1, -dz)
    stand.y = ground(x, z) + 0.17
    const at = stand.clone().applyMatrix4(inverse)
    const rest = frame(ankle, ankle.clone().add(toe), up).invert()
    for (let k = 0; k < 3; k++) {
      foot.copy(frame(at, at.clone().add(axis), normal)).multiply(rest)
      let gap = Infinity
      for (const i of sole) {
        p.fromBufferAttribute(position, i).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      at.addScaledVector(up, (0.0035 - gap) / o.scale.y)
    }
    chain(standing, fixed, standing.points[0], ankle.clone().applyMatrix4(foot), direction(-1, 0, 0.047))
    fit(a, 0)
  }

  function fit(_, t, eye) {
    const breath = eye ? b[31].elements[7] : 0
    const phase = t % 13.12
    const wing = pulse(phase, 0.45, 1.16, 1.91, 2.72)
    const follow = pulse(phase, 2.24, 2.99, 3.43, 4.37)
    const balance = pulse(phase, 0.82, 1.64, 2.09, 3.29)
    for (let j = 19; j <= 21; j++) b[j].copy(fixed[j])
    b[1].identity()
    pivot(b[2], b[1], pelvis, -0.011 * breath, 0.018 * follow, -0.012 * wing, 0, 0.003 * breath)
    // The free knee rises above the hip. The foot trails the wrist,
    // leaving the whole weight on the other sole.
    const raisedAt = own(-1.202 - 0.032 * balance, 1.174 + 0.043 * balance, 0.272)
    chain(raised, b, raised.points[0], raisedAt, direction(-1, 0.32, 0.078))
    const liftedAnkle = raised.points[2]
    b[24]
      .copy(
        frame(
          raisedAt,
          raisedAt.clone().add(direction(-0.85, -0.43 - 0.12 * balance, 0.27)),
          direction(-0.5, 0.86, 0)
        )
      )
      .multiply(frame(liftedAnkle, liftedAnkle.clone().add(toe), up).invert())

    for (const arm of arms) {
      const { d, id, finger } = arm
      const holds = d > 0
      const shoulder = arm.points[0].clone().applyMatrix4(b[2])
      armTarget.copy(
        holds
          ? own(-1.43 - 0.015 * follow, 3.57 + 0.035 * wing, 0.45)
          : own(-1.65, 2.55 + 0.019 * breath - 0.038 * balance, -0.48)
      )
      const elbow = chain(
        arm,
        b,
        shoulder,
        armTarget,
        holds ? direction(-0.65, -0.76, 0.09) : direction(-0.14, -0.2, 0.98)
      )
      handRay
        .subVectors(armTarget, elbow)
        .addScaledVector(holds ? direction(0.44, 1, -0.07) : direction(-1, -0.72, 0.03), 0.25)
        .normalize()
      const inside = holds ? direction(0.9, 0.15, 0.44) : direction(0.03, 0.32 - 0.16 * wing, 0.94)
      b[id + 2].copy(palmTarget(arm, 0.56, armTarget.toArray(), handRay.toArray(), inside.toArray()))
      b[finger].copy(b[id + 2])
      if (holds) b[finger].multiply(curl)
    }

    const { face } = body
    faceRay.copy(stem(gripPoint)).applyMatrix4(inverse).sub(p.fromArray(face.origin))
    const yaw = Math.atan2(faceRay.x, faceRay.z)
    const pitch = -Math.atan2(faceRay.y, Math.hypot(faceRay.x, faceRay.z))
    const lift = pitch * (0.74 + 0.16 * follow) - face.angles[0] - 0.068 * wing
    const turn = yaw * (0.66 + 0.18 * follow) - face.angles[1]
    const tilt = 0.04 - 0.046 * balance
    pivot(b[3], b[2], neck, lift, turn, tilt)

    // The eyes leave the stalk for the cherry before the chin follows.
    const track = pulse(phase, 1.98, 2.39, 3.16, 3.91)
    const elapsed = eye ? t - (a.noticedAt ?? -10) : -1
    const glance = pulse(elapsed, 0.03, 0.29, 1.03, 1.85)
    const notice = pulse(elapsed, 0.18, 0.68, 1.19, 2.12)
    toFace.multiplyMatrices(b[3], face.frame).invert().multiply(inverse)
    if (notice) {
      p.copy(eye).applyMatrix4(toFace).normalize()
      pivot(b[3], b[2], neck, lift - 0.17 * notice * p.y, turn + 0.19 * notice * p.x, tilt)
      toFace.multiplyMatrices(b[3], face.frame).invert().multiply(inverse)
    }
    faceRay.copy(gripPoint).addScaledVector(cherryOffset, track).applyMatrix4(toFace).normalize()
    if (glance) faceRay.lerp(p.copy(eye).applyMatrix4(toFace).normalize(), glance)
    expression(
      b,
      face,
      blink(t, a.id),
      MathUtils.clamp(2.2 * faceRay.x, -0.8, 0.8),
      MathUtils.clamp(2.2 * faceRay.y + 0.16 * wing, -0.66, 0.84),
      0.29 * wing + 0.15 * glance,
      0.04 * follow,
      0.08 + 0.048 * breath + 0.12 * balance,
      0.15 + 0.14 * follow - 0.11 * glance
    )
  }

  o.name = 'Левая фигура в розовом плоде'
  o.boundingSphere = new Sphere(new Vector3(body.hips, 0.94, 0), 1.29)
  o.position.x = x0 - 0.43
  o.position.z = z0 - 0.06
  a.carrier = true
  a.fitGround = fitGround
  fitGround()
  supportedPose(w, a, fit)
  return cherry
}
