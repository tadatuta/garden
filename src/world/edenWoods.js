import { color, clamp, TAU } from '../paint.js'
import { Model } from './art.js'
import { Leaves, terrainY } from './grove.js'
import { sceneRandom } from './identity.js'
import { base, X, Z } from './map.js'
import { rings } from './sculpt.js'

// The low wood at the left of the split shell, the single tree, the
// diagonal in the notch and the deep shade behind the pairs of saplings.
// Anchor each trunk within a cliff's existing walking boundary. Depths
// and forks behind the overlapping crowns are inferred from the slope.
// u, v, height, width radius, depth radius, lean, strength of the light.
export const stands = [
  [158, 201, 2.87, 0.75, 0.71, 0.13, 0.19],
  [163, 204, 3.91, 0.83, 0.75, 0.18, 0.4],
  [168, 208, 4.42, 0.87, 0.81, 0.24, 0.9],
  [175, 207, 4.84, 0.77, 0.69, 0.19, 0.64],
  [180, 209, 3.96, 0.68, 0.58, -0.11, 0.84],
  [199, 211, 3.04, 0.67, 0.64, 0.04, 0.95],
  [253, 207, 5.85, 0.83, 0.52, -0.23, 0.19],
  [260, 206, 5.69, 0.88, 0.57, 0.11, 0.41],
  [266, 208, 5.18, 0.76, 0.49, 0.19, 0.93],
  [272, 208, 4.67, 0.68, 0.29, 0.09, 0.64],
  [322, 213, 3.16, 0.71, 0.44, 0.04, 0.19],
  [328, 205, 4.17, 0.86, 0.46, -0.04, 0.33],
  [337, 204, 3.72, 0.73, 0.37, -0.16, 0.32],
  [357, 207, 2.34, 0.72, 0.38, 0.08, 0.18],
  [364, 210, 3.08, 0.81, 0.43, -0.17, 0.42],
  [372, 214, 2.58, 0.91, 0.47, 0.12, 0.17],
  [390, 206, 3.84, 0.71, 0.63, 0.31, 0.34],
  [399, 203, 4.29, 0.97, 0.86, 0.14, 0.36],
  [408, 197, 3.71, 0.83, 0.77, 0.15, 0.25],
  [414, 191, 2.99, 0.73, 0.71, 0.21, 0.23],
]

export function edenWoods(w) {
  const wood = new Model(w, 279, 176, 'Синие рощи у подножия скал')
  const rows = w.cpu ? 12 : 17,
    sides = w.cpu ? 16 : 23
  const baseTint = color(0x082233),
    edge = color(0x547b73),
    dot = color(0xd0d69e)
  for (const [u, v, h, wide, deep, lean, light] of stands) {
    const x = X(u) - X(wood.u),
      z = Z(v) - Z(wood.v)
    const y = (w.ground ? terrainY(w.ground, X(u), Z(v)) : base(u, v)) - base(wood.u, wood.v)
    const r = sceneRandom('horizon/wood/' + u, w.cpu)
    const leaves = new Leaves()
    const bark = u < 183 ? 0x615f43 : 0x2a3d39
    const bottom = u === 199 ? 0.34 : r(0.09, 0.18)
    const start = wood.shapes.length
    const fork = [x + lean * 0.43, y + h * bottom, z]
    wood.curl([[x, y - 0.12, z], fork, [x + lean, y + h * 0.78, z]], [0.069, 0.049, 0.007], bark, 9, 7)
    for (const side of [-1, 1])
      wood.rod(fork, [x + lean + side * wide * 0.62, y + h * 0.56, z], 0.032, 0.008, bark, 5)
    const mid = bottom + 0.03
    // Scallop each tier around its own axis. On the shaded side
    // only the rim takes a little of the warm colour of the meadow.
    const crown = rings(
      wood,
      rows + 1,
      sides,
      (j, a) => {
        const t = j / rows
        const rho = Math.sin(Math.PI * t) ** 0.53
        const lobe =
          1 +
          0.103 * Math.cos(5 * a + u + 2 * t) +
          0.064 * Math.sin(9 * a - u + t * 11) +
          0.071 * Math.cos(t * 24 + a * 3)
        return [
          x + lean * (0.68 + t * 0.63) + Math.sin(a) * wide * rho * lobe,
          y + h * (mid + (1 - mid) * t) + 0.097 * rho * Math.sin(a * 4 + u + 9 * t),
          z + deep * rho * lobe * Math.cos(a),
        ]
      },
      (px, py, pz) => {
        const fleck = Math.cos(17 * px + 7 * py) * Math.sin(8 * pz - 13 * py)
        const sun = clamp(
          (py - y) / h - (0.34 * (px - x - lean)) / wide + (0.12 * (pz - z)) / deep - 0.25
        )
        return baseTint
          .clone()
          .lerp(edge, sun * sun * (0.35 + 0.55 * light))
          .multiplyScalar(0.94 + 0.32 * fleck)
      }
    )
    const box = u < 230 ? [160, 166, 17, 15] : u < 300 ? [272, 150, 13, 11] : [360, 163, 14, 9]
    wood.wash(crown, box, 0.51)
    const { position: p } = crown.attributes
    // Paint a broken run of short strokes, anchored at actual vertices
    // of the canopy in both profiles. Skip the bare underside.
    for (let i = sides * 3; i < rows * sides; i++) {
      const a = ((i % sides) * TAU) / sides
      const t = Math.floor(i / sides) / rows
      const sun = clamp(t - 0.28 * Math.sin(a) + 0.13 * Math.cos(a))
      if (r() > sun * 0.65) continue
      const brightness = light * sun ** 2 * r(0.16, 1)
      const dye = edge
        .clone()
        .lerp(dot, brightness)
        .multiplyScalar(0.5 + brightness)
      for (const side of [-1, 1]) {
        leaves.leaf(
          p.getX(i),
          p.getY(i),
          p.getZ(i),
          Math.PI / 2 - a + side * r(0.42, 1.23),
          r(0.048, 0.123),
          r(0.019, 0.039),
          r(0.027, 0.098),
          dye,
          0.014,
          0.008
        )
      }
    }
    leaves.mesh(wood)
    for (let i = start; i < wood.shapes.length; i++) {
      const { position, wind } = wood.shapes[i].attributes
      for (let k = 0; k < position.count; k++)
        wind.setX(k, wind.getX(k) + 0.038 * clamp((position.getY(k) - y) / h) ** 2)
    }
  }
  return wood.place()
}
