import { sitterPigment } from './people.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { supportedPose } from './supportedPose.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { blink, drift, pivot, pulse } from './rig.js'

const positionOf = (p) => new Vector3().fromArray(p)

function palmFrame(along, toward) {
  const across = new Vector3().crossVectors(along, toward).normalize()
  return new Matrix4().makeBasis(along, new Vector3().crossVectors(across, along), across)
}

// Only the dark wedge behind the pale forearms is clear on tile 167.
// Continue its russet into the locks, with a thin reflection from the lip
// of the shell on the cheek and shoulder nearest the opening.
function inHalfLight(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const local = new Vector3()
  const { smoothstep } = MathUtils
  for (let i = 0; i < tint.count; i++) {
    const joint = joints.getX(i)
    const level = smoothstep(position.getY(i), 0.08, 0.87)
    let light = smoothstep(-position.getX(i), -0.12, 0.17) * level
    let shade = 0.145 + 0.087 * level
    if (joint >= face.slot && joint <= face.slot + 9) {
      local.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = local
      const hair = joint === face.slot && joints.getY(i) === 2
      if (hair) {
        // Let the tips fall down the back instead of following the tilt
        // of the forehead. Keep the roots fixed through the turn.
        const fall = smoothstep(-y, 0.54, 2.61)
        local.x -= fall * (0.19 + 0.08 * Math.sin(5 * y + 3 * x))
        local.z += 0.39 * fall
        shade *= 0.49 + 0.19 * smoothstep(y, -0.51, 0.92)
        light *= 0.26
      } else {
        const front = smoothstep(z, 0.14, 0.57)
        const cheek =
          front * smoothstep(Math.abs(x), 0.14, 0.42) * (1 - smoothstep(Math.abs(y + 0.17), 0, 0.29))
        local.x *= 1 + 0.086 * smoothstep(-y, 0.23, 0.73)
        local.z += 0.044 * cheek - 0.037 * front * smoothstep(-y, 0.49, 0.78)
        light = smoothstep(-x, -0.36, 0.51) * (0.58 + 0.42 * front)
        shade += 0.048 * cheek
      }
      local.multiplyScalar(face.h).applyMatrix4(face.frame)
      if (hair) {
        // At the nape the locks turn onto the sloping shoulder blades.
        // Preserve a little of the depth between individual strands.
        const back = -0.26 - 0.17 * local.x + 0.24 * (local.z + 0.161)
        local.z = MathUtils.lerp(back, local.z, smoothstep(local.y, 0.665, 0.86))
      }
      position.setXYZ(i, local.x, local.y, local.z)
    }
    tint.setXYZ(
      i,
      tint.getX(i) * (shade + 0.11 * light),
      tint.getY(i) * (0.69 * shade + 0.099 * light),
      tint.getZ(i) * (0.55 * shade + 0.067 * light)
    )
  }
  o.geometry.computeVertexNormals()
}

