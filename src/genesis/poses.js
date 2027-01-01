import { blessing } from './gesture.js'
import { grasp } from './grasp.js'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

const v = (...a) => new Vector3(...a)
const turn = (y, x = 0, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))
const axis = (direction, angle) => new Quaternion().setFromAxisAngle(direction.clone().normalize(), angle)
const sub = (a, b) => a.clone().sub(b)
function frame(direction, face) {
  const y = direction.clone().normalize()
  const x = y.clone().cross(face).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)))
}
function orient(a, b, c, d) {
  return frame(c, d).multiply(frame(a, b).invert())
}

export const layout = {
  adam: [239, 484, 108, 3.2],
  creator: [539, 307, 0, 3.57],
  eve: [792, 376, 40, 3.12],
}

// Coordinates of the painting crop, depth positive towards the viewer.
// Targets guide directions only. No joint is translated to stretch a limb.
export function tableau(role, rig, t = 0) {
  const { table: j } = rig
  const [x, y, z, scale] = layout[role]
  const target = (u, w, d) =>
    v(u - x, y - w, d - z)
      .divideScalar(scale)
      .add(j.Hips.rest)
  const rest = (n) => j[n].rest,
    span = (a, b) => sub(rest(b), rest(a))
  const point = (n) => j[n].point
  const adam = role === 'adam',
    eve = role === 'eve'
  const beat = blessing(t)
  const inhale = Math.sin(1.24 * t + (adam ? 0 : eve ? 1.4 : 3.7))
  const angles = adam
    ? [1.03, -0.23, 0.12, 0.76, -0.13, 0.19, 1.34, -0.25, -0.035]
    : eve
      ? [-0.48, 0.01, -0.06, -0.39, 0.045, -0.085, -0.4, 0.27, 0.178]
      : [0.04, -0.105, 0.05, 0.12, -0.08, 0.05, 0.29, 0.02, 0.01]
  const [hy, hx, hz, cy, cx, cz, fy, fx, fz] = angles
  const hips = turn(hy, hx, hz),
    chest = turn(cy, cx + 0.006 * inhale, cz)
  const answer = blessing(t - (adam ? 0.85 : eve ? 1.52 : 0))
  const head = turn(
    fy + 0.011 * Math.sin(0.65 * t) + (adam ? 0.042 : -0.024) * answer,
    fx + 0.012 * inhale + (eve ? 0.074 : adam ? -0.061 : 0.025) * answer,
    fz
  )
  const q = {
    Hips: hips,
    Spine1: hips.clone().slerp(chest, 0.42),
    Spine2: hips.clone().slerp(chest, 0.77),
    Chest: chest,
    Neck1: eve ? turn(-0.4, -0.22, -0.12) : chest.clone().slerp(head, 0.4),
    Neck2: eve ? turn(-0.4, -0.04, -0.1).slerp(head, 0.49) : chest.clone().slerp(head, 0.73),
    Head: head,
  }
  for (const side of ['Left', 'Right'])
    q[side + 'Eye'] = head
      .clone()
      .multiply(turn(adam ? 0.08 : eve ? -0.1 : 0.01, adam ? -0.08 : eve ? 0.12 : 0))
  rig.pose(q)

  function arm(side, wrist, pole, fingers, thumb, gesture) {
    const upper = side + 'Arm',
      lower = side + 'ForeArm',
      hand = side + 'Hand'
    const start = point(upper)
    const a = span(upper, lower),
      b = span(lower, hand)
    const u = a.length(),
      l = b.length()
    const ray = sub(target(...wrist), start)
    const r = Math.min(ray.length(), u + l - 0.15)
    ray.normalize()
    const height = (u * u - l * l + r * r) / (2 * r)
    const front = sub(target(...pole), start)
      .projectOnPlane(ray)
      .normalize()
    const elbow = ray
      .clone()
      .multiplyScalar(height)
      .addScaledVector(front, Math.sqrt(Math.max(0, u * u - height * height)))
    const forearm = ray.multiplyScalar(r).sub(elbow)
    const normal = elbow.clone().cross(forearm).normalize()
    const hinge = a.clone().cross(b)
    q[upper] = orient(a, hinge, elbow, normal)
    if (adam && side === 'Right') q[upper].multiply(axis(a, 0.32))
    q[lower] = orient(b, hinge, forearm, normal)
    const direction = v(...fingers).normalize()
    const radial = v(...thumb)
      .projectOnPlane(direction)
      .normalize()
    const palm = direction
      .clone()
      .cross(radial)
      .multiplyScalar(side === 'Left' ? 1 : -1)
    const across = span(hand + 'Pinky2', hand + 'Index2')
    q[hand] = orient(span(hand, hand + 'Middle2'), across, direction, radial)
    // Preserve the metacarpal fan. Direct individual phalanges around the palm.
    for (const [i, f] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
      const knuckle = hand + f
      const fan = (1.4 - i) * (gesture === 'floor' ? 0.016 : gesture === 'bless' ? 0.035 : 0.006)
      const curl =
        gesture === 'bless'
          ? [0.1 - 0.09 * beat, 0.19 - 0.11 * beat, 1.42, 1.65][i]
          : gesture === 'floor'
            ? 0.06
            : 0.23
      for (let k = 2; k <= 4; k++) {
        const key = knuckle + k
        const along = span(key, knuckle + (k === 4 ? 'End' : k + 1))
          .applyQuaternion(q[hand])
          .normalize()
        const bend = curl * [0, 0, 0.44, 1.31, 1.87][k]
        const to = direction
          .clone()
          .multiplyScalar(Math.cos(bend))
          .addScaledVector(palm, Math.sin(bend))
          .addScaledVector(radial, fan)
          .normalize()
        q[key] = new Quaternion().setFromUnitVectors(along, to).multiply(q[hand])
      }
    }
    if (gesture === 'bless')
      q[hand + 'Thumb1'] = axis(direction, (side === 'Left' ? 1 : -1) * 0.54).multiply(q[hand])
  }
  function leg(side, knee, flex, forward, outward, bend, anchor) {
    const thigh = side + 'Leg',
      shin = side + 'Shin',
      foot = side + 'Foot'
    const a = span(thigh, shin),
      b = span(shin, foot)
    const femur = sub(target(...knee), point(thigh)).setLength(a.length())
    // A single sagittal plane for both segments. The ankle follows the
    // flexion of the knee, even when viewed from above or behind.
    const front = v(...forward)
      .projectOnPlane(femur.clone().normalize())
      .normalize()
    // Only the standing figure has fixed ankle anchors beneath the robe.
    const tibia = anchor
      ? sub(target(...anchor), point(thigh))
          .sub(femur)
          .setLength(b.length())
      : femur
          .clone()
          .normalize()
          .multiplyScalar(Math.cos(flex))
          .addScaledVector(front, -Math.sin(flex))
          .multiplyScalar(b.length())
    q[thigh] = orient(a, v(0, 0, 1), femur, front)
    q[shin] = orient(b, v(0, 0, 1), tibia, front)
    // Plantar flexion is relative to the shin, with a small independent toe curl.
    q[foot] = q[shin].clone().multiply(turn(outward, bend))
    q[side + 'ToeBase'] = q[foot].clone().multiply(turn(0, eve ? 0.32 : -0.05))
  }
  if (adam) {
    arm('Right', [168, 557, 183], [150, 459, 163], [-0.72, -0.48, 0.56], [0.62, -0.3, 0.78], 'floor')
    arm('Left', [321, 475, 97.65], [284, 448, 37], [0.66, -0.67, 0.34], [-0.7, -0.3, 0.6])
    leg('Right', [355, 568, 153], 0.23, [0.64, 0.84, 0.17], 0.06, 0.8)
    leg('Left', [399, 542, 82.1], 0.5, [0.65, 0.8, 0.04], 0.12, 0.74)
  } else if (eve) {
    arm('Left', [862, 417, 49], [899, 326, 28], [0.12, -0.98, 0.14], [-0.98, -0.18, 0.1])
    leg('Right', [788, 532, 20], 0.86, [-0.84, 0.26, 0.46], 0.05, 0.17)
    leg('Left', [812, 540, 74], 1.1, [-0.87, 0.48, 0.48], -0.04, 0.45)
  } else {
    arm(
      'Right',
      [491 + 2 * beat, 233 - 5 * beat, 125 + 1.6 * beat],
      [446, 251, 41],
      [0.29 - 0.065 * beat, 0.94, 0.27 - 0.08 * beat],
      [0.93, -0.32, -0.21],
      'bless'
    )
    leg('Right', [508, 468, -12], null, [-0.21, 0, 1], -0.19, 0.04, [505, 625, -30])
    leg('Left', [583, 470, -23], null, [0.16, 0, 1], 0.01, 0.04, [585, 625, -46])
  }
  grasp({ q, arm, t, role, span, axis, v })
  rig.pose(q)
  return beat
}
