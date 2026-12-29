import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { palmTarget } from './lawnSupports.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'

// The face straddles tiles 184 and 185. The pale forehead continues
// into ochre at the parting, then the hair darkens behind the jaw.
function flowerPortrait(w, o, face, stem) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (x) => Math.exp(-x * x)
  const elbow = new Vector3(...o.actor.body.arms[1].elbow)
  const wrist = new Vector3(...stem.wrist)
  const axis = wrist
    .clone()
    .sub(new Vector3(...stem.elbow))
    .normalize()
  const palm = new Vector3(1, 0, 0.18).applyAxisAngle(axis, -0.23)
  const across = new Vector3().crossVectors(palm, axis).normalize()
  palm.crossVectors(axis, across)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let r = 1,
      g = 1.08,
      b = 1.12
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.19, 0.63)
      if (bone === 3 && joints.getY(i) === 2) {
        const end = smoothstep(-y, 0.07, 1.83)
        const wave = Math.sin(4.1 * y + 2.1 * x + 3.8 * z)
        const brow = front * bell((y - 0.49) / 0.28)
        p.y += (0.735 + 0.073 * front) * Math.max(0, -y - 0.36) + 0.026 * wave * end + 0.091 * brow
        p.x *= 1 + end * (0.066 * wave - 0.064)
        p.z -= 0.316 * end * smoothstep(z, -0.83, 0.07) + 0.074 * brow
        joints.setZ(i, 0)
        const strand = Math.sin(29 * x - 8 * z + 3.2 * y + 1.6 * wave)
        const gold = 0.36 + 0.52 * smoothstep(y, -0.73, 0.89) + 0.098 * strand + 0.13 * brow
        r = gold
        g = gold * 1.09
        b = gold * 1.05
      } else {
        const ridge = front * bell(x / 0.102) * bell((y + 0.132) / 0.242)
        const orbit = front * bell((Math.abs(x) - 0.25) / 0.195) * bell((y - 0.093) / 0.119)
        const cheek = front * bell((Math.abs(x) - 0.356) / 0.198) * bell((y + 0.13) / 0.185)
        const lip = front * bell(x / 0.189) * bell((y + 0.498) / 0.068)
        const chin = front * bell(x / 0.24) * bell((y + 0.72) / 0.111)
        p.x *= 1 - 0.075 * smoothstep(-y, 0.19, 0.72) - 0.052 * ridge
        p.z += 0.052 * ridge + 0.029 * cheek + 0.026 * chin
        p.y -= 0.028 * ridge
        const light = 0.99 + 0.15 * ridge + 0.1 * chin - 0.24 * orbit
        r = light + 0.089 * cheek + 0.16 * lip
        g = light * 1.09 - 0.092 * lip
        b = light * 1.14 - 0.14 * lip + 0.093 * cheek
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (bone === 15 || bone === 25) {
      // Fold the outer digits in beside the stem. Its fork rests on
      // the uppermost pad, found by amberGifts after the hand is shaped.
      p.sub(wrist)
      const side = p.dot(across)
      const bend = smoothstep(p.dot(axis), 0.092, 0.168) * smoothstep(side, -0.045, 0.029)
      p.addScaledVector(palm, 0.033 * bend)
        .addScaledVector(axis, -0.032 * bend)
        .add(wrist)
      position.setXYZ(i, p.x, p.y, p.z)
      g -= 0.14 * bend
      b -= 0.21 * bend
    } else if (bone === 16 || bone === 17) {
      // Restoring volume lost where the two flexed rings unbend into
      // a nearly straight arm. Let a little warm ochre show at the joint.
      const joint = bell(p.distanceTo(elbow) / 0.069)
      p.lerp(elbow, -0.25 * joint)
      position.setXYZ(i, p.x, p.y, p.z)
      g -= 0.059 * joint
      b -= 0.123 * joint
    } else if (bone === 1 || bone === 2) {
      const h = p.y - o.actor.body.pelvis - 0.073 * p.x
      const side = bell((p.x - 0.114) / 0.059)
      const waist = side * bell((h - 0.224 + 0.31 * p.x) / 0.105)
      const shoulder = side * bell((h - 0.478) / 0.076)
      const stroke = Math.sin(141 * p.x + 41 * h + 2.7 * Math.sin(26 * h))
      const shade = 0.15 * shoulder - 0.22 * waist + 0.023 * stroke
      r += shade
      g += shade - 0.041 * waist
      b += shade - 0.08 * waist
    }
    tint.setXYZ(i, tint.getX(i) * r, tint.getY(i) * g, tint.getZ(i) * b)
  }
}

