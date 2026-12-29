import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { Leaves, terrainY } from './grove.js'
import { sceneRandom } from './identity.js'
import { X, Z, base } from './map.js'

// Paired, pale whips in front of the blue rock. The yellow pair on the
// meadow stands out against the cool hollow behind it. Keep the roots
// of the two eastern pairs within the existing stone obstacles.
export function saplings(w) {
  const m = new Model(w, 315, 187, 'Светлые деревца у синих скал')
  const r = sceneRandom('horizon/light-trees', w.cpu)
  const leaves = new Leaves()
  for (const [u, v, h, lean] of [
    [226, 239, 3.74, -0.21],
    [232, 238, 4.38, 0.11],
    [307, 220, 4.52, -0.19],
    [313, 220.3, 4.01, 0.125],
    [344, 214, 3.89, -0.22],
    [350, 215.6, 3.48, 0.08],
  ]) {
    const x = X(u) - X(m.u),
      z = Z(v) - Z(m.v)
    if (u < 240) {
      w.block(X(u), Z(v), 0.061)
      w.trees?.push({ x: X(u), z: Z(v), r: 0.79 })
    }
    const y = (w.ground ? terrainY(w.ground, X(u), Z(v)) : base(u, v)) - base(m.u, m.v)
    const trunk = (t) => [x + lean * t * t + 0.029 * Math.sin(t * 8.1), y + t * h, z + 0.04 * t]
    const bark = (dx, dy, dz) =>
      color(u > 330 ? 0x7a7550 : 0x968238).lerp(
        color(0xe4d390),
        0.43 + 0.35 * Math.sin(dx * 73 + 2 * dy + 12 * dz)
      )
    m.curl(
      Array.from({ length: 15 }, (_, i) => trunk((i - 0.4) / 14)),
      [0.05, 0.032, 0.022, 0.004],
      bark,
      24,
      9
    )
    for (let j = 0; j < 21; j++) {
      const t = j / 20,
        side = j % 2 ? 1 : -1
      const origin = trunk(0.393 + 0.533 * t)
      const span = (0.36 + 0.47 * Math.sin(t * 2.88 + 0.73)) * r(0.77, 1.14)
      const drift = r(-0.14, 0.27)
      const branch = (k) => [
        origin[0] + k * span * side,
        origin[1] + k * (0.45 - 0.23 * t) + 0.1 * Math.sin(k * 3),
        origin[2] + k * drift,
      ]
      m.curl([origin, branch(0.53), branch(1)], [0.016, 0.011, 0.002], bark, 6, 5)
      for (let k = 0; k < 4; k++) {
        const start = branch(0.43 + 0.17 * k)
        const end = [
          start[0] + side * r(0.03, 0.12),
          start[1] + r(0.11, 0.235),
          start[2] + r(-0.072, 0.11),
        ]
        m.rod(start, end, 0.008, 0.003, bark, 4)
        for (let l = 0; l < 5; l++) {
          const a = (l * TAU) / 5 + 0.8 * k
          const tint = color(u > 330 ? 0x65877b : 0x858836).lerp(
            color(u > 330 ? 0xe2dec5 : 0xe0dc69),
            r(0.03, 0.98)
          )
          leaves.leaf(...end, a, r(0.052, 0.117), r(0.017, 0.035), r(0.016, 0.103), tint, 0.013, 0.016)
        }
      }
    }
  }
  leaves.mesh(m)
  for (const g of m.shapes) {
    const { wind, position: p } = g.attributes
    for (let i = 0; i < p.count; i++) wind.setX(i, wind.getX(i) + 0.0023 * Math.max(0, p.getY(i)) ** 2)
  }
  return m.place()
}
