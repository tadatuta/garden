import { supporting } from '../cast.js'
import { deferSpan } from '../nativeSpan.js'
import { TAU, clamp, color, fb } from '../../paint.js'
import { rings, join } from '../sculpt.js'
import { digit } from '../extremities.js'

const skin = 0xe9d2af
const farSkin = 0xdcc19e
const ochre = color(0xa27c58)
const flush = color(0xc78d70)
const chalk = color(0xf1e7ce)
const umber = color(0x745b48)
const slate = color(0x818f8a)
const bell = (x, radius) => Math.exp(-((x / radius) ** 2))

// The two legs tense out of phase. The second pull is shorter and the
// small recoil dies down as the body is drawn into the bill.
export function captiveEffort({ t, flutter, swallow, turn = 0 }, side) {
  const phase = t * (4.82 + 0.53 * turn) - 0.81 * side
  const tremor = Math.sin(2.16 * phase + 0.83 * turn + 0.29 * side)
  const force = 0.63 + 0.37 * bell(swallow - 0.27, 0.35)
  return flutter * force * (0.77 * Math.sin(phase) + 0.23 * tremor)
}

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
      const a = ((i % sides) * TAU) / sides
      // The grain lengthens along the limbs and turns under the heel.
      // Sampling in bind space keeps it continuous across the joints.
      const fold = bell(x + 4.025, 0.255)
      const along = 4.2 * x - (1.8 + 14.2 * fold) * y
      const across = (12.2 - 5.5 * fold) * y + 10.4 * z + 0.17 * Math.sin(6.2 * x)
      const wash = fb(along, across)
      const stroke = fb(1.8 * along + 6.2, 2.75 * across - 2.5)
      return paint(x, y, z, Math.sin(a), Math.cos(a))
        .lerp(wash > 0 ? chalk : ochre, 0.148 * Math.abs(wash))
        .multiplyScalar(1 + 0.027 * stroke)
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
      const across = Math.abs(q)
      const blades = bell(across - 0.18 - 0.21 * (x + 1.106), 0.098) * bell(x + 1.106, 0.215)
      const lumbar = bell(across - 0.078, 0.055) * bell(x + 1.45, 0.28)
      const crest = bell(across - 0.206, 0.073) * bell(x + 1.817 + 0.13 * q, 0.112)
      const hip = bell(x + 2.036, 0.151)
      const seat = hip * bell(across - 0.158, 0.102)
      const dimple = bell(across - 0.091, 0.028) * bell(x + 1.842 + 0.07 * q, 0.043)
      const spine = bell(q + 0.027 * hip, 0.04 + 0.013 * hip)
      const roll = 0.195 * bell(x + 2.05, 0.49)
      const rib = bell(x + 1.29 + 0.27 * across, 0.176) * bell(across - 0.193, 0.087)
      // The chest faces down and narrows sharply under the folded
      // arms. The sternum turns inwards under its load.
      const chest = bell(x + 1.115 - 0.16 * q, 0.143) * bell(across - 0.131, 0.107)
      const notch = bell(x + 1.126, 0.156) * bell(q, 0.04)
      const tuck = bell(x + 1.252 - 0.3 * across, 0.041) * bell(across - 0.141, 0.097)
      const relief =
        0.025 * blades +
        0.016 * lumbar +
        0.018 * crest +
        0.037 * seat -
        0.009 * dimple -
        (0.015 + 0.027 * hip) * spine
      return [
        x,
        y +
          q * roll +
          up * h +
          clamp(up) * relief -
          clamp(-up) * (0.012 * rib + 0.019 * chest - 0.009 * notch - 0.008 * tuck),
        z + q,
      ]
    },
    (x, y, z, up, side) => {
      const crease = bell(x + 1.252 - 0.078 * Math.abs(side), 0.051) * clamp(-up)
      const shade = 0.141 * crease + 0.41 * clamp((x + 1.7) * 1.32) + 0.15 * Math.max(0, -up)
      const hip = bell(x + 2.036, 0.151)
      const groove = (0.097 + 0.17 * hip) * bell(side, 0.145) * clamp(up)
      const light = bell(Math.abs(side) - 0.56, 0.34) * clamp(up)
      const turn = bell(x + 1.895, 0.25) * bell(side - 0.63, 0.44) * clamp(up)
      return color(skin)
        .lerp(chalk, light * (0.23 + 0.17 * hip))
        .lerp(ochre, shade)
        .lerp(slate, 0.16 * turn)
        .lerp(umber, groove)
    }
  )
}