// Spread the roll about the length of the arm. The two segments start
// in a deeply flexed bind pose and twist in opposite directions when
// straightened by plant. Rotating about the bone preserves both ends.
function rollBone(start, end, angle) {
  const axis = new Vector3(...end).sub(new Vector3(...start)).normalize()
  const roll = new Matrix4().makeRotationAxis(axis, angle)
  const offset = new Vector3(...start)
    .negate()
    .applyMatrix4(roll)
    .add(new Vector3(...start))
  return roll.setPosition(offset)
}

export function fitFlower(w, o, house, targets) {
  o.name = 'С красным цветком на коленях у янтарного дома'
  const { b, body } = o.actor
  const { face, hips, pelvis } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const [stem, reach] = targets
  stem.hand = palmTarget(stem, 0.23, [-0.535, 0.926, 0.315], [0.08, 0.96, 0.27], [1, 0, -0.21])
  stem.pole = [-0.14, -1, 0.19]
  reach.hand = palmTarget(reach, 0.23, [0.515, 0.722, -0.084], [0.84, -0.35, -0.41], [0, -1, 0])
  reach.pole = [0.21, 0.26, -0.95]
  const upper = rollBone(reach.shoulder, reach.elbow, -0.38)
  const lower = rollBone(reach.elbow, reach.wrist, 0.54)
  flowerPortrait(w, o, face, stem)
  b[27].elements.splice(0, 4, 0.21, -0.11, 0.08, 0.06)
  b[30].fromArray([
    -0.08, -0.17, 0.19, 0.14, 0.14, 0.22, -0.13, 0.09, 0.17, -0.19, 0.07, 0.31, -0.12, 0.03, 0.18, 0.11,
  ])
  b[31].elements.splice(0, 7, -0.11, -0.04, -0.13, 0.17, 0.13, 0.29, -0.08)
  const { clamp, lerp } = MathUtils
  const gaze = new Vector3()
  const frame = new Matrix4()
  return (actor, t, eye) => {
    const phase = t % 23
    const look = pulse(phase, 5.63, 5.95, 7.13, 8.42)
    const nod = pulse(phase, 5.84, 6.53, 7.21, 8.89)
    const lean = pulse(phase, 6.06, 6.82, 7.52, 9.23)
    const reachDown = pulse(phase, 6.31, 7.09, 7.61, 9.51)
    const glance = pulse(phase, 12.42, 12.83, 14.32, 15.37)
    const turn = pulse(phase, 12.67, 13.76, 14.57, 16.35)
    const lift = pulse(phase, 13.18, 14.13, 14.65, 16.77)
    const air = 0.73 * Math.sin((8 * Math.PI * phase) / 23) - 0.2 * lean
    b[31].elements[7] = air
    // Lean across the planted knees. The fingertips point towards the
    // raised knee in tile 201, without assuming contact in depth.
    pivot(
      b[2],
      b[1],
      waist,
      -0.111 + 0.019 * lean,
      0.243 - 0.038 * turn,
      0.286 - 0.059 * lean + 0.008 * air
    )
    b[15].copy(stem.hand)
    b[18].copy(reach.hand)
    b[15].elements[12] += 0.017 * lift
    b[15].elements[13] += 0.008 * air + 0.056 * lift - 0.013 * lean
    b[25].copy(b[15])
    b[18].elements[12] -= 0.024 * reachDown
    b[18].elements[13] -= 0.057 * reachDown
    b[18].elements[14] -= 0.032 * reachDown
    pivot(b[26], b[18], reach.knuckle, 0.05 + 0.11 * reachDown, 0, 0.021)
    for (const { id, shoulder, elbow, wrist, pole } of targets)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], pole)

    b[16].multiply(upper)
    b[17].multiply(lower)
    const pitch = 0.418 + 0.36 * nod - 0.31 * turn + 0.016 * air
    const yaw = 0.48 + 0.43 * nod - 1.02 * turn
    const tilt = -0.197 + 0.026 * nod + 0.073 * turn
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    const noticed = t - (actor.noticedAt ?? -20)
    const attention = pulse(noticed, 0.03, 0.27, 1.07, 2.01)
    const follow = pulse(noticed, 0.22, 0.74, 1.28, 2.48)
    let across = 0,
      up = 0
    if (attention || follow) {
      frame.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      gaze.copy(eye).applyMatrix4(frame)
      across = clamp(Math.atan2(gaze.x, gaze.z), -0.76, 0.76)
      up = clamp(Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.62, 0.66)
      pivot(b[3], b[2], neck, pitch - 0.31 * up * follow, yaw + 0.33 * across * follow, tilt)
    }
    expression(
      b,
      face,
      blink(phase, actor.id),
      lerp(0.36 + 0.28 * look - 1.04 * glance, across, attention),
      lerp(-0.08 - 0.46 * look + 0.21 * glance, up, attention),
      0.12 + 0.19 * look,
      0.061 + 0.11 * lift,
      0.087 + 0.033 * air + 0.084 * nod,
      0.074 * turn,
      -0.14
    )
  }
}
