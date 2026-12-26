import { TAU, clamp, color } from '../../paint.js'
import { rings, join } from '../sculpt.js'
import { digit } from '../extremities.js'

const skin = 0xeac89f
const ochre = color(0x9d6246)
const flush = color(0xc87b59)
const bell = (x, radius) => Math.exp(-((x / radius) ** 2))

// The figure is prone, with the near hip rolled up. Work across the spine
// in the same planes used to weight the jaw, waist and two bending knees.
function sections(f, profile, section, paint) {
  const sides = f.world.cpu ? 20 : 32
  const rows = []
  for (const [j, p] of profile.entries()) {
    rows.push(p)
    const next = profile[j + 1]
    if (!next || f.world.cpu) continue
    const a = profile[j - 1] || p,
      b = profile[j + 2] || next
    rows.push(p.map((v, i) => (9 * (v + next[i]) - a[i] - b[i]) / 16))
  }
  return rings(
    f,
    rows.length,
    sides,
    (j, a) => section(rows[j], Math.sin(a), Math.cos(a)),
    (x, y, z, i) => {
      const a = (i * TAU) / sides
      return paint(x, y, z, Math.sin(a), Math.cos(a)).multiplyScalar(
        1 + 0.016 * Math.sin(38 * x + 13 * y + 21 * z) + 0.009 * Math.cos(53 * y - 7 * x)
      )
    }
  )
}

function trunk(f) {
  return sections(
    f,
    [
      [-0.577, 0.07, 0.129, 0.136, 0.136],
      [-0.755, 0.003, 0.162, 0.212, 0.243],
      [-0.938, -0.025, 0.188, 0.273, 0.306],
      [-1.115, -0.004, 0.195, 0.282, 0.33],
      [-1.283, 0.028, 0.198, 0.263, 0.314],
      [-1.436, 0.069, 0.191, 0.234, 0.279],
      [-1.58, 0.101, 0.183, 0.21, 0.249],
      [-1.701, 0.127, 0.177, 0.216, 0.258],
      [-1.872, 0.137, 0.177, 0.242, 0.308],
      [-1.982, 0.13, 0.174, 0.251, 0.346],
      [-2.058, 0.094, 0.167, 0.245, 0.331],
      [-2.154, 0.026, 0.163, 0.193, 0.263],
      [-2.225, -0.045, 0.169, 0.093, 0.166],
      [-2.259, -0.07, 0.171, 0.005, 0.009],
    ],
    ([x, y, z, h, w], up, side) => {
      const q = w * side
      const blades = bell(Math.abs(q) - 0.18, 0.098) * bell(x + 1.106, 0.215)
      const spine = bell(q, 0.04)
      const roll = 0.195 * bell(x + 2.05, 0.49)
      return [x, y + q * roll + up * h + Math.max(0, up) * (0.025 * blades - 0.018 * spine), z + q]
    },
    (x, y, z, up, side) => {
      const shade = 0.41 * clamp((x + 1.7) * 1.32) + 0.15 * Math.max(0, -up)
      const groove = 0.13 * bell(side, 0.145) * Math.max(0, up)
      return color(skin).lerp(ochre, shade + groove)
    }
  )
}

