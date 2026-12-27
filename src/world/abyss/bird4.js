import { MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { assign } from '../rig.js'
import { sweep } from '../sculpt.js'

const { smoothstep } = MathUtils
const ink = color(0x13151d)
const lapis = color(0x303b4a)
const umber = color(0x554237)
const russet = color(0x582c22)

function stroke(x, y, z, blue, warm) {
  const lay = fb(43 * x + 18 * y - 19 * Math.abs(z), 9 * x + 7 * y + 16 * Math.abs(z))
  return ink
    .clone()
    .lerp(lapis, blue)
    .lerp(umber, warm)
    .multiplyScalar(1 + 0.17 * lay)
}

// A swallow with a russet bib and a pair of thin, upturned tail streamers.
export default {
  name: 'Ласточка-касатка',
  voice: ['warble', 0.047, 1.54, 13.318],
  flutter: [9.63, 0.86, 4.32],
  model(m, slot) {
    sweep(
      m,
      [
        [-0.209, 0.064, 0, 0.008],
        [-0.197, 0.068, 0, 0.039, 0.045],
        [-0.174, 0.07, 0, 0.053, 0.059],
        [-0.146, 0.067, 0, 0.06, 0.062],
        [-0.119, 0.052, 0, 0.057, 0.057],
        [-0.09, 0.026, 0, 0.062, 0.056],
        [-0.047, 0.003, 0, 0.076, 0.072],
        [0.003, -0.006, 0, 0.074, 0.071],
        [0.063, -0.006, 0, 0.053, 0.056],
        [0.124, 0.002, 0, 0.031, 0.042],
        [0.168, 0.01, 0, 0.006, 0.029],
      ],
      (x, y, z) => {
        const u = Math.abs(z)
        const mantle = smoothstep(y - 0.43 * u, 0.012, 0.095)
        const breast = (1 - smoothstep(y + 0.31 * u, -0.046, -0.011)) * smoothstep(x, -0.11, -0.055)
        const bib =
          (1 - smoothstep(x, -0.15, -0.112)) *
          (1 - smoothstep(y + 0.39 * u, 0.038, 0.067)) *
          (1 - smoothstep(u, 0.036, 0.057))
        const brow = smoothstep(y, 0.084, 0.112) * (1 - smoothstep(x, -0.185, -0.157))
        return stroke(x, y, z, 0.14 + 0.46 * mantle, 0.21 * breast).lerp(russet, 0.74 * bib + 0.43 * brow)
      },
      m.world?.cpu ? 14 : 22
    )
    // The short, broad bill tapers from the corners of the open mouth.
    for (const d of [-1, 1])
      sweep(
        m,
        [
          [-0.172, 0.058 + d * 0.009, 0, 0.012, 0.052],
          [-0.205, 0.057 + d * 0.012, 0, 0.011, 0.033],
          [-0.231, 0.056 + d * 0.014, 0, 0.006, 0.013],
          [-0.248 - d * 0.004, 0.054 + d * 0.011, 0, 0.001],
        ],
        (x, y, z) => {
          const ridge = smoothstep(y - 0.22 * Math.abs(z), 0.058, 0.072)
          return stroke(x, y, z, 0.079, d > 0 ? 0.16 + 0.45 * ridge : 0.41)
        },
        8
      )
    for (const d of [-1, 1]) {
      m.oval([-0.17, 0.079, 0.056 * d], [0.015, 0.012, 0.007], 0x37292a, [0, 0, -0.12], 9)
      m.oval([-0.172, 0.079, 0.061 * d], [0.01, 0.01, 0.005], 0x090707, [], 9)
      m.oval([-0.175, 0.084, 0.065 * d], [0.0028, 0.002, 0.0018], 0xbca18a, [], 6)
      m.oval([-0.206, 0.066, 0.031 * d], [0.006, 0.002, 0.0017], 0x151113, [0, 0, 0.2], 6)
      // Tucked toes are only visible against the underside on a bank.
      m.curl(
        [
          [0.01, -0.063, 0.036 * d],
          [0.033, -0.078, 0.039 * d],
          [0.055, -0.064, 0.042 * d],
          [0.036, -0.066, 0.044 * d],
        ],
        [0.006, 0.007, 0.004, 0.001],
        0x34241f,
        8,
        5
      )

      for (let i = 0; i < 5; i++) {
        const x = 0.207 + 0.004 * i * i,
          z = d * (0.009 + 0.019 * i)
        sweep(
          m,
          [
            [0.096, 0, z * 0.36, 0.014, 0.015],
            [0.158, 0.012, z * 0.64, 0.01, 0.02],
            [x - 0.021, 0.02, z * 0.94, 0.006, 0.016],
            [x, 0.024, z, 0.001, 0.002],
          ],
          (px, py, pz) => stroke(px, py, pz, 0.09 + 0.045 * (i % 3), 0.11),
          6
        )
      }
      sweep(
        m,
        [
          [0.095, 0.008, d * 0.027, 0.012, 0.017],
          [0.182, 0.017, d * 0.068, 0.01, 0.024],
          [0.246, 0.018, d * 0.093, 0.007, 0.018],
          [0.312, 0.029, d * 0.122, 0.004, 0.01],
          [0.356, 0.053, d * 0.137, 0.003, 0.007],
          [0.38, 0.076, d * 0.141, 0.001],
        ],
        (x, y, z, i) => stroke(x, y, z, 0.12 + 0.11 * Math.cos((i % 8) * (Math.PI / 4)), 0.059),
        8
      )

      const start = m.shapes.length
      const wing = (rows, dye, n = 6) =>
        sweep(
          m,
          rows.map(([x, y, z, h, w]) => [x, y, z * d, h, w]),
          dye,
          n,
          [1, 0, 0]
        )
      wing(
        [
          [-0.028, 0.017, 0.018, 0.033, 0.059],
          [0.002, 0.049, 0.09, 0.043, 0.093],
          [-0.034, 0.115, 0.185, 0.033, 0.107],
          [-0.067, 0.176, 0.26, 0.022, 0.091],
          [-0.064, 0.226, 0.336, 0.013, 0.058],
          [-0.035, 0.256, 0.399, 0.004, 0.017],
        ],
        (x, y, z) => {
          const u = Math.abs(z)
          const bend = y - 0.58 * u
          const leading = 1 - smoothstep(x, -0.093, 0.019)
          const feather = smoothstep(bend, -0.018, 0.028)
          const coverts = smoothstep(u, 0.081, 0.129) * (1 - smoothstep(u, 0.213, 0.271))
          return stroke(x, y, z, feather * (0.13 + 0.34 * leading + 0.23 * coverts), 0.09 * (1 - feather))
        },
        12
      )
      // A narrow hand sweeps back from a pronounced bend at the wrist.
      const tips = [
        [0.036, 0.309, 0.531],
        [0.059, 0.293, 0.508],
        [0.083, 0.267, 0.469],
        [0.099, 0.239, 0.423],
        [0.109, 0.211, 0.378],
        [0.113, 0.178, 0.335],
        [0.12, 0.151, 0.295],
        [0.131, 0.123, 0.252],
        [0.14, 0.092, 0.212],
        [0.149, 0.063, 0.17],
        [0.148, 0.038, 0.128],
        [0.135, 0.017, 0.088],
      ]
      tips.forEach(([x, y, z], i) => {
        const hand = Math.min(i / 5, 1),
          arm = Math.max(i - 5, 0) / 6
        const section = (t, h, w) => [
          x * t + (1 - t) * (-0.124 + 0.136 * hand + 0.029 * arm - 0.092 * t),
          y * t + (1 - t) * (0.157 - 0.137 * arm + 0.044 * t),
          z * t + (1 - t) * (0.233 - 0.196 * arm),
          h,
          w,
        ]
        wing(
          [
            section(0, 0.014, 0.027),
            section(0.41, 0.012, 0.039),
            section(0.74, 0.008, 0.033),
            section(0.94, 0.004, i < 5 ? 0.012 : 0.02),
            section(1, 0.001, 0.002),
          ],
          (px, py, pz, k) => {
            const shaft = 0.5 - 0.5 * Math.cos((k % 6) * (Math.PI / 3))
            return stroke(px, py, pz, 0.067 + 0.14 * (1 - shaft), 0.045 + 0.13 * shaft + 0.027 * (i % 3))
          }
        )
      })
      assign(m, start, slot + (d < 0 ? 1 : 2))
    }
  },
}
