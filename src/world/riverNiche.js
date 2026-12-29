import { modelJoint } from './figurePlanes.js'
import { color, clamp } from '../paint.js'
import { Model } from './art.js'
import { blend, sweep, join } from './sculpt.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'
import { portrait } from './riverNicheFace.js'

// Detail 19370,6380 to 20220,7000 on the large reproduction. The water
// is at row 544. Three faces at (355,245), (261,236), (440,236), a
// fourth back at the right jamb. Below the water the poses are inferred.
const size = 1.06
const opening = 'В проёме синей сферы'
const offset = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z]
function bather(w, index) {
  const m = new Model(w, 907, 313, opening + ['', ' · слева', ' · в глубине', ' · у правого края'][index])
  const n = w.cpu ? 8 : 12
  const dark = [0x352d2c, 0x1d2020, 0x10161b, 0x171c1e][index]
  const light = [0xf5d6aa, 0xe8b987, 0x92613d, 0xeac598][index]
  // The two pale hands and the lit flank stand out from the blue shadow.
  function skin(x, y, z) {
    const arch = [
      0.44 + 3.1 * (x + 0.272) + 1.4 * (z - 3),
      0.032 + 1.79 * (z - 2.93) + 0.87 * (x + 0.77),
      0.012 + 0.38 * (z - 2.52) + 0.094 * y,
      0.11 + 2.39 * (z - 2.786) - 1.66 * Math.abs(x - 0.784),
    ][index]
    const gain = clamp(arch + 0.032 * Math.cos(23 * x + 7 * z) - 0.75 * clamp((0.096 - y) * 6), 0.06, 1)
    return color(dark).lerp(color(light), gain)
  }
  const tube = (path, sides = n, axis) => sweep(m, path, skin, sides, axis)
  let torso
  function trunk(hip, shoulders, head, yaw) {
    const rear = index === 3
    const feminine = index === 0 || rear
    const axis = rear ? [0, -1, 0] : [Math.sin(yaw), 0, Math.cos(yaw)]
    const station = (t, r, d, bend = 0) => {
      const p = blend(hip, shoulders, t)
      return [...offset(p, bend * axis[0], bend * axis[1], bend * axis[2]), r, d]
    }
    const pelvis = feminine ? 0.211 : 0.164
    const path = [
      station(-0.21, 0.001, 0.001),
      station(-0.166, 0.139, 0.104),
      station(-0.09, pelvis * 0.95, 0.144),
      station(0.016, pelvis, 0.16),
      station(0.126, pelvis * 0.93, 0.152, 0.005),
      station(0.246, 0.16, 0.131, 0.014),
      station(0.397, 0.141, 0.114, 0.013),
      station(0.518, 0.152, 0.126),
      station(0.637, 0.17, 0.129, -0.012),
      station(0.712, 0.177, 0.134, -0.014),
      station(0.796, 0.185, 0.139, -0.019),
      station(0.863, 0.198, 0.129, -0.017),
      station(0.94, 0.216, 0.115, -0.007),
      station(1, 0.203, 0.092),
      station(1.056, 0.127, 0.073),
      station(1.095, 0.043, 0.049),
    ]
    const sides = w.cpu ? 16 : 28
    const body = tube(path, sides, axis)
    torso = body
    const p = body.attributes.position
    for (let k = 0; k < p.count; k++) {
      const row = Math.floor(k / sides),
        a = (k * 2 * Math.PI) / sides
      const f = Math.cos(a)
      const lobe = Math.sin(2 * a) ** 2
      const spine = [
        0, 0.014, 0.024, 0.026, 0.016, 0.009, 0, 0, 0.009, 0.011, 0.015, 0.016, 0.011, 0.008, 0, 0,
      ][row]
      const chest = [0, 0, 0, 0, 0, 0, 0, 0, 0.003, 0.084, 0.098, 0.041, 0.003, 0, 0, 0][row]
      const chestArc = Math.sin(2.62 * Math.asin(Math.sin(a))) ** 2
      // The terminal ring has a radius of only 1 mm. Fade the groove
      // before it would reverse the back through the pelvic centre.
      const groove = row === 0 ? 0 : 0.015 * (-f) ** 8
      const delta = f < 0 ? f * (spine * lobe - groove) : (feminine ? chest : chest * 0.14) * f * chestArc
      p.setXYZ(k, p.getX(k) + axis[0] * delta, p.getY(k) + axis[1] * delta, p.getZ(k) + axis[2] * delta)
      // As the spine turns away, the cleft and the two haunches
      // roll around the end of the pelvic volume and into the thighs.
      if (rear && row < 6) {
        const gain = [1, 1, 0.89, 0.57, 0.28, 0][row]
        const x = (p.getX(k) - hip[0]) / 0.206
        const crest = Math.exp(-(((Math.abs(x) - 0.48) / 0.39) ** 2))
        const cleft = Math.exp(-((x / 0.19) ** 2))
        p.setZ(k, p.getZ(k) + gain * (0.063 * crest - 0.024 * cleft))
        p.setY(k, p.getY(k) - gain * 0.038 * crest)
      }
      const shade = f > 0 ? Math.max(0, 1 - Math.abs(row - 8) * 0.74) * chestArc * f * 0.22 : 0
      skin(p.getX(k), p.getY(k), p.getZ(k))
        .multiplyScalar(1 - shade)
        .toArray(body.attributes.color.array, 3 * k)
    }
    body.computeVertexNormals()
    const neck = blend(shoulders, head, 0.54)
    tube([
      [...shoulders, 0.108],
      [...blend(shoulders, neck, 0.63), 0.079],
      [...neck, 0.071],
      [...head, 0.078],
    ])
  }
  function arm(start, elbow, wrist, end, raised = false) {
    const upper = (t) => blend(start, elbow, t)
    const lower = (t) => blend(elbow, wrist, t)
    const limb = tube([
      [...upper(-0.138), 0.006],
      [...upper(-0.093), 0.054],
      [...start, 0.071],
      [...upper(0.2), 0.065],
      [...upper(0.52), 0.052],
      [...upper(0.879), 0.041],
      [...elbow, 0.043],
      [...lower(0.21), 0.045],
      [...lower(0.45), 0.041],
      [...lower(0.83), 0.029],
      [...wrist, 0.026],
      [...lower(1.044), 0.018],
    ])
    modelJoint(limb, n, 6)
    for (const g of [limb, torso]) join(g, start, [0.119, 0.121, 0.105], 0.67)
    join(limb, elbow, [0.07, 0.079, 0.073])
    const at = (t) => blend(wrist, end, t)
    const up = raised ? [0, 1, 0] : [1, 0, 0]
    const palm = (t, d = 0, b = 0) => offset(at(t), d * up[0], d * up[1], b)
    tube(
      [
        [...palm(-0.03), 0.019, 0.024],
        [...palm(0.23), 0.024, 0.037],
        [...palm(0.42), 0.019, 0.039],
        [...palm(0.55), 0.012, 0.032],
        [...palm(0.62), 0.006, 0.009],
      ],
      n,
      up
    )
    // The fingers are held together over the open thumb in both hands
    // seen in profile. Keep a wedge of air between the two contours.
    for (let i = 0; i < 4; i++) {
      const d = (i - 1.5) * 0.015
      const t = [0.851, 0.942, 1, 0.961][i]
      m.curl(
        [
          palm(0.41, d),
          palm(0.64, d * 1.08, -0.003),
          palm(t - 0.06, d * 1.14, -0.012),
          palm(t, d * 1.08, -0.016),
        ],
        [0.011, 0.009, 0.007, 0.002],
        skin,
        7,
        5
      )
    }
    const sign = raised ? (index === 1 ? 1 : -1) : start[0] < elbow[0] ? 1 : -1
    const thumb = raised
      ? offset(wrist, index === 1 ? 0.126 : 0.162, 0.063 * sign, -0.015)
      : palm(0.64, 0.065 * sign, 0.01)
    m.curl(
      [
        palm(0.14, 0.017 * sign),
        palm(0.267, 0.038 * sign, 0.009),
        blend(palm(0.267, 0.038 * sign, 0.009), thumb, 0.6),
        thumb,
      ],
      [0.019, 0.017, 0.012, 0.004],
      skin,
      8,
      6
    )
  }
  function leg(root, knee, x, z, yaw) {
    // The riverbed slopes below the sill. Fit the sole to the same
    // triangle heights used for walking, keeping the heel under the hip.
    const bed = (a, b) =>
      w.ground ? terrainY(w.ground, X(907) + size * a, Z(313) + size * b) / size : -0.48 / size
    const foot = (t, h, r, d) => {
      const a = x + t * Math.sin(yaw),
        b = z + t * Math.cos(yaw)
      return [a, h, b, r, d]
    }
    const ankle = [x, bed(x, z) + 0.066, z]
    const thigh = (t) => blend(root, knee, t),
      shin = (t) => blend(knee, ankle, t)
    const upper = tube([
      [...thigh(-0.18), 0.026],
      [...root, 0.104],
      [...thigh(0.19), 0.11],
      [...thigh(0.51), 0.096],
      [...thigh(0.82), 0.075],
      [...knee, 0.065],
      [...thigh(1.112), 0.047],
      [...thigh(1.156), 0.001],
    ])
    const lower = tube([
      [...shin(-0.137), 0.003],
      [...shin(-0.082), 0.051],
      [...knee, 0.065],
      [...shin(0.24), 0.073],
      [...shin(0.39), 0.071],
      [...shin(0.66), 0.049],
      [...shin(0.87), 0.036],
      [...ankle, 0.04],
      [...shin(1.074), 0.019],
    ])
    for (const g of [upper, lower]) join(g, knee, [0.098, 0.114, 0.1])
    for (const g of [upper, torso]) join(g, root, [0.16, 0.215, 0.173], 0.58)
    const sole = tube(
      [
        foot(-0.061, 0.04, 0.001, 0.001),
        foot(-0.044, 0.043, 0.039, 0.041),
        foot(0, 0.048, 0.044, 0.048),
        foot(0.041, 0.038, 0.043, 0.038),
        foot(0.105, 0.031, 0.049, 0.031),
        foot(0.158, 0.026, 0.052, 0.026),
        foot(0.193, 0.021, 0.039, 0.021),
        foot(0.21, 0.017, 0.002, 0.002),
      ],
      n,
      [0, 1, 0]
    )
    const p = sole.attributes.position
    for (let i = 0; i < p.count; i++) {
      p.setY(i, bed(p.getX(i), p.getZ(i)) + Math.max(0, p.getY(i)))
      skin(p.getX(i), p.getY(i), p.getZ(i)).toArray(sole.attributes.color.array, 3 * i)
    }
    sole.computeVertexNormals()
  }
  function finish(head, angles) {
    const o = m.place(size, 0, 0, 0)
    portrait(o, w, head, angles, index)
  }
  return { trunk, arm, leg, finish }
}

