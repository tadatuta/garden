import { Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { limbs } from './clearance.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { blink, drift, pivot, pulse } from './rig.js'

const vector = (p) => new Vector3().fromArray(p)
const identity = new Matrix4()

const across = new Vector3()
const palmNormal = new Vector3()
function palmBasis(out, along, inside) {
  across.crossVectors(along, inside).normalize()
  return out.makeBasis(along, palmNormal.crossVectors(across, along), across)
}

export function fitEggProfile(w, o, shell) {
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
  const posed = b.slice(1, 27).map(() => new Matrix4())
  const facing = o.rotation.y

  o.name = 'Профиль у пролома яйца'
  actor.carrier = true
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
      x: d > 0 ? 0.11 : 0.77,
      z: d > 0 ? 1.53 : 1.21,
      yaw: d > 0 ? 0.033 : -0.16,
    }
  })
  const hands = arms.map(({ d, id, wrist, elbow, finger, shoulder }) => {
    const along = vector(wrist).sub(vector(elbow)).normalize()
    const inside = new Vector3(-d, 0, 0.18)
    inside
      .addScaledVector(along, -inside.dot(along))
      .normalize()
      .applyAxisAngle(along, -0.07 * d)
    return {
      near: d > 0,
      wrist,
      shoulder,
      elbow,
      id,
      finger,
      bind: palmBasis(new Matrix4(), along, inside)
        .setPosition(...wrist)
        .invert(),
    }
  })

  function fitFloor() {
    o.rotation.y = facing
    // The knees and feet are hidden at the bottom of the opening. The
    // stance is staggered with both soles on the ground inside the shell.
    o.position.copy(shell.localToWorld(sample.set(0.74, 0, 1.59)))
    o.position.y = ground(o.position.x, o.position.z) - 0.79
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    shellToBody.multiplyMatrices(inverse, shell.matrixWorld)
    for (const { ankle, sole, shoe, x, z, yaw } of feet) {
      const at = shell.localToWorld(sample.set(x, 0, z))
      at.y = ground(at.x, at.z) + 0.17
      at.applyMatrix4(inverse)
      pivot(shoe, identity, ankle, 0, yaw, 0, at.x - ankle[0], at.y - ankle[1], at.z - ankle[2])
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

  const update = actor.update
  const target = new Vector3()
  const fingers = new Vector3()
  const palms = new Vector3()
  const eyeLocal = new Vector3()
  const frame = new Matrix4()
  const plantFeet = () => {
    for (const { thigh, hip, knee, ankle, d, shoe } of feet) {
      b[thigh + 2].copy(shoe)
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [d * 0.31, 0, 1])
    }
  }
  const plantHands = (breath) => {
    for (const { near, id, shoulder, elbow, wrist, finger, bind } of hands) {
      // The near palm follows the forearm and opens towards the person
      // beneath it. The far arm turns back into the hollow beside the ribs.
      target.set(near ? -1.26 : 0.55, near ? 2.0 + 0.013 * breath : 1.46, near ? 1.65 : 0.88)
      target.applyMatrix4(shellToBody)
      fingers
        .set(near ? -0.97 : -0.29, near ? -0.17 : -0.14, near ? 0.075 : -0.94)
        .transformDirection(shellToBody)
      palms
        .set(near ? 0.07 : 0.94, near ? -1 : -0.21, near ? 0.25 : -0.28)
        .transformDirection(shellToBody)
      palmBasis(frame, fingers, palms).setPosition(target).multiply(bind)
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
        near ? [0.23, -0.39, 0.44] : [-1, -0.5, -0.22]
      )
    }
  }

  actor.update = (a, t, eye, distance) => {
    update(a, t, eye, distance)
    const breath = b[31].elements[7]
    const cue = a.study?.(t)
    const attention = pulse(t - (a.noticedAt ?? -10), 0.12, 0.49, 0.81, 1.64)
    eyeLocal.copy(eye).applyMatrix4(inverse).sub(target.fromArray(face.origin))
    const glance = (eyeLocal.x * attention) / Math.max(0.02, Math.hypot(eyeLocal.x, eyeLocal.z))
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.35 + 0.01 * breath, -0.02, -0.013, 0, 0.004 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      -0.18 - face.angles[0] + (cue?.pitch ?? 0),
      0.14 - face.angles[1] + (cue?.yaw ?? 0) + 0.047 * drift(t, id, 48, 5.1) + 0.1 * glance,
      -0.035
    )
    expression(
      b,
      face,
      blink(t, id),
      -0.11 + 0.12 * glance,
      -0.18,
      cue?.brow ?? 0,
      cue?.smile ?? 0,
      0.014 + 0.012 * breath
    )
    plantFeet()
    plantHands(breath)
    for (let i = 1; i <= 26; i++) posed[i - 1].copy(b[i])
  }

  ;(w.afterHands ??= []).push((t) => {
    if (actor.last !== t) return
    for (let i = 1; i <= 26; i++) b[i].copy(posed[i - 1])
    limbs(actor)
  })
}
