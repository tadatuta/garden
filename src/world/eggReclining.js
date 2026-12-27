import { Matrix4, Sphere, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { limbs } from './clearance.js'
import { height } from './map.js'
import { pivot } from './rig.js'

const vector = (xyz) => new Vector3(...xyz)
const vertical = new Vector3(0, 1, 0)
const supported = [1, 2, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]

function frame(origin, along, side) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(side, y).normalize()
  const x = new Vector3().crossVectors(y, z)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

function segment(out, from, to, side, start, end, across) {
  out
    .copy(frame(start, end.clone().sub(start), across))
    .multiply(frame(from, to.clone().sub(from), side).invert())
}

function bend(start, end, pole, upper, lower) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (upper * upper + span * span - lower * lower) / (2 * span)
  const rise = Math.sqrt(Math.max(0, upper * upper - along * along))
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  return start.clone().addScaledVector(axis, along).addScaledVector(pole, rise)
}

export function fitRecliningFigure(w, o, shell) {
  const a = o.actor
  const { b, body } = a
  const { position, joints } = o.geometry.attributes
  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const [fx, fy, fz] = body.face.origin
  const neck = [fx, fy - 0.108, fz - 0.018]
  const inverse = new Matrix4()
  const fixed = b.slice(0, 27).map((m) => m.clone())
  const head = new Matrix4()
  const correction = new Matrix4()
  const sample = new Vector3()
  const temp = new Vector3()
  const localUp = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const marker = (x, y, z) => {
    const p = shell.localToWorld(new Vector3(x, 0, z))
    p.y = ground(p.x, p.z) + y
    return p
  }
  const direction = (x, y, z) => new Vector3(x, y, z).transformDirection(inverse)

  const select = (test) => {
    const indices = []
    for (let i = 0; i < position.count; i++)
      if (test(joints.getX(i), joints.getY(i), sample.fromBufferAttribute(position, i))) indices.push(i)
    return indices
  }
  const lowBack = select((j, k, p) => j === 1 && k <= 2 && p.y < body.pelvis + 0.09)
  const ribs = select((j, k, p) => j <= 2 && k <= 2 && p.y > body.pelvis + 0.29)
  const lowest = (points) => {
    let gap = Infinity
    for (const i of points) {
      const j = joints.getX(i)
      const k = joints.getY(i)
      sample.fromBufferAttribute(position, i)
      temp.copy(sample).applyMatrix4(fixed[k])
      sample
        .applyMatrix4(fixed[j])
        .lerp(temp, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, sample.y - ground(sample.x, sample.z))
    }
    return gap
  }

  function fitPose() {
    // The head is to the right of the pelvis and nearer the opening.
    // Fit the incline along the back before choosing the limb supports.
    const centre = marker(-0.77, 0.26, 4.29)
    let slope = 0
    for (let i = 0; i < 5; i++) {
      const along = new Vector3(0.885, slope, -0.465)
      const lateral = new Vector3().crossVectors(along, vertical)
      o.quaternion.setFromRotationMatrix(frame(centre, along, lateral))
      o.position.copy(centre).sub(pelvis.clone().multiply(o.scale).applyQuaternion(o.quaternion))
      pivot(fixed[2], fixed[0], pelvis.toArray(), -0.018, -0.075, 0.018)
      o.updateMatrixWorld(true)
      const hipsGap = lowest(lowBack)
      const backGap = lowest(ribs)
      centre.y += 0.005 - hipsGap
      slope += (hipsGap - backGap) / 0.78
    }
    inverse.copy(o.matrixWorld).invert()
    localUp.copy(vertical).applyMatrix4(inverse).sub(temp.setFromMatrixPosition(inverse))

    for (const { d, hip, knee, ankle, thigh } of body.legs) {
      const near = d > 0
      const top = vector(hip)
      const middle = vector(knee)
      const base = vector(ankle)
      const heel = marker(near ? -1.32 : -1.89, 0.11, near ? 4.65 : 4.3).applyMatrix4(inverse)
      const foot = fixed[thigh + 2]
      const toe = direction(-0.959, -0.041, near ? 0.278 : 0.035)
      foot
        .copy(frame(heel, toe, direction(near ? 0.28 : 0.07, 0, 1)))
        .multiply(frame(base, new Vector3(0, 0, 1), new Vector3(1, 0, 0)).invert())
      const sole = select((j, k, p) => j === thigh + 2 && k === j && p.y < ankle[1] - 0.02)
      // Terrain correction follows world up on the rotated root.
      const raise = localUp.clone().multiplyScalar(0.005 - lowest(sole))
      foot.setPosition(temp.setFromMatrixPosition(foot).add(raise))
      heel.add(raise)
      const raised = bend(
        top,
        heel,
        direction(near ? 0.21 : 0.02, 1, near ? 0.14 : -0.13),
        top.distanceTo(middle),
        middle.distanceTo(base)
      )
      const side = new Vector3(1, 0, 0)
      const axis = raised.clone().sub(top).cross(heel.clone().sub(raised)).normalize()
      if (axis.x < 0) axis.negate()
      segment(fixed[thigh], top, middle, side, top, raised, axis)
      segment(fixed[thigh + 1], middle, base, side, raised, heel, axis)
    }

    for (const { d, shoulder, elbow, wrist, id, finger } of body.arms) {
      const near = d > 0
      const start = vector(shoulder).applyMatrix4(fixed[2])
      const elbowBind = vector(elbow)
      const wristBind = vector(wrist)
      const end = marker(near ? 1.13 : -0.76, near ? 0.09 : 0.4, near ? 4.62 : 3.07).applyMatrix4(inverse)
      const elbowPoint = () =>
        bend(
          start,
          end,
          direction(near ? 0.41 : -1, near ? 0.61 : 0.39, near ? 0.77 : -0.31),
          vector(shoulder).distanceTo(elbowBind),
          elbowBind.distanceTo(wristBind)
        )
      const forearm = wristBind.clone().sub(elbowBind).normalize()
      const reach = end.clone().sub(elbowPoint()).normalize()
      const palmIn = new Vector3(-d, 0, 0.18)
      palmIn
        .addScaledVector(forearm, -palmIn.dot(forearm))
        .normalize()
        .applyAxisAngle(forearm, 0.56 * d)
      const fingers = near ? direction(0.77, -0.087, 0.63) : reach
      const palmNormal = near ? direction(0.07, -1, 0.17) : direction(0.22, -0.17, 0.96)
      fixed[id + 2]
        .copy(frame(end, fingers, palmNormal))
        .multiply(frame(wristBind, forearm, palmIn).invert())
      fixed[finger].copy(fixed[id + 2])
      if (near) {
        const palm = select((j, k) => j === id + 2 && k === finger)
        const raise = localUp.clone().multiplyScalar(0.006 - lowest(palm))
        fixed[id + 2].setPosition(temp.setFromMatrixPosition(fixed[id + 2]).add(raise))
        fixed[finger].copy(fixed[id + 2])
        end.add(raise)
      }
      const joint = elbowPoint()
      const axis = joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
      const bindAxis = elbowBind
        .clone()
        .sub(vector(shoulder))
        .cross(wristBind.clone().sub(elbowBind))
        .normalize()
      segment(fixed[id], vector(shoulder), elbowBind, bindAxis, start, joint, axis)
      segment(fixed[id + 1], elbowBind, wristBind, bindAxis, joint, end, axis)
    }
    applyPose()
  }

  o.name = 'Лежащий у яйца'
  // Include the extended hand in the culling and shadow bounds.
  o.boundingSphere = new Sphere(pelvis.clone(), 1.34)
  a.carrier = true
  a.restYaw = -0.3
  a.fitGround = fitPose
  fitPose()
  const update = a.update
  function applyPose() {
    for (const i of supported) b[i].copy(fixed[i])
  }
  a.update = (actor, t, eye, distance) => {
    update(actor, t, eye, distance)
    correction.copy(b[3]).invert()
    const cue = a.study?.(t)
    pivot(
      head,
      fixed[2],
      neck,
      0.29 + 0.032 * Math.sin(0.64 * t + 0.7),
      -0.4 + 0.15 * a.yaw + (cue?.yaw ?? 0) + 0.05 * Math.sin(0.38 * t),
      0.064,
      0,
      0,
      0.047
    )
    correction.premultiply(head)
    for (let i = 3; i <= 12; i++) b[i].premultiply(correction)
    applyPose()
    for (let i = 3; i <= 12; i++) fixed[i].copy(b[i])
  }
  // The crowd solver can move a free wrist or knee. Keep the fixed
  // contacts and use the corrected outline for the neighbouring figures.
  ;(w.afterHands ??= []).push((t) => {
    if (a.last !== t) return
    applyPose()
    for (let i = 3; i <= 12; i++) b[i].copy(fixed[i])
    limbs(a)
  })
}
