import { TAU, clamp, color, fb } from '../../paint.js'
import { assign } from '../rig.js'
import { sweep } from '../sculpt.js'

const soot = color(0x110f12)
const sheen = color(0x363741)
const silver = color(0x8e8272)
const horn = color(0x393237)
const bell = (x, width) => Math.exp(-((x / width) ** 2))

function plumage(x, y, z, light) {
  const lay = fb(35 * x + 9 * y, 79 * y + 53 * Math.abs(z))
  return soot
    .clone()
    .lerp(sheen, clamp(light + 0.16 * lay))
    .multiplyScalar(1 + 0.13 * lay)
}

// The rook has a high crown, a bare bill base and a broad, rounded tail.
export default {
  name: 'Грач с серебристым клювом',
  voice: ['crow', 0.083, 0.77, 13.631],
  flutter: [6.53, 0.66, 2.84],
  model(m, slot) {
    sweep(
      m,
      [
        [-0.211, 0.068, 0, 0.017, 0.018],
        [-0.192, 0.071, 0, 0.051, 0.049],
        [-0.173, 0.074, 0, 0.062, 0.058],
        [-0.157, 0.078, 0, 0.071, 0.065],
        [-0.128, 0.071, 0, 0.074, 0.063],
        [-0.108, 0.057, 0, 0.068, 0.06],
        [-0.085, 0.034, 0, 0.065, 0.058],
        [-0.053, 0.011, 0, 0.077, 0.072],
        [-0.015, -0.003, 0, 0.085, 0.078],
        [0.052, -0.009, 0, 0.071, 0.065],
        [0.131, -0.006, 0, 0.044, 0.045],
        [0.193, 0.003, 0, 0.007, 0.026],
      ],
      (x, y, z) => {
        const crown = bell(x + 0.146, 0.078) * clamp((y - 0.055) * 13)
        const mantle = bell(x - 0.027, 0.13) * clamp((y + 0.021) * 10)
        const cheek = bell(x + 0.153, 0.039) * bell(y - 0.051, 0.036) * clamp(Math.abs(z) * 17)
        return plumage(x, y, z, 0.13 + 0.42 * crown + 0.29 * mantle + 0.13 * cheek)
      },
      m.world.cpu ? 12 : 20
    )
    // The two mandibles part just beyond the pale patch at the gape.
    sweep(
      m,
      [
        [-0.179, 0.066, 0, 0.032, 0.054],
        [-0.21, 0.071, 0, 0.025, 0.036],
        [-0.23, 0.072, 0, 0.018, 0.027],
        [-0.256, 0.069, 0, 0.012, 0.018],
        [-0.302, 0.054, 0, 0.001],
      ],
      (x, y, z) => {
        const patch = bell(x + 0.195, 0.034) * clamp(1.12 - Math.abs(y - 0.067) * 31)
        const ridge = bell(z, 0.018) * clamp((y - 0.068) * 17)
        return horn.clone().lerp(silver, 0.57 * patch + 0.3 * ridge + 0.084 * fb(57 * x, 85 * z))
      },
      12
    )
    sweep(
      m,
      [
        [-0.181, 0.043, 0, 0.018, 0.046],
        [-0.22, 0.034, 0, 0.012, 0.026],
        [-0.287, 0.028, 0, 0.001],
      ],
      (x, y, z) => horn.clone().lerp(silver, 0.27 * bell(x + 0.193, 0.036) * clamp(1 - Math.abs(z) * 6)),
      10
    )
    for (const d of [-1, 1]) {
      m.oval([-0.164, 0.083, d * 0.059], [0.019, 0.015, 0.009], 0x2d2827, [0, 0.16 * d, 0], 11)
      m.oval([-0.165, 0.083, d * 0.064], [0.013, 0.012, 0.008], 0x0f0c0e, [], 10)
      m.oval([-0.17, 0.087, d * 0.071], [0.002, 0.002, 0.001], 0xbda990, [], 6)
      m.oval([-0.218, 0.074, d * 0.032], [0.007, 0.003, 0.0025], 0x241e1d, [0, 0.51 * d, 0], 8)
      for (let i = 0; i < 3; i++) {
        const z = d * (0.009 + 0.016 * i)
        sweep(
          m,
          [
            [-0.155, 0.026, z, 0.012],
            [-0.131, 0.006, z, 0.013],
            [-0.093, -0.039 + 0.008 * i, z * 1.16, 0.001],
          ],
          (x, y, z) => plumage(x, y, z, 0.24 + 0.11 * (i % 2)),
          6
        )
      }
      for (let i = 0; i < 5; i++) {
        const x = 0.371 - 0.003 * i * i,
          z = d * (0.011 + 0.022 * i),
          y = 0.05 - 0.006 * i
        sweep(
          m,
          [
            [0.1, 0, 0.31 * z, 0.012, 0.014],
            [0.204, 0.007, 0.64 * z, 0.009, 0.023],
            [x - 0.029, y - 0.01, z, 0.006, 0.019],
            [x, y, z, 0.001, 0.004],
          ],
          (x, y, z, k) => plumage(x, y, z, 0.22 + 0.12 * Math.sin((k * TAU) / 8) + 0.042 * (i % 2)),
          8
        )
      }
      // Toes trail close to the belly, with the claws folded under the scales.
      const ankle = d * 0.032
      m.curl(
        [
          [0.037, -0.062, ankle],
          [0.074, -0.084, ankle],
          [0.114, -0.067, ankle * 1.08],
        ],
        [0.011, 0.0075, 0.005],
        (x, y) => color(0x322923).multiplyScalar(1 + 0.18 * fb(158 * x, 65 * y)),
        9,
        6
      )
      for (let toe = -1; toe <= 1; toe++) {
        const z = ankle * 1.08 + toe * 0.005
        m.curl(
          [
            [0.105, -0.07, z],
            [0.123, -0.076, z + 0.003 * toe],
            [0.129, -0.069, z + 0.004 * toe],
          ],
          [0.004, 0.0035, 0.001],
          0x2e2823,
          7,
          5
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
          [-0.034, 0.021, 0.016, 0.028, 0.062],
          [0.003, 0.07, 0.118, 0.04, 0.112],
          [-0.017, 0.136, 0.204, 0.035, 0.128],
          [-0.047, 0.182, 0.267, 0.025, 0.108],
          [-0.053, 0.213, 0.324, 0.012, 0.073],
          [-0.047, 0.231, 0.356, 0.002, 0.028],
        ],
        (x, y, z) => plumage(x, y, z, 0.22 + 0.43 * bell(x + 0.07, 0.062) * clamp(y * 5)),
        12
      )
      // Separate fingers bend up at the tips. The inner vanes overlap at the elbow.
      const tips = [
        [-0.163, 0.321, 0.47],
        [-0.112, 0.34, 0.521],
        [-0.054, 0.332, 0.536],
        [0.011, 0.315, 0.526],
        [0.08, 0.293, 0.494],
        [0.136, 0.269, 0.451],
        [0.166, 0.235, 0.395],
        [0.183, 0.2, 0.342],
        [0.199, 0.168, 0.292],
        [0.204, 0.142, 0.238],
        [0.198, 0.112, 0.187],
        [0.178, 0.084, 0.138],
      ]
      tips.forEach(([x, y, z], i) => {
        const a = Math.min(6, i),
          b = Math.max(0, i - 6),
          u = -0.121 + 0.028 * a,
          v = 0.167 - 0.026 * b,
          w = 0.253 - 0.042 * b
        wing(
          [
            [u, v, w, 0.014, 0.024],
            [0.57 * u + 0.43 * x, 0.55 * v + 0.45 * y, 0.54 * w + 0.46 * z, 0.011, 0.042],
            [0.23 * u + 0.77 * x, 0.31 * v + 0.69 * y, 0.24 * w + 0.76 * z, 0.007, 0.032],
            [0.06 * u + 0.94 * x, y - 0.012, z - 0.014, 0.004, i < 6 ? 0.012 : 0.022],
            [x, y, z, 0.001, 0.003],
          ],
          (x, y, z, k) => {
            const u = (k * TAU) / 6
            const top = clamp(d * Math.sin(u))
            const vane = 0.14 * top + 0.16 * bell(Math.cos(u), 0.54) * top
            return plumage(x, y, z, 0.15 + 0.044 * (i % 2) + vane)
          }
        )
      })
      for (let i = 0; i < (m.world.cpu ? 4 : 7); i++) {
        const t = i / (m.world.cpu ? 3 : 6)
        wing(
          [
            [-0.049 + 0.031 * t, 0.061 + 0.12 * t, 0.079 + 0.188 * t, 0.009, 0.021],
            [-0.016 + 0.04 * t, 0.087 + 0.128 * t, 0.119 + 0.192 * t, 0.008, 0.02],
            [0.024 + 0.043 * t, 0.101 + 0.138 * t, 0.15 + 0.18 * t, 0.003, 0.011],
            [0.049 + 0.045 * t, 0.105 + 0.14 * t, 0.153 + 0.186 * t, 0.001, 0.002],
          ],
          (x, y, z) => plumage(x, y, z, 0.31 + 0.1 * t)
        )
      }
      assign(m, start, slot + (d < 0 ? 1 : 2))
    }
  },
}