function leg(f, d, z, h) {
  return sections(
    f,
    [
      [-1.833, 0.142, 0.067, 0.06],
      [-1.958, 0.125, 0.182, 0.166],
      [-2.047, 0.094, 0.231, 0.194],
      [-2.134, 0.045, 0.23, 0.202],
      [-2.211, -0.027, 0.21, 0.195],
      [-2.311, -0.113, 0.204, 0.189],
      [-2.42, -0.199, 0.185, 0.172],
      [-2.546, -0.244, 0.161, 0.151],
      [-2.643, -0.276, 0.139, 0.134],
      [-2.705, -0.291, 0.135, 0.129],
      [-2.754, -0.289, 0.137, 0.131],
      [-2.819, -0.282, 0.124, 0.118],
      [-2.893, -0.263, 0.114, 0.108],
      [-3.013, -0.219, 0.124, 0.119],
      [-3.135, -0.183, 0.132, 0.13],
      [-3.247, -0.161, 0.124, 0.119],
      [-3.365, -0.145, 0.108, 0.098],
      [-3.484, -0.133, 0.091, 0.08],
      [-3.64, -0.101, 0.077, 0.069],
      [-3.746, -0.078, 0.074, 0.065],
      [-3.821, -0.059, 0.093, 0.077],
      [-3.884, -0.058, 0.081, 0.067],
      [-3.934, -0.064, 0.041, 0.037],
      [-3.946, -0.068, 0.004, 0.003],
    ],
    ([x, y, r, w], up, side) => {
      const outer = side * d
      const roll = clamp((-x - 1.847) / 0.413)
      const cap = bell(x + 2.754, 0.072) * bell(side, 0.58)
      const shin = bell(x + 3.23, 0.365) * bell(outer + 0.19, 0.26)
      const calf = bell(x + 3.146 + outer * 0.045, 0.161)
      const ankle = bell(x + 3.785 + outer * 0.021, 0.043)
      const relief = up < 0 ? 0.018 * cap + 0.011 * shin : 0.015 * calf * (1 - outer)
      return [
        x,
        y + h * roll + up * (r + relief),
        z - d * 0.034 * (1 - roll) + side * (w + 0.015 * ankle * side ** 2),
      ]
    },
    (x, y, z, up, side) => {
      const joint = 0.284 * bell(x + 2.749, 0.099) + 0.22 * bell(x + 3.82, 0.093)
      const shade = 0.23 * clamp(-side * d) * bell(x + 2.22, 0.517) + 0.13 * clamp(-up)
      return color(skin)
        .lerp(flush, joint)
        .lerp(ochre, shade + (d < 0 ? 0.093 : 0))
    }
  )
}

// The heel leads the kick. The inner arch rises towards the instep and
// the ball spreads under the big toe. The far toes curl a little farther.
function foot(f, d, z, h) {
  const pad = sections(
    f,
    [
      [-3.849, 0.009, 0.024, 0.024],
      [-3.85, -0.027, 0.079, 0.062],
      [-3.843, -0.071, 0.101, 0.074],
      [-3.864, -0.115, 0.095, 0.075],
      [-3.904, -0.157, 0.084, 0.071],
      [-3.946, -0.198, 0.074, 0.074],
      [-3.981, -0.235, 0.071, 0.081],
      [-4.012, -0.278, 0.067, 0.095],
      [-4.027, -0.306, 0.06, 0.103],
      [-4.036, -0.328, 0.046, 0.094],
      [-4.043, -0.351, 0.025, 0.059],
      [-4.045, -0.358, 0.004, 0.005],
    ],
    ([x, y, r, w], sole, side) => {
      const arch = bell(y + 0.177, 0.067) * clamp(0.53 - side * d)
      return [x - r * sole + 0.026 * arch * clamp(sole), y + h, z + w * side]
    },
    (x, y, z, sole) =>
      color(skin).lerp(flush, 0.11 + 0.234 * clamp(sole) + 0.137 * bell(y - h + 0.31, 0.057))
  )
  for (const [i, [offset, radius, length]] of [
    [-0.068, 0.032, 0.121],
    [-0.019, 0.025, 0.115],
    [0.02, 0.022, 0.102],
    [0.054, 0.02, 0.09],
    [0.082, 0.018, 0.073],
  ].entries()) {
    digit(
      f,
      (t) => [
        -4.019 - 0.037 * t - (d < 0 ? 0.032 : 0.018) * t ** 2 + 0.002 * i,
        h - 0.305 - length * t,
        z + offset * d * (0.86 + 0.216 * t),
      ],
      radius,
      d < 0 ? 0xdfb990 : skin,
      [1, 0, 0],
      1.09
    )
  }
  return pad
}

export function captiveBody(f, { follow, limbs }) {
  const back = trunk(f)
  follow(back, limbs[0])
  for (const d of [-1, 1]) {
    const start = f.shapes.length
    const z = 0.181 + 0.197 * d,
      h = 0.066 * d
    const thigh = leg(f, d, z, h)
    const sole = foot(f, d, z, h)
    for (const g of [back, thigh]) join(g, [-2.014, 0.096 + h, z - d * 0.044], [0.353, 0.325, 0.267])
    for (const g of [thigh, sole]) join(g, [-3.841, h - 0.065, z], [0.155, 0.148, 0.11])
    for (const g of f.shapes.slice(start)) follow(g, limbs[d < 0 ? 0 : 1])
  }
}
