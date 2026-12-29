import { sitterPigment } from './people.js'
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
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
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
  const [raised] = hands
  const fromPalm = raised.bind.clone().invert()
  const { smoothstep, lerp } = MathUtils
  // In extremities.hand the thumb is the last sweep. Turn the whole digit
  // at its base, including its nail and the underside next to the index.
  let end = joints.count
  while (end && joints.getY(end - 1) !== raised.finger) end--
  const thumbStart = end - 12 * (w.cpu ? 9 : 12)
  const turn = pivot(new Matrix4(), identity, [0.049, 0.009, 0.032], 0, -0.45, -0.20)
  // Tile 167. The short thumb opens to the right. The four fingers are
  // almost straight, with a warm crease across the palm below their roots.
  for (let i = 0; i < tint.count; i++) {
    const joint = joints.getX(i)
    let light = 0
    let rose = 0
    let shade = 1
    if (joint === face.slot && joints.getY(i) === 2) {
      // The long ends would cut through the lowered shoulder on a turn.
      // Let the side locks end above the clavicle, longer at the nape.
      sample.fromBufferAttribute(position, i).applyMatrix4(face.inverse)
      const side = smoothstep(sample.z / face.h, -1.15, -0.54)
      sample.y += Math.max(0, -sample.y - 0.55 * face.h) * (0.36 + 0.32 * side)
      sample.applyMatrix4(face.frame)
      position.setXYZ(i, sample.x, sample.y, sample.z)
    } else if (joint >= raised.id && joint <= raised.id + 2) {
      sample.fromBufferAttribute(position, i).applyMatrix4(raised.bind)
      // In the wrist frame x runs up the fingers, y faces out of the shell.
      const { x, y, z } = sample
      light = smoothstep(x, -0.34, -0.065)
      if (joints.getY(i) === raised.finger) {
        const tip = smoothstep(x, 0.099, 0.161)
        const front = smoothstep(y, 0.002, 0.015)
        const fold = front * (1 - smoothstep(Math.abs(x - 0.076), 0.001, 0.01))
        if (i >= thumbStart) sample.applyMatrix4(turn)
        else {
          sample.z -= 0.105 * z * tip
          sample.y -= 0.011 * tip + 0.002 * fold
        }
        sample.applyMatrix4(fromPalm)
        position.setXYZ(i, sample.x, sample.y, sample.z)
        rose = smoothstep(x, 0, 0.046) * (0.43 + 0.57 * front)
        shade -= 0.32 * fold + 0.14 * (1 - smoothstep(Math.abs(z), 0.007, 0.032)) * front
      }
    }
    // Keep the hand pink against the pale forearm and the umber lining.
    tint.setXYZ(
      i,
      tint.getX(i) * shade * lerp(0.28, 0.97 - 0.065 * rose, light),
      tint.getY(i) * shade * lerp(0.195, 0.96 - 0.22 * rose, light),
      tint.getZ(i) * shade * lerp(0.145, 0.94 - 0.28 * rose, light)
    )
  }
  o.geometry.computeVertexNormals()

  const anchor = new Vector3()
  const along = new Vector3()
  const inward = new Vector3()
  const focus = new Vector3()
  const frame = new Matrix4()

  const flex = new Matrix4()
  const knuckles = [0.085, 0, 0]
  function placeHands(breath, reply, release) {
    for (const { d, id, finger, shoulder, elbow, wrist, bind } of hands) {
      // The palm and fingers are visible beside the profile in the
      // painting. Their owner, the hidden shoulder and stance are inferred.
      const raised = d < 0
      anchor
        .set(
          raised ? -1.1 + 0.026 * reply : 0.46,
          raised ? 2.88 + 0.012 * breath + 0.052 * reply : 1.46,
          raised ? 0.9 + 0.045 * reply : 0.1
        )
        .applyMatrix4(shellToBody)
      along
        .set(raised ? -0.19 + 0.084 * reply : 0.12, raised ? 1 : -1, raised ? 0.04 - 0.11 * reply : 0.24)
        .transformDirection(shellToBody)
      inward
        .set(raised ? -0.19 + 0.13 * reply : -1, raised ? -0.04 : 0.1, raised ? 1 : 0.08)
        .transformDirection(shellToBody)
      palmBasis(frame, along, inward).setPosition(anchor)
      b[id + 2].multiplyMatrices(frame, bind)
      if (raised) {
        // The tips soften after the intake. Leave the heel of the hand in place.
        pivot(flex, frame, knuckles, 0, 0, 0.18 * release - 0.064 * reply)
        b[finger].multiplyMatrices(flex, bind)
      } else b[finger].copy(b[id + 2])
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
    const reply = (cue?.fix ?? 0) / 0.36
    const release = (cue?.smile ?? 0) / 0.12
    const attention = pulse(t - (a.noticedAt ?? -10), 0.12, 0.49, 0.81, 1.64)
    focus.copy(eye).applyMatrix4(inverse).sub(sample.fromArray(face.origin))
    const glance = (focus.x * attention) / Math.max(0.02, Math.hypot(focus.x, focus.z))
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.1 + 0.012 * breath, 0.04, 0.085 - 0.018 * reply, 0, 0.004 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      -0.065 - face.angles[0] - 0.04 * reply,
      0.28 - face.angles[1] + 0.08 * glance + 0.032 * drift(t, id, 48, 5.1),
      -0.065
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
    placeHands(breath, reply, release)
  })
}
