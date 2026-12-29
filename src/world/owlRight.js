import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

// Tiles 171, 187 and 203. Follow the pale ridges on the bent knee and
// wrist into the grey olive half-tones below. The face is inside the cup.
function pigment(w, o, open, lifted) {
  const tint = sitterPigment(w, o)
  const { position, joints, normal } = o.geometry.attributes
  const p = new Vector3()
  const n = new Vector3()
  const knee = new Vector3(...lifted.knee)
  const wrist = new Vector3(...open.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...open.elbow))
    .normalize()
  const palm = new Vector3(1, 0, 0.18)
  palm.addScaledVector(along, -palm.dot(along)).normalize().applyAxisAngle(along, -0.56)
  const across = new Vector3().crossVectors(palm, along)
  // In extremities.hand the last twelve rings form the whole thumb.
  // Turn it at its base without dragging the neighbouring index finger.
  let thumbStart = position.count
  for (let i = position.count - 1; i >= 0; i--) {
    if (joints.getX(i) === open.id + 2 && joints.getY(i) === open.finger) {
      thumbStart = i + 1 - 12 * (w.cpu ? 9 : 12)
      break
    }
  }
  const base = along
    .clone()
    .multiplyScalar(0.052)
    .addScaledVector(across, -0.032)
    .addScaledVector(palm, 0.009)
  const { smoothstep } = MathUtils
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const other = joints.getY(i)
    p.fromBufferAttribute(position, i)
    let light = 1
    if (bone === open.id + 2 && other === open.finger) {
      // The thumb stands clear of the four nearly parallel fingers.
      p.sub(wrist)
      const length = p.dot(along)
      const side = p.dot(across)
      const tips = smoothstep(length, 0.086, 0.157)
      if (i >= thumbStart) {
        p.sub(base).applyAxisAngle(palm, -0.49).add(base)
        n.fromBufferAttribute(normal, i).applyAxisAngle(palm, -0.49)
        normal.setXYZ(i, n.x, n.y, n.z)
      } else p.addScaledVector(across, -0.19 * side * tips)
      p.add(wrist)
      position.setXYZ(i, p.x, p.y, p.z)
      light = i >= thumbStart ? 1.06 : 0.91 + 0.13 * tips
    } else if (bone === lifted.thigh || bone === lifted.thigh + 1) {
      p.sub(knee)
      const joint = Math.exp(-p.lengthSq() / 0.018)
      const ridge = smoothstep(p.z, -0.041, 0.066)
      light = 0.81 + 0.23 * ridge + joint * (0.15 * ridge - 0.09)
    } else if (bone >= 13 && bone <= 18) {
      const elbow = bone < 16 ? open.elbow : o.actor.body.arms[1].elbow
      const bend = Math.hypot(p.x - elbow[0], p.y - elbow[1], p.z - elbow[2])
      light = 0.99 - 0.12 * Math.exp((-bend * bend) / 0.006)
    } else if (bone <= 12) {
      // The opening admits light on the cheek facing the cherry.
      light = 1 - smoothstep(p.y, 0.95, 1.33) * (0.41 - 0.24 * smoothstep(p.z, 0, 0.18))
      if (bone === 3 && other === 2) light *= 0.79
    } else light = 0.92
    tint.setXYZ(i, tint.getX(i) * light * 0.94, tint.getY(i) * light, tint.getZ(i) * light * 0.96)
  }
}

