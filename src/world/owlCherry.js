import { Matrix4, Sphere, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { height, X, Z } from './map.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const up = new Vector3(0, 1, 0)
const side = new Vector3(1, 0, 0)
const toe = new Vector3(0, 0, 1)
const vector = (p) => new Vector3(...p)

function frame(origin, along, transverse) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(transverse, y).normalize()
  return new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z).setPosition(origin)
}

function segment(out, from, to, across, start, end, plane) {
  out
    .copy(frame(start, end.clone().sub(start), plane))
    .multiply(frame(from, to.clone().sub(from), across).invert())
}

function bend(start, end, pole, upper, lower) {
  const axis = end.clone().sub(start)
  const length = axis.length()
  axis.divideScalar(length)
  const along = (upper * upper + length * length - lower * lower) / (2 * length)
  const perpendicular = Math.sqrt(Math.max(0, upper * upper - along * along))
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  return start.clone().addScaledVector(axis, along).addScaledVector(pole, perpendicular)
}

export function offerCherry(w, o) {
  const a = o.actor
  const { b, body } = a
  const { position, joints } = o.geometry.attributes
  const fixed = b.slice(0, 27).map((matrix) => matrix.clone())
  const root = new Vector3(body.hips, body.pelvis, 0)
  const inverse = new Matrix4()
  const x0 = X(1268),
    z0 = Z(745)
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const at = (x, y, z) => new Vector3(x0 + x, ground(x0 + x, z0 + z) + y, z0 + z)
  const local = (x, y, z) => at(x, y, z).applyMatrix4(inverse)
  const direction = (x, y, z) => new Vector3(x, y, z).transformDirection(inverse)
  const point = new Vector3(),
    blend = new Vector3()
  const sample = (predicate) => {
    const indices = []
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i)
      if (predicate(joints.getX(i), joints.getY(i), point)) indices.push(i)
    }
    return indices
  }
  const gap = (indices) => {
    let lowest = Infinity
    for (const i of indices) {
      point.fromBufferAttribute(position, i)
      blend.copy(point).applyMatrix4(fixed[joints.getY(i)])
      point
        .applyMatrix4(fixed[joints.getX(i)])
        .lerp(blend, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      lowest = Math.min(lowest, point.y - ground(point.x, point.z))
    }
    return lowest
  }
  const back = sample((j, k, p) => j <= 2 && k <= 2 && p.y < body.pelvis + 0.23)
  const sole = sample((j, k) => j === 21 && k === 21)
  const [fx, fy, fz] = body.face.origin
  const neck = body.neck ?? [fx, fy - 0.108, fz - 0.018]
  const head = new Matrix4(),
    correction = new Matrix4()
  const hand = body.arms[0]
  const handAlong = vector(hand.wrist).sub(vector(hand.elbow)).normalize()
  const handIn = new Vector3(-hand.d, 0, 0.18)
  handIn
    .addScaledVector(handAlong, -handIn.dot(handAlong))
    .normalize()
    .applyAxisAngle(handAlong, 0.56 * hand.d)
  const palm = vector(hand.wrist).addScaledVector(handAlong, 0.064).addScaledVector(handIn, 0.021)
  const cherry = vector(hand.wrist).addScaledVector(handAlong, 0.093).addScaledVector(handIn, 0.079)
  const lifted = body.legs[1]
  const ankle = vector(lifted.ankle)
  // On the painting the dark bird meets the top of the raised foot.
  const dorsal = sample((j, k, p) => j === 24 && k === 24 && p.y > ankle.y + 0.035)
  const perches = [-1, 1].map((d) => {
    const targetX = ankle.x + 0.056 * d
    const targetZ = ankle.z + (d < 0 ? 0.079 : 0.047)
    const contact = new Vector3()
    let minimum = Infinity
    for (const i of dorsal) {
      point.fromBufferAttribute(position, i)
      const score = (point.x - targetX) ** 2 + (point.z - targetZ) ** 2 - 0.00065 * point.y
      if (score < minimum) {
        minimum = score
        contact.copy(point)
      }
    }
    return contact
  })

  // Weight on the sacrum and the folded leg, with the chest raised.
  function fitGround() {
    const centre = at(2.6, 0.27, 6.15)
    const axis = new Vector3(-0.966, 0.16, -0.26)
    o.quaternion.setFromRotationMatrix(frame(centre, axis, new Vector3().crossVectors(axis, up)))
    o.position.copy(centre).sub(root.clone().multiply(o.scale).applyQuaternion(o.quaternion))
    pivot(fixed[2], fixed[1], root.toArray(), 0.12, 0.013, 0.015)
    o.updateMatrixWorld(true)
    o.position.y += 0.005 - gap(back)
    o.updateMatrixWorld(true)
    inverse.copy(o.matrixWorld).invert()
    const nearLeg = body.legs[0]
    const base = vector(nearLeg.ankle)
    const foot = fixed[21]
    const end = local(3.37, 0.12, 6.4)
    foot
      .copy(frame(end, direction(0.985, -0.021, 0.17), direction(0.17, 0, -0.985)))
      .multiply(frame(base, toe, side).invert())
    const raise = up
      .clone()
      .applyMatrix4(inverse)
      .sub(point.setFromMatrixPosition(inverse))
      .multiplyScalar(0.005 - gap(sole))
    foot.setPosition(point.setFromMatrixPosition(foot).add(raise))
  }

  function pose(t) {
    const intake = pulse((t + 0.12) % 9, 2.74, 3.36, 3.76, 4.55)
    const lift = 0.012 * Math.sin(t * 0.83) + 0.019 * intake
    for (const { d, thigh, hip, knee, ankle } of body.legs) {
      const grounded = d < 0
      const top = vector(hip)
      const middle = vector(knee)
      const base = vector(ankle)
      const foot = fixed[thigh + 2]
      const end = grounded ? base.clone().applyMatrix4(foot) : local(3.26 + lift, 1.64 + lift, 5.92)
      const raised = bend(
        top,
        end,
        direction(grounded ? -0.22 : -1, grounded ? 1 : 0.72, grounded ? 0.1 : -0.12),
        top.distanceTo(middle),
        middle.distanceTo(base)
      )
      const right = raised.clone().sub(top).cross(end.clone().sub(raised)).normalize()
      if (right.dot(side) < 0) right.negate()
      segment(fixed[thigh], top, middle, side, top, raised, right)
      segment(fixed[thigh + 1], middle, base, side, raised, end, right)
      if (!grounded)
        foot
          .copy(frame(end, direction(-0.91, 0.396, -0.12), direction(0, 0.29, 1)))
          .multiply(frame(base, toe, side).invert())
    }
    for (const { d, shoulder, elbow, wrist, id, finger } of body.arms) {
      const near = d < 0
      const socket = vector(shoulder)
      const start = socket.clone().applyMatrix4(fixed[2])
      const elbowBind = vector(elbow)
      const wristBind = vector(wrist)
      const end = local(near ? 2.56 + lift : 2.47 + lift, (near ? 1.34 : 1.42) + lift, near ? 6.5 : 5.78)
      const joint = bend(
        start,
        end,
        direction(near ? -0.46 : 0.5, near ? -0.1 : -0.62, near ? 0.65 : -0.81),
        socket.distanceTo(elbowBind),
        elbowBind.distanceTo(wristBind)
      )
      const forward = wristBind.clone().sub(elbowBind).normalize()
      const palm = new Vector3(-d, 0, 0.18)
      palm
        .addScaledVector(forward, -palm.dot(forward))
        .normalize()
        .applyAxisAngle(forward, 0.56 * d)
      const normal = near ? direction(0.09, 0.52, -0.85) : direction(0.34, 0.27, 0.9)
      fixed[id + 2]
        .copy(frame(end, direction(0.53, 0.84, near ? -0.08 : 0.18), normal))
        .multiply(frame(wristBind, forward, palm).invert())
      fixed[finger].copy(fixed[id + 2])
      const plane = joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
      const bindPlane = elbowBind.clone().sub(socket).cross(wristBind.clone().sub(elbowBind)).normalize()
      segment(fixed[id], socket, elbowBind, bindPlane, start, joint, plane)
      segment(fixed[id + 1], elbowBind, wristBind, bindPlane, joint, end, plane)
    }
    b[1].copy(fixed[1])
    b[2].copy(fixed[2])
    for (let i = 13; i <= 26; i++) b[i].copy(fixed[i])
  }

  o.name = 'Лежащая с вишней'
  o.boundingSphere = new Sphere(root.clone(), 1.3)
  a.carrier = true
  a.restYaw = 0.08
  a.study = (t) => {
    const watch = pulse(t % 9, 0.74, 2.11, 4.18, 6.35)
    const lift = pulse(t % 9, 2.74, 3.36, 3.76, 4.55)
    return {
      fix: 0.72 * watch + 0.2 * lift,
      breath: 0.32 * lift,
      brow: 0.08 * watch + 0.2 * lift,
      part: 0.11 * watch + 0.24 * lift,
    }
  }
  const world = (p, bone, out) => out.copy(p).applyMatrix4(b[bone]).applyMatrix4(o.matrixWorld)
  const contacts = {
    cherry(out) {
      return world(cherry, hand.id + 2, out)
    },
    palm(out) {
      return world(palm, hand.id + 2, out)
    },
    perch(out, side = 1) {
      return world(perches[side < 0 ? 0 : 1], 24, out)
    },
  }
  const target = new Vector3()
  a.focusTarget = () => contacts.perch(target, 1).addScaledVector(up, 0.21)
  a.fitGround = fitGround
  fitGround()
  pose(0)
  supportedPose(w, a, (_, t) => {
    correction.copy(b[3]).invert()
    pivot(
      head,
      fixed[2],
      neck,
      0.48 + 0.029 * Math.sin(t * 0.73) + 0.047 * (a.fixation ?? 0) + 0.1 * (a.pitch ?? 0),
      0.1 + 0.27 * (a.yaw ?? 0),
      -0.028
    )
    correction.premultiply(head)
    for (let i = 3; i <= 12; i++) b[i].premultiply(correction)
    pose(t)
  })
  return contacts
}
