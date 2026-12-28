import { Matrix4, Sphere, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { X, Z, height } from './map.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const vector = (p) => new Vector3(...p)
const up = new Vector3(0, 1, 0)

function frame(origin, along, across) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(across, y).normalize()
  const x = new Vector3().crossVectors(y, z)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

function axes(start, joint, end) {
  return joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
}

function segment(out, from, to, across, start, end, side) {
  out
    .copy(frame(start, end.clone().sub(start), side))
    .multiply(frame(from, to.clone().sub(from), across).invert())
}

function bend(start, end, pole, a, b) {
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
  const { position, joints } = o.geometry.attributes
  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const [fx, fy, fz] = body.face.origin
  const neck = [fx, fy - 0.108, fz - 0.018]
  const fixed = b.slice(0, 27).map((m) => m.clone().identity())
  const head = new Matrix4()
  const correction = new Matrix4()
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
      surface: select((j, k) => (j === id + 1 || j === id + 2) && (k === id + 2 || k === finger)),
    }
  })

  function fitPose() {
    const centre = new Vector3(x, ground(x, z) + 0.27, z)
    let slope = 0.09
    // Set the abdomen against the ground and leave room under the lifted shoulders.
    for (let i = 0; i < 7; i++) {
      const along = new Vector3(1, slope, -0.09)
      const front = new Vector3(0, -1, 0.18)
      o.quaternion.setFromRotationMatrix(frame(centre, along, new Vector3().crossVectors(along, front)))
      o.position.copy(centre).sub(pelvis.clone().multiply(o.scale).applyQuaternion(o.quaternion))
      o.updateMatrixWorld(true)
      const hipGap = lowest(hips),
        chestGap = lowest(chest)
      if (i < 6) {
        centre.y += 0.057 - hipGap
        slope += (hipGap - chestGap + 0.01) / 0.78
      }
    }
    inverse.copy(o.matrixWorld).invert()
    localUp.copy(up).applyMatrix4(inverse).sub(temp.setFromMatrixPosition(inverse))

    for (const { d, thigh, start, joint, end, surface } of legs) {
      // The two knees bear weight. One heel hangs back and the other rises higher.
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
            localDirection(near ? -0.87 : -0.23, near ? 0.43 : 0.98, near ? 0.18 : -0.08),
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
            .add(localDirection(near ? -0.69 : -0.92, near ? 0.35 : 0.31, near ? 0.53 : -0.19)),
          localDirection(near ? 0.53 : 0.27, 0.72, near ? 0.18 : 0.02)
        )
        if (i < 5) level += (0.005 - lowest(surface)) / (a * o.scale.y)
      }
    }

    for (const { d, id, finger, start, joint, end, hand, surface } of arms) {
      const near = d < 0
      const shoulder = own(start)
      const wx = shoulder.x + (near ? -0.12 : 0.79)
      const wz = shoulder.z + (near ? 0.78 : -0.1)
      const wrist = new Vector3(wx, ground(wx, wz) + (near ? 0.115 : 0.626), wz).applyMatrix4(inverse)
      const across = axes(start, joint, end)
      for (let i = 0; i < (near ? 5 : 1); i++) {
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
        const fingers = near ? localDirection(0.62, -0.098, 0.78) : localDirection(-0.49, 0.86, 0.16)
        const palm = near ? localDirection(0, -1, 0) : localDirection(0.02, 0, 1)
        fixed[id + 2].copy(frame(wrist, fingers, palm)).multiply(hand)
        fixed[finger].copy(fixed[id + 2])
        if (near && i < 4) wrist.addScaledVector(localUp, 0.005 - lowest(surface))
      }
    }
    apply(0)
  }

  const temple = body.face.frame.clone()
  const brow = new Vector3(-0.078, 0.052, 0.023)
  a.owlBerryPoint = (out = new Vector3()) =>
    out.copy(brow).applyMatrix4(temple).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld)

  function apply(t, eye, remapFace = false) {
    const breathe = remapFace ? b[31].elements[7] : 0
    pivot(breathingChest, fixed[2], pelvis.toArray(), -0.006 * breathe)
    if (eye && t > 0.72 && t - (a.noticedAt ?? -20) > 16.9) {
      glance
        .copy(eye)
        .sub(sample.fromArray(body.face.origin).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld))
      const distance = glance.length()
      if (distance < 3.5 && glance.z > 0.41 * distance) a.noticedAt = t
    }
    const watch = pulse(t % 13.5, 1.3, 2.13, 3.12, 4.27)
    let notice = 0
    if (eye && a.noticedAt !== undefined) notice = 0.11 * pulse(t - a.noticedAt, 0.1, 0.63, 1.25, 2.1)
    pivot(head, breathingChest, neck, -0.29 - 0.06 * watch, -1.31 + 0.08 * watch - notice, 0.17)
    if (remapFace) {
      correction.copy(b[3]).invert().premultiply(head)
      for (let i = 4; i <= 12; i++) b[i].premultiply(correction)
    }
    b[1].copy(fixed[1])
    b[2].copy(breathingChest)
    b[3].copy(head)
    for (let i = 13; i <= 26; i++) b[i].copy(fixed[i])
  }

  o.name = 'Лежащая слева от совы'
  o.boundingSphere = new Sphere(pelvis.clone(), 1.25)
  a.carrier = true
  a.fitGround = fitPose
  fitPose()
  supportedPose(w, a, (_, t, eye) => apply(t, eye, true))
}
