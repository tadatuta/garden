import * as T from 'three'
import { expression } from './acting.js'
import { limbs } from './clearance.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { blink, drift, pivot } from './rig.js'

const point = (p) => new T.Vector3(...p)
const up = new T.Vector3(0, 1, 0)
const identity = new T.Matrix4()

function landJoint(out, origin, length) {
  const rise = T.MathUtils.clamp(out.y - origin.y, -length + 0.001, length - 0.001)
  const run = Math.sqrt(length ** 2 - rise ** 2)
  const x = out.x - origin.x
  const z = out.z - origin.z
  const ratio = run / Math.hypot(x, z)
  return out.set(origin.x + x * ratio, origin.y + rise, origin.z + z * ratio)
}

// Transport the limb's flexion plane with the bones. This keeps the
// kneecap and the elbow crease on their respective sides of the hinge.
function basis(axis, normal) {
  return new T.Matrix4().makeBasis(axis, new T.Vector3().crossVectors(normal, axis), normal)
}
function segment(matrix, from, to, direction, normal, bind) {
  matrix.copy(basis(direction, normal)).multiply(bind)
  matrix.setPosition(to.clone().sub(from.clone().applyMatrix4(matrix)))
}
function chain(landmarks) {
  const [start, joint, end] = landmarks.map(point)
  const upper = joint.clone().sub(start)
  const lower = end.clone().sub(joint)
  const length = upper.length()
  const reach = lower.length()
  upper.normalize()
  lower.normalize()
  const plane = new T.Vector3().crossVectors(upper, lower).normalize()
  const upperLine = upper.clone()
  const lowerLine = lower.clone()
  const swing = new T.Quaternion()
  const rotation = new T.Quaternion()
  const line = new T.Vector3()
  const hinge = new T.Quaternion()
  const frame = new T.Matrix4()
  const upperBind = basis(upper, plane).invert()
  const lowerBind = basis(lower, plane).invert()
  return {
    length,
    reach,
    place(first, second, a, b, c, parent) {
      upper.subVectors(b, a).normalize()
      lower.subVectors(c, b).normalize()
      plane.crossVectors(upper, lower).normalize()
      if (parent) {
        rotation.setFromRotationMatrix(parent)
        swing.setFromUnitVectors(line.copy(upperLine).applyQuaternion(rotation), upper)
        rotation.premultiply(swing)
        hinge.setFromRotationMatrix(frame.copy(basis(upper, plane)).multiply(upperBind))
        rotation.slerp(hinge, 0.27)
        first.makeRotationFromQuaternion(rotation)
        first.setPosition(a.clone().sub(start.clone().applyMatrix4(first)))
        swing.setFromUnitVectors(line.copy(lowerLine).applyQuaternion(rotation), lower)
        rotation.premultiply(swing)
        hinge.setFromRotationMatrix(frame.copy(basis(lower, plane)).multiply(lowerBind))
        second.makeRotationFromQuaternion(rotation.slerp(hinge, 0.54))
        second.setPosition(b.clone().sub(joint.clone().applyMatrix4(second)))
        return
      }
      segment(first, start, a, upper, plane, upperBind)
      segment(second, joint, b, lower, plane, lowerBind)
    },
    elbow(a, c, pole) {
      const axis = c.clone().sub(a)
      const distance = axis.length()
      axis.divideScalar(distance)
      const along = (length ** 2 - reach ** 2 + distance ** 2) / (2 * distance)
      const side = Math.sqrt(Math.max(0, length ** 2 - along ** 2))
      return a
        .clone()
        .addScaledVector(axis, along)
        .addScaledVector(pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize(), side)
    },
  }
}

function palm(arm) {
  const wrist = point(arm.wrist)
  const line = wrist.clone().sub(point(arm.elbow)).normalize()
  const inside = new T.Vector3(-arm.d, 0, 0.18)
  inside
    .addScaledVector(line, -inside.dot(line))
    .normalize()
    .applyAxisAngle(line, 0.23 * arm.d)
  const back = new T.Vector3().crossVectors(line, inside)
  const bind = basis(line, back).invert()
  return (out, at, fingers, toward) => {
    const side = new T.Vector3().crossVectors(fingers, toward).normalize()
    segment(out, wrist, at, fingers, side, bind)
  }
}