export function riverNiche(w) {
  const woman = bather(w, 0)
  const face = [-0.275, 1.016, 2.988]
  woman.trunk([-0.249, 0.053, 2.968], [-0.333, 0.742, 2.945], face, 0.09)
  woman.arm(
    [-0.511, 0.706, 2.914],
    [-0.538, 0.373, 2.805],
    [-0.493, 0.079, 2.81],
    [-0.484, -0.081, 2.829]
  )
  woman.arm(
    [-0.152, 0.733, 2.963],
    [0.209, 0.76, 3.001],
    [0.583, 0.849, 3.039],
    [0.798, 0.967, 3.05],
    true
  )
  woman.leg([-0.366, 0.066, 2.958], [-0.431, -0.073, 3.318], -0.365, 2.979, -0.22)
  woman.leg([-0.13, 0.066, 2.956], [-0.063, -0.079, 3.315], -0.123, 2.969, 0.11)
  woman.finish(face, [0.135, -0.375, -0.38])

  const left = bather(w, 1)
  const profile = [-0.601, 1.016, 2.924]
  left.trunk([-0.867, 0.073, 2.899], [-0.741, 0.744, 2.867], profile, 1.24)
  left.arm(
    [-0.817, 0.731, 3.043],
    [-0.716, 0.39, 3.137],
    [-0.349, 0.147, 3.136],
    [-0.168, 0.062, 3.169],
    true
  )
  left.arm([-0.68, 0.719, 2.71], [-0.601, 0.392, 2.577], [-0.39, 0.182, 2.597], [-0.253, 0.112, 2.622])
  left.leg([-0.893, 0.057, 3.008], [-0.669, -0.114, 3.209], -0.868, 3.01, 1.19)
  left.leg([-0.829, 0.063, 2.792], [-0.534, -0.116, 2.651], -0.787, 2.809, 1.46)
  left.finish(profile, [0.21, 1.016, -0.18])

  const shadow = bather(w, 2)
  const behind = [0.012, 1.024, 2.549]
  shadow.trunk([0.062, 0.061, 2.597], [0.036, 0.753, 2.493], behind, -0.19)
  shadow.arm(
    [-0.145, 0.719, 2.46],
    [-0.213, 0.394, 2.382],
    [-0.194, 0.126, 2.447],
    [-0.149, -0.011, 2.449]
  )
  shadow.arm([0.222, 0.724, 2.535], [0.29, 0.412, 2.522], [0.353, 0.137, 2.588], [0.372, -0.024, 2.598])
  shadow.leg([-0.042, 0.063, 2.593], [-0.039, -0.126, 2.868], -0.055, 2.567, -0.086)
  shadow.leg([0.171, 0.063, 2.6], [0.291, -0.11, 2.885], 0.183, 2.593, 0.255)
  shadow.finish(behind, [0.184, -0.215, 0.055])

  const turned = bather(w, 3)
  const hidden = [0.865, 0.523, 2.211]
  turned.trunk([0.801, 0.384, 3.015], [0.796, 0.603, 2.43], hidden, Math.PI)
  turned.arm([0.955, 0.56, 2.436], [0.957, 0.322, 2.711], [1.003, 0.061, 2.842], [1.023, -0.062, 2.897])
  turned.arm([0.606, 0.549, 2.421], [0.538, 0.287, 2.56], [0.503, 0.064, 2.757], [0.48, -0.049, 2.86])
  turned.leg([0.909, 0.343, 2.992], [0.84, -0.012, 2.811], 0.903, 2.973, Math.PI)
  turned.leg([0.674, 0.343, 2.988], [0.623, -0.009, 2.794], 0.674, 2.98, Math.PI)
  turned.finish(hidden, [0.76, Math.PI, 0.06])
}
