import { Matrix4, Sphere, Vector3 } from 'three'
import { plant } from './acting.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export function owlRight(w, o) {
  const a = o.actor
  const { b, body } = a
  const [support, lifted] = body.legs
  const [open, raised] = body.arms
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const centreX = X(1268)
  const centreZ = Z(745)
  const inverse = new Matrix4()
  const rest = new Matrix4()
  const planted = new Matrix4()
  const floating = new Matrix4()
  const palm = new Matrix4()
  const head = new Matrix4()
  const correction = new Matrix4()
  const p = new Vector3()
  const q = new Vector3()
  const pinch = new Vector3()
  const fingers = new Matrix4()
  const sole = []
  const berryOffset = new Vector3(-0.212, 0.109, -0.012)
  const { face } = body
  const [fx, fy, fz] = face.origin
  const neck = body.neck ?? [fx, fy - 0.108, fz - 0.018]

  for (let i = 0; i < position.count; i++)
    if (joints.getX(i) === support.thigh + 2 && joints.getY(i) === support.thigh + 2) sole.push(i)

  const local = (x, y, z) => p.set(centreX + x, o.position.y + y, centreZ + z).applyMatrix4(inverse)
  const direction = (x, y, z) => q.set(x, y, z).transformDirection(inverse).toArray()

  function fitGround() {
    o.position.y = ground(o.position.x, o.position.z) - 0.069
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()

    const x = centreX + 0.24
    const z = centreZ + 0.36
    const dx = (ground(x + 0.12, z) - ground(x - 0.12, z)) / 0.24
    const dz = (ground(x, z + 0.12) - ground(x, z - 0.12)) / 0.24
    const ankle = local(0.24, 0.16, 0.36)
    pivot(
      planted,
      rest,
      support.ankle,
      -dx,
      -0.36,
      -dz,
      ankle.x - support.ankle[0],
      ankle.y - support.ankle[1],
      ankle.z - support.ankle[2]
    )
    let gap = Infinity
    for (const i of sole) {
      p.fromBufferAttribute(position, i).applyMatrix4(planted).applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, p.y - ground(p.x, p.z))
    }
    planted.elements[13] += (0.004 - gap) / o.scale.y
    fit(0)
  }

  const wrist = new Vector3(...raised.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...raised.elbow))
    .normalize()
  const inward = new Vector3(-raised.d, 0, 0.18)
  inward
    .addScaledVector(along, -inward.dot(along))
    .normalize()
    .applyAxisAngle(along, 0.56 * raised.d)
  const across = new Vector3().crossVectors(inward, along).multiplyScalar(-raised.d)
  const knuckle = new Vector3(...raised.knuckle)
  const pinchBind = wrist
    .clone()
    .addScaledVector(along, 0.104)
    .addScaledVector(across, -0.037)
    .addScaledVector(inward, 0.036)
  const bend = along.clone().cross(inward)
  fingers.makeRotationAxis(bend, 0.83)
  fingers.setPosition(p.copy(knuckle).applyMatrix4(fingers).negate().add(knuckle))

  function fit(t, live = false) {
    const elapsed = t % 13.12
    const reply = pulse(elapsed, 2.86, 3.4, 3.8, 4.53)
    const pause = pulse(elapsed, 0.89, 1.54, 2.23, 3.06)
    const breath = live ? b[31].elements[7] : 0
    b[1].identity()
    pivot(
      b[2],
      b[1],
      [body.hips, body.pelvis, 0],
      -0.016 * breath,
      -0.012 * reply,
      0.011 * pause,
      0,
      0.006 * breath,
      -0.004
    )

    const ankle = local(1.14, 0.66 + 0.013 * reply, -0.16)
    pivot(
      floating,
      rest,
      lifted.ankle,
      0.61,
      0.34,
      -0.12,
      ankle.x - lifted.ankle[0],
      ankle.y - lifted.ankle[1],
      ankle.z - lifted.ankle[2]
    )
    for (const [leg, foot, pole] of [
      [support, planted, direction(0.93, 0, 0.32)],
      [lifted, floating, direction(0.89, 0.7, -0.2)],
    ]) {
      const { thigh, hip, knee, ankle } = leg
      b[thigh + 2].copy(foot)
      plant(b, thigh, hip, knee, ankle, b[1], foot, pole)
    }

    for (const [arm, at, forward, normal, pole] of [
      [
        open,
        [1.5, 2.65 + 0.015 * breath, 0.42],
        [0.93, -0.25, 0.14],
        [0.17, 0.27, 1],
        [0.08, -0.43, 0.93],
      ],
      [
        raised,
        [1.19, 3.57 + 0.029 * pause, -0.34],
        [0.16, 0.98, 0.03],
        [-0.94, 0.16, 0.32],
        [0.84, -0.63, -0.27],
      ],
    ]) {
      const { id, finger, shoulder, elbow, wrist } = arm
      palm.copy(
        palmTarget(arm, 0.56, local(...at).toArray(), direction(...forward), direction(...normal))
      )
      b[id + 2].copy(palm)
      b[finger].copy(palm)
      if (arm === raised) b[finger].multiply(fingers)
      plant(b, id, shoulder, elbow, wrist, b[2], palm, direction(...pole))
    }

    // The hand comes into view before the head follows the raised cherry.
    cherry(p).applyMatrix4(inverse).sub(q.fromArray(face.origin))
    const yaw = Math.atan2(p.x, p.z)
    const pitch = -Math.atan2(p.y, Math.hypot(p.x, p.z))
    pivot(
      head,
      b[2],
      neck,
      pitch * (0.46 + 0.16 * reply) - face.angles[0] - 0.038 * pause,
      yaw * (0.36 + 0.22 * reply) - face.angles[1],
      -0.042
    )
    correction.copy(b[3]).invert().premultiply(head)
    for (let j = 4; j <= 12; j++) b[j].premultiply(correction)
    b[3].copy(head)
  }

  function cherry(out = new Vector3(), grip) {
    pinch
      .copy(pinchBind)
      .applyMatrix4(b[raised.id + 2])
      .applyMatrix4(o.matrixWorld)
    grip?.copy(pinch)
    return out.copy(pinch).add(berryOffset)
  }

  o.name = 'Правая фигура в розовом плоде'
  o.boundingSphere = new Sphere(new Vector3(body.hips, 0.94, 0), 1.29)
  a.fitGround = fitGround
  fitGround()
  supportedPose(w, a, (_, t) => fit(t, true))
  return cherry
}