// Interpolate before merging the lining with the two rolled rims.
// The number of vertices in the tubes depends on the detail setting.
function upperLip(lining) {
  const stride = lining.parameters.widthSegments + 1
  const p = lining.attributes.position
  const edge = new T.Vector3().fromBufferAttribute(p, 68)
  const next = new T.Vector3().fromBufferAttribute(p, 69)
  const under = new T.Vector3().fromBufferAttribute(p, 68 + stride)
  const point = edge.clone().lerp(next, 0.27).lerp(under, 0.05)
  const normal = next.sub(edge).cross(under.sub(edge)).normalize()
  if (normal.y > 0) normal.negate()
  return { point, normal }
}

export function fitEggRim(w, o, shell, lining) {
  const a = o.actor
  const { b, body, id } = a
  const { face, arms, legs, pelvis } = body
  const [raised, hidden] = arms
  const root = new T.Vector3(1.51, 0, 3.93)
  const terrain = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  shell.updateWorldMatrix(true, false)
  o.position.copy(shell.localToWorld(root))
  o.position.y = terrain(o.position.x, o.position.z + 0.39) - 0.101
  o.updateWorldMatrix(true, false)
  w.block(o.position.x, o.position.z, 0.133 * o.scale.y)

  const shellToBody = o.matrixWorld.clone().invert().multiply(shell.matrixWorld)
  const bodyToWorld = o.matrixWorld
  const worldToBody = bodyToWorld.clone().invert()
  const ground = (x, z) => {
    const world = new T.Vector3(x, 0, z).applyMatrix4(bodyToWorld)
    world.y = terrain(world.x, world.z)
    return world.applyMatrix4(worldToBody).y
  }
  const brace = upperLip(lining)
  const atLip = brace.point.applyMatrix4(shellToBody)
  const lipInside = brace.normal.applyMatrix3(new T.Matrix3().getNormalMatrix(shellToBody)).normalize()
  const grip = up.clone().addScaledVector(lipInside, -up.dot(lipInside)).normalize()
  const wristAtLip = atLip.clone().addScaledVector(grip, -0.073).addScaledVector(lipInside, 0.045)
  const palmToward = lipInside.clone().negate()
  const elbowPole = new T.Vector3(-1.4, -1.1, -0.4).transformDirection(shellToBody)

  const raisedArm = chain([raised.shoulder, raised.elbow, raised.wrist])
  const palmAtLip = palm(raised)
  const feet = legs.map(({ hip, knee, ankle, thigh, d }) => {
    const limb = chain([hip, knee, ankle])
    const h = point(hip)
    h.x += d * 0.022
    const k = point(knee)
    const ankleTip = point(ankle)
    const angle = d < 0 ? 0.23 : 0.12
    const forward = new T.Vector3(Math.sin(angle), 0, Math.cos(angle))
    const kneeX = d < 0 ? -0.005 : 0.232
    const kneeZ = d < 0 ? 0.158 : 0.118
    const planted = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()]
    const { position, joints } = o.geometry.attributes
    const kneecap = []
    const instep = []
    const sample = new T.Vector3()
    const other = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i) - thigh
      if (j < 0 || j > 2) continue
      sample.fromBufferAttribute(position, i)
      if (j === 2) instep.push(i)
      else if (sample.y < knee[1] + 0.09) kneecap.push(i)
    }
    const gap = (vertices) => {
      let low = Infinity
      for (const i of vertices) {
        sample.fromBufferAttribute(position, i)
        other.copy(sample).applyMatrix4(planted[joints.getY(i) - thigh])
        sample
          .applyMatrix4(planted[joints.getX(i) - thigh])
          .lerp(other, joints.getZ(i) / 255)
          .applyMatrix4(bodyToWorld)
        low = Math.min(low, sample.y - terrain(sample.x, sample.z))
      }
      return low / o.scale.y
    }
    // Set the kneecap and the instep on the real terrain, allowing for
    // the uneven bank and the different setbacks of the two ankles.
    let kneeY = ground(kneeX, kneeZ) + 0.059
    let footLift = 0.086
    for (let i = 0; i < 4; i++) {
      landJoint(k.set(kneeX, kneeY, kneeZ), h, limb.length)
      ankleTip.copy(k).addScaledVector(forward, -limb.reach)
      ankleTip.y = ground(ankleTip.x, ankleTip.z) + footLift
      landJoint(ankleTip, k, limb.reach)
      limb.place(planted[0], planted[1], h, k, ankleTip)
      pivot(
        planted[2],
        identity,
        ankle,
        0,
        angle,
        0,
        ankleTip.x - ankle[0],
        ankleTip.y - ankle[1],
        ankleTip.z - ankle[2]
      )
      kneeY += 0.002 - gap(kneecap)
      footLift += 0.003 - gap(instep)
    }
    return { thigh, planted }
  })

  const original = a.update
  const saved = b.slice(1, 27).map(() => new T.Matrix4())
  const neck = [face.origin[0], face.origin[1] - 0.108, face.origin[2] - 0.018]
  const pelvisPivot = [body.hips, pelvis, 0]

  a.update = (actor, t, eye, distance) => {
    original(actor, t, eye, distance)
    const breath = b[31].elements[7]
    const attention = drift(t, id, 59, 5.23)
    const watch = 0.24 * (a.study?.(t)?.fix ?? 0)
    const inward = 0.33 + 0.021 * breath
    b[1].identity()
    pivot(b[2], b[1], pelvisPivot, 0.045 + 0.011 * breath, -0.28, inward)
    pivot(
      b[3],
      b[2],
      neck,
      0.47 - face.angles[0] - 0.11 * watch,
      0.22 - face.angles[1] - 0.11 * watch + 0.047 * attention,
      0.216 - 0.041 * attention
    )
    expression(
      b,
      face,
      blink(t, id),
      -0.16 - 0.31 * watch,
      -0.37,
      -0.11 * watch,
      -0.07 * watch,
      0.032 + 0.014 * breath,
      0.067 * watch
    )

    const shoulder = point(raised.shoulder).applyMatrix4(b[2])
    const elbow = raisedArm.elbow(shoulder, wristAtLip, elbowPole)
    raisedArm.place(b[raised.id], b[raised.id + 1], shoulder, elbow, wristAtLip, b[2])
    palmAtLip(b[raised.id + 2], wristAtLip, grip, palmToward)
    b[raised.finger].copy(b[raised.id + 2])

    // The opposite hand is hidden behind the right edge in the painting.
    // Its lightly bent elbow stays behind the near shoulder.
    pivot(b[hidden.id], b[2], hidden.shoulder, 0.89, 0.02, 0.6)
    pivot(b[hidden.id + 1], b[hidden.id], hidden.elbow, 1.13, -0.16, -0.08)
    pivot(b[hidden.id + 2], b[hidden.id + 1], hidden.wrist, -0.15, 0.09 * breath, 0.21)
    b[hidden.finger].copy(b[hidden.id + 2])

    for (const { thigh, planted } of feet)
      for (let j = 0; j < planted.length; j++) b[thigh + j].copy(planted[j])

    for (let j = 1; j < 27; j++) saved[j - 1].copy(b[j])
  }

  // Other actors see the pose during clearance. Restore the planted
  // joints afterwards so breathing and neighbouring gestures cannot drag
  // the grounded feet or the fingers away from the fracture.
  ;(w.afterHands ??= []).push((t) => {
    if (a.last !== t) return
    for (let j = 1; j < 27; j++) b[j].copy(saved[j - 1])
    limbs(a)
  })
}
