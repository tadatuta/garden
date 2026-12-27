import { BufferAttribute, CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { terrainY } from '../grove.js'
import { X, Z, base } from '../map.js'
import { chain, pulse } from '../rig.js'
import { rings } from '../sculpt.js'
import { catches, plunges } from '../cycle.js'

const { smoothstep } = MathUtils
// Centre of each transverse fold, then half its span in Z, shear in X
// and drop in Y. The web twists from the lap to the back of the mirror.
// Its two faces turn into each other at the selvedges.
const rows = [
  [-1.18, 9.01, 0.39, 0.46, 0, -0.055],
  [-1.58, 8.9, 0.43, 0.69, 0, -0.024],
  [-2.01, 8.865, 0.56, 0.735, -0.031, -0.021],
  [-2.42, 8.756, 0.773, 0.898, -0.104, -0.021],
  [-2.81, 8.636, 0.866, 1.011, -0.138, -0.106],
  [-3.176, 8.441, 0.856, 0.976, -0.084, -0.13],
  [-3.35, 8.11, 0.865, 0.948, -0.021, -0.092],
  [-3.424, 7.529, 0.921, 0.851, 0.219, -0.01],
  [-3.452, 6.31, 1.047, 0.732, 0.329, 0.016],
  [-3.672, 4.91, 1.229, 0.628, 0.455, 0.038],
  [-3.836, 3.3, 1.314, 0.569, 0.485, -0.064],
  [-3.991, 2.52, 1.263, 0.581, 0.336, -0.114],
  [-4.127, 2.138, 1.207, 0.612, 0.177, -0.076],
  [-4.258, 1.931, 1.144, 0.607, 0.07, -0.014],
  [-4.43, 1.882, 1.159, 0.59, 0.032, -0.005],
  [-4.686, 1.893, 1.184, 0.601, -0.028, -0.034],
  [-4.949, 1.794, 1.196, 0.624, -0.093, -0.063],
  [-5.134, 1.5, 1.222, 0.649, -0.084, -0.068],
  [-5.266, 0.953, 1.24, 0.714, -0.105, -0.022],
  [-5.468, 0.382, 1.239, 0.739, -0.052, -0.063],
  [-5.812, 0.129, 1.267, 0.793, -0.023, 0.021],
  [-6.351, 0.048, 1.286, 0.795, -0.102, 0.033],
  [-6.947, 0.041, 1.329, 0.861, -0.137, 0.02],
]
// Follow the two visible edges inside the 864 x 1728 fabric crop.
// Source coordinates relative to the 570-pixel-wide throne study.
const strip = [
  [193, 270, 281],
  [208, 264, 280],
  [230, 256, 287],
  [265, 246, 298],
  [282, 240, 298],
  [315, 225, 289],
  [360, 209, 275],
  [396, 191, 260],
  [433, 169, 239],
  [460, 154, 222],
  [475, 141, 211],
  [493, 138, 185],
]
function weave(g, sides, count) {
  const attr = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let j = 0; j <= count; j++) {
    const row = (j * (rows.length - 1)) / count
    const y = row < 5 ? 222 - 5.8 * row : row < 14 ? 193 + (row - 5) * (300 / 9) : 493 - (row - 14) * 25
    let k = 1
    while (k < strip.length - 1 && strip[k][0] < y) k++
    const [a, l, r] = strip[k - 1],
      [b, left, right] = strip[k]
    const t = (y - a) / (b - a)
    for (let i = 0; i < sides; i++) {
      const u = 0.5 - Math.abs(i / sides - 0.5)
      const x = MathUtils.lerp(l, left, t) * (1 - 2 * u) + MathUtils.lerp(r, right, t) * 2 * u
      const gain = 0.53 + 0.14 * smoothstep(row, 4, 6) * (1 - smoothstep(row, 13, 16))
      attr.setXYZ(j * sides + i, (1536 + 5 * x - 660) / 2400, 1 - (5 * y - 870) / 1728, gain)
    }
  }
  g.setAttribute('art', attr)
}
export function silk(m) {
  const { cpu, ground } = m.world
  const path = new CatmullRomCurve3(
    rows.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'catmullrom'
  )
  const span = new CatmullRomCurve3(
    rows.map((q) => new Vector3(...q.slice(3))),
    false,
    'catmullrom'
  )
  const steps = cpu ? 4 : 8,
    sides = cpu ? 28 : 56
  const count = (rows.length - 1) * steps
  const origin = base(m.u, m.v)
  let v, tilt, tangent
  const g = rings(
    m,
    count + 1,
    sides,
    (j, a) => {
      const row = j / steps
      if (a === 0) {
        v = path.getPoint(j / count)
        tilt = span.getPoint(j / count)
        tangent = path.getTangent(j / count)
      }
      const u = 1 - 2 * Math.abs(1 - a / Math.PI)
      const side = Math.sin(a)
      const bend = smoothstep(row, 5, 9) * (1 - smoothstep(row, 11, 13))
      const gather = smoothstep(row, 15, 18)
      const pressure = Math.max(bend, gather)
      const arch = smoothstep(row, 11, 13.6) * (1 - smoothstep(row, 15, 17))
      const train = smoothstep(row, 18.5, 21.5)
      const crease =
        0.054 * Math.sin(5.7 * u + 0.48 * row) +
        0.026 * Math.cos(11.7 * u - 0.23 * row) +
        0.018 * Math.sin(14.1 * u + 0.87 * row) -
        0.072 * u * u
      // Pinch both faces together along the two free ends.
      const edge = smoothstep(Math.min(row, rows.length - 1 - row), 0, 0.38)
      const skin = Math.sign(side) * smoothstep(Math.abs(side), 0, 0.15) * edge
      const depth = ((0.013 + 0.023 * pressure) * crease) / 0.06 + 0.016 * skin
      const x =
        v.x +
        tilt.y * u +
        depth * tangent.y +
        train * (0.12 * Math.cos(4.73 * u) - 0.05 * Math.sin(9.4 * u))
      const z = v.z + tilt.x * u
      let y = v.y + tilt.z * u - depth * tangent.x
      y -= arch * (u < 0 ? 0.119 : 0.044) * u * u
      y += train * (0.068 * Math.sin(5.26 * u - 1.64 * row) + 0.039 * Math.cos(3.4 * u + row))
      if (row > 17) {
        const h = ground ? terrainY(ground, X(m.u) + x, Z(m.v) + z) - origin : 0
        y = Math.max(0.005 + 0.016 * (edge + skin), y) + h * smoothstep(row, 17, 20)
      }
      return [x, y, z]
    },
    (x, y, z, i) => {
      const u = (i % sides) / sides
      const light = 0.64 + 0.26 * fb(7 * x - 2 * y, 17 * z + 3 * x) + 0.065 * Math.sin(29 * z + 3 * y)
      return color(0xb76550)
        .lerp(color(0xfff2d3), light)
        .multiplyScalar(u > 0.5 ? 1.15 : 1.39)
    }
  )
  weave(g, sides, count)
  chain(
    g,
    sides,
    [0, 9, 10, 11, 11, 0],
    [6, 8.5, 10.75, 13, 16, 20].map((s) => s / (rows.length - 1))
  )
  return g
}

// A delayed travelling buckle from the loaded knee. The part touching
// the creature is carried by its actual breathing transform every frame.
const impulses = [catches[0], plunges[0].t, plunges[4].t, catches[1]]
// The lower fold makes its soft scrape as it comes back through neutral.
export const rustles = impulses.map((at) => at + 1.157)
export const fold = rows[10].slice(0, 3)
export function drapeMotion(bones, mount) {
  mount.updateMatrix()
  const rest = mount.matrix.clone().invert()
  return (t) => {
    for (let i = 0; i < 2; i++) {
      let swing = 0
      for (const at of impulses) {
        const dt = t - at - 0.16 - i * 0.32
        if (dt > 0 && dt < 2.66)
          swing +=
            (at === catches[0] || at === catches[1] ? -1 : 1) *
            pulse(dt, 0, 0.25, 0.48, 2.66) *
            Math.cos(4.3 * dt - 1.55)
      }
      bones[9 + i].makeTranslation((0.058 - i * 0.013) * swing, 0.016 * swing, -0.042 * swing)
    }
    mount.updateMatrix()
    bones[11].multiplyMatrices(mount.matrix, rest)
  }
}
