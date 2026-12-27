import { bag } from './world/bellows.js'
import { cascade } from './world/falls.js'
import { tawny } from './world/tawny.js'
import { globe, crown } from './world/carving.js'
import * as T from 'three'
import { Forms, radial } from './forms.js'
import { sweep } from './world/sculpt.js'
import { TAU, color } from './paint.js'

const rose = 0xe8817b,
  blush = 0xffc9ad,
  red = 0xc15959,
  ivory = 0xf3dfb6,
  black = 0x17141a,
  gold = 0xdd9c39
const zero = [0, 0, 0]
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
  globe(f, true)
  crown(f, true)
  tawny(world)
  const spouts = []
  f.lathe(
    zero,
    [
      [0, 5.57],
      [3.82, 5.9],
      [3.99, 6.05],
      [3.97, 6.25],
      [1.56, 6.42],
      [1.03, 7.1],
      [0.55, 10],
      [0.45, 16.75],
      [0.01, 23.57],
    ],
    rose,
    36
  )
  radial(10, (x, z, a, i) => {
    const p = (d, h) => [x * d, h, z * d]
    f.curl(
      [p(3.91, 6.08), p(3.16, 6.9), p(2.48, 8.62), p(2.58, 10.07)],
      [0.36, 0.42, 0.153, 0.013],
      blush,
      14
    )
    f.curl(
      [p(2.51, 8.93), p(1.34, 11), p(0.91, 14.71), p(0.71, 15.99)],
      [0.34, 0.23, 0.101, 0.029],
      i % 2 ? rose : blush,
      22
    )
    f.curl(
      [p(0.12, 10.43), p(1.88, 12.89), p(1.47, 15.82), p(0.26, 18.42)],
      [0.129, 0.172, 0.113, 0.03],
      red
    )
    f.oval(p(2.52, 10.12), [0.16, 0.32, 0.16], gold)
    f.oval(p(1.45, 15.69), [0.173, 0.22, 0.173], blush)
    f.curl([p(0.28, 16), p(1.073, 17.55), p(1.53, 18.02)], [0.191, 0.131, 0.011], rose)
    f.curl([p(1.82, 5.26), p(3.06, 4.74), p(3.97, 4.96), p(4.31, 5.72)], [0.15, 0.14, 0.084, 0.016], red)
    if (i % 3 === 1) {
      f.oval(p(4.012, 6.12), [0.171, 0.131, 0.171], gold, [], 14)
      spouts.push([x, z, 4.32, 5.29, 6.12, 0.112])
    }
    if (i === 2 || i === 8) spouts.push([x, z, 2.71, 6.16, 10.12, 0.061])
  })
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
  for (const [h, r] of [
    [5.94, 4],
    [6.38, 2.72],
    [10.7, 1.86],
    [15.23, 1.63],
    [18.21, 0.65],
    [21.51, 0.29],
  ])
    f.ring([0, h, 0], r, 0.066, blush)
  const mesh = f.mesh(paint)
  mesh.position.z = -10
  scene.add(mesh)
  block(0, -10, 3.2)
}
export { giraffe } from './world/giraffe.js'
export function treeMan(world) {
  const f = new Forms(),
    ash = 0xc4ae8f
  for (const i of [-1, 1]) {
    const p = (x, y, z = 0) => [i * x, y, z]
    f.curl(
      [p(4, 0), p(3.37, 4), p(3.77, 6), p(3.16, 9), p(2.95, 12)],
      [0.57, 0.83, 0.56, 0.48, 0.1],
      ivory,
      24,
      14
    )
    f.oval(p(4, 0.12), [2.51, 0.55, 1.28], 0x533726, [0, 0.25 * i, 0])
    for (let k = 0; k < 4; k++) {
      f.curl(
        [p(3.67, k + 3), p(4.82, k + 3.26), p(5.53, k + 3.94), p(6.37, k + 4.1)],
        [0.193, 0.152, 0.083, 0.001],
        ash
      )
    }
  }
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
  for (const i of [-1, 1]) world.block(4 * i, -9, 1.46)
}
