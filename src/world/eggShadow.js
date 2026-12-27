import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { supportedPose } from './supportedPose.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { blink, drift, pivot } from './rig.js'

const positionOf = (p) => new Vector3().fromArray(p)

function palmFrame(matrix, along, toward) {
  const across = new Vector3().crossVectors(along, toward).normalize()
  const inside = new Vector3().crossVectors(across, along)
  return matrix.makeBasis(along, inside, across)
}

export function fitEggShadow(w, o, shell) {
  const actor = o.actor
  const { b, body, id } = actor
  const { arms, legs, face } = body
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
    return {
      ...arm,
      bind: palmFrame(new Matrix4(), along, inside)
        .setPosition(...wrist)
        .invert(),
    }
  })
  const toward = new Vector3()
  const handAt = new Vector3()
  const fingers = new Vector3()
  const facing = o.rotation.y

  function fitFloor() {
    o.rotation.y = facing
    // Only a dark fragment is visible behind the paler arms at the left edge.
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

  // The diffuse light inside the shell is warm and falls off towards the bank.
  // Keep this glaze local to the sitter's copy of the shared mesh.
  for (const [key, model] of w.poses) if (model === o) w.poses.set(key, o.clone(false))
  const source = o.geometry
  o.geometry = source.clone()
  o.geometry.sitter = source.sitter
  const tint = o.geometry.attributes.color
  for (let i = 0; i < tint.count; i++) {
    const light = MathUtils.smoothstep(position.getY(i), 0.05, 0.93)
    const shade = 0.16 + 0.14 * light
    tint.setXYZ(i, tint.getX(i) * shade, tint.getY(i) * shade * 0.79, tint.getZ(i) * shade * 0.62)
  }

  o.name = 'Фигура в тени яйца'
  actor.carrier = true
  actor.fitGround = fitFloor
  fitFloor()
  supportedPose(w, actor, (a, t) => {
    const breath = b[31].elements[7]
    const cue = a.study?.(t)
    const listen = drift(t, id, 51, 5.13)
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.2 + 0.012 * breath, 0.05, 0.03, 0, 0.003 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      0.21 - face.angles[0],
      0.35 - face.angles[1] + (cue?.yaw ?? 0) + 0.037 * listen,
      -0.075 + (cue?.tilt ?? 0)
    )
    expression(b, face, blink(t, id), 0.24, -0.22, 0, (cue?.smile ?? 0) * 0.31, 0.011 + 0.007 * breath)
    for (const { thigh, hip, knee, ankle, kneePole, shoe } of feet) {
      b[thigh + 2].copy(shoe)
      plant(b, thigh, hip, knee, ankle, b[1], shoe, kneePole)
    }
    for (const { d, id, finger, shoulder, elbow, wrist, bind } of hands) {
      const near = d < 0
      handAt.set(near ? -0.243 : 0.208, near ? 0.543 : 0.431, near ? 0.297 : 0.341)
      fingers.set(near ? 0.28 : -0.24, near ? -0.25 : -0.24, 1).normalize()
      toward.set(0, -1, 0)
      palmFrame(b[id + 2], fingers, toward)
        .setPosition(handAt)
        .multiply(bind)
      b[finger].copy(b[id + 2])
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], [d, -0.45, -0.22])
    }
  })
}