// Follow the turn from the raised hip into the thigh, fading the fold
// before it reaches the outside of the leg.
function thighFold(x, up, outer) {
  return bell(x + 2.229 - 0.046 * outer, 0.037) * clamp(up) * clamp(0.74 - outer)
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
      [-2.252, -0.064, 0.206, 0.192],
      [-2.311, -0.113, 0.204, 0.189],
      [-2.42, -0.199, 0.185, 0.172],
      [-2.546, -0.244, 0.161, 0.151],
      [-2.643, -0.276, 0.139, 0.134],
      [-2.705, -0.291, 0.135, 0.129],
      [-2.754, -0.289, 0.137, 0.131],
      [-2.784, -0.287, 0.133, 0.126],
      [-2.819, -0.282, 0.124, 0.118],
      [-2.893, -0.263, 0.114, 0.108],
      [-3.013, -0.219, 0.124, 0.119],
      [-3.135, -0.183, 0.132, 0.13],
      [-3.247, -0.161, 0.124, 0.119],
      [-3.365, -0.145, 0.108, 0.098],
      [-3.484, -0.133, 0.091, 0.08],
      [-3.64, -0.101, 0.077, 0.069],
      [-3.746, -0.078, 0.074, 0.065],
      [-3.783, -0.066, 0.083, 0.071],
      [-3.821, -0.059, 0.093, 0.077],
      [-3.884, -0.058, 0.081, 0.067],
      [-3.934, -0.064, 0.041, 0.037],
      [-3.946, -0.068, 0.004, 0.003],
    ],
    ([x, y, r, w], up, side) => {
      const outer = side * d
      const roll = clamp((-x - 1.847) / 0.413)
      const seat = bell(x + 2.108, 0.102) * bell(outer + 0.17, 0.67)
      const hamstrings = bell(x + 2.429, 0.202) * bell(Math.abs(outer) - 0.49, 0.33)
      const thigh = bell(x + 2.445 - 0.099 * outer, 0.173) * bell(up + 0.37, 0.43)
      const cap = bell(x + 2.754, 0.068) * bell(outer - 0.06, 0.53)
      const condyle = bell(x + 2.724 - 0.016 * outer, 0.053) * bell(up + 0.14, 0.41)
      const hollow = bell(x + 2.768, 0.049) * bell(outer, 0.55)
      const shin = bell(x + 3.23, 0.365) * bell(outer + 0.19 + 0.29 * (x + 3.23), 0.25)
      const calf = bell(x + 3.146 + outer * 0.076, 0.184) * bell(outer + 0.21, 0.93)
      const ankle = bell(x + 3.785 + outer * 0.021, 0.043)
      const tendon = bell(x + 3.605, 0.171) * bell(outer + 0.13, 0.31)
      const relief =
        up < 0
          ? 0.022 * cap + 0.016 * shin + 0.008 * thigh
          : 0.019 * seat -
            0.016 * thighFold(x, up, outer) +
            0.013 * hamstrings -
            0.015 * hollow +
            0.026 * calf +
            0.012 * tendon
      const tibia = bell(x + 3.42, 0.192) * clamp(-up) * clamp(outer)
      const width = w + 0.012 * thigh + 0.01 * condyle + 0.015 * ankle * side ** 2 - 0.012 * tibia
      return [x, y + h * roll + up * (r + relief), z - d * 0.034 * (1 - roll) + side * width]
    },
    (x, y, z, up, side) => {
      const outer = side * d
      const knee = bell(x + 2.749, 0.099)
      const joint = 0.23 * knee + 0.22 * bell(x + 3.82, 0.093)
      const shade = 0.23 * clamp(-outer) * bell(x + 2.22, 0.517) + 0.13 * clamp(-up)
      const fold = 0.23 * thighFold(x, up, outer) + 0.14 * knee * clamp(up)
      const light = bell(up - 0.49, 0.37) * clamp(outer) * (1 - knee)
      const reflection = d > 0 ? bell(x + 2.47, 0.255) * bell(up + 0.48, 0.39) * clamp(outer) : 0
      return color(d < 0 ? farSkin : skin)
        .lerp(chalk, 0.37 * light)
        .lerp(flush, joint)
        .lerp(ochre, shade)
        .lerp(slate, 0.17 * reflection)
        .lerp(umber, fold)
    }
  )
}

