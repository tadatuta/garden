import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { principal, fitSpan } from '../cast.js'
import { MathUtils } from 'three'
import { color } from '../../paint.js'
import { bind, pivot, pulse } from '../rig.js'
import { sweep } from '../sculpt.js'
import { catches, plunges } from '../cycle.js'
import { leaf } from './seat.js'

const { smoothstep, clamp } = MathUtils
// Heel of the palm against the level part of the lip. The weight rests
// here while the opposite hand lets go and reaches for another captive.
export const pad = [-0.922, 9.132, 1.742]
const knuckles = [
  [-1.052, 9.247, 1.586],
  [-1.079, 9.244, 1.662],
  [-1.061, 9.222, 1.741],
  [-1.012, 9.205, 1.821],
]
export const taps = [catches[0] + 0.103, catches[1] + 0.137]

export function restingArm(m, glaze) {
  const n = m.world.cpu ? 20 : 40
  // The elbow hangs over the outside of the rail. The inside of the
  // crook is pinched, with the heel of the hand flattening against gold.
  const rows = [
    [0.081, 10.022, 0.402, 0.215, 0.234],
    [0.021, 10.063, 0.718, 0.32, 0.296],
    [0.017, 10.02, 1.039, 0.332, 0.29],
    [0.068, 9.922, 1.335, 0.302, 0.263],
    [0.224, 9.738, 1.663, 0.263, 0.231],
    [0.384, 9.546, 1.942, 0.234, 0.199],
    [0.539, 9.33, 2.191, 0.214, 0.185],
    [0.635, 9.069, 2.296, 0.196, 0.173],
    [0.678, 8.883, 2.299, 0.171, 0.161],
    [0.663, 8.789, 2.292, 0.158, 0.155],
    [0.603, 8.742, 2.324, 0.141, 0.142],
    [0.502, 8.743, 2.359, 0.14, 0.136],
    [0.359, 8.786, 2.377, 0.141, 0.137],
    [0.187, 8.866, 2.367, 0.159, 0.146],
    [-0.037, 8.986, 2.331, 0.162, 0.151],
    [-0.251, 9.116, 2.249, 0.151, 0.14],
    [-0.432, 9.235, 2.143, 0.128, 0.12],
    [-0.605, 9.275, 2.011, 0.1, 0.099],
    [-0.714, 9.274, 1.89, 0.092, 0.095],
    [-0.798, 9.261, 1.805, 0.105, 0.112],
    [-0.909, 9.247, 1.742, 0.107, 0.141],
    [-1.022, 9.238, 1.696, 0.079, 0.146],
    [-1.075, 9.231, 1.676, 0.056, 0.102],
    [-1.094, 9.238, 1.667, 0.001, 0.001],
  ]
  // Broken strip of pale paint along the inward edge of the upper arm,
  // and a second one across the backs of the knuckles in the panel.
  const arm = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      const [cx, cy, , r] = rows[row]
      const edge = row < 10 ? (cx - x) / r : (y - cy) / r
      const shoulder =
        row < 10
          ? smoothstep(row, 1, 3) * (1 - smoothstep(row, 6, 9))
          : smoothstep(row, 11, 15) * (1 - smoothstep(row, 18, 22))
      const line = smoothstep(edge + 0.036 * Math.sin(106 * y + 47 * z), 0.68, 0.96)
      return glaze(x, y, z).lerp(color(0xffedb3), (row < 10 ? 0.78 : 0.51) * line * shoulder)
    },
    n,
    [1, 0, 0]
  )
  fitSpan(arm, principal(), 0, n, 1, 10)
  fitSpan(arm, principal(), 1, n, 10, 18)
  fitSpan(arm, principal(), 5, n, 18, 23)
  const p = arm.attributes.position
  // Conform the underside of the palm to the lip instead of approximating
  // contact with a sphere. Preserve a small skin thickness at the edge.
  for (let i = 18 * n; i < p.count; i++) {
    const y = p.getY(i)
    const padWeight = smoothstep(-p.getX(i), 0.74, 0.89)
    p.setY(i, Math.max(pad[1] + 0.0003, y - 0.026 * padWeight * (1 - smoothstep(y, 9.17, 9.237))))
  }
  arm.computeVertexNormals()
  leaf(arm, (x, y, z, i) => {
    const row = Math.floor(i / n)
    const q = rows[row]
    if (row < 10) {
      const t = row / 9,
        along = clamp((x - q[0]) / 0.3, -1, 1)
      return [319 + 118 * t + 23 * along, 81 + 252 * t - 10 * along, 0.52]
    }
    const t = clamp((0.6 - x) / 1.6, 0, 1)
    return [442 - 197 * t, 431 - 104 * t - 116 * (y - q[1]), 0.56]
  })
  const weights = bind(arm, 3).attributes.joints
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / n)
    if (row < 10) weights.setXYZ(i, 0, 3, Math.round(255 * smoothstep(row, 1, 8)))
    else weights.setXYZ(i, 3, 4, Math.round(255 * smoothstep(row, 12, 18)))
  }
  nativeSpan(arm, principal(), 0, n, 0, 18, 10)
  for (const [i, [x, y, z]] of knuckles.entries()) {
    const dx = [0.292, 0.359, 0.31, 0.205][i]
    const finger = m.curl(
      [
        [x + 0.065, y - 0.013, z + (i === 0 ? 0.035 : i === 3 ? -0.015 : 0.009)],
        [x - 0.064, y + 0.016, z - 0.016],
        [x - 0.61 * dx, y + 0.046, z - 0.042],
        [x - 0.88 * dx, y + 0.023, z - 0.059],
        [x - dx, y - 0.019, z - 0.065],
      ],
      [0.014, 0.026, 0.024, 0.019, 0.005],
      (a, b, c) => glaze(a, b, c).lerp(color(0xe9ddac), smoothstep(x - a, 0.04, dx) * 0.72),
      m.world.cpu ? 12 : 24,
      m.world.cpu ? 8 : 14
    )
    leaf(finger, (a, b) => [224 - 173 * (x - a), 309 - 120 * (b - y) + 4 * i, 0.46])
    bind(finger, 4, 5 + i, (a) => smoothstep(x - a, 0, 0.095))
    tubeDigit(finger, principal(), i + 1)
  }
}

export function brace(b, pose) {
  const { t, catchWeight, gulp, reach } = pose
  const recovery = pulse(t, 10.24, 10.87, 11.12, 11.33) + pulse(t, 21.97, 22.95, 23.04, 23.36)
  const shift = 0.042 * recovery - 0.068 * catchWeight + 0.019 * gulp
  pivot(b[3], b[0], pad, 0, shift * 0.23, shift * 0.42, -0.026 * reach, shift * 0.24, 0)
  pivot(b[4], b[0], pad, 0, shift, 0)
  for (let i = 0; i < knuckles.length; i++) {
    let lift = 0
    for (const at of taps)
      lift += pulse(t - at, -0.76 + 0.046 * i, -0.41 + 0.046 * i, -0.21 + 0.024 * i, 0.033 * i)
    for (const k of [0, 4]) lift += 0.47 * pulse(t - plunges[k].t, -0.03, 0.19, 0.32, 0.89)
    pivot(b[5 + i], b[4], knuckles[i], 0, (i - 1.5) * 0.066 * lift, -(0.139 + 0.036 * i) * lift)
  }
}
