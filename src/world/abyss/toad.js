import { MathUtils } from 'three'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

// This portrait has no individuality pass. Slot 31 stays at identity.
const throat = 28
const hinge = [-0.011, 0.625, -0.018]

export function croak(b, t) {
  const call = pulse(t, 21.45, 21.68, 21.79, 22.04) + 0.54 * pulse(t, 22.03, 22.14, 22.2, 22.46)
  const lift = call + 0.13 * pulse(t, 5, 6, 25, 27) * (1 + Math.sin(4 * t))
  pivot(b[throat], b[2], hinge, 0.071 * lift, -0.038 * call, 0, 0, 0.002 * lift, 0.004 * lift)
}

// Work in thousandths of the sitter's units. The third coordinate is
// height off the rib cage. Both rows of toes flatten back onto the skin.
function hide(x, y, z) {
  const mottling = fb(0.16 * x + 0.07 * z, 0.12 * y)
  return color(0x15120f).lerp(color(0x51422d), MathUtils.clamp(z / 78 + 0.55 * mottling, 0, 1))
}

function limbs(f, side) {
  const leg = (rows) =>
    sweep(
      f,
      rows.map(([x, ...rest]) => [side * x, ...rest]),
      hide,
      8
    )
  const reach = side * 3
  // Fold the shank tightly back below the haunch.
  leg([
    [9, -22, 17, 6],
    [19, -23, 19, 11],
    [29, -17, 17, 12],
    [35, -9, 13, 8],
    [40, -11, 10, 6],
    [37, -22, 8, 6],
    [29, -33, 5, 4],
    [33, -37, 3, 3],
    [40, -38, 2, 2],
  ])
  leg([
    [19, 10, 16, 6],
    [30, 8, 12, 7],
    [41, 4, 8, 5],
    [44, 7, 7, 4],
    [46, 15 + reach, 4, 4],
    [48, 22 + reach, 2, 3],
  ])
  for (let i = -2; i <= 2; i++) {
    const length = 15 - 1.8 * i * i
    leg([
      [38, -38, 2, 1.9],
      [43, -39 + i * 2, 1, 1.3],
      [40 + length, -39 + i * 4, 0.55, 1.1],
      [42 + length, -39 + i * 4, 0, 0.2],
    ])
    if (i === 2) continue
    const fan = i + 0.5
    leg([
      [48, 21 + reach, 2, 1.8],
      [50 + 3 * fan, 25 + reach, 1.1, 1.4],
      [54 + 6 * fan, 33 + reach - 3 * fan, 0.55, 1.1],
      [55 + 6 * fan, 34 + reach - 3 * fan, 0, 0.2],
    ])
  }
}

export function toad(m) {
  const skin = surfaceSampler(m.shapes[0], 0.56, 0.68)
  const f = new Forms()
  for (const side of [-1, 1]) limbs(f, side)
  const trunk = f.shapes.length
  // A short, pear-shaped back narrowing at the shoulders, then flaring
  // again into a blunt snout. Pick out a few warts in old gold.
  const rows = [
    [-37, 1, 11, 1],
    [-33, 14, 13, 10],
    [-22, 21, 17, 16],
    [-8, 27, 20, 20],
    [5, 26, 21, 21],
    [14, 23, 20, 18],
    [23, 27, 21, 16],
    [34, 24, 22, 14],
    [41, 15, 23, 9],
    [44, 1, 23, 1],
  ]
  rings(
    f,
    rows.length,
    18,
    (j, a) => {
      const [y, width, z, depth] = rows[j]
      return [width * Math.sin(a), y, z + depth * Math.cos(a)]
    },
    hide
  )
  f.oval([0, 32, 12], [22, 12, 10], 0x655032, [], 12)
  for (const d of [-1, 1]) {
    for (let j = 2; j <= 5; j++) {
      const [y, width, z, depth] = rows[j]
      const a = 0.59 + 0.21 * Math.cos(2 * j + d)
      f.oval([d * width * Math.sin(a), y, z + depth * Math.cos(a)], [2, 3, 2], 0x635235, [], 6)
    }
    f.oval([d * 21, 15, 30], [6, 11, 5], hide, [0, 0, d * 0.25], 9)
    f.oval([d * 17, 33, 33], [10, 10, 8], hide, [], 10)
    f.oval([d * 18, 36, 38], [6, 5, 4], 0xc18b3d, [], 10)
    f.oval([d * 18, 36, 41.5], [4.6, 1.6, 1], 0x100e09, [], 8)
    f.oval([d * 18 - 2, 37, 42], [1.2, 1.2, 1], 0xffefbe, [], 6)
    f.oval([d * 6, 41, 30], [1.5, 2, 1], 0x110d0a, [], 6)
  }
  // This strip of the subdivided sternum is entirely on joint 2.
  // Keep every contact fixed while the throat swells and the eyes lift.
  const ramp = MathUtils.smoothstep
  f.shapes.forEach((g, j) => {
    if (j < trunk) bind(g, 2)
    else bind(g, 2, throat, (x, y, z) => ramp(y, -4, 23) * ramp(z, 0, 9))
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = -0.011 + p.getX(i) * 0.001
      const y = 0.61 + p.getY(i) * 0.001
      const h = p.getZ(i) * 0.001
      p.setXYZ(i, x + 0.15 * h, y + 0.39 * h, skin(x, y) + 0.9 * h)
    }
    g.computeVertexNormals()
    m.shapes.push(g)
  })
}
