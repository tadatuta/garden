import { Matrix4, Sphere, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, base, height } from './map.js'
import { pivot, pulse } from './rig.js'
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

export function owlLeft(w, o) {
  const a = o.actor
  const { b, body } = a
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
  const correction = new Matrix4()
  const head = new Matrix4()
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
  const cherryOffset = new Vector3(0.217, 0.137, 0.009)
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
    fit(0, false)
  }

  function fit(t, live) {
    const breath = live ? b[31].elements[7] : 0
    const wing = pulse(t % 13.12, 0.45, 1.16, 1.91, 2.72)
    const follow = pulse(t % 13.12, 2.24, 2.99, 3.43, 4.37)
    for (let j = 19; j <= 21; j++) b[j].copy(fixed[j])
    b[1].identity()
    pivot(b[2], b[1], pelvis, -0.011 * breath, 0.018 * follow, -0.012 * wing, 0, 0.003 * breath)
    const raisedAt = own(-1.1 - 0.015 * wing, 0.91 + 0.018 * breath, 0.272)
    chain(raised, b, raised.points[0], raisedAt, direction(-1, 0.32, 0.078))
    const liftedAnkle = raised.points[2]
    b[24]
      .copy(
        frame(raisedAt, raisedAt.clone().add(direction(-0.75, -0.51, 0.39)), direction(-0.5, 0.86, 0))
      )
      .multiply(frame(liftedAnkle, liftedAnkle.clone().add(toe), up).invert())

    for (const arm of arms) {
      const { d, id, finger } = arm
      const holds = d > 0
      const shoulder = arm.points[0].clone().applyMatrix4(b[2])
      armTarget.copy(
        holds
          ? own(-1.43 - 0.015 * follow, 3.57 + 0.035 * wing, 0.45)
          : own(-1.65, 2.55 + 0.023 * breath, -0.48)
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
      const inside = holds ? direction(0.9, 0.15, 0.44) : direction(0.03, 0.48, 0.87)
      b[id + 2].copy(palmTarget(arm, 0.56, armTarget.toArray(), handRay.toArray(), inside.toArray()))
      b[finger].copy(b[id + 2])
      if (holds) b[finger].multiply(curl)
    }

    faceRay.copy(stem(gripPoint)).applyMatrix4(inverse).sub(p.fromArray(body.face.origin))
    const yaw = Math.atan2(faceRay.x, faceRay.z)
    const pitch = -Math.atan2(faceRay.y, Math.hypot(faceRay.x, faceRay.z))
    pivot(
      head,
      b[2],
      neck,
      pitch * (0.74 + 0.16 * follow) - body.face.angles[0] - 0.068 * wing,
      yaw * (0.66 + 0.18 * follow) - body.face.angles[1],
      0.04
    )
    correction.copy(b[3]).invert().premultiply(head)
    for (let i = 4; i <= 12; i++) b[i].premultiply(correction)
    b[3].copy(head)
  }

  o.name = 'Левая фигура в розовом плоде'
  o.boundingSphere = new Sphere(new Vector3(body.hips, 0.94, 0), 1.29)
  o.position.x = x0 - 0.43
  o.position.z = z0 - 0.06
  a.carrier = true
  a.fitGround = fitGround
  fitGround()
  supportedPose(w, a, (_, t) => fit(t, true))
  return cherry
}