// The heel leads the kick. The inner arch rises towards the instep and
// the ball spreads under the big toe. The far toes curl a little farther.
function foot(f, d, z, h) {
  const tone = d < 0 ? farSkin : skin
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
      const heel = bell(y + 0.073, 0.045) * clamp(sole)
      const instep = bell(y + 0.206, 0.074) * bell(side * d + 0.22, 0.55)
      const ball = bell(y + 0.309, 0.036) * bell(side * d + 0.49, 0.54) * clamp(sole)
      return [
        x -
          r * sole +
          0.026 * arch * clamp(sole) -
          0.009 * heel +
          0.009 * instep * clamp(-sole) -
          0.009 * ball,
        y + h,
        z + (w + 0.008 * heel) * side,
      ]
    },
    (x, y, z, sole, side) => {
      const heel = bell(y - h + 0.073, 0.055)
      const ball = bell(y - h + 0.31, 0.057)
      const arch = bell(y - h + 0.177, 0.067) * clamp(0.53 - side * d)
      return color(tone)
        .lerp(chalk, 0.19 * clamp(-sole) * (1 - ball))
        .lerp(flush, 0.08 + 0.14 * clamp(sole) + 0.11 * heel + 0.16 * ball)
        .lerp(ochre, 0.15 * arch)
    }
  )
  for (const [i, [offset, radius, length]] of [
    [-0.068, 0.032, 0.121],
    [-0.019, 0.025, 0.115],
    [0.02, 0.022, 0.102],
    [0.054, 0.02, 0.09],
    [0.082, 0.018, 0.073],
  ].entries()) {
    const bend = (d < 0 ? 0.044 : 0.031) + 0.0031 * i
    digit(
      f,
      (t) => [
        -4.019 - 0.029 * t - bend * Math.max(0, t - 0.34) + 0.002 * i,
        h - 0.305 - length * (t - 0.12 * Math.max(0, t - 0.63)),
        z + offset * d * (0.86 + 0.16 * t + 0.061 * t ** 2),
      ],
      radius,
      tone,
      [1, 0, 0],
      1.09
    )
  }
  return pad
}

export function captiveBody(f, { follow, limbs }) {
  const back = trunk(f)
  const sides=f.world.cpu?20:32
  deferSpan(back,supporting(),4,sides)
  follow(back, limbs[0])
  for (const d of [-1, 1]) {
    const start = f.shapes.length
    const z = 0.181 + 0.197 * d,
      h = 0.066 * d
    const thigh = leg(f, d, z, h)
    const sole = foot(f, d, z, h)
    deferSpan(thigh,supporting(),2,sides)
    deferSpan(sole,supporting(),6,sides)
    for (const g of [back, thigh]) join(g, [-2.014, 0.096 + h, z - d * 0.044], [0.353, 0.325, 0.267])
    for (const g of [thigh, sole]) join(g, [-3.841, h - 0.065, z], [0.155, 0.148, 0.11])
    for (const g of f.shapes.slice(start)) follow(g, limbs[d < 0 ? 0 : 1])
  }
}
