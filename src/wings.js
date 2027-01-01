import { cascade } from './world/falls.js'
import { tawny } from './world/tawny.js'
import { globe, crown } from './world/carving.js'
import { Forms } from './forms.js'
import { sweep } from './world/sculpt.js'
import { TAU } from './paint.js'

const blush = 0xffc9ad,
  ivory = 0xf3dfb6,
  gold = 0xdd9c39

export function spring(world, impact = (...args) => world.pitSound?.(...args)) {
  const { scene, paint, r, block } = world
  const f = new Forms()
  for (let i = 0; i < 98; i++) {
    const a = r(0, TAU),
      radius = r(0, 5),
      w = r(0.18, 1.15)
    // No stone should swallow a jet, even at the nearest of the five
    // outlets. Keep the same three draws and preserve the base silhouette.
    const under = [1, 4, 7].some((i) => Math.cos(a - (i * TAU) / 10) > 0.943)
    const d = under ? Math.min(radius, 4.77 - w) : radius
    f.oval(
      [Math.sin(a) * d, 0.16 + (5 - d) * 0.19, Math.cos(a) * d],
      [w, w * 0.85, w],
      i % 3 ? 0x304656 : 0x253244,
      [0, a, 0.28],
      7
    )
    // Small warm pinpoints and the fractured facets on the black stones.
    if (d > 2.84) {
      const ox = Math.sin(a) * d,
        oy = 0.16 + (5 - d) * 0.19,
        oz = Math.cos(a) * d
      for (let j = 0; j < 6; j++) {
        const t = j * 0.78 - 1.94,
          b = 0.31 + 0.085 * ((i * 5 + j) % 7)
        const point = [
          ox + w * Math.sin(t) * Math.sin(b),
          oy + 0.861 * w * Math.cos(b),
          oz + w * Math.cos(t) * Math.sin(b),
        ]
        const s = 0.019 + 0.025 * (0.5 + 0.5 * Math.cos(i * 61 + j * 193))
        f.oval(point, [s, s, s], j === 1 ? 0xdaa248 : j === 3 ? 0xa5b7a4 : 0x121925, [], 7)
      }
    }
  }
  globe(f)
  const spouts = crown(f)
  tawny(world)
  // Set the dark throat beyond the end of the pink scroll. The jet
  // starts in its plane, with a narrow brass lip projecting past it.
  for (const [x, z, lip, , h, width] of spouts) {
    const rot = [0, Math.atan2(x, z), 0],
      point = (d) => [x * d, h, z * d]
    f.rod(point(lip - 0.24), point(lip), width * 1.47, width * 1.52, gold, 18)
    f.oval(point(lip + 0.002), [width * 1.38, width * 1.38, 0.009], 0x382525, rot, 18)
    f.ring(point(lip + 0.008), width * 1.44, width * 0.195, blush, rot, 28)
  }
  cascade(world, -10, spouts, impact)
  const mesh = f.mesh(paint)
  mesh.position.z = -10
  scene.add(mesh)
  block(0, -10, 3.2)
}
export { giraffe } from './world/giraffe.js'
