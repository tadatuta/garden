import { below, passengers } from './shelter.js'
import { roots } from './roots.js'
import { Model } from '../art.js'
import { X, Z } from '../map.js'
import { rings, sweep } from '../sculpt.js'
import { color, mix } from '../../paint.js'

// Two boats on the black lake. Each is built in its own keel frame.
// x points to the raised bow. The rudder and tiller are at the other end.
const scale = 0.95
const { sin, cos } = Math
const tar = 0x29251f
const lead = 0x625f4e
const grey = 0x7a7970
const rope = 0x4f493c
const timber =
  (hex, vertical = false) =>
  (x, y, z) => {
    const u = vertical ? y : x
    const grain = (vertical ? x : y) + 0.12 * z + 0.023 * sin(u * 4.1 + z) + 0.003 * sin(16 * u)
    return color(hex).multiplyScalar(0.94 + 0.123 * sin(173 * grain) + 0.072 * cos(58 * grain + u))
  }

function vessel(d) {
  const right = d === 1
  const length = right ? 4.05 : 3.55
  const beam = right ? 1.33 : 1.21
  const yaw = right ? 0.61 : 0.51
  const width = (t) => beam * (1 - 0.37 * t * t - 0.625 * t ** 4)
  const sheer = (t) => (right ? 0.64 : 0.57) + 0.28 * t * t + 0.13 * t ** 6
  const bottom = (t) => -0.311 + 0.149 * t ** 4
  const point = (t, level, side) => [length * t, mix(bottom(t), sheer(t), level), width(t) * side]
  function transform(x, y, z) {
    return [d * 4 + x * cos(yaw) + z * sin(yaw), y, -x * sin(yaw) + z * cos(yaw)]
  }
  return { length, width, sheer, point, transform, yaw, right }
}

// A cross-section runs around the OUTSIDE of the lapstrakes, over the
// far gunwale, then back along the ribs and inner planking. All surfaces
// roll round the far side, including the planks below the waterline.
const outside = [
  [1, 1, 0x777970],
  [0.981, 1.009, 0x52564e],
  [0.822, 0.987, 0x49483e],
  [0.711, 0.953, 0x454339],
  [0.694, 0.94, 0x25271f],
  [0.69, 0.917, 0x1e1b16],
  [0.592, 0.898, 0x4a493f],
  [0.424, 0.841, 0x34352e],
  [0.411, 0.819, 0x171b18],
  [0.392, 0.791, 0x201f1b],
  [0.222, 0.696, 0x33312a],
  [0.095, 0.54, 0x27251e],
  [0.02, 0.239, 0x1d1915],
]
const inside = [
  [1, 0.952, 0x686659],
  [0.933, 0.95, 0x37342e],
  [0.706, 0.877, 0x443927],
  [0.415, 0.762, 0x393122],
  [0.18, 0.545, 0x33291f],
  [0.094, 0.248, 0x271e17],
]
const far = (rows) => rows.map(([h, z, c]) => [h, -z, c])
const section = [...outside, ...far(outside).reverse(), ...far(inside), ...[...inside].reverse()]

