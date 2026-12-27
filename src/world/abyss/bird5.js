import { MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { assign, bind } from '../rig.js'
import { sweep } from '../sculpt.js'

const { smoothstep } = MathUtils
const coal = color(0x141718)
const plum = color(0x362b32)
const green = color(0x30403b)
const buff = color(0x615846)
const shaft = color(0x50443c)
const bell = (x) => Math.exp(-x * x)
const hatch = (x, y, z) => fb(37 * x - 28 * Math.abs(z), 95 * y + 67 * z)

// The upper silhouette has a short tail and two swept, pointed wings.
// The slight sheen and pale feather tips are a starling interpretation.
export default {
  name: 'Крапчатый скворец',
  voice: ['warble', 0.057, 1.26, 25.73],
  flutter: [9.41, 0.89, 4.22],
  model(m, slot) {
    const n = m.world?.cpu ? 20 : 32
    sweep(
      m,
      [
        [-0.209, 0.066, 0, 0.014, 0.019],
        [-0.191, 0.071, 0, 0.042, 0.046],
        [-0.161, 0.072, 0, 0.061, 0.059],
        [-0.13, 0.064, 0, 0.064, 0.058],
        [-0.105, 0.04, 0, 0.064, 0.057],
        [-0.084, 0.018, 0, 0.073, 0.065],
        [-0.057, 0.003, 0, 0.083, 0.077],
        [-0.024, -0.005, 0, 0.086, 0.081],
        [0.016, -0.007, 0, 0.081, 0.078],
        [0.058, -0.006, 0, 0.071, 0.071],
        [0.105, 0.001, 0, 0.058, 0.063],
        [0.153, 0.015, 0, 0.043, 0.051],
        [0.206, 0.029, 0, 0.009, 0.028],
      ],
      (x, y, z, i) => {
        const feather = hatch(x, y, z)
        const throat = bell((x + 0.103) / 0.076) * smoothstep(Math.abs(z), 0.018, 0.065)
        const mantle = bell((x + 0.024) / 0.151) * smoothstep(y, 0.005, 0.079)
        const breast = bell((x + 0.053) / 0.094) * smoothstep(-y, 0.006, 0.076)
        const spot = (i % n) % 3 === Math.floor(i / n) % 2 ? smoothstep(feather, -0.15, 0.49) : 0
        const lores = bell((x + 0.188) / 0.035) * bell((y - 0.07) / 0.036)
        return coal
          .clone()
          .lerp(green, 0.64 * throat)
          .lerp(plum, 0.78 * mantle)
          .lerp(buff, (0.13 * spot + 0.049) * breast)
          .multiplyScalar(0.95 + 0.18 * feather - 0.2 * lores)
      },
      n
    )
    // Straight needle bill, a narrow black seam between the mandibles.
    sweep(
      m,
      [
        [-0.181, 0.068, 0, 0.022, 0.029],
        [-0.202, 0.073, 0, 0.019, 0.024],
        [-0.222, 0.069, 0, 0.014, 0.019],
        [-0.264, 0.066, 0, 0.009, 0.011],
        [-0.292, 0.063, 0, 0.005, 0.005],
        [-0.313, 0.061, 0, 0.001],
      ],
      (x, y, z) =>
        color(0x24211c)
          .lerp(buff, bell((z * (1 + 37 * (-x - 0.181))) / 0.029) * smoothstep(y, 0.065, 0.089))
          .multiplyScalar(0.9 + 0.2 * hatch(x, y, z)),
      12
    )
    sweep(
      m,
      [
        [-0.186, 0.049, 0, 0.015, 0.026],
        [-0.229, 0.044, 0, 0.009, 0.016],
        [-0.273, 0.047, 0, 0.004, 0.007],
        [-0.304, 0.05, 0, 0.001],
      ],
      0x2e261f,
      9
    )
    for (const d of [-1, 1]) {
      m.oval([-0.164, 0.083, d * 0.054], [0.016, 0.014, 0.009], 0x343130, [0, 0.13 * d, -0.19], 12)
      m.oval([-0.165, 0.083, d * 0.059], [0.011, 0.01, 0.006], 0x080709, [], 12)
      m.oval([-0.169, 0.087, d * 0.064], [0.0024, 0.0022, 0.0014], 0x827461, [], 6)
      m.oval([-0.214, 0.075, d * 0.022], [0.0045, 0.0023, 0.0019], 0x121113, [0, 0.22 * d, 0.13], 6)
      // Narrow, nearly square tail, shallow notch in the middle.
      for (let i = 0; i < 4; i++) {
        const z = d * (0.01 + 0.021 * i),
          x = 0.354 + 0.005 * i,
          y = 0.057 - 0.004 * i
        sweep(
          m,
          [
            [0.116, 0.017, z * 0.39, 0.017, 0.016],
            [0.21, 0.034, z * 0.67, 0.012, 0.02],
            [x - 0.019, y - 0.006, z, 0.006, 0.015],
            [x, y, z, 0.001, 0.004],
          ],
          (x, y, z, j) =>
            coal
              .clone()
              .lerp(plum, 0.18 + 0.08 * i)
              .lerp(shaft, j % 8 === 0 ? 0.21 : 0.024)
              .multiplyScalar(0.94 + 0.15 * hatch(x, y, z)),
          8
        )
      }
      const start = m.shapes.length
      const wing = (rows, dye, sides = 6) =>
        sweep(
          m,
          rows.map(([x, y, z, h, w]) => [x, y, d * z, h, w]),
          dye,
          sides,
          [1, 0, 0]
        )
      const cover = wing(
        [
          [-0.037, 0.015, 0.03, 0.029, 0.059],
          [-0.014, 0.058, 0.096, 0.045, 0.099],
          [-0.007, 0.124, 0.181, 0.038, 0.112],
          [-0.045, 0.173, 0.256, 0.028, 0.099],
          [-0.08, 0.22, 0.342, 0.018, 0.055],
          [-0.092, 0.25, 0.407, 0.002, 0.012],
        ],
        (x, y, z, i) =>
          coal
            .clone()
            .lerp(green, 0.44 * smoothstep(-x, 0.01, 0.14))
            .lerp(plum, 0.51 * smoothstep(0.22 - y, 0, 0.2))
            .multiplyScalar(1 + 0.21 * hatch(x, y, z) + 0.05 * Math.cos(i % 16)),
        16
      )
      bind(cover, slot, slot + (d < 0 ? 1 : 2), (_x, _y, z) => smoothstep(Math.abs(z), 0.061, 0.126))
      // A pointed hand with close-set primaries. The inner secondaries
      // turn back towards the rump and widen at their rounded ends.
      const tips = [
        [-0.116, 0.303, 0.501],
        [-0.074, 0.318, 0.533],
        [-0.034, 0.309, 0.515],
        [0.009, 0.288, 0.479],
        [0.052, 0.262, 0.438],
        [0.088, 0.234, 0.394],
        [0.119, 0.206, 0.349],
        [0.139, 0.178, 0.304],
        [0.154, 0.146, 0.258],
        [0.166, 0.113, 0.211],
        [0.168, 0.078, 0.163],
        [0.16, 0.046, 0.116],
      ]
      tips.forEach(([x, y, z], i) => {
        const back = Math.max(0, i - 6),
          u = -0.117 + Math.min(6, i) * 0.025,
          v = 0.163 - back * 0.027,
          w = 0.245 - back * 0.04
        const section = (t, h, width) => [
          u + (x - u) * t - 0.072 * t * (1 - t),
          v + (y - v) * t + 0.037 * t * (1 - t),
          w + (z - w) * t,
          h,
          width,
        ]
        const sides = m.world?.cpu ? 8 : 12
        wing(
          [
            section(0, 0.015, 0.024),
            section(0.48, 0.013, 0.038),
            section(0.81, 0.008, 0.032),
            section(0.95, 0.004, i < 5 ? 0.012 : 0.024),
            section(1, 0.001, 0.002),
          ],
          (x, y, z, j) => {
            const a = (2 * Math.PI * (j % sides)) / sides
            const tip = Math.floor(j / sides) * 0.25
            const midrib = bell(Math.sin(a) / 0.25) * (1 - tip)
            return coal
              .clone()
              .lerp(i % 2 ? plum : green, 0.19 * (1 - tip))
              .lerp(shaft, 0.23 * midrib)
              .multiplyScalar(0.91 + 0.15 * hatch(x, y, z) + 0.055 * Math.cos(a))
          },
          sides
        )
      })
      // A few overlapping coverts soften the leading edge of the hand.
      // The trailing tips follow the ribs of the larger feathers beneath.
      for (let i = 0; i < 7; i++) {
        const x = -0.049 + 0.006 * i,
          y = 0.062 + 0.022 * i,
          z = 0.102 + 0.036 * i
        wing(
          [
            [x - 0.023, y, z, 0.009, 0.015],
            [x + 0.018, y + 0.019, z + 0.037, 0.01, 0.023],
            [x + 0.047, y + 0.027, z + 0.059, 0.005, 0.013],
            [x + 0.059, y + 0.029, z + 0.064, 0.001, 0.003],
          ],
          (x, y, z, j) =>
            coal
              .clone()
              .lerp(i < 4 ? plum : green, 0.38)
              .lerp(buff, j > 10 && j < 16 ? 0.11 : 0.039)
              .multiplyScalar(1 + 0.25 * hatch(x, y, z)),
          6
        )
      }
      assign(m, start, slot + (d < 0 ? 1 : 2))
    }
  },
}
