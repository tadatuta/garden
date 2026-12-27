import { MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { bind } from '../rig.js'
import { sweep } from '../sculpt.js'

const { smoothstep } = MathUtils
const coal = color(0x161518)
const slate = color(0x42434b)
const earth = color(0x504236)
const quill = color(0x413e43)

function plumage(x, y, z, grey, warm) {
  const lay = 1 + 0.19 * fb(37 * x + 16 * y, 13 * Math.abs(z) - 10 * x)
  return coal.clone().lerp(slate, grey).lerp(earth, warm).multiplyScalar(lay)
}

// A jackdaw, with a slate collar, pale iris and short, broad tail.
export default {
  name: 'Седая галка',
  voice: ['crow', 0.057, 1.42, 5.197],
  flutter: [7.16, 0.74, 2.74],
  model(m, slot) {
    sweep(
      m,
      [
        [-0.218, 0.063, 0, 0.009],
        [-0.204, 0.069, 0, 0.044, 0.045],
        [-0.176, 0.074, 0, 0.062, 0.062],
        [-0.144, 0.07, 0, 0.072, 0.067],
        [-0.115, 0.05, 0, 0.072, 0.061],
        [-0.083, 0.024, 0, 0.073, 0.065],
        [-0.045, 0.004, 0, 0.084, 0.079],
        [0.011, -0.007, 0, 0.084, 0.079],
        [0.068, -0.008, 0, 0.063, 0.067],
        [0.136, 0.001, 0, 0.045, 0.05],
        [0.205, 0.014, 0, 0.009, 0.025],
      ],
      (x, y, z) => {
        const nape = x - 0.39 * y
        const collar = smoothstep(nape, -0.173, -0.139) * (1 - smoothstep(nape, -0.106, -0.065))
        const side = smoothstep(Math.abs(z), 0.021, 0.064)
        const throat = smoothstep(x, -0.2, -0.14) * (1 - smoothstep(y, 0.007, 0.054))
        const grey =
          0.79 * collar * smoothstep(y + 0.018 * side, 0.006, 0.072) +
          0.12 * smoothstep(y, 0.006, 0.095) +
          0.13 * throat * side
        return plumage(x, y, z, grey, 0.17 * (1 - smoothstep(y, -0.055, 0.042)))
      },
      m.world?.cpu ? 14 : 22
    )
    // Slightly open mandibles with the upper tip hooked over the gape.
    sweep(
      m,
      [
        [-0.192, 0.071, 0, 0.027, 0.034],
        [-0.229, 0.071, 0, 0.018, 0.025],
        [-0.269, 0.064, 0, 0.011, 0.014],
        [-0.288, 0.055, 0, 0.006, 0.007],
        [-0.296, 0.045, 0, 0.001],
      ],
      (x, y, z) => plumage(x, y, z, 0.11, 0.15 + 0.42 * smoothstep(y - 0.3 * Math.abs(z), 0.072, 0.099)),
      10
    )
    sweep(
      m,
      [
        [-0.183, 0.042, 0, 0.019, 0.03],
        [-0.226, 0.038, 0, 0.012, 0.022],
        [-0.263, 0.037, 0, 0.007, 0.012],
        [-0.283, 0.039, 0, 0.001],
      ],
      0x251e1a,
      8
    )

    for (const d of [-1, 1]) {
      m.oval([-0.169, 0.082, d * 0.06], [0.015, 0.014, 0.008], 0x100f12, [], 9)
      m.oval([-0.169, 0.082, d * 0.065], [0.01, 0.01, 0.004], 0x969990, [], 9)
      m.oval([-0.171, 0.082, d * 0.068], [0.006, 0.006, 0.003], 0x0b0907, [], 7)
      m.oval([-0.211, 0.075, d * 0.03], [0.009, 0.003, 0.002], 0x141214, [0, 0, 0.19], 7)
      // The folded toes show just under the flank when the bird banks.
      m.curl(
        [
          [0.003, -0.058, d * 0.048],
          [0.036, -0.079, d * 0.052],
          [0.065, -0.067, d * 0.051],
          [0.037, -0.068, d * 0.055],
        ],
        [0.009, 0.009, 0.006, 0.002],
        0x29211d,
        9,
        5
      )
      for (let i = 0; i < 5; i++) {
        const z = d * (0.01 + 0.02 * i),
          x = 0.369 - 0.002 * i * i,
          y = 0.053 - 0.005 * i
        sweep(
          m,
          [
            [0.095, 0.008, z * 0.32, 0.017, 0.015],
            [0.211, 0.025 - 0.003 * i, z * 0.64, 0.013, 0.019],
            [x - 0.039, y - 0.011, z * 0.95, 0.007, 0.02],
            [x - 0.01, y, z, 0.005, 0.016],
            [x, y, z, 0.001, 0.003],
          ],
          (x, y, z) => plumage(x, y, z, 0.13 + 0.04 * (i % 2), 0.07 + 0.13 * smoothstep(y, 0.028, 0.05)),
          6
        )
      }
      const start = m.shapes.length
      const vane = (points, dye, sides = 6) =>
        sweep(
          m,
          points.map(([x, y, z, r, w]) => [x, y, d * z, r, w]),
          dye,
          sides,
          [1, 0, 0]
        )
      vane(
        [
          [-0.023, 0.018, 0.015, 0.045, 0.077],
          [-0.006, 0.044, 0.088, 0.046, 0.108],
          [0.009, 0.102, 0.172, 0.038, 0.109],
          [-0.043, 0.165, 0.257, 0.026, 0.097],
          [-0.065, 0.207, 0.327, 0.016, 0.062],
          [-0.073, 0.225, 0.371, 0.004, 0.019],
        ],
        (x, y, z) => {
          const edge = 1 - smoothstep(x, -0.094, 0.026)
          const upper = smoothstep(y - 0.53 * Math.abs(z), -0.022, 0.041)
          return plumage(x, y, z, 0.14 + 0.35 * edge * upper, 0.11 * (1 - upper))
        },
        12
      )
      // Five separated fingers, then the rounded trailing edge of the fan.
      const tips = [
        [-0.15, 0.308, 0.475],
        [-0.094, 0.324, 0.517],
        [-0.034, 0.318, 0.534],
        [0.031, 0.299, 0.523],
        [0.091, 0.269, 0.494],
        [0.129, 0.239, 0.449],
        [0.149, 0.21, 0.398],
        [0.153, 0.18, 0.347],
        [0.16, 0.147, 0.299],
        [0.17, 0.119, 0.251],
        [0.175, 0.087, 0.203],
        [0.173, 0.055, 0.155],
        [0.164, 0.032, 0.11],
      ]
      tips.forEach(([x, y, z], i) => {
        const u = Math.min(i / 6, 1),
          v = Math.max(0, i - 6) / 6,
          root = [-0.115 + 0.119 * u + 0.036 * v, 0.139 - 0.12 * v, 0.227 - 0.18 * v]
        const section = (t, r, w) => [
          root[0] * (1 - t) + x * t - 0.066 * t * (1 - t),
          root[1] * (1 - t) + y * t + 0.029 * t * (1 - t),
          root[2] * (1 - t) + z * t,
          r,
          w,
        ]
        vane(
          [
            section(0, 0.014, 0.026),
            section(0.48, 0.012, 0.04),
            section(0.76, 0.009, i < 5 ? 0.023 : 0.038),
            section(0.94, 0.005, i < 5 ? 0.013 : 0.024),
            section(1, 0.001, 0.002),
          ],
          (px, py, pz, k) =>
            plumage(px, py, pz, 0.07 + 0.046 * (i % 3), 0.061).lerp(
              quill,
              0.17 * (1 + Math.cos((k % 6) * (Math.PI / 3)))
            )
        )
      })
      // Spread the flex from the feathered shoulder to the wrist. The
      // exposed primaries travel together while the elbow bends into the beat.
      for (const g of m.shapes.slice(start))
        bind(g, slot, slot + (d < 0 ? 1 : 2), (_, _y, z) => smoothstep(Math.abs(z), 0.028, 0.247))
    }
  },
}
