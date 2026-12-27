import { randomSeed, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { Leaves } from '../grove.js'
import { X, Z } from '../map.js'
import { sweep } from '../sculpt.js'

// Raised blades at the two ochre bars stand in the gaps between ducks.
// Test the whole length of the bird, including the sweep of a feeding bill.
export function sedge(w, ducks) {
  const r = randomSeed(87213)
  const leaves = new Leaves()
  const m = new Model(w, 99, 481, 'Камышовые отмели')
  const bronze = color(0xc3a15c)
  const umber = color(0x50411e)
  const green = color(0x595b26)
  const clear = (x, z) =>
    !ducks.some(({ o }) => {
      const dx = X(99) + x - o.position.x,
        dz = Z(481) + z - o.position.z
      const a = o.rotation.y
      const u = dx * Math.cos(a) - dz * Math.sin(a),
        v = dx * Math.sin(a) + dz * Math.cos(a)
      return Math.abs(v) < 0.29 && u > -0.56 && u < 0.64
    })
  function reed(x, z, h, bend) {
    const p = (t) => [x + bend * t * t, -0.06 + t * h, z + 0.104 * t * t]
    sweep(
      m,
      [
        [...p(0), 0.014],
        [...p(0.37), 0.01],
        [...p(0.7), 0.008],
        [...p(1), 0.005],
        [...p(1.073), 0.002],
      ],
      0x73622a,
      6
    )
    const head = sweep(
      m,
      [
        [...p(0.716), 0.008],
        [...p(0.738), 0.034],
        [...p(0.89), 0.039],
        [...p(0.98), 0.031],
        [...p(1), 0.006],
      ],
      (x, y, z, i) => umber.clone().lerp(bronze, 0.12 + 0.13 * Math.sin(i ** 2)),
      w.cpu ? 8 : 14
    )
    m.wash(head, [83.1, 454.7, 2.2, 8.3], 0.27)
  }
  // A pair of tall seed heads makes the fork in the original silhouette.
  reed(-1.088, -1.607, 1.264, -0.245)
  reed(-1.029, -1.562, 1.552, 0.213)
  for (const [cx, cz, rx, rz, count] of [
    [-0.25, -1.46, 2.64, 0.64, 138],
    [0.52, 1.06, 2.02, 0.81, 154],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = r(0, TAU),
        d = Math.sqrt(r())
      const x = cx + rx * d * Math.cos(a),
        z = cz + rz * d * Math.sin(a)
      if (!clear(x, z)) continue
      const height = (1.18 - d * 0.64) * r(0.19, 0.68)
      // Keep the lit edge as a narrow broken band on both islets.
      const rim = Math.max(0, (d - 0.73) / 0.27)
      const shade = green
        .clone()
        .lerp(umber, r())
        .lerp(bronze, r(0, 0.48) + 0.29 * rim)
      const blades = w.cpu ? 6 : 11
      for (let k = 0; k < blades; k++) {
        const dir = k * 2.4 + a,
          l = r(0.044, 0.16),
          h = height * r(0.51, 1.16)
        leaves.leaf(
          x + r(-0.04, 0.04),
          -0.038,
          z + r(-0.04, 0.04),
          dir,
          l,
          r(0.008, 0.022),
          h,
          shade,
          r(0.006, 0.054),
          (0.039 + 0.034 * rim) * h
        )
      }
      // Fine green-gold panicles above the sedge.
      if (i % 9 === 0) {
        const stem = (h) => [x + 0.071 * h, -0.04 + height * 1.36 * h, z - 0.033 * h]
        sweep(
          m,
          [
            [...stem(0), 0.005],
            [...stem(1), 0.002],
          ],
          0x888346,
          5
        )
        for (let j = 0; j < 9; j++) {
          const q = 0.67 + j * 0.039
          leaves.leaf(...stem(q), j * 2.4, 0.063 * (1.17 - q) * 3, 0.008, 0.039, bronze, 0.002, 0)
        }
      }
    }
  }
  leaves.mesh(m)
  m.place(1, 0, 0, 0)
}
