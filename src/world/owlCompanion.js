import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { breathCue, expression } from './acting.js'
import { fitEggShoulders } from './eggShoulders.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { axes, bend, frame, segment } from './owlRest.js'
import { person, sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const up = new Vector3(0, 1, 0)
const vector = (xyz) => new Vector3(...xyz)
const period = 13.12

// Tile 170. A high lit forehead, a shadow across the nearer cheek,
// and fine dark strands between the pale temple and the fingers.
function portrait(w, o, face) {
  const pigment = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (t) => Math.exp(-t * t)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let light = 0.51 + 0.17 * smoothstep(-p.x, -0.1, 0.18)
    let rose = 0
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.18, 0.58)
      if (bone === 3 && joints.getY(i) === 2) {
        const strand = Math.sin(33 * x + 5 * y + 1.7 * Math.sin(5 * y))
        const sweep = front * smoothstep(y, -0.03, 0.31) * (1 - smoothstep(y, 0.54, 1))
        p.z -= 0.16 * sweep
        p.y += (0.19 + 0.027 * strand) * sweep
        // Let the last locks curl back over the nape as the shoulder rises.
        if (y < -0.27) {
          const fall = -y - 0.27
          const curl = Math.tanh(fall / 0.62)
          const ends = curl * curl
          p.y = -0.27 - 0.62 * curl + 0.047 * ends * Math.sin(9 * z + 2 * x)
          p.z -= 0.245 * ends
          p.x *= 1 - 0.12 * ends
          joints.setZ(i, Math.round(joints.getZ(i) * (1 - 0.87 * ends)))
        }
        light = 0.45 + (0.43 + 0.14 * strand) * smoothstep(y, -0.33, 0.82)
      } else {
        const brow = front * bell((x - 0.11) / 0.38) * bell((y - 0.44) / 0.22)
        const socket = front * bell((Math.abs(x) - 0.26) / 0.19) * bell((y - 0.065) / 0.14)
        const bridge = front * bell(x / 0.096) * bell((y + 0.12) / 0.23)
        const cheek = front * bell((Math.abs(x) - 0.33) / 0.21) * bell((y + 0.24) / 0.17)
        const jaw = smoothstep(-y, 0.25, 0.83)
        p.x *= 1 - 0.088 * jaw
        p.z += 0.036 * bridge + 0.021 * cheek + 0.031 * brow
        p.y -= 0.034 * bridge
        light = 0.68 + 0.34 * brow - 0.2 * socket + 0.11 * bridge - 0.19 * smoothstep(-x, 0, 0.55)
        rose = 0.12 * cheek + 0.075 * front * bell(x / 0.23) * bell((y + 0.49) / 0.08)
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    }
    pigment.setXYZ(
      i,
      pigment.getX(i) * (light + rose),
      pigment.getY(i) * light * 0.98,
      pigment.getZ(i) * (light * 0.93 - 0.3 * rose)
    )
  }
}

