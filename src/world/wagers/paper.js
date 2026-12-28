import { BoxGeometry, Shape, ShapeGeometry } from 'three'
import { Model } from '../art.js'
import { X, Z, base } from '../map.js'
import { terrainY } from '../grove.js'
import { color, fb } from '../../paint.js'

// Bottom margin, u=1392..1487, v=972..1005. Keep the skew and the layer
// order of the pile, with two loose slips leading the eye to the pitcher.
// x, z in metres from the left front of the tipped table. A zero is verso.
const deal = [
  [-0.11, 0.06, 1.06, 0, 0],
  [-0.08, 0.075, 1.1, 1, 2],
  [0.24, 0.16, -0.38, 0, -4],
  [0.46, -0.05, -1.51, 0, -2],
  [0.415, -0.047, -1.56, 1, 0],
  [0.21, -0.008, -0.38, 2, 5],
  [-0.044, 0.081, 1.03, 3, 2],
  [0.95, -0.343, 1.36, 0, 1],
  [0.834, 0.44, -0.794, 0, -3],
  [1.81, 0.285, 1.09, 0, 1],
]
function blockPrint(red) {
  const f = new Shape()
  if (red) {
    f.moveTo(0.02, -1)
    f.bezierCurveTo(-0.21, -0.6, -1.11, 0.02, -0.85, 0.62)
    f.bezierCurveTo(-0.66, 1.07, -0.21, 0.96, 0, 0.54)
    f.bezierCurveTo(0.26, 0.98, 0.74, 1.04, 0.88, 0.55)
    f.bezierCurveTo(1.04, 0.02, 0.31, -0.53, 0.02, -1)
  } else {
    f.moveTo(-0.27, -0.88)
    f.quadraticCurveTo(-0.09, -0.64, -0.097, -0.28)
    f.bezierCurveTo(-1.19, -1.11, -1.17, 0.77, -0.32, 0.26)
    f.bezierCurveTo(-0.95, 1.32, 0.93, 1.27, 0.308, 0.24)
    f.bezierCurveTo(1.21, 0.74, 1.13, -1.04, 0.085, -0.27)
    f.quadraticCurveTo(0.11, -0.74, 0.29, -0.9)
    f.lineTo(-0.27, -0.88)
  }
  return new ShapeGeometry(f, 8).rotateX(-Math.PI / 2)
}
const patterns = [
  [],
  [[0, 0]],
  [
    [0, -1],
    [0, 1],
  ],
  [
    [0, -1],
    [0, 0],
    [0, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ],
  [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
]
export function paper(w) {
  // Keep the historic draws for later groups without randomising the deal.
  for (let i = 0; i < 8; i++) {
    w.r(1402, 1500)
    w.r(966, 997)
  }
  const u = 1446,
    v = 938
  const m = new Model(w, u, v, 'Карты · червы и трефы')
  const ground = (x, z) => (w.ground ? terrainY(w.ground, X(u) + x, Z(v) + z) : base(u, v))
  for (const [j, [x, z, a, layer, pips]] of deal.entries()) {
    const start = m.shapes.length
    const shade = j === 9 ? 0xe8c782 : j === 4 ? 0xb5a079 : 0xe6d3a9
    const sheet = new BoxGeometry(0.241, 0.0028, 0.398, 14, 1, 24)
    m.ink(sheet, (s, y, t) => {
      const edge = Math.min(0.1205 - Math.abs(s), 0.199 - Math.abs(t))
      return color(shade).multiplyScalar(
        (edge < 0.001 ? 0.49 : y < 0 ? 0.65 : 1) * (0.945 + 0.088 * fb(s * 35 + j, t * 49))
      )
    })
    // The fine printed rule is interrupted at the worn corners.
    for (const d of [-1, 1]) {
      m.box([0.108 * d, 0.0018, 0], [0.0019, 0.00035, 0.373], 0x9a794c)
      m.box([0, 0.0018, d * 0.187], [0.214, 0.00035, 0.0019], 0x9a794c)
    }
    for (const [k, [r, c]] of patterns[Math.abs(pips)].entries()) {
      const stamp = blockPrint(pips > 0)
      const size = Math.abs(pips) < 3 ? 0.048 : 0.039
      stamp
        .scale(size, 1, size)
        .rotateY(0.041 * Math.sin(j * 3 + k) + (c > 0 ? Math.PI : 0))
        .translate(r * 0.055, 0.003, c * 0.105)
      const dye = pips < 0 ? 0x172d39 : j === 9 ? 0xc49a60 : 0xb32c1f
      m.ink(stamp, (s, y, t) => color(dye).multiplyScalar(0.88 + 0.28 * fb(94 * s, 78 * t)))
    }
    // Bend the ink with the paper. The ground is triangulated, so evaluate
    // the slope at each point and turn up only a single, free corner.
    for (const g of m.shapes.slice(start)) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const s = p.getX(i),
          t = p.getZ(i)
        const xx = x + s * Math.cos(a) + t * Math.sin(a),
          zz = z + t * Math.cos(a) - s * Math.sin(a)
        const curl = layer === 0 && j !== 8 && j !== 9 ? 0 : 0.009 * Math.max(0, s * 3.2 + t * 2.9) ** 4
        p.setXYZ(i, xx, ground(xx, zz) + 0.0024 + layer * 0.006 + p.getY(i) + curl, zz)
      }
      g.computeVertexNormals()
    }
  }
  return m.place(1, 0, 0, 0)
}
