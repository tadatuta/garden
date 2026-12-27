import { MathUtils, Matrix4, Vector3 } from 'three'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const throat = 28
const pouch = 29
const hinge = [-0.011, 0.625, -0.018]
const gular = new Vector3(-0.009, 0.644, 0.019)
const swelling = new Matrix4()
const charcoal = color(0x161410)
const ochre = color(0x534434)
const gold = color(0xa48759)
const bell = (x) => Math.exp(-x * x)

export function croak(b, t) {
  const call = pulse(t, 21.45, 21.68, 21.79, 22.04) + 0.54 * pulse(t, 22.03, 22.14, 22.2, 22.46)
  const lift = call + 0.13 * pulse(t, 5, 6, 25, 27) * (1 + Math.sin(4 * t))
  pivot(b[throat], b[2], hinge, 0.071 * lift, -0.038 * call, 0, 0, 0.002 * lift, 0.004 * lift)
  const spread = 0.14 * call
  const depth = 0.24 * call + 0.043 * lift
  swelling.makeScale(1 + spread, 1 + 0.062 * call, 1 + depth)
  swelling.setPosition(-gular.x * spread, -gular.y * 0.062 * call, -gular.z * depth)
  b[pouch].multiplyMatrices(b[throat], swelling)
}

// Work in thousandths of the sitter's units. The third coordinate is
// height off the rib cage. Both rows of toes flatten back onto the skin.
function hide(x, y, z) {
  const mottling = fb(0.16 * x + 0.07 * z, 0.12 * y - 0.036 * z)
  const broken = fb(0.46 * x - 0.15 * z, 0.54 * y)
  const dorsum = MathUtils.smoothstep(z, 4, 41)
  const patches = bell((Math.abs(x) - 16) / 8) * (0.51 + 0.49 * Math.cos(0.22 * y + 0.04 * x))
  return charcoal
    .clone()
    .lerp(ochre, MathUtils.clamp(0.51 * dorsum + 0.54 * mottling + 0.18 * patches, 0, 0.89))
    .lerp(gold, 0.16 * MathUtils.smoothstep(broken + 0.41 * dorsum, 0.3, 0.87))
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
  // A short back narrowing at the shoulders, then flaring into a blunt
  // snout. The glands behind the eyes rise out of the same painted skin.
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
  const sections = rows.flatMap((row, i) => {
    const a = rows[i - 1] ?? row,
      b = rows[i + 1] ?? row
    return [0, 1 / 3, 2 / 3].map((u) =>
      row.map((v, k) => v + 0.5 * ((a[k] - v) * (1 - u) ** 2 + (b[k] - v) * u ** 2))
    )
  })
  const n = m.world?.cpu ? 20 : 32
  const dyes = []
  rings(
    f,
    sections.length,
    n,
    (j, a) => {
      const [y, width, z, depth] = sections[j]
      const side = Math.sin(a)
      const crown = Math.cos(a)
      const patches = fb(0.38 * side * width, 0.34 * y)
      const gland = bell((Math.abs(side) - 0.72) / 0.16) * bell((y - 17 - 1.2 * side) / 6.3)
      const ridge = bell((Math.abs(side) - 0.28) / 0.13) * bell((y + 2) / 26)
      const flank = bell((Math.abs(side) - 0.93) / 0.18) * bell((y + 12) / 15)
      const d = 0.91 * ridge + 2.85 * gland + patches * 2.1
      const x = side * (width + 1.17 * flank)
      const h = z + crown * (depth + d * Math.max(0, crown))
      dyes.push(hide(x, y, h).lerp(gold, 0.19 * gland * Math.max(0, crown) + 0.092 * ridge))
      return [x, y, h]
    },
    (_x, _y, _z, i) => dyes[i]
  )
  const sac = f.oval(
    [0, 31.5, 12.7],
    [20.8, 12.5, 11],
    (x, y, z) => hide(x, y, z).lerp(gold, 0.16 * MathUtils.smoothstep(y, 20, 39) * bell(x / 16)),
    [],
    m.world?.cpu ? 14 : 22
  )
  f.curl(
    [
      [-20, 35, 24],
      [-13, 39, 28.7],
      [-5, 43.4, 27.1],
      [4, 43.6, 27],
      [12, 40, 28.3],
      [20, 35, 24],
    ],
    [0.25, 0.54, 0.61, 0.54, 0.25],
    0x1d1711,
    16,
    6
  )
  for (const d of [-1, 1]) {
    f.oval([d * 17.5, 32.8, 32.1], [9.7, 9.6, 7.6], hide, [0, d * 0.13, 0], 16)
    f.oval([d * 18, 36, 37.7], [6.5, 5.4, 4.2], 0x3a3024, [0, d * 0.17, 0], 12)
    f.oval([d * 18, 36.2, 39], [5.3, 4.3, 3.2], 0x957444, [0, d * 0.17, 0], 14)
    f.oval([d * 18, 36.2, 41.8], [4.1, 1.35, 0.9], 0x15110f, [0, d * 0.16, -d * 0.08], 10)
    f.oval([d * 18 - 1.7, 37.7, 42], [1, 0.93, 0.69], 0xcab792, [], 7)
    f.oval([d * 6, 41, 30], [1.5, 2, 1], 0x110d0a, [], 6)
  }
  // This strip of the subdivided sternum is entirely on joint 2.
  // Keep every contact fixed while the throat swells and the eyes lift.
  const ramp = MathUtils.smoothstep
  f.shapes.forEach((g, j) => {
    if (j < trunk) bind(g, 2)
    else if (g === sac) bind(g, 2, pouch, (_x, y, z) => ramp(y, 17, 35) * ramp(z, 0, 12))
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
