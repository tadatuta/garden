import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { supportedPose } from './supportedPose.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { blink, drift, pivot, pulse } from './rig.js'

const vector = (p) => new Vector3().fromArray(p)
const identity = new Matrix4()

export function fitEggPalm(w, o, shell) {
  const actor = o.actor
  const { b, body, id } = actor
  const { face, arms, legs } = body
  const pelvis = [body.hips, body.pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const inverse = new Matrix4()
  const shellToBody = new Matrix4()
  const sample = new Vector3()

  o.name = 'Фигура с раскрытой ладонью в яйце'
  actor.carrier = true
  const { position, joints } = o.geometry.attributes
  // The shell throws an umber half-tone over the figure. Keep the
  // fingers and the upper forearm bright where they rise into the opening.
  for (const [key, model] of w.poses) if (model === o) w.poses.set(key, o.clone(false))
  const source = o.geometry
  o.geometry = source.clone()
  o.geometry.sitter = source.sitter
  const tint = o.geometry.attributes.color
  const [raised] = arms
  const elbow = vector(raised.elbow)
  const forearm = vector(raised.wrist).sub(elbow)
  const forearmLength = forearm.length()
  forearm.divideScalar(forearmLength)
  for (let i = 0; i < tint.count; i++) {
    const joint = joints.getX(i)
    const lit = (joint >= raised.id && joint <= raised.id + 2) || joint === raised.finger
    const level = lit
      ? MathUtils.smoothstep(
          sample.fromBufferAttribute(position, i).sub(elbow).dot(forearm) / forearmLength,
          -0.23,
          0.7
        )
      : 0
    tint.setXYZ(
      i,
      tint.getX(i) * MathUtils.lerp(0.36, 0.97, level),
      tint.getY(i) * MathUtils.lerp(0.28, 0.95, level),
      tint.getZ(i) * MathUtils.lerp(0.22, 0.92, level)
    )
  }
  const feet = legs.map((leg) => {
    const { thigh, ankle, d } = leg
    const sole = []
    for (let i = 0; i < position.count; i++) {
      if (joints.getX(i) === thigh + 2 && position.getY(i) < ankle[1] - 0.024) sole.push(i)
    }
    return {
      ...leg,
      sole,
      shoe: new Matrix4(),
      x: d < 0 ? -0.44 : 0.14,
      z: d < 0 ? 0.46 : -0.028,
      yaw: d < 0 ? -0.24 : 0.13,
    }
  })

  function fitFloor() {
    // Both feet support a shallow crouch in the hollow behind the profile.
    shell.updateWorldMatrix(true, false)
    o.position.copy(shell.localToWorld(sample.set(-0.12, 0, 0.2)))
    o.position.y = ground(o.position.x, o.position.z) - 0.23
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    shellToBody.multiplyMatrices(inverse, shell.matrixWorld)
    for (const { ankle, sole, shoe, x, z, yaw } of feet) {
      shell.localToWorld(sample.set(x, 0, z))
      sample.y = ground(sample.x, sample.z) + 0.15
      sample.applyMatrix4(inverse)
      pivot(
        shoe,
        identity,
        ankle,
        0,
        yaw,
        0,
        sample.x - ankle[0],
        sample.y - ankle[1],
        sample.z - ankle[2]
      )
      let gap = Infinity
      for (const i of sole) {
        sample.fromBufferAttribute(position, i).applyMatrix4(shoe).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, sample.y - ground(sample.x, sample.z))
      }
      shoe.elements[13] += (0.004 - gap) / o.scale.y
    }
  }
  fitFloor()
  actor.fitGround = fitFloor

  const side = new Vector3()
  const normal = new Vector3()
  const palmBasis = (out, along, inside) => {
    side.crossVectors(along, inside).normalize()
    return out.makeBasis(along, normal.crossVectors(side, along), side)
  }
  const hands = arms.map((arm) => {
    const { d, wrist, elbow } = arm
    const along = vector(wrist).sub(vector(elbow)).normalize()
    const inside = new Vector3(-d, 0, 0.18)
    inside
      .addScaledVector(along, -inside.dot(along))
      .normalize()
      .applyAxisAngle(along, 0.56 * d)
    return {
      ...arm,
      bind: palmBasis(new Matrix4(), along, inside)
        .setPosition(...wrist)
        .invert(),
    }
  })
  const anchor = new Vector3()
  const along = new Vector3()
  const inward = new Vector3()
  const focus = new Vector3()
  const frame = new Matrix4()

  function placeHands(breath, reply) {
    for (const { d, id, finger, shoulder, elbow, wrist, bind } of hands) {
      // The palm and fingers are visible beside the profile in the
      // painting. Their owner, the hidden shoulder and stance are inferred.
      const raised = d < 0
      anchor
        .set(raised ? -1.1 : 0.46, raised ? 2.88 + 0.012 * breath : 1.46, raised ? 0.83 : 0.1)
        .applyMatrix4(shellToBody)
      along
        .set(raised ? -0.15 + 0.045 * reply : 0.12, raised ? 1 : -1, raised ? 0.04 : 0.24)
        .transformDirection(shellToBody)
      inward
        .set(raised ? -0.22 : -1, raised ? -0.04 : 0.1, raised ? 1 : 0.08)
        .transformDirection(shellToBody)
      palmBasis(frame, along, inward).setPosition(anchor).multiply(bind)
      b[id + 2].copy(frame)
      b[finger].copy(frame)
      plant(
        b,
        id,
        shoulder,
        elbow,
        wrist,
        b[2],
        b[id + 2],
        raised ? [-0.91, -0.9, 0.21] : [0.57, -0.12, -1]
      )
    }
  }

  supportedPose(w, actor, (a, t, eye) => {
    const breath = b[31].elements[7]
    const cue = a.study?.(t)
    const reply = cue?.fix ?? 0
    const attention = pulse(t - (a.noticedAt ?? -10), 0.12, 0.49, 0.81, 1.64)
    focus.copy(eye).applyMatrix4(inverse).sub(sample.fromArray(face.origin))
    const glance = (focus.x * attention) / Math.max(0.02, Math.hypot(focus.x, focus.z))
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.1 + 0.012 * breath, 0.04, -0.102, 0, 0.004 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      -0.065 - face.angles[0] - 0.04 * reply,
      0.28 - face.angles[1] + 0.08 * glance + 0.032 * drift(t, id, 48, 5.1),
      0.025
    )
    expression(
      b,
      face,
      blink(t, id),
      0.17 + 0.24 * glance,
      -0.04,
      cue?.brow ?? 0,
      cue?.smile ?? 0,
      0.014 + 0.012 * breath
    )
    for (const { thigh, hip, knee, ankle, d, shoe } of feet) {
      b[thigh + 2].copy(shoe)
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [d * 0.22, 0, 1])
    }
    placeHands(breath, reply)
  })
}
