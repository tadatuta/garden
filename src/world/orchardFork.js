import { color, clamp } from '../paint.js'
import { X, Z, base } from './map.js'

// Tile 139. The elbow of the twig hangs just above the raised fingers.
// Keep its end registered to the picked-out fruit on the smaller shoot.
export function orchardFork(m) {
  const x = X(m.u),
    y = base(m.u, m.v),
    z = Z(m.v)
  const local = (u, h, v) => [u - x, h - y, v - z]
  const bark = (u, h, v) =>
    color(0x4c3c25).multiplyScalar(
      0.87 + 0.11 * Math.cos(39 * u + 28 * v + 4 * h) + 0.13 * Math.sin(23 * v + 9 * h)
    )
  const fork = local(31.99, 3.61, 2.27)
  m.curl(
    [
      [0, 2.43, 0],
      local(33.18, 3.23, 1.25),
      local(32.65, 3.51, 1.48),
      local(32.31, 3.49, 1.94),
      fork,
      local(31.73, 3.72, 2.55),
      local(31.34, 3.67, 2.6),
    ],
    [0.104, 0.09, 0.063, 0.057, 0.043, 0.031, 0.017],
    bark,
    26,
    10
  )
  const stem = local(31.63, 3.33, 2.4)
  m.curl(
    [fork, local(31.85, 3.46, 2.35), local(31.55, 3.44, 2.41), stem],
    [0.025, 0.017, 0.011, 0.007],
    bark,
    13,
    7
  )
  const fruit = local(31.63, 3.24, 2.4)
  m.oval(
    fruit,
    [0.104, 0.099, 0.097],
    (u, h, v) => {
      const heat =
        0.5 + 2.4 * (h - fruit[1]) + 0.16 * Math.sin(47 * u + 18 * v) + 0.08 * Math.sin(159 * u - 96 * v)
      return color(0x792417).lerp(color(0xbb6125), clamp(heat))
    },
    [],
    16
  )
  m.oval(local(31.589, 3.302, 2.46), [0.014, 0.009, 0.011], 0xdba959, [], 7)
}
