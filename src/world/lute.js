import { color } from '../paint.js'
import { rings } from './sculpt.js'
import { gold, ink } from './art.js'

// Section through the bowl, from the heel that bears on the shoulder
// to the narrow joint under the fingerboard. Each rib runs heel to neck.
const stations = [
  // height, centre, half-width, depth of the bowl
  [-0.554, -0.563, 0.012, 0.026],
  [-0.54, -0.558, 0.25, 0.49],
  [-0.498, -0.538, 0.496, 0.84],
  [-0.411, -0.508, 0.76, 1.25],
  [-0.28, -0.47, 1.003, 1.53],
  [-0.089, -0.421, 1.24, 1.81],
  [0.164, -0.36, 1.453, 2.04],
  [0.493, -0.289, 1.635, 2.225],
  [0.852, -0.191, 1.737, 2.315],
  [1.204, -0.11, 1.78, 2.36],
  [1.561, -0.031, 1.758, 2.32],
  [1.963, 0.052, 1.661, 2.22],
  [2.35, 0.168, 1.544, 2.039],
  [2.73, 0.285, 1.378, 1.826],
  [3.16, 0.43, 1.16, 1.57],
  [3.65, 0.58, 0.853, 1.24],
  [4.12, 0.731, 0.554, 0.918],
  [4.44, 0.82, 0.368, 0.679],
  [4.65, 0.891, 0.267, 0.514],
  [4.76, 0.925, 0.247, 0.449],
  [4.79, 0.944, 0.025, 0.162],
]
const face = 1.35
export function bowl(b) {
  const half = b.world.cpu ? 39 : 78
  const ribs = 13
  const surface = rings(
    b,
    stations.length,
    half * 2,
    (j, a) => {
      const [y, x, r, d] = stations[j]
      if (a < Math.PI) {
        const u = (2 * a) / Math.PI - 1
        return [x + r * u, y, face + 0.018 * (1 - u * u)]
      }
      const u = a - Math.PI
      const arch = d * Math.sin(u) * (1 - 0.009 * Math.cos(2 * ribs * u))
      return [x + r * Math.cos(u), y, face - arch]
    },
    (x, y, z, i) => {
      const a = (i % (half * 2)) / half
      const grain = x - 0.297 * y + 0.023 * Math.cos(2.2 * y + x)
      const wear =
        0.049 * Math.cos(67 * grain) +
        0.04 * Math.sin(231 * grain + y) +
        0.056 * Math.sin(7 * x - 2.1 * y)
      if (a <= 1) {
        const rim = Math.abs(2 * a - 1)
        const shadow = Math.exp(-2.4 * ((x - 0.23) ** 2 + (y - 2.76) ** 2))
        return color(0xe2bd56)
          .lerp(color(0xac6227), 0.14 + 0.42 * rim ** 8 + 0.44 * shadow)
          .multiplyScalar(1 + wear - 0.19 * Math.exp(-2 * (y + 0.5)))
      }
      const rib = Math.floor((a - 1) * ribs)
      return color(rib % 2 ? 0xa05429 : 0xc67a3a).multiplyScalar(
        0.94 + wear + 0.13 * Math.sin(3 * y + 6 * z)
      )
    }
  )
  // Conservative contact volumes for the nearby choir.
  surface.interior = { centre: [-0.12, 1.48, 0.215], radius: 1.08 }
  for (let i = 1; i < ribs; i++) {
    const a = (Math.PI * i) / ribs
    const path = stations.map(([y, x, r, d]) => [x + r * Math.cos(a), y, face - d * Math.sin(a) * 0.991])
    b.curl(
      path,
      path.map((_, j) => (j && j < path.length - 1 ? 0.011 : 0.003)),
      0x632f1b,
      48,
      5
    )
  }
  for (const side of [-1, 1]) {
    for (const [inset, width, dye] of [
      [0, 0.027, 0x744020],
      [0.034, 0.015, 0xefbd64],
      [0.058, 0.009, 0x904517],
    ]) {
      const path = stations.map(([y, x, r]) => [x + side * r * (1 - inset), y, face + 0.006])
      b.curl(
        path,
        path.map((_, j) => (j && j < path.length - 1 ? width : 0.002)),
        dye,
        60,
        6
      )
    }
  }
  b.oval([0.23, 2.76, 1.366], [0.494, 0.494, 0.032], ink, [], 36)
  b.ring([0.23, 2.76, 1.403], 0.493, 0.043, gold, [0, 0, 0], 48)
  for (let j = 0; j < 10; j++) {
    const x = -0.58 + j * 0.052
    b.oval([x, 0.91, 1.489], [0.021, 0.026, 0.019], j % 2 ? 0xead195 : 0xac7841, [], 9)
    b.rod([x, 0.91, 1.49], [x - 0.04, 0.78, 1.41], 0.008, 0.004, 0xf2d49d, 6)
  }
}
