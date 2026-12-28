import { bag } from './world/bellows.js'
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
export function treeMan(world) {
  const f = new Forms(),
    ash = 0xc4ae8f
  f.oval([0, 8.12, 0], [4.3, 3.44, 3.48], ivory, [0, 0, -0.15], 35)
  f.oval([-0.8, 7.87, 2.52], [3.41, 2.33, 0.959], 0x291e1d, [0, 0, -0.06], 29)
  f.box([-0.72, 6.19, 3.12], [5.11, 0.16, 1.13], 0x86502b)
  for (let j = 0; j < 7; j++) {
    const x = -2.47 + j * 0.59
    f.rod([x, 6.24, 3.24], [x, 6.98, 3.24], 0.072, 0.057, gold)
    f.oval([x, 7.13, 3.24], [0.067, 0.164, 0.064], 0xff8c24)
  }
  // The neck disappears into the hollow shell. The sole portrait lives in tavern().
  sweep(
    f,
    [
      [2.12, 8.1, 1.12, 0.59, 0.54],
      [2.66, 8.44, 2.04, 0.98, 0.97],
      [3.22, 8.99, 2.63, 0.95, 0.85],
      [3.61, 9.54, 2.97, 0.72, 0.79],
      [3.78, 9.91, 3.17, 0.36, 0.54],
    ],
    ivory,
    26
  )
  for (let i = -4; i <= 4; i++) {
    const q = i * 0.17
    f.curl(
      [
        [1.93 + q, 8.16, 2.35],
        [2.49 + q, 8.33, 2.84 - q * q * 0.41],
        [2.88 + q, 8.94, 3.39 - q * q * 0.46],
        [3.07 + q, 9.57, 3.34 - q * q * 0.49],
      ],
      [0.006, 0.024, 0.014, 0.002],
      i % 2 ? ash : 0xffebc8,
      14,
      6
    )
  }
  // Turned underside of the platter, recessed bead and projecting lip.
  f.lathe(
    [1, 11.38, 0],
    [
      [4.3, 0.06],
      [4.42, -0.054],
      [4.51, -0.07],
      [4.63, 0.03],
      [5.89, 0.03],
      [6.26, -0.068],
      [6.57, -0.015],
      [6.64, 0.049],
      [6.63, 0.173],
      [6.53, 0.212],
    ],
    ivory,
    128
  )
  for (const [r, y, c] of [
    [4.52, 11.337, ash],
    [6.22, 11.316, 0xaa8c62],
    [6.6, 11.39, ash],
  ])
    f.ring([1, y, 0], r, 0.041, c, undefined, 128)
  f.rod([1, 11.39, 0], [1, 11.72, 0], 6.61, 6.51, ivory, 48)
  f.ring([1, 11.7, 0], 6.55, 0.091, gold)
  bag(world, f)
  const body = f.mesh(world.paint)
  body.position.z = -9
  world.scene.add(body)
}