export function owlCompanion(w, cup) {
  const o = person(w, 1258, 741, 1.82, 0, 'open', 0, undefined, 0, 0, true, false, 'plum-companion')
  const a = o.actor
  breathCue(w, 1258, 741, period, 4.89, 'sigh', 0.96, 0.043)
  const { b, body } = a
  const { face, arms, legs } = body
  portrait(w, o, face)
  b[27].elements[0] = 0.38
  b[30].fromArray([
    0.12, -0.19, 0.15, 0.23, 0.17, -0.04, 0.12, 0.04, 0.13, -0.08, 0.06, 0.23, 0.13, -0.14, 0.28, 0.16,
  ])
  b[31].elements.splice(4, 3, 0.05, 0.18, 0.11)
  const fixed = b.slice(0, 27).map((m) => m.clone().identity())
  const { position, joints } = o.geometry.attributes
  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const inverse = new Matrix4()
  const sample = new Vector3()
  const temp = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const direction = (x, y, z) => new Vector3(x, y, z).transformDirection(inverse)
  const select = (test) => {
    const points = []
    for (let i = 0; i < position.count; i++)
      if (test(joints.getX(i), joints.getY(i), position.getY(i))) points.push(i)
    return points
  }
  function lowest(points) {
    let gap = Infinity
    for (const i of points) {
      sample.fromBufferAttribute(position, i)
      temp.copy(sample).applyMatrix4(fixed[joints.getY(i)])
      sample
        .applyMatrix4(fixed[joints.getX(i)])
        .lerp(temp, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, sample.y - ground(sample.x, sample.z))
    }
    return gap
  }
  const hips = select((j, k, y) => (j === 1 || k === 1) && y < body.pelvis + 0.13)
  const elbow = select((j) => j === 16 || j === 17)
  function placeArm({ d, id, finger, shoulder, elbow, wrist }, target, pole, fingers, palm) {
    const from = vector(shoulder),
      mid = vector(elbow),
      end = vector(wrist)
    // Protract the upper shoulder as that hand reaches across the chest.
    const socket = from.clone()
    if (d < 0) socket.z += 0.046
    const joint = bend(socket, target, pole, from.distanceTo(mid), mid.distanceTo(end))
    const side = axes(socket, joint, target)
    const across = axes(from, mid, end)
    segment(fixed[id], from, mid, across, socket, joint, side)
    segment(fixed[id + 1], mid, end, across, joint, target, side)
    const along = end.clone().sub(mid).normalize()
    const inward = new Vector3(-d, 0, 0.18)
    inward
      .addScaledVector(along, -inward.dot(along))
      .normalize()
      .applyAxisAngle(along, 0.56 * d)
    fixed[id + 2].copy(frame(target, fingers, palm)).multiply(frame(end, along, inward).invert())
    fixed[finger].copy(fixed[id + 2])
  }
  function fitGround() {
    // The hidden supports are reconstructed. Rest on one hip, adjusting
    // the incline until the elbow under the cupped temple meets the slope.
    const centre = cup.position.clone().add(new Vector3(-4.32, 0, -4.76))
    centre.y = ground(centre.x, centre.z) + 0.36
    let slope = 0.21
    pivot(fixed[3], fixed[0], neck, -0.16, 0.06, 0.64)
    for (let i = 0; i < 12; i++) {
      const along = new Vector3(1, slope, 0.08)
      const front = new Vector3(0, -0.39, 1)
      o.quaternion.setFromRotationMatrix(frame(centre, along, new Vector3().crossVectors(along, front)))
      o.position.copy(centre).sub(pelvis.clone().multiply(o.scale).applyQuaternion(o.quaternion))
      o.updateMatrixWorld(true)
      inverse.copy(o.matrixWorld).invert()
      const wrist = vector(face.origin)
        .applyMatrix4(fixed[3])
        .applyMatrix4(o.matrixWorld)
        .add(new Vector3(0.346, -0.158, 0.1))
        .applyMatrix4(inverse)
      placeArm(
        arms[1],
        wrist,
        direction(0.21, -1, 0.05),
        direction(-0.15, 1, 0.025),
        direction(-1, 0, 0.23)
      )
      // The outside of the upper thigh extends below the pelvic rings.
      const hipGap = lowest(hips)
      slope += (hipGap - lowest(elbow) - 0.003) / 1.3
      centre.y += 0.008 - hipGap
    }
    const wrist = cup.position.clone().add(new Vector3(-2.94, 0, -4.22))
    wrist.y = ground(wrist.x, wrist.z) + 0.3
    wrist.applyMatrix4(inverse)
    placeArm(arms[0], wrist, direction(0.57, 0, 1), direction(0.79, -0.22, 0.52), direction(0, -1, 0))
    for (const { d, hip, knee, ankle, thigh } of legs) {
      const upper = d < 0
      const from = vector(hip),
        mid = vector(knee),
        end = vector(ankle)
      const across = new Vector3(1, 0, 0)
      const leg = select((j, k, y) => j >= thigh && j <= thigh + 2 && y < 0.6)
      let level = upper ? -0.12 : 0.16
      for (let i = 0; i < 6; i++) {
        const joint = from
          .clone()
          .addScaledVector(direction(-1, level, upper ? 0.3 : -0.16), from.distanceTo(mid))
        const target = joint
          .clone()
          .addScaledVector(
            direction(-1, upper ? -0.16 : 0.235, upper ? -0.16 : -0.36),
            mid.distanceTo(end)
          )
        const side = direction(0, -1, -0.39)
        segment(fixed[thigh], from, mid, across, from, joint, side)
        segment(fixed[thigh + 1], mid, end, across, joint, target, side)
        segment(
          fixed[thigh + 2],
          end,
          end.clone().add(new Vector3(0, 0, 1)),
          up,
          target,
          target.clone().add(direction(-0.77, 0.11, 0.62)),
          direction(0.68, 0, 0.84)
        )
        level += (0.005 - lowest(leg)) / 0.87
      }
    }
    const block = w.blocks?.[a.collider]
    if (block) {
      block[0] = centre.x
      block[1] = centre.z
    }
    apply(0)
  }
  const gaze = new Matrix4()
  function apply(t, eye) {
    // The response to the wingbeat and the returning glance are reconstructed.
    const phase = t % period
    const lift = pulse(phase, 1.44, 2.01, 3.14, 4.44)
    const watch = pulse(phase, 1.15, 1.52, 3.13, 3.91)
    const sigh = pulse(phase, face.breathAt - 0.2, face.breathAt + 0.09, 5.26, 6.08)
    const air = 0.64 * Math.sin((phase * 6 * Math.PI) / period) + 0.23 * lift - 0.31 * sigh
    b[31].elements[7] = air
    for (let i = 1; i < 27; i++) b[i].copy(fixed[i])
    const since = t - (a.noticedAt ?? -20)
    const notice = eye ? pulse(since, 0.04, 0.31, 1.11, 1.83) : 0
    pivot(b[3], fixed[3], face.origin, -0.069 * lift + 0.032 * sigh, 0.066 * lift, 0.016 * air)
    const release = pulse(phase, 3.53, 4.53, 5.25, 6.49)
    pivot(b[15], fixed[15], arms[0].wrist, -0.053 * release, 0.061 * release, 0.044 * release)
    pivot(b[25], b[15], arms[0].knuckle, 0, -0.12 * release, -0.08 * release)
    let horizontal = -0.61 + 1.32 * watch
    let vertical = -0.23 + 0.95 * watch
    if (notice) {
      gaze.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      sample.copy(eye).applyMatrix4(gaze)
      horizontal = MathUtils.lerp(
        horizontal,
        MathUtils.clamp(Math.atan2(sample.x, sample.z), -0.84, 0.84),
        notice
      )
      vertical = MathUtils.lerp(
        vertical,
        MathUtils.clamp(Math.atan2(sample.y, Math.hypot(sample.x, sample.z)), -0.72, 0.75),
        notice
      )
    }
    expression(
      b,
      face,
      blink(phase + 0.64, a.id) * pulse(phase, 0, 0.2, period - 0.2, period),
      horizontal,
      vertical,
      0.14 * watch + 0.08 * notice,
      0.055 - 0.083 * sigh,
      0.073 + 0.27 * sigh,
      0.053 + 0.1 * sigh
    )
  }
  o.name = 'Лицо за синей сливой'
  o.boundingSphere = new Sphere(pelvis.clone(), 1.29)
  a.carrier = true
  a.fitGround = fitGround
  fitGround()
  fitEggShoulders(o, w.cpu ? 6 : 12)
  supportedPose(w, a, (_, t, eye) => apply(t, eye))
  return o
}
