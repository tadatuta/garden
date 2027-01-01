import { Forms } from '../forms.js'
import { clamp, color, fb, TAU } from '../paint.js'
import { X, Z } from './map.js'
import { sceneRandom } from './identity.js'
import { Leaves, terrainY } from './grove.js'
import { rings } from './sculpt.js'

// The two scalloped rows in tiles 145–147 part above the glade. Keep a
// walking lane between their ends and a view uphill to the fountain.
const orchard = [
  [31, 753, 1.06],
  [57, 742, 1.1],
  [88, 754, 1.07],
  [113, 743, 1.01],
  [141, 758, 1.02],
  [167, 744, 0.99],
  [191, 749, 0.96],
  [215, 736, 0.95],
  [239, 731, 0.91],
  [261, 715, 0.84],
  [64, 720, 1.04],
  [116, 718, 1.1],
  [148, 728, 1.13],
  [189, 716, 1.07],
  [215, 706, 0.96],
  [246, 692, 0.9],
  [275, 689, 0.85],
  [327, 666, 0.92],
  [350, 673, 1.03],
  [373, 684, 1.07],
  [384, 703, 1.11],
  [386, 729, 1.04],
  [399, 715, 1.12],
  [406, 735, 1.06],
  [400, 751, 1.14],
  [413, 767, 1.09],
  [343, 643, 0.88],
  [383, 656, 1.12],
  [395, 686, 1.21],
]
export function woodland(w) {
  const f = new Forms(),
    leaves = new Leaves()
  for (const [u, v, s] of orchard) {
    const x = X(u),
      z = Z(v),
      y = terrainY(w.ground, x, z)
    const r = sceneRandom('creation/orchard/' + u, w.cpu)
    const bark = (a, b, c) =>
      color(0x211e12).lerp(color(0x726235), clamp(0.28 - 1.6 * (a - x) + 0.23 * fb(a * 12, c * 9 + b)))
    const elbow = [x + r(-0.19, 0.19), y + 2.53 * s, z + r(-0.16, 0.16)]
    f.curl(
      [[x, y - 0.18, z], [x + 0.04, y + s, z], elbow, [x, y + 4.3 * s, z]],
      [0.178 * s, 0.133 * s, 0.108 * s, 0.065 * s],
      bark,
      12,
      10
    )
    const hue = r(0.77, 1.04),
      bearing = r(0, TAU)
    for (let i = 0; i < 5; i++) {
      const a = bearing + 2.4 * i
      const dx = Math.cos(a),
        dz = Math.sin(a)
      const rootX = x + 0.43 * dx * s,
        rootZ = z + 0.43 * dz * s
      f.rod(
        [x, y + 0.21, z],
        [rootX, terrainY(w.ground, rootX, rootZ) - 0.064, rootZ],
        0.092 * s,
        0.028 * s,
        bark,
        7
      )
      const crown = i === 4
      const cx = x + (crown ? 0 : dx * 0.94 * s),
        cz = z + (crown ? 0 : dz * 0.94 * s)
      const cy = y + (crown ? 5.23 : 3.64 + 0.18 * i) * s
      const radius = (crown ? 1.63 : 1.21) * s
      const spray = sceneRandom('creation/orchard/' + u + '/' + v + '/' + i, w.cpu)
      const breadth = spray(0.91, 1.16)
      const height = spray(0.87, 1.08)
      const knot = [cx, cy, cz]
      f.curl(
        [elbow, [cx - 0.19 * dx, cy - 0.44 * s, cz - 0.19 * dz], knot],
        [0.081 * s, 0.049 * s, 0.017 * s],
        bark,
        9,
        7
      )
      const envelope = (h, t) => {
        const lobes = 1 + 0.13 * Math.sin(t * 5 + h * 3 + a) + 0.093 * Math.cos(9 * t - 3 * h)
        const d = radius * breadth * Math.sqrt(Math.max(0, 1 - h * h)) * lobes
        return [
          cx + d * Math.sin(t),
          cy + radius * (h * 1.12 * height + 0.085 * Math.cos(t * 6 + a) * Math.sqrt(1 - h * h)),
          cz + d * Math.cos(t),
        ]
      }
      const tint = (px, py, pz) =>
        color(0x1b1906)
          .lerp(
            color(0x7a701c),
            clamp(0.25 + (0.33 * (py - cy)) / radius + 0.21 * fb(px * 4 + py, pz * 5) + 0.14 * (cx - px))
          )
          .multiplyScalar(hue)
      // Start every spray on a vertex of its own crown. Using the
      // analytic radius leaves detached fruit on the coarser rings.
      const steps = w.cpu ? 9 : 15,
        sides = w.cpu ? 17 : 29
      const shell = rings(f, steps + 1, sides, (k, t) => envelope((2 * k) / steps - 1, t), tint)
      const p = shell.attributes.position
      for (let k = sides; k < sides * steps; k += 2) {
        const t = ((k % sides) * TAU) / sides
        const h = (p.getY(k) - cy) / radius
        const px = p.getX(k),
          py = p.getY(k),
          pz = p.getZ(k)
        const pigment = tint(px, py, pz)
          .lerp(color(0xc0ae42), 0.11 + 0.1 * Math.sin(k * 3.7))
          .multiplyScalar(1.07 + 0.49 * Math.sin(7.2 * k))
        for (const d of [-1, 1]) {
          leaves.leaf(
            px,
            py,
            pz,
            Math.PI / 2 - t + d * 0.95,
            0.21 * s,
            0.092 * s,
            (0.14 * h + 0.085 * d) * s,
            pigment,
            0.058,
            0.026
          )
        }
        // Ochre dabs cluster on the lit shoulder. Attach each little
        // fan to a real vertex so it follows the coarser silhouette too.
        const light = clamp(0.41 + 0.36 * h + (0.27 * (cx - px)) / radius)
        if (spray() < light * 0.81) {
          const axis = Math.PI / 2 - t + spray(-0.63, 0.63)
          const gold = pigment.clone().lerp(color(0xf7d776), light * spray(0.38, 0.88))
          for (const sign of [-1, 1]) {
            const length = s * spray(0.075, 0.185)
            leaves.leaf(
              px,
              py,
              pz,
              axis + sign * 0.47,
              length,
              0.35 * length,
              length * (h * 0.81 + spray(-0.16, 0.58)),
              gold,
              0.026,
              0.025
            )
          }
        }
        if ((u + i) % 4 === 0 && k % 7 === 1 && h < 0.57)
          f.oval(
            [px, py - 0.036, pz],
            [0.076 * s, 0.081 * s, 0.076 * s],
            k % 3 ? 0xa23a19 : 0xc18c33,
            [],
            9
          )
      }
    }
    // A low return under the second row, visible through the
    // intervals of the trunks. The foreground forks remain open.
    if (v < 730 || u < 110) {
      for (const d of [-1, 1]) {
        const low = [x + d * 0.71 * s, y + 1.94 * s, z - 0.78 * s]
        f.rod([x, y + 1.31 * s, z], low, 0.053 * s, 0.026 * s, bark, 7)
        f.oval(
          low,
          [1.06 * s, 1.12 * s, 1.27 * s],
          (a, b, c) =>
            color(0x1b200a).lerp(
              color(0x52581b),
              clamp(0.17 + 0.42 * (b - low[1]) + 0.21 * fb(5 * a, 4 * c))
            ),
          [],
          19
        )
      }
    }
    w.block(x, z, 0.18 * s)
    ;(w.trees ??= []).push({ x, z, r: 0.19 * s })
  }
  leaves.mesh(f)
  const trees = f.mesh(w.paint)
  trees.name = 'Роща за первой парой'
  w.scene.add(trees)
}