export function fitEggShadow(w, o, shell) {
  const actor = o.actor
  const { b, body, id } = actor
  const { arms, legs, face } = body
  inHalfLight(w, o, face)
  const pelvis = [body.hips, body.pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const { position, joints } = o.geometry.attributes
  const sample = new Vector3()
  const inverse = new Matrix4()
  const identity = new Matrix4()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const gap = (indices, matrix) => {
    let lowest = Infinity
    for (const i of indices) {
      sample.fromBufferAttribute(position, i).applyMatrix4(matrix).applyMatrix4(o.matrixWorld)
      lowest = Math.min(lowest, sample.y - ground(sample.x, sample.z))
    }
    return lowest
  }
  const seat = []
  const feet = legs.map((leg) => ({ ...leg, sole: [], shoe: new Matrix4() }))
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint <= 2 && position.getY(i) < body.pelvis) seat.push(i)
    for (const { thigh, sole } of feet) if (joint === thigh + 2) sole.push(i)
  }
  for (const foot of feet) {
    foot.kneePole = positionOf(foot.knee).sub(positionOf(foot.hip)).toArray()
  }
  const hands = arms.map((arm) => {
    const { d, wrist, elbow } = arm
    const along = positionOf(wrist).sub(positionOf(elbow)).normalize()
    const planted = wrist[1] < 0.095
    if (planted) along.set(0.26, -0.172, 0.95).normalize()
    const inside = planted ? new Vector3(0, -1, 0) : new Vector3(-d, 0, 0.18)
    const roll = d < 0 ? 1.48 : -0.07
    inside
      .addScaledVector(along, -inside.dot(along))
      .normalize()
      .applyAxisAngle(along, roll * d)
    const bind = palmFrame(along, inside)
      .setPosition(...wrist)
      .invert()
    // The knees are at different heights. Set the pads on their crowns,
    // leaving room for the volume added over the patella by individualShape.
    const near = d < 0
    const fingers = new Vector3(near ? 0.28 : -0.24, near ? -0.25 : -0.24, 1).normalize()
    const rest = palmFrame(fingers, new Vector3(0, -1, 0))
      .setPosition(near ? -0.209 : 0.196, near ? 0.541 : 0.431, near ? 0.297 : 0.341)
      .multiply(bind)
    return { ...arm, rest, pole: [d, near ? -0.77 : -0.43, -0.22] }
  })
  const focus = new Vector3()
  const facing = o.rotation.y

  function fitFloor() {
    o.rotation.y = facing
    // The hips and feet are concealed. Seat them on the bank inside the shell.
    o.position.copy(shell.localToWorld(sample.set(-2.25, 0, -0.69)))
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    o.position.y += 0.006 - gap(seat, identity)
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    for (const { shoe, ankle, sole, d } of feet) {
      const at = positionOf(ankle)
      at.z -= d > 0 ? 0.08 : 0.025
      const world = at.clone().applyMatrix4(o.matrixWorld)
      world.y = ground(world.x, world.z) + 0.15
      at.copy(world).applyMatrix4(inverse)
      pivot(shoe, identity, ankle, 0, d * 0.105, 0, at.x - ankle[0], at.y - ankle[1], at.z - ankle[2])
      shoe.elements[13] += (0.003 - gap(sole, shoe)) / o.scale.y
    }
  }

  o.name = 'Фигура в тени яйца'
  actor.carrier = true
  actor.fitGround = fitFloor
  fitFloor()
  supportedPose(w, actor, (a, t, eye) => {
    const breath = b[31].elements[7]
    const cue = a.study?.(t)
    const listen = drift(t, id, 51, 5.13)
    // The reclining figure is towards negative X in the sitter's frame.
    // The eyes lead the turn, then the shoulders follow the answering sigh.
    const look = cue?.fix ?? 0
    const answer = cue?.yaw ?? 0
    const attention = pulse(t - (a.noticedAt ?? -10), 0.08, 0.41, 0.86, 1.64)
    focus.copy(eye).applyMatrix4(inverse).sub(sample.fromArray(face.origin))
    const glance = (attention * focus.x) / Math.max(0.02, Math.hypot(focus.x, focus.z))
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.21 + 0.012 * breath + 0.32 * answer, -answer, 0.03, 0, 0.003 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      0.16 - face.angles[0] - 0.14 * look,
      -0.135 - face.angles[1] - 0.62 * look + 0.037 * listen + 0.11 * glance,
      -0.064 + (cue?.tilt ?? 0)
    )
    expression(
      b,
      face,
      blink(t, id),
      -0.09 - 0.64 * look + 0.28 * glance,
      -0.18 + 0.32 * look,
      0.3 * look,
      (cue?.smile ?? 0) * 0.63,
      0.011 + 0.007 * breath + 0.28 * answer
    )
    for (const { thigh, hip, knee, ankle, kneePole, shoe } of feet) {
      b[thigh + 2].copy(shoe)
      plant(b, thigh, hip, knee, ankle, b[1], shoe, kneePole)
    }
    for (const { id, finger, shoulder, elbow, wrist, rest, pole } of hands) {
      b[id + 2].copy(rest)
      b[finger].copy(rest)
      plant(b, id, shoulder, elbow, wrist, b[2], rest, pole)
    }
  })
}