function shell(m, hull) {
  const { length, point, sheer, right } = hull
  const rows = m.world.cpu ? 42 : 74
  const colours = section.map(([, , c]) => timber(c))
  rings(
    m,
    rows + 1,
    section.length,
    (j, a) => {
      const [height, side] = section[Math.round((a * section.length) / (2 * Math.PI))]
      return point((2 * j) / rows - 1, height, side)
    },
    (x, y, z, i) =>
      colours[i % section.length](x, y, z).multiplyScalar((right ? 1.19 : 0.86) * (0.73 + 0.32 * y))
  )

  // Seats and floorboards are inset. Vary each plank individually, leaving
  // a deep open well on the right just aft of the mast.
  for (let k = -4; k <= 4; k++) {
    const extent = length * (0.818 - 0.025 * k * k)
    m.box([0, -0.134, k * 0.16], [extent * 2, 0.088, 0.156], timber(k % 2 ? 0x493629 : 0x39251a))
  }
  for (const side of [-1, 1]) {
    const along = Array.from({ length: 23 }, (_, i) => point(i / 11 - 1, 1, side * 0.986))
    m.curl(
      along,
      along.map(() => 0.041),
      timber(grey),
      61,
      9
    )
    for (let k = -5; k <= 5; k++) {
      const t = k === -2 ? -0.447 : k === 2 ? 0.491 : k * 0.174
      const rib = inside.map(([h, z]) => point(t, h * 0.927 + 0.033, side * z * (0.91 + 0.038 * h)))
      m.curl(
        rib,
        rib.map(() => 0.048),
        timber(0x473e31),
        13,
        7
      )
      for (const [height, width] of [
        [0.905, 1.0],
        [0.586, 0.902],
        [0.268, 0.735],
      ]) {
        m.oval(point(t, height, side * width), [0.018, 0.018, 0.012], k % 2 ? tar : lead, [], 7)
      }
    }
    for (const t of [-1, 1]) {
      m.rod(point(t, 0.96, side * 0.12), point(t, 1.109, side * 0.12), 0.052, 0.037, tar)
    }
  }
  for (const t of [-1, 1]) {
    const lap = [0, 0.32, 0.66, 1, 1.12].map((h) => [...point(t, h, 0), 0.059 + 0.012 * h, 0.057])
    sweep(m, lap, timber(0x514c3c, true))
    m.oval(point(t, 1.122, 0), [0.08, 0.031, 0.062], grey, [], 10)
  }

  // Flatten the rail beneath the plank to the right-hand assembly.
  if (right) m.box([2.754, 0.802, 0.92472], [0.269, 0.042, 0.112], timber(0x696556), [0, 0.426, 0])
  // Narrow bow platform with rim, mast socket and coil of rope.
  for (let k = 0; k < 7; k++) {
    const t = 0.515 + 0.061 * k
    m.box([length * t, 0.388, 0], [length * 0.06, 0.092, 1.51 * hull.width(t + 0.029)], timber(0x504938))
  }
  m.box([0.465 * length, 0.454, 0], [0.139, 0.176, 1.627 * hull.width(0.465)], timber(0x3a3025))
  m.box([-0.652 * length, 0.284, 0], [0.421, 0.076, hull.width(-0.652) * 1.666], timber(0x44372b))
  for (let i = 0; i < 4; i++)
    m.ring(
      [0.71 * length, 0.452 + i * 0.029, 0.141],
      0.159 + i * 0.006,
      0.017,
      rope,
      [i * 0.011 + 1.571, 0, 0],
      20
    )

  // The broad blade hangs off the stern from two pintles. Keep the long
  // tiller attached even when walking behind the hull.
  sweep(
    m,
    [
      [-length - 0.09, -0.334, 0, 0.012, 0.012],
      [-length - 0.095, -0.268, 0, 0.254, 0.043],
      [-length - 0.14, 0.033, 0, 0.183, 0.049],
      [-length - 0.19, 0.32, 0, 0.126, 0.041],
      [-length - 0.25, sheer(-1) + 0.171, 0, 0.091, 0.043],
      [-length - 0.25, sheer(-1) + 0.179, 0, 0.002, 0.001],
    ],
    timber(0x4b473c, true),
    10
  )
  for (const h of [0.172, 0.669]) {
    m.box([-length - 0.101, h, 0], [0.356, 0.046, 0.113], lead)
    m.rod([-length - 0.115, h - 0.071, 0], [-length - 0.115, h + 0.071, 0], 0.039, 0.033, tar)
  }
  m.rod(
    [-length - 0.388, sheer(-1) + 0.105, 0],
    [-length + 1.072, 0.907, -0.38],
    0.053,
    0.026,
    timber(0x534d38)
  )
}

function rig(m, hull) {
  const { point, length, right } = hull
  const x = length * (right ? 0.565 : 0.554)
  const mast = [x + 0.37, right ? 5.41 : 4.63, -0.244]
  m.rod([x, 0.386, 0], mast, 0.087, 0.04, timber(0x59564a, true), 13)
  m.lathe(
    [x, 0.429, 0],
    [
      [0.14, 0],
      [0.132, 0.069],
      [0.108, 0.105],
      [0.086, 0.107],
    ],
    0x383933,
    12
  )
  for (let i = 0; i < 4; i++)
    m.ring([mast[0] - 0.007, mast[1] - i * 0.021, mast[2]], 0.047, 0.012, lead, undefined, 13)
  const fore = point(1, 1.071, 0)
  m.rod(mast, fore, 0.015, 0.024, tar, 7)
  for (const side of [-1, 1]) {
    for (const t of [side < 0 ? 0.211 : right ? -0.165 : -0.128, 0.771]) {
      const pin = point(t, 1, side * 0.98)
      const eye = pin.map((q, i) => mix(q, mast[i], 0.107))
      m.rod(pin, mast, 0.015, 0.009, rope, 6)
      m.rod(pin, eye, 0.015, 0.022, lead, 7)
      m.oval(eye, [0.031, 0.081, 0.029], timber(lead), [0, 0, t < 0 ? -0.51 : 0.05], 9)
      m.ring(pin, 0.049, 0.011, grey, [0, 0, 0], 12)
    }
  }
}

export function boats(w) {
  roots(w)
  below(w)
  for (const d of [-1, 1]) {
    const hull = vessel(d)
    const m = new Model(w, 1551, 524, d < 0 ? 'Лодка у лестницы' : 'Лодка под белым стволом')
    shell(m, hull)
    rig(m, hull)
    const boat = m.place(scale, hull.yaw, 0, 0)
    boat.position.x += d * scale * 4
    passengers(w, boat, hull)
    for (let i = -5; i <= 5; i++) {
      const t = i / 5
      const [x, , z] = hull.transform(t * hull.length, 0, 0)
      w.block(X(1551) + scale * x, Z(524) + scale * z, Math.max(0.321, scale * hull.width(t) * 0.973))
    }
  }
}
