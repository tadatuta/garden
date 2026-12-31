// Lower crossing, museum image (32810,2640)–(33160,2940). Work in mm.
// The fork at the upper end and the long strokes above and behind the
// figure survive in silhouette. Their depth and attachments are inferred.
import { Quaternion, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { riverFace } from '../riverFaces.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'

const point = (p) => new Vector3(...p)
const ash = color(0x948274)
const cloth = (x, y, z) =>
  color(0x302827)
    .lerp(ash, 0.07 + 0.07 * Math.sin(0.31 * z + 0.09 * x + 0.04 * y))
    .multiplyScalar(0.81 + 0.37 * fb(0.074 * z + 0.04 * x, 0.021 * y))
const leather = (x, y, z) =>
  color(0x2e211d).multiplyScalar(0.79 + 0.33 * fb(0.05 * x + 0.06 * y, 0.13 * z))
const iron = (x, y, z) => color(0x211e21).lerp(ash, 0.09 + 0.16 * fb(0.11 * x + 0.036 * y, 0.1 * z))
const hip = [13, 205, 0]
const neck = [-85, 353, -6]
const grip = [-180, 286, 44]
const axis = point([1, 0.584, 0.5]).normalize()
const shaft = (t) => point(grip).addScaledVector(axis, t).toArray()

function trunk(m) {
  const n = m.world.cpu ? 12 : 24
  const g = sweep(
    m,
    [
      [18, 168, 0, 0, 0],
      [18, 176, 0, 38, 35],
      [17, 182, 0, 52, 46],
      [...hip, 54, 53],
      [9, 225, 0, 49, 49],
      [2, 241, 0, 42, 42],
      [-4, 256, 0, 45, 42],
      [-14, 279, -1, 51, 46],
      [-25, 298, -2, 56, 49],
      [-40, 316, -4, 59, 48],
      [-57, 327, -5, 66, 42],
      [-68, 337, -6, 56, 33],
      [-77, 345, -6, 35, 25],
      [...neck, 24, 23],
      [-105, 369, -6, 21, 19],
      [-117, 378, -6, 0, 0],
    ],
    cloth,
    n,
    [-1, 0, 0.3]
  )
  modelTrunk(g, n, { hip: 3, chest: 10, reach: 0.23, strength: 0.85 })
  bind(g, 1, 2, (_, y) => (y - 215) / 89)
  const trailing = [46, 200, -11]
  const fold = sweep(
    m,
    [
      [22, 233, 0, 9, 12],
      [...trailing, 14, 18],
      [71, 158, -12, 9, 11],
      [112, 98, -14, 6, 7],
      [150, 59, -21, 3, 4],
      [192, 30, -18, 0.4, 0.6],
    ],
    cloth,
    m.world.cpu ? 6 : 10
  )
  bind(fold, 1, 5, (_, y) => (205 - y) / 99)
  return trailing
}

function profile(m) {
  const start = m.shapes.length
  riverFace(m, 0x4c3428, 0x211b1a, -0.6)
  placeParts(m, start, [-119, 375, -7], [0.45, -1.33, 0], [342, 342, 342])
  m.oval([-116, 398, -9], [51, 33, 41], iron, [0, 0, 0.39], 20)
  m.oval([-124, 389, -8], [58, 5, 44], iron, [0, 0, 0.39], 20)
  m.oval([-92, 420, -9], [11, 18, 10], iron, [0, 0, -0.16], 12)
  assign(m, start, 3)
  const root = [-128, 414, -7]
  for (const d of [-1, 1]) {
    const stroke = m.curl(
      [
        root,
        [-125 + d * 9, 472, 6 * d],
        [-103 + d * 12, 531, 17 * d],
        [-60 + d * 14, 577, 21 * d],
        [-11 + d * 27, 598, 26 * d],
      ],
      [2, 2.5, 3.6, 4.6, 0.3],
      cloth,
      18,
      6
    )
    bind(stroke, 3, 4, (_, y) => (y - 417) / 108)
  }
  return root
}

// The forward shoe rests flat, the back heel rises off the plank. Flatten
// the underside in the plane of the actual tread, including the toe pad.
function shoe(m, slope, rear) {
  const z = rear ? 48 : -42
  const rows = rear
    ? [
        [26, 0, 5, 5],
        [31, 13, 15, 0],
        [43, 17, 20, 0],
        [54, 16, 32, 0],
        [63, 15, 54, 5],
        [76, 16, 69, 23],
        [88, 14, 64, 36],
        [96, 0, 54, 54],
      ]
    : [
        [-118, 0, 7, 7],
        [-113, 13, 14, 0],
        [-93, 18, 19, 0],
        [-77, 16, 26, 0],
        [-63, 15, 38, 2],
        [-48, 16, 39, 0],
        [-33, 14, 27, 0],
        [-30, 0, 14, 14],
      ]
  bind(
    rings(
      m,
      rows.length,
      m.world.cpu ? 8 : 16,
      (j, a) => {
        const [x, w, top, bottom] = rows[j]
        const t = Math.max(0, 0.4 + 0.6 * Math.sin(a))
        return [x, x * slope + bottom + (top - bottom) * t, z - w * Math.cos(a)]
      },
      leather
    ),
    0
  )
  return rear ? [74, 49 + slope * 74, z] : [-51, 25 - slope * 51, z]
}

// Rotate the two bones onto the triangle between the moving socket and
// the fixed shoe or gripped shaft. Choose the bend from the painted pose.
function hinge(start, joint, end, id, parent, target) {
  const a = point(start),
    b = point(joint),
    c = point(end)
  const upper = b.clone().sub(a),
    lower = c.clone().sub(b)
  const u = upper.lengthSq(),
    l = lower.lengthSq()
  upper.normalize()
  lower.normalize()
  const from = new Vector3(),
    to = new Vector3(),
    along = new Vector3(),
    out = new Vector3()
  const bend = new Vector3(),
    q = new Quaternion(),
    delta = new Vector3()
  function bone(matrix, p, dir, x, y) {
    q.setFromUnitVectors(dir, delta.subVectors(y, x).normalize())
    matrix.makeRotationFromQuaternion(q).setPosition(delta.copy(p).applyQuaternion(q).negate().add(x))
  }
  return (bones) => {
    from.copy(a).applyMatrix4(bones[parent])
    to.copy(c).applyMatrix4(bones[target])
    const distance = along.subVectors(to, from).length()
    along.divideScalar(distance)
    const t = (u - l + distance * distance) / (2 * distance)
    out.subVectors(b, from).projectOnPlane(along).normalize()
    bend
      .copy(from)
      .addScaledVector(along, t)
      .addScaledVector(out, Math.sqrt(Math.max(0, u - t * t)))
    bone(bones[id], a, upper, from, bend)
    bone(bones[id + 1], b, lower, bend, to)
  }
}

function limb(m, start, joint, end, id, arm) {
  const n = m.world.cpu ? 8 : 14
  const [parent, target] = arm ? [2, 6] : [1, 0]
  // Ease each sleeve or hose around the joint. Its outside describes
  // a broad curve, even at the acute bend of the loaded back knee.
  const r = arm
    ? [0, 22, 24, 20, 18, 17, 16, 17, 18, 18, 14, 11, 12]
    : [0, 29, 34, 30, 26, 24, 23, 21, 20, 22, 16, 13, 12]
  const enter = blend(start, joint, 0.68)
  const leave = blend(joint, end, 0.32)
  const rows = [-0.17, 0, 0.16, 0.43, 0.68, 0.84, 1, 1.16, 1.32, 1.46, 1.74, 1.91, 2].map((t, i) => {
    const k = (t - 0.68) / 0.64
    const centre =
      t < 0.68
        ? blend(start, joint, t)
        : t > 1.32
          ? blend(joint, end, t - 1)
          : blend(blend(enter, joint, k), blend(joint, leave, k), k)
    return [...centre, r[i], r[i] * 0.92]
  })
  const g = sweep(m, rows, arm ? cloth : leather, n)
  // Across the inside of a tightly folded sleeve, span the crease
  // directly. A full circular section here would turn back on itself.
  if (arm) {
    const p = g.attributes.position
    const inside = point(start).add(point(end)).multiplyScalar(0.5).sub(point(joint)).normalize()
    const read = (i) => new Vector3().fromBufferAttribute(p, i)
    for (let i = 0; i < n; i++) {
      const direction = read(6 * n + i)
        .sub(point(rows[6]))
        .normalize()
      const amount = Math.min(1, Math.max(0, 2 * direction.dot(inside)))
      const a = read(2 * n + i),
        b = read(10 * n + i)
      for (let row = 3; row < 10; row++) {
        const k = row * n + i
        const v = read(k).lerp(a.clone().lerp(b, (row - 2) / 8), amount)
        p.setXYZ(k, v.x, v.y, v.z)
      }
    }
  }
  modelJoint(g, n, 6, !arm)
  chain(g, n, [parent, id, id + 1, target], [0.04, 0.33, 0.67, 1])
  return hinge(start, joint, end, id, parent, target)
}

function staff(m) {
  const start = m.shapes.length
  m.rod(shaft(-258), shaft(805), 6.1, 6.8, leather, 12)
  for (const t of [-249, 535, 694, 768]) m.rod(shaft(t - 14), shaft(t + 14), 8.8, 8.3, iron, 10)
  const tip = shaft(831)
  m.rod(shaft(781), tip, 12, 10, iron, 12)
  const [x, y, z] = tip
  m.curl(
    [shaft(814), [x + 17, y + 11, z + 7], [x + 41, y - 17, z + 14], [x + 8, y - 33, z + 7], shaft(822)],
    [7, 9, 8, 7, 7],
    iron,
    20,
    9
  )
  m.curl(
    [
      [x + 8, y - 33, z + 7],
      [x + 6, y - 66, z + 8],
      [x + 36, y - 48, z + 14],
    ],
    [7, 10, 0.5],
    iron,
    11,
    8
  )
  assign(m, start, 6)
}

// The wrist, thumb and fingers use the same radial frame as the wood,
// with opposite thumb sides. No independent follow motion at either palm.
function grasp(m, t, elbow, side) {
  const centre = point(shaft(t))
  const radial = point(elbow).sub(centre).projectOnPlane(axis).normalize()
  const around = axis.clone().cross(radial).multiplyScalar(side)
  const at = (x, y, z) =>
    centre
      .clone()
      .addScaledVector(axis, x)
      .addScaledVector(radial, y)
      .addScaledVector(around, z)
      .toArray()
  const start = m.shapes.length
  const wrist = at(0, 26, 0)
  sweep(
    m,
    [
      [...at(0, 31, 0), 10, 10],
      [...wrist, 11, 10],
      [...at(0, 17, 1), 15, 10],
      [...at(0, 12, 3), 16, 6],
      [...at(0, 9, 5), 12, 1],
    ],
    leather,
    m.world.cpu ? 8 : 14,
    around.toArray()
  )
  for (let i = 0; i < 4; i++) {
    const x = side * (i - 1.5) * 7
    m.curl(
      [at(x, 14, 5), at(x, 7, 9), at(x, -2, 9.4), at(x, -9, 4), at(x, -9, -3)],
      [3.8, 3.9, 3.5, 3.4, 2.9],
      leather,
      12,
      7
    )
  }
  m.curl(
    [at(6 * side, 19, -5), at(11 * side, 9, -9), at(10 * side, 0, -10), at(3 * side, -7, -7)],
    [6, 5.4, 4.1, 3.2],
    leather,
    12,
    7
  )
  assign(m, start, 6)
  return wrist
}

export function staffBeam(w, span) {
  const m = new Model(w, (span.left + span.right) / 2, span.v, 'Человек с древком на нижней балке')
  const trailing = trunk(m)
  const root = profile(m)
  staff(m)
  const low = [-122, 221, -36],
    high = [1, 268, 107]
  const joints = [
    limb(m, [-2, 207, -28], [-110, 129, -43], shoe(m, span.slope, false), 7, false),
    limb(m, [29, 207, 28], [-41, 103, 49], shoe(m, span.slope, true), 9, false),
    limb(m, [-82, 312, -49], low, grasp(m, 0, low, -1), 11, true),
    limb(m, [-35, 332, 34], high, grasp(m, 141, high, 1), 13, true),
  ]
  const dx = -0.19
  const o = m.place(0.001, 0, 0, span.y + dx * span.slope)
  o.position.x += dx
  o.material = w.flesh
  return attach(
    w,
    o,
    ({ b }, time) => {
      const t = time % 18
      const breath = Math.sin((TAU * t) / 4.5)
      const sway = pulse(t, 5.1, 6.83, 7.05, 8.73) - 0.42 * pulse(t, 7.6, 8.65, 8.9, 11.17)
      const catchUp = pulse(t, 6.28, 7.1, 7.43, 9.23) - 0.35 * pulse(t, 8.28, 9.19, 9.47, 11.9)
      const peer = pulse(t, 1.1, 2.76, 3.17, 5.26) + pulse(t, 12, 13.84, 14.69, 16.98)
      pivot(b[1], b[0], hip, 0.036 * sway, 0, 0.018 * breath, -5 * sway, -9 * sway, 9 * sway)
      pivot(b[2], b[1], hip, 0.046 * sway, 0.085 * sway, 0.04 * sway - 0.028 * breath)
      pivot(b[3], b[2], neck, -0.087 * catchUp, 0.21 * peer, 0.14 * peer - 0.08 * catchUp)
      pivot(b[4], b[3], root, -0.083 * catchUp, 0, 0.053 * Math.sin((TAU * t) / 3))
      pivot(b[5], b[1], trailing, 0.09 * catchUp, 0.07 * breath, -0.056 * sway)
      pivot(
        b[6],
        b[2],
        grip,
        -0.062 * catchUp,
        -0.048 * catchUp,
        -0.137 * catchUp + 0.02 * breath,
        0,
        -6 * catchUp,
        3 * breath
      )
      for (const solve of joints) solve(b)
    },
    { key: 'staff-beam' }
  )
}
