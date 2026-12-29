import { BoxGeometry, ExtrudeGeometry, Path, Shape, Vector3 } from 'three'
import { color, fb } from '../../paint.js'

// Local unit = half the gable width. The pose origin is at the centre
// of the boards, not on the bright wall at the back of the room.
export const loft = { u: 1454, v: 178, b: 1.18, d: 1.67, h: 3.52, yaw: -0.071 }
const coal = 0x181518
const burnt = (x, y, z) => color(0x271d1b).multiplyScalar(0.62 + 0.56 * fb(x * 7 + y, 32 * y + 2 * z))
const light = (x, y, z) =>
  color(0xfddc81).lerp(color(0xdf8e35), 0.39 * fb(x * 12, y * 11) + 0.11 * Math.sin(23 * x + 28 * y))

export function landing(high) {
  const { b, d, h } = loft
  return new Vector3(high ? 0 : -0.81 * b, h + (high ? 0.38 : -1.17) * b, d + (high ? 0.36 : 1.03) * b)
}

// Cut the bevel into the edge of each board. Keep the centre of the
// tread level. The grain curves around the dark heart of a knot.
function plank(m, centre, width, thick, depth, i) {
  const g = new BoxGeometry(width, thick, depth, m.world.cpu ? 6 : 13, 1, m.world.cpu ? 4 : 10)
  const p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j)
    if (Math.abs(z) < 0.49 * depth) p.setZ(j, (z * (depth - 0.009)) / (depth * (m.world.cpu ? 0.5 : 0.8)))
    if (y > 0 && Math.abs(z) > 0.49 * depth) {
      p.setY(j, y - 0.003 - 0.0015 * Math.cos(x * 15 + i * 9))
    }
  }
  const knot = 0.18 * Math.sin(i * 11 + 1)
  const timber = (x, y, z) => {
    const drift = Math.hypot(x / width - knot, (1.15 * z) / depth)
    const swirl = Math.exp(-18 * drift * drift)
    const stain = fb(x * 3 + i * 31, (z / depth) * 8 + 0.39 * swirl)
    const edge = Math.abs(z) > 0.49 * depth
    return color(0x48382a).multiplyScalar(
      (0.48 + 0.57 * stain + 0.13 * Math.sin(i * 8) - 0.27 * swirl) * (edge ? 0.28 : y < 0 ? 0.34 : 1)
    )
  }
  m.ink(g, timber)
  g.translate(...centre.toArray())
}
// The sill is cut through both faces. The light source is inside the
// chamber, so approaching either side reveals a brick return and shadow.
export function roundRoom(m) {
  const { b, d, h } = loft
  const shape = new Shape()
  shape.moveTo(-b, h)
  shape.lineTo(b, h)
  for (const side of [1, -1]) {
    for (let j = 0; j < 5; j++) {
      const i = side > 0 ? j : 4 - j
      const x = side * b * (1 - 0.16 * i)
      shape.lineTo(x, h + 0.43 * b * (side > 0 ? i : i + 1))
      shape.lineTo(x, h + 0.43 * b * (side > 0 ? i + 1 : i))
    }
  }
  shape.closePath()
  const cy = h + 0.704 * b
  const hole = new Path()
  hole.absellipse(0, cy, 0.38 * b, 0.435 * b, 0, 2 * Math.PI, true)
  shape.holes.push(hole)
  const depth = d + 0.145
  const g = new ExtrudeGeometry(shape, {
    depth: 2 * depth,
    bevelEnabled: false,
    curveSegments: m.world.cpu ? 14 : 22,
  })
  g.translate(0, 0, -depth)
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  m.ink(g, burnt)
  // The narrow strip of angled masonry around the light also returns
  // inside the throat. No strut crosses the figure on the landing.
  for (const side of [-1, 1]) {
    const z = side * depth
    const rim = m.ring([0, 0, 0], 0.41, 0.029, 0x352825, [0, 0, 0], 40)
    rim.scale(b, b * 1.144, b).translate(0, cy, z)
    m.luminous(m.oval([0, cy, z - side * 0.36 * b], [0.417 * b, 0.475 * b, 0.025], light, [], 32))
    for (let i = 0; i < 5; i++) {
      const x = (0.88 - 0.16 * i) * b
      for (const sign of [-1, 1])
        m.box([sign * x, h + (i + 1) * 0.43 * b, z], [0.246 * b, 0.055, 0.134], coal)
    }
  }
  // Two sockets on the lower roof hold the ladder clear of the masonry.
  const top = landing(true),
    foot = landing(false)
  const box = (p, sz, dye) =>
    m.box(
      p.toArray(),
      sz.map((v) => v * b),
      dye
    )
  const offset = (p, x, y, z) => p.clone().addScaledVector(new Vector3(x, y, z), b)
  for (let i = 0; i < 4; i++) {
    plank(m, offset(top, 0, -0.025, 0.02 - 0.1 * i), 0.64 * b, 0.05 * b, 0.099 * b, i)
    plank(m, offset(foot, -0.406, -0.034, 0.106 - i * 0.28), 1.55 * b, 0.068 * b, 0.279 * b, i + 4)
  }
  for (const x of [-1.035, -0.38, 0.25]) {
    m.rod(
      offset(foot, x, -0.072, 0.095).toArray(),
      offset(foot, Math.max(x, -0.113), -0.91, -1.055).toArray(),
      0.046,
      0.066,
      coal
    )
    box(offset(foot, x, -0.106, -0.31), [0.067, 0.09, 1.17], coal)
  }
  const high = offset(top, -0.18, -0.014, 0.065),
    low = offset(foot, 0, 0.018, 0.012)
  for (const sign of [-1, 1]) {
    const a = offset(low, 0.115 * sign, 0, 0),
      c = offset(high, 0.115 * sign, 0, 0)
    m.rod(a.toArray(), c.toArray(), 0.019 * b, 0.015 * b, 0x332825, 9)
  }
  for (let j = 1; j <= 10; j++) {
    const at = low.clone().lerp(high, j / 11)
    m.rod(
      offset(at, -0.119, 0, 0).toArray(),
      offset(at, 0.119, 0, 0).toArray(),
      0.011 * b,
      0.012 * b,
      0x493626,
      8
    )
  }
}