export function owlRight(w, o) {
  const a = o.actor
  const { b, body } = a
  const [support, lifted] = body.legs
  const [open, raised] = body.arms
  pigment(w, o, open, lifted)
  b[30].fromArray([
    0.08, -0.22, 0.19, 0.12, 0.19, 0.21, -0.18, 0.07, -0.24, 0.28, -0.22, 0.14, -0.29, 0.18, 0.03, -0.14,
  ])
  b[31].elements.splice(4, 3, -0.16, 0.22, -0.31)
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const centreX = X(1268)
  const centreZ = Z(745)
  const inverse = new Matrix4()
  const rest = new Matrix4()
  const planted = new Matrix4()
  const floating = new Matrix4()
  const palm = new Matrix4()
  const view = new Matrix4()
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
  // Share the twist between elbow and wrist without moving the grip.
  const roll = new Matrix4().makeRotationAxis(along, -0.9)
  roll.setPosition(p.copy(wrist).applyMatrix4(roll).negate().add(wrist))
  fingers.makeRotationAxis(bend, 0.83)
  fingers.setPosition(p.copy(knuckle).applyMatrix4(fingers).negate().add(knuckle))

  function fit(t, eye) {
    const elapsed = t % 13.12
    const reply = pulse(elapsed, 2.86, 3.4, 3.8, 4.53)
    const pause = pulse(elapsed, 0.89, 1.54, 2.23, 3.06)
    const breath = eye ? b[31].elements[7] : 0
    // Settle over the near foot as the far thigh comes up under the rim.
    const waist = [body.hips, body.pelvis, 0]
    pivot(b[1], rest, waist, 0, 0, 0.034, -0.022 - 0.004 * pause)
    pivot(
      b[2],
      b[1],
      waist,
      -0.016 * breath,
      -0.012 * reply,
      -0.034 + 0.011 * pause,
      0,
      0.006 * breath,
      -0.004
    )

    const ankle = local(1.18, 1.018 + 0.027 * pause - 0.016 * reply, -0.16)
    pivot(
      floating,
      rest,
      lifted.ankle,
      0.61 + 0.07 * reply,
      0.34,
      -0.12,
      ankle.x - lifted.ankle[0],
      ankle.y - lifted.ankle[1],
      ankle.z - lifted.ankle[2]
    )
    for (const [leg, foot, pole] of [
      [support, planted, direction(0.93, 0, 0.32)],
      [lifted, floating, direction(0.89, 0.7, -0.09)],
    ]) {
      const { thigh, hip, knee, ankle } = leg
      b[thigh + 2].copy(foot)
      plant(b, thigh, hip, knee, ankle, b[1], foot, pole)
    }

    for (const [arm, at, forward, normal, pole] of [
      [
        open,
        [1.5, 2.65 + 0.015 * breath - 0.026 * reply, 0.42],
        [0.93, -0.32 - 0.12 * pause, -0.04],
        [-0.1, -0.29, -1],
        [0.08, -0.43, 0.93],
      ],
      [
        raised,
        [1.32, 3.57 + 0.029 * pause, -0.34],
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
      if (arm === raised) b[id + 1].multiply(roll)
    }

    // Follow the fruit first with the eyes. A nearby visitor can interrupt.
    const focus = pulse(elapsed, 0.68, 1.05, 3.88, 4.48)
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.04, 0.32, 1.18, 2.03)
    const turn = pulse(noticed, 0.18, 0.69, 1.31, 2.28)
    cherry(p).applyMatrix4(inverse).sub(q.fromArray(face.origin))
    const yaw = Math.atan2(p.x, p.z)
    const pitch = -Math.atan2(p.y, Math.hypot(p.x, p.z))
    const nod = pitch * (0.46 + 0.24 * reply) - face.angles[0] - 0.048 * pause
    const follow = yaw * (0.36 + 0.29 * reply) - face.angles[1]
    pivot(b[3], b[2], neck, nod, follow, -0.042)
    let across = 0,
      up = 0
    if (eye && (glance || turn)) {
      view.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      p.copy(eye).applyMatrix4(view)
      across = MathUtils.clamp(Math.atan2(p.x, p.z), -0.79, 0.79)
      up = MathUtils.clamp(Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.67, 0.67)
      pivot(b[3], b[2], neck, nod - 0.19 * turn * up, follow + 0.23 * turn * across, -0.042)
    }
    expression(
      b,
      face,
      MathUtils.lerp(0.23 - 0.19 * focus, 1, blink(t, a.id)),
      MathUtils.lerp(yaw * (0.27 + 0.62 * focus - 0.27 * reply), across, glance),
      MathUtils.lerp(-pitch * (0.21 + 0.66 * focus - 0.23 * reply), up, glance),
      0.17 * focus + 0.19 * glance,
      0.11 * reply,
      0.052 + 0.018 * breath + 0.12 * reply,
      0.09 * pause
    )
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
  supportedPose(w, a, (_, t, eye) => fit(t, eye))
  return cherry
}
