import { MathUtils } from 'three'
import { color } from '../../paint.js'
import { bind } from '../rig.js'
import { sweep } from '../sculpt.js'

const soot = color(0x171616),
  umber = color(0x392c24),
  slate = color(0x28272c)

function plumage(x, y, z) {
  const throat =
    (1 - MathUtils.smoothstep(x, -0.16, -0.064)) * (1 - MathUtils.smoothstep(y, 0.008, 0.055))
  const back = MathUtils.smoothstep(y, 0.002, 0.102)
  const stroke = 0.95 + 0.05 * Math.sin(x * 123 + y * 41 + 3 * Math.sin(Math.abs(z) * 31))
  return soot
    .clone()
    .lerp(slate, back)
    .lerp(umber, throat * 0.73)
    .multiplyScalar(stroke)
}

export default {
  name: 'Чёрный стриж',
  voice: ['warble', 0.043, 1.61, 4.63],
  flutter: [11.36, 0.65, 1.31],
  model(m, slot) {
    sweep(
      m,
      [
        [-0.215, 0.051, 0, 0.008, 0.019],
        [-0.198, 0.057, 0, 0.038, 0.047],
        [-0.17, 0.06, 0, 0.061, 0.06],
        [-0.138, 0.053, 0, 0.065, 0.064],
        [-0.101, 0.036, 0, 0.062, 0.06],
        [-0.066, 0.015, 0, 0.075, 0.07],
        [-0.02, 0.005, 0, 0.077, 0.077],
        [0.065, -0.004, 0, 0.061, 0.063],
        [0.131, 0.005, 0, 0.037, 0.043],
        [0.197, 0.017, 0, 0.006, 0.016],
      ],
      plumage,
      20
    )
    sweep(
      m,
      [
        [-0.181, 0.055, 0, 0.015, 0.045],
        [-0.214, 0.052, 0, 0.017, 0.03],
        [-0.235, 0.049, 0, 0.009, 0.015],
        [-0.248, 0.039, 0, 0.001],
      ],
      0x332a21,
      8
    )
    sweep(
      m,
      [
        [-0.176, 0.039, 0, 0.01, 0.043],
        [-0.209, 0.031, 0, 0.008, 0.027],
        [-0.244, 0.035, 0, 0.001],
      ],
      0x261c18,
      8
    )
    for (const d of [-1, 1]) {
      m.oval([-0.174, 0.073, d * 0.057], [0.014, 0.012, 0.007], 0x110d0b, [], 9)
      m.oval([-0.179, 0.077, d * 0.063], [0.0025, 0.002, 0.0015], 0x8a7254, [], 6)
      // The outer rectrices turn up slightly beyond the central notch.
      for (let i = 0; i < 4; i++) {
        const x = 0.264 + 0.009 * i * i,
          z = d * (0.011 + i * 0.024)
        sweep(
          m,
          [
            [0.092, 0.004, z * 0.33, 0.014, 0.017],
            [0.169, 0.02, z * 0.61, 0.012, 0.024],
            [x - 0.041, 0.032 + i * 0.005, z * 0.94, 0.006, 0.018],
            [x, 0.041 + i * 0.009, z, 0.001, 0.002],
          ],
          i % 2 ? 0x141316 : 0x211c1b,
          6
        )
      }
      const joint = slot + (d < 0 ? 1 : 2)
      const wing = (rows, dye, sides = 8) => {
        const vane = sweep(
          m,
          rows.map(([x, y, z, h, w]) => [x, y, z * d, h, w]),
          dye,
          sides,
          [1, 0, 0]
        )
        // The axilla stays on the breast while the elbow turns less than
        // the primaries, bending the wing through the wrist.
        bind(vane, slot, joint, (_x, _y, z) => {
          const reach = Math.abs(z)
          return (
            0.67 * MathUtils.smoothstep(reach, 0.044, 0.153) +
            0.33 * MathUtils.smoothstep(reach, 0.2, 0.39)
          )
        })
      }
      wing(
        [
          [-0.034, 0.018, 0.016, 0.031, 0.063],
          [-0.022, 0.056, 0.091, 0.032, 0.08],
          [-0.037, 0.102, 0.158, 0.027, 0.102],
          [-0.063, 0.161, 0.231, 0.019, 0.091],
          [-0.091, 0.215, 0.312, 0.012, 0.047],
          [-0.082, 0.263, 0.399, 0.003, 0.009],
        ],
        plumage,
        12
      )
      // Overlapping vanes fan from the wrist, the longest primary sweeping back.
      for (let i = 0; i < 10; i++) {
        const t = i / 9,
          x = -0.053 + 0.177 * Math.sin(t * 1.58) + 0.025 * t,
          z = 0.535 - 0.337 * Math.pow(t, 1.18),
          y = 0.323 - 0.26 * t,
          dye = color(i % 2 ? 0x171517 : 0x201c1e)
        wing(
          [
            [-0.1 + t * 0.126, 0.155 - 0.115 * t, 0.227 - 0.169 * t, 0.014, 0.029],
            [-0.103 + t * 0.181, 0.224 - 0.167 * t, 0.343 - 0.233 * t, 0.01, 0.035],
            [x - 0.044, y - 0.017, z - 0.065, 0.006, 0.024],
            [x - 0.013, y - 0.005, z - 0.019, 0.003, 0.01],
            [x, y, z, 0.001, 0.001],
          ],
          (x, y, z, vertex) =>
            dye
              .clone()
              .lerp(umber, vertex % 8 === 4 ? 0.24 : 0.04)
              .multiplyScalar(0.95 + 0.05 * Math.sin((x + y - Math.abs(z)) * 112 + i * 0.71))
        )
      }
    }
  },
}
