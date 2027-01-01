import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { expression } from './acting.js'
import { terrainY } from './grove.js'
import { height, X, Z } from './map.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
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

// Tile 203. Short ochre locks turn behind the pale ear. The raised arm
// hides the lower face, so continue the cool half-tone below the eye.
function portrait(w, o, face, ankle) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (d) => Math.exp(-d * d)
  const shadow = (j, y) => {
    if (j >= 16 && j <= 18) return 0.14
    if (j >= 22 && j <= 24) return 0.19 * smoothstep(y, ankle[1], ankle[1] + 0.46)
    return 0
  }
  let browSeen = false
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    const k = joints.getY(i)
    if (k === 9) browSeen = true
    const r = tint.getX(i),
      g = tint.getY(i),
      b = tint.getZ(i)
    p.fromBufferAttribute(position, i)
    // The neck uses the same head/chest blend as the hair, before the portrait.
    if (j < 3 || j > 12 || (j === 3 && k === 2 && !browSeen)) {
      // The far arm and the upright thigh are in the shadow of the near pair.
      const far = MathUtils.lerp(shadow(j, p.y), shadow(k, p.y), joints.getZ(i) / 255)
      const shade = 1 - far - 0.14 * (1 - smoothstep(p.z, -0.125, 0.024))
      tint.setXYZ(i, r * shade * 0.94, g * shade * 1.036, b * (shade + 0.31 * far) * 1.08)
      if (j === 24) {
        // Lift the toes beyond the perch, leaving the instep under both claws.
        const reach = Math.max(0, p.z - ankle[2] - 0.083)
        position.setY(i, p.y + 0.32 * reach * smoothstep(reach, 0, 0.085))
      }
      continue
    }
    p.applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const temple = smoothstep(Math.abs(x), 0.38, 0.66)
    const front = smoothstep(z, 0.15, 0.59)
    if (j === 3 && k === 2) {
      const turn = temple * smoothstep(-y, -0.42, 0.27) * smoothstep(z, -0.65, 0.12)
      const tip = smoothstep(-y, 0.22, 2.8)
      const curl = Math.sin(5 * y + 5 * z + 1.7 * Math.sin(5 * x))
      const crest = front * bell((y - 0.6) / 0.22)
      p.x *= 1 - 0.39 * tip - 0.13 * turn + 0.036 * curl
      p.y += 0.8 * Math.max(0, -y - 0.11) + 0.18 * turn + 0.084 * crest + 0.032 * tip * curl
      p.z += 0.42 * tip - 0.53 * turn - 0.082 * crest + 0.036 * curl
      joints.setZ(i, 0)
      const light = 0.48 + 0.37 * smoothstep(y, -0.9, 1) + 0.084 * curl
      tint.setXYZ(i, r * light, g * light * 1.08, b * light * 1.16)
    } else {
      const socket = front * bell((Math.abs(x) - 0.26) / 0.22) * bell((y - 0.042) / 0.133)
      const cheek = front * bell((Math.abs(x) - 0.38) / 0.23) * bell((y + 0.19) / 0.13)
      // In portrait.js the ear follows the brow. Release its helix from
      // the offset which tucks it under the long hair of the shared head.
      const ear = browSeen && j === 3 && k === 3 ? temple : 0
      p.x += Math.sign(x) * 0.079 * ear + 0.032 * x * cheek
      p.y += 0.13 * (y + 0.09) * ear
      p.z += 0.022 * cheek - 0.016 * socket
      const light = 0.96 - 0.22 * socket - 0.09 * cheek + 0.11 * ear
      tint.setXYZ(i, r * (light - 0.07 * cheek), g * light * 1.07, b * (1.14 * light + 0.17 * socket))
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

export function offerCherry(w, o) {
  const a = o.actor
  const { b, body } = a
  portrait(w, o, body.face, body.legs[1].ankle)
  b[27].elements.splice(0, 4, 0.27, -0.12, -0.33, -0.08)
  b[30].fromArray([
    0.11, -0.28, 0.21, 0.27, 0.21, 0.19, -0.17, 0.07, 0.15, 0, 0.04, 0.13, -0.23, -0.31, 0.09, -0.17,
  ])
  b[31].elements.splice(0, 4, -0.12, 0.23, 0.14, -0.19)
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
  const hand = body.arms[0]
  const handAlong = vector(hand.wrist).sub(vector(hand.elbow)).normalize()
  const handIn = new Vector3(-hand.d, 0, 0.18)
  handIn
    .addScaledVector(handAlong, -handIn.dot(handAlong))
    .normalize()
    .applyAxisAngle(handAlong, 0.56 * hand.d)
  const palm = vector(hand.wrist).addScaledVector(handAlong, 0.064).addScaledVector(handIn, 0.021)
  const cherry = vector(hand.wrist).addScaledVector(handAlong, 0.093).addScaledVector(handIn, 0.087)
  const lifted = body.legs[1]
  const ankle = vector(lifted.ankle)
  // On the painting the dark bird meets the top of the raised foot.
  // The seam with the shin leaves unused ankle vertices in the buffer.
  // Only pick points on the visible, rigid part of the instep.
  const used = new Uint8Array(position.count)
  for (const i of o.geometry.index.array) used[i] = 1
  const dorsal = sample((j, k, p) => j === 24 && k === 24 && p.y > ankle.y - 0.026)
  const perches = [-1, 1].map((d) => {
    const targetX = ankle.x + 0.034 * d
    const targetZ = ankle.z + 0.2
    const contact = new Vector3()
    let minimum = Infinity
    for (const i of dorsal) {
      if (!used[i]) continue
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
    pivot(fixed[2], fixed[1], root.toArray(), 0.29, 0.013, 0.015)
    o.updateMatrixWorld(true)
    // The folded thigh extends below the rigid sacrum.
    o.position.y += 0.044 - gap(back)
    o.updateMatrixWorld(true)
    inverse.copy(o.matrixWorld).invert()
    const nearLeg = body.legs[0]
    const base = vector(nearLeg.ankle)
    const foot = fixed[21]
    const end = local(3.12, 0.12, 6.51)
    foot
      .copy(frame(end, direction(0.985, -0.296, 0.17), direction(0.17, 0, -0.985)))
      .multiply(frame(base, toe, side).invert())
    const raise = up
      .clone()
      .applyMatrix4(inverse)
      .sub(point.setFromMatrixPosition(inverse))
      .multiplyScalar(0.005 - gap(sole))
    foot.setPosition(point.setFromMatrixPosition(foot).add(raise))
  }

  function pose(t) {
    const beat = t % 9
    const intake = pulse(beat, 2.62, 3.24, 3.64, 4.43)
    const lift = 0.012 * Math.sin((beat * 2 * Math.PI) / 9) + 0.019 * intake
    const reach = pulse(beat, 1.16, 2.98, 3.47, 4.82)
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
      const end = local(
        2.56 + lift + 0.04 * reach,
        (near ? 1.49 : 1.455) + lift + 0.063 * reach,
        near ? 6.5 : 6.145
      )
      const joint = bend(
        start,
        end,
        direction(near ? -0.46 : -0.8, near ? -0.1 : -0.2, near ? 0.65 : -0.6),
        socket.distanceTo(elbowBind),
        elbowBind.distanceTo(wristBind)
      )
      const forward = wristBind.clone().sub(elbowBind).normalize()
      const palm = new Vector3(-d, 0, 0.18)
      palm
        .addScaledVector(forward, -palm.dot(forward))
        .normalize()
        .applyAxisAngle(forward, 0.56 * d)
      const normal = direction(0.09, 0.52, 0.85 * d)
      const along = direction(0.53, 0.84, 0.08 * d)
      // The far hand cups the cherry with the thumb pad. Roll it in
      // as the wrist opens, keeping the knuckles clear of the fruit.
      if (!near) normal.applyAxisAngle(along, 0.142)
      fixed[id + 2]
        .copy(frame(end, along, normal))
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
    foot: o,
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
  const gaze = new Vector3()
  const view = new Matrix4()
  // Let the near shoulder glide over the ribs as she offers the cherry.
  // Rotate around the wrist so the fruit follows the same arc.
  const glide = [0, 0.09, 0.008, 0.078]
  supportedPose(
    w,
    a,
    (_, t, eye) => {
      pose(t)
      const beat = t % 9
      const watch = pulse(beat, 0.43, 1.16, 3.62, 4.78)
      const follow = pulse(beat, 0.73, 1.91, 3.86, 5.54)
      const flutter = pulse(beat, 3.28, 3.55, 3.71, 4.18)
      const elapsed = t - (a.noticedAt ?? -10)
      const glance = pulse(elapsed, 0.04, 0.28, 1.13, 2.06)
      const turn = pulse(elapsed, 0.18, 0.76, 1.24, 2.21)
      const pitch = 0.656 - 0.089 * follow + 0.045 * flutter
      const yaw = 0.165 + 0.175 * follow
      const roll = -0.036 + 0.057 * flutter
      pivot(b[3], b[2], neck, pitch, yaw, roll)
      view.multiplyMatrices(o.matrixWorld, b[3]).multiply(body.face.frame).invert()
      contacts.cherry(gaze).lerp(a.focusTarget(), watch)
      if (glance) gaze.lerp(eye, glance)
      gaze.applyMatrix4(view)
      const across = MathUtils.clamp(Math.atan2(gaze.x, gaze.z), -0.76, 0.76)
      const high = MathUtils.clamp(Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.71, 0.71)
      pivot(b[3], b[2], neck, pitch - 0.26 * turn * high, yaw + 0.31 * turn * across, roll)
      const cue = a.study(t)
      expression(
        b,
        body.face,
        blink(t, a.id),
        across,
        high,
        cue.brow + 0.21 * glance,
        0.063 * watch - 0.09 * flutter,
        0.043 + cue.part,
        0.23 - 0.16 * watch + 0.26 * flutter
      )
    },
    glide
  )
  return contacts
}
