import { color } from '../../paint.js'
import { assign } from '../rig.js'
import { sweep } from '../sculpt.js'

// Starling at the top of the fan. Plum on the shoulders turns to bottle
// green on the throat, with a few pale winter tips still in the plumage.
export default {
  name: 'Крапчатый скворец',
  voice: ['warble', 0.057, 1.19, 25.73],
  flutter: [9.41, 0.89, 4.22],
  model(m, slot) {
    const breast = sweep(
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
      (x, y, z) =>
        color(y < -0.047 ? 0x171419 : x < -0.071 ? 0x162424 : y > 0 ? 0x241b26 : 0x18161d).multiplyScalar(
          1 + 0.23 * Math.cos(127 * x - 83 * Math.abs(z) + 38 * y)
        ),
      20
    )
    // Set each small buff stroke against the actual curve of the breast.
    const p = breast.attributes.position
    for (let row = 5; row <= 9; row++) {
      for (let i = row % 2; i <= 10; i += 2) {
        const j = 20 * row + i
        m.oval(
          [p.getX(j), p.getY(j), p.getZ(j)],
          [0.006, 0.002, 0.002],
          0x786550,
          [0, 0, (row - 8) * 0.21],
          5
        )
      }
    }
    // Straight needle bill, a narrow black seam between the mandibles.
    sweep(
      m,
      [
        [-0.181, 0.068, 0, 0.022, 0.029],
        [-0.222, 0.069, 0, 0.014, 0.019],
        [-0.264, 0.066, 0, 0.009, 0.011],
        [-0.313, 0.061, 0, 0.001],
      ],
      (x, y) => color(y < 0.064 ? 0x6a4726 : x > -0.222 ? 0x665441 : 0xb78a43),
      8
    )
    sweep(
      m,
      [
        [-0.186, 0.049, 0, 0.015, 0.026],
        [-0.229, 0.044, 0, 0.009, 0.016],
        [-0.304, 0.05, 0, 0.001],
      ],
      0x81572e,
      6
    )
    for (const d of [-1, 1]) {
      m.oval([-0.165, 0.08, d * 0.056], [0.013, 0.012, 0.006], 0x090608, [], 8)
      m.oval([-0.169, 0.084, d * 0.061], [0.0028, 0.0027, 0.002], 0xe1bb87, [], 5)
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
          i % 2 ? 0x141319 : 0x211f21,
          6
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
      wing(
        [
          [-0.037, 0.015, 0.03, 0.029, 0.059],
          [-0.014, 0.058, 0.096, 0.045, 0.099],
          [-0.007, 0.124, 0.181, 0.038, 0.112],
          [-0.045, 0.173, 0.256, 0.028, 0.099],
          [-0.08, 0.22, 0.342, 0.018, 0.055],
          [-0.092, 0.25, 0.407, 0.002, 0.012],
        ],
        (x, y) => color(x < -0.08 ? 0x23302d : y < 0.11 ? 0x281d27 : 0x161821),
        12
      )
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
        wing(
          [
            section(0, 0.015, 0.024),
            section(0.48, 0.013, 0.038),
            section(0.81, 0.008, 0.032),
            section(0.95, 0.004, i < 5 ? 0.012 : 0.024),
            section(1, 0.001, 0.002),
          ],
          (_x, _y, _z, k) => color(k % 6 === 0 ? 0x473932 : i % 2 ? 0x18161b : 0x101115)
        )
      })
      assign(m, start, slot + (d < 0 ? 1 : 2))
    }
  },
}
