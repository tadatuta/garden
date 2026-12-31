import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { expression } from './acting.js'
import { terrainY } from './grove.js'
import { X, Z, height } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const vector = (p) => new Vector3(...p)
const up = new Vector3(0, 1, 0)

// Atlas 170. The plum hides the overlap between the pale back and the
// darker face beside it. Preserve the lock the fruit rests against.
function portrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const bell = (d) => Math.exp(-d * d)
  const { smoothstep } = MathUtils
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone < 3 || bone > 12) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.17, 0.57)
    if (bone === 3 && joints.getY(i) === 2) {
      // Part the brown hair above the high forehead. Gather the loose
      // ends towards the ground on the low side of the turned head.
      const sweep = front * smoothstep(y, 0.04, 0.3) * (1 - smoothstep(y, 0.58, 0.97))
      const fall = Math.max(0, -y - 0.86) * smoothstep(-y, 0.86, 1.53)
      p.y += 0.17 * sweep + 0.4 * fall
      p.z -= 0.16 * sweep
      p.x += (0.16 - 0.12 * x) * fall
      const sheen = 0.36 + 0.33 * smoothstep(y, -0.45, 0.96) + 0.054 * Math.sin(32 * x + 7 * y)
      tint.setXYZ(i, tint.getX(i) * sheen, tint.getY(i) * sheen * 1.12, tint.getZ(i) * sheen * 1.26)
    } else {
      const forehead = front * bell((x - 0.1) / 0.39) * bell((y - 0.45) / 0.21)
      const socket = front * bell((Math.abs(x) - 0.26) / 0.21) * bell((y - 0.081) / 0.134)
      const nose = front * bell((x + 0.01) / 0.09) * bell((y + 0.16) / 0.24)
      const cheek = front * bell((Math.abs(x) - 0.35) / 0.24) * bell((y + 0.21) / 0.19)
      const lip = front * bell(x / 0.21) * bell((y + 0.49) / 0.085)
      p.z += 0.031 * nose + 0.025 * cheek + 0.016 * forehead
      p.y -= 0.018 * nose
      const shade = 0.78 + 0.23 * forehead + 0.1 * nose - 0.19 * socket - 0.12 * smoothstep(-x, 0, 0.48)
      tint.setXYZ(
        i,
        tint.getX(i) * (shade + 0.13 * cheek + 0.24 * lip),
        tint.getY(i) * (shade - 0.12 * lip),
        tint.getZ(i) * (shade - 0.08 * cheek - 0.09 * lip + 0.07 * socket)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

export function frame(origin, along, across) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(across, y).normalize()
  const x = new Vector3().crossVectors(y, z)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

export function axes(start, joint, end) {
  return joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
}

export function segment(out, from, to, across, start, end, side) {
  out
    .copy(frame(start, end.clone().sub(start), side))
    .multiply(frame(from, to.clone().sub(from), across).invert())
}

export function bend(start, end, pole, a, b) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (a * a + span * span - b * b) / (2 * span)
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  return start
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
}

export function restByOwl(w, o) {
  const a = o.actor
  const { b, body } = a
  portrait(w, o, body.face)
  b[27].elements[0] = 0.24
  b[30].fromArray([
    0.04, -0.29, 0.17, 0.18, -0.13, 0.21, 0.16, -0.1, 0.08, 0.03, -0.32, 0.17, -0.34, -0.21, 0.08, 0.12,
  ])
  b[31].elements.splice(4, 3, 0.06, 0.2, 0.19)
  const { position, joints } = o.geometry.attributes
  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const [fx, fy, fz] = body.face.origin
  const neck = [fx, fy - 0.108, fz - 0.018]
  const fixed = b.slice(0, 27).map((m) => m.clone().identity())
  const breathingChest = new Matrix4()
  const glance = new Vector3()
  const inverse = new Matrix4()
  const sample = new Vector3()
  const temp = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const x = X(1268) - 5
  const z = Z(745) - 3.5

  const select = (test) => {
    const indices = []
    for (let i = 0; i < position.count; i++)
      if (test(joints.getX(i), joints.getY(i), sample.fromBufferAttribute(position, i))) indices.push(i)
    return indices
  }
  const hips = select((j, k, p) => j === 1 && k <= 2 && p.y < body.pelvis + 0.11)
  const chest = select((j, k, p) => j <= 2 && k <= 2 && p.y > body.pelvis + 0.31)
  const lowest = (points) => {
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
  const localDirection = (dx, dy, dz) => new Vector3(dx, dy, dz).transformDirection(inverse)
  const own = (p) => p.clone().applyMatrix4(o.matrixWorld)
  const localUp = new Vector3()

  const legs = body.legs.map(({ d, hip, knee, ankle, thigh }) => ({
    d,
    thigh,
    start: vector(hip),
    joint: vector(knee),
    end: vector(ankle),
    surface: select((j, k) => j >= thigh && j <= thigh + 2 && k >= thigh && k <= thigh + 2),
  }))
  const arms = body.arms.map(({ d, shoulder, elbow, wrist, id, finger }) => {
    const start = vector(shoulder),
      joint = vector(elbow),
      end = vector(wrist)
    const along = end.clone().sub(joint).normalize()
    const palm = new Vector3(-d, 0, 0.18)
    palm
      .addScaledVector(along, -palm.dot(along))
      .normalize()
      .applyAxisAngle(along, 0.56 * d)
    return {
      d,
      id,
      finger,
      start,
      joint,
      end,
      hand: frame(end, along, palm).invert(),
      surface: select((j, k) =>
        d < 0
          ? (j === id + 1 || j === id + 2) && (k === id + 2 || k === finger)
          : j === id || j === id + 1
      ),
    }
  })

  function fitPose() {
    const centre = new Vector3(x, ground(x, z) + 0.27, z)
    let slope = 0.09
    // The inner pelvic ring sits above the outer thigh in the prone pose.
    // Keep room below it for the blended hip while the elbows carry the chest.
    for (let i = 0; i < 7; i++) {
      const along = new Vector3(1, slope, -0.09)
      const front = new Vector3(0, -1, 0.18)
      o.quaternion.setFromRotationMatrix(frame(centre, along, new Vector3().crossVectors(along, front)))
      o.position.copy(centre).sub(pelvis.clone().multiply(o.scale).applyQuaternion(o.quaternion))
      o.updateMatrixWorld(true)
      const hipGap = lowest(hips),
        chestGap = lowest(chest)
      if (i < 6) {
        centre.y += 0.136 - hipGap
        slope += (hipGap - chestGap - 0.069) / 0.78
      }
    }
    inverse.copy(o.matrixWorld).invert()
    localUp.copy(up).applyMatrix4(inverse).sub(temp.setFromMatrixPosition(inverse))

    for (const { d, thigh, start, joint, end, surface } of legs) {
      // The near shin rises across the more distant leg (tiles 154, 170).
      const near = d < 0
      const a = start.distanceTo(joint)
      const c = joint.distanceTo(end)
      const across = axes(start, joint, end)
      let level = -0.11
      for (let i = 0; i < 6; i++) {
        const knee = start.clone().addScaledVector(localDirection(-1, level, near ? 0.26 : -0.15), a)
        const ankle = knee
          .clone()
          .addScaledVector(
            localDirection(near ? -0.13 : -0.87, near ? 0.98 : 0.48, near ? 0.08 : -0.18),
            c
          )
        const side = axes(start, knee, ankle)
        segment(fixed[thigh], start, joint, across, start, knee, side)
        segment(fixed[thigh + 1], joint, end, across, knee, ankle, side)
        segment(
          fixed[thigh + 2],
          end,
          end.clone().add(new Vector3(0, 0, 1)),
          up,
          ankle,
          ankle
            .clone()
            .add(localDirection(near ? -0.94 : -0.75, near ? 0.27 : 0.34, near ? 0.19 : -0.48)),
          localDirection(near ? 0.53 : 0.27, 0.72, near ? 0.18 : 0.02)
        )
        if (i < 5) level += (0.009 - lowest(surface)) / (a * o.scale.y)
      }
    }

    for (const { d, id, finger, start, joint, end, hand, surface } of arms) {
      const near = d < 0
      const shoulder = own(start)
      const wx = shoulder.x + (near ? -0.12 : 0.755)
      const wz = shoulder.z + (near ? 0.78 : 0.07)
      const wrist = new Vector3(wx, ground(wx, wz) + (near ? 0.115 : 0.626), wz).applyMatrix4(inverse)
      const across = axes(start, joint, end)
      for (let i = 0; i < 6; i++) {
        const elbow = bend(
          start,
          wrist,
          localDirection(near ? -0.85 : 0.12, near ? -0.22 : -0.93, near ? 0.71 : -0.46),
          start.distanceTo(joint),
          joint.distanceTo(end)
        )
        const side = axes(start, elbow, wrist)
        segment(fixed[id], start, joint, across, start, elbow, side)
        segment(fixed[id + 1], joint, end, across, elbow, wrist, side)
        const fingers = near ? localDirection(0.62, -0.098, 0.78) : localDirection(-0.28, 0.94, 0.11)
        const palm = near ? localDirection(0, -1, 0) : localDirection(-0.89, 0, 0.47)
        fixed[id + 2].copy(frame(wrist, fingers, palm)).multiply(hand)
        fixed[finger].copy(fixed[id + 2])
        // The near hand and the far elbow take the weight on different
        // parts of the slope. Lowering the wrist also lowers the bent arm.
        if (i < 5) wrist.addScaledVector(localUp, (near ? 1 : 1.4) * (0.005 - lowest(surface)))
      }
    }
    apply(0)
  }

  const temple = body.face.frame.clone()
  const brow = new Vector3(-0.078, 0.052, 0.023)
  a.owlBerryPoint = (out = new Vector3()) =>
    out.copy(brow).applyMatrix4(temple).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld)

  const gaze = new Matrix4()
  function apply(t, eye) {
    const { face } = a.body
    const phase = t % (face.breathPeriod ?? 13.12)
    const cue = a.study?.(t)
    const sigh = pulse(phase - (face.breathAt ?? 3.33), -0.18, 0.07, 0.35, 1.1)
    const breathe = b[31].elements[7]
    pivot(breathingChest, fixed[2], pelvis.toArray(), -0.006 * breathe)
    if (eye && t > 0.72 && t - (a.noticedAt ?? -20) > 16.9) {
      glance
        .copy(eye)
        .sub(sample.fromArray(body.face.origin).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld))
      const distance = glance.length()
      if (distance < 3.5 && glance.z > 0.41 * distance) a.noticedAt = t
    }
    const since = t - (a.noticedAt ?? -20)
    const glanceAt = eye ? pulse(since, 0.04, 0.32, 1.18, 1.96) : 0
    const notice = eye ? pulse(since, 0.17, 0.63, 1.25, 2.1) : 0
    const watch = pulse(phase, 1.86, 2.46, 3.12, 4.27)
    b[1].copy(fixed[1])
    b[2].copy(breathingChest)
    pivot(b[3], b[2], neck, -0.29 - 0.06 * watch, -1.31 + 0.08 * watch - 0.11 * notice, 0.17)
    for (let i = 13; i <= 26; i++) b[i].copy(fixed[i])
    // Only the free foot responds to the wingbeat. Keep the knee planted.
    const flex = pulse(phase, 0.68, 1.66, 2.86, 4.16)
    pivot(b[21], fixed[21], body.legs[0].ankle, 0.153 * flex - 0.061 * sigh)

    // In the tilted face frame the lower hand lies below the eye line.
    // Eyes move first, then the head follows while the plum stays in place.
    gaze.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
    const follow = cue?.fix ?? 0
    glance.fromArray(body.arms[0].wrist).applyMatrix4(b[15]).applyMatrix4(o.matrixWorld)
    if (glanceAt) glance.lerp(eye, glanceAt)
    glance.applyMatrix4(gaze)
    const across = MathUtils.clamp(Math.atan2(glance.x, glance.z), -0.82, 0.82)
    const vertical = MathUtils.clamp(Math.atan2(glance.y, Math.hypot(glance.x, glance.z)), -0.85, 0.78)
    const weight = MathUtils.lerp(follow * 2, 1, glanceAt)
    expression(
      b,
      face,
      MathUtils.lerp(0.12 * sigh, 1, blink(t, a.id)),
      MathUtils.lerp(-0.73, across, weight),
      MathUtils.lerp(0.18, vertical, weight),
      (cue?.brow ?? 0) + 0.13 * glanceAt,
      0.03 - 0.09 * sigh,
      0.062 + 0.26 * sigh + 0.02 * breathe,
      0.045 + 0.11 * follow
    )
  }

  o.name = 'Лежащая слева от совы'
  o.boundingSphere = new Sphere(pelvis.clone(), 1.25)
  a.carrier = true
  a.fitGround = fitPose
  fitPose()
  supportedPose(w, a, (_, t, eye) => apply(t, eye))
}
