import { perch } from './orbBirds.js'
import { longspur } from './longspur.js'
import { snowBird } from './snowBird.js'
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { Model } from '../art.js'
import { color, TAU } from '../../paint.js'
import { rings, sweep } from '../sculpt.js'
import { pulse } from '../rig.js'

// Detail of the north bank, from (1653,43) in the cavalcade study.
// Positive X is the direction of travel. The painting looks along +Z.
const span = 274
const at = (x, y, z = 0) => [(270 - x) / span, (471 - y) / span, z]
const ash = color(0x1a1b1d),
  bark = color(0x51372a),
  honey = color(0xc79a5a),
  cream = color(0xffedbd)
const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
function horn(m, nodes, lit = false) {
  // Interpolate by station: the perch points also lie on the curve.
  const p = new CatmullRomCurve3(nodes.map(([x, y, z]) => new Vector3(...at(x, y, z))))
  const samples = m.world.cpu ? 4 : 7
  const path = []
  for (let j = 0; j < (nodes.length - 1) * samples; j++) {
    const i = Math.floor(j / samples),
      f = (j % samples) / samples
    const r = (nodes[i][3] * (1 - f) + nodes[i + 1][3] * f) / span
    const u = j / (nodes.length - 1) / samples
    path.push([...p.getPoint(u).toArray(), r, r * (0.92 + 0.059 * Math.sin(27 * u))])
  }
  const [x, y, z, r] = nodes.at(-1)
  path.push([...at(x, y, z), r / span])
  const sides = m.world.cpu ? 9 : 18
  sweep(
    m,
    path,
    (x, y, z, k) => {
      const a = (TAU * (k % sides)) / sides
      const stroke = 0.5 + 0.5 * Math.sin(9 * a + 2.3 * y + 0.5 * Math.sin(73 * y))
      const strip = lit
        ? bell((y - 0.398) / 0.122) * (0.62 + 0.38 * Math.sin(y * 19)) * Math.cos(a) ** 10
        : 0
      return ash
        .clone()
        .lerp(bark, 0.13 + 0.19 * stroke + 0.137 * Math.cos(a + 31 * y))
        .lerp(honey, strip)
        .lerp(cream, strip ** 2 * 0.84)
        .multiplyScalar(
          0.93 + 0.17 * Math.sin(4 * a + 21 * y) + 0.086 * Math.cos(3 * a + 169 * y - 71 * z)
        )
    },
    sides
  )
}
function handle(m) {
  // The dark band flares above the rider's fingers. Trace the lip
  // back inwards to form a small flat seat for the pale bird.
  const bands = [
    [0, 0, 0.001],
    [0.013, 0.035, 0.024],
    [0.048, 0.054, 0.034],
    [0.087, 0.076, 0.043],
    [0.136, 0.089, 0.059],
    [0.194, 0.113, 0.071],
    [0.228, 0.136, 0.082],
    [0.242, 0.143, 0.089],
    [0.255, 0.132, 0.084],
    [0.25, 0.113, 0.071],
    [0.251, 0.068, 0.058],
    [0.252, 0.001, 0.001],
  ]
  rings(
    m,
    bands.length,
    36,
    (i, t) => {
      const [h, w, d] = bands[i]
      const ridge = 1 + 0.036 * Math.cos(t * 13 + 0.45 * h) + 0.014 * Math.sin(t * 5 - 6 * h)
      return [w * Math.cos(t) * ridge + 0.008 * Math.sin(h * 17), h, -d * Math.sin(t) * ridge]
    },
    (x, y, z, i) =>
      ash
        .clone()
        .lerp(bark, 0.21 + 0.12 * Math.sin(i * 1.8))
        .lerp(honey, 0.095 * bell((y - 0.248) / 0.017) + 0.056 * Math.cos(79 * x - 7 * y))
        .multiplyScalar(0.81 + 0.13 * Math.sin(48 * y) + 0.16 * Math.cos(41 * z))
  )
  horn(
    m,
    [
      [248, 416, 0.007, 10],
      [225, 400, 0.001, 11],
      [210, 374, 0.006, 12],
      [206, 345, 0.012, 12],
      [209, 303, 0.02, 10],
      [220, 266, 0.031, 8],
      [240, 218, 0.04, 5],
      [251, 192, 0.043, 3.9],
      [255.2, 167, 0.04, 2.1],
      [255, 161, 0.039, 0.5],
    ],
    true
  )
  horn(m, [
    [208, 308, 0.019, 7],
    [180, 262, 0.017, 5.8],
    [154, 232, 0.014, 5.1],
    [117, 191, 0.012, 3.7],
    [105, 159, 0.011, 2.5],
    [100, 129, 0.009, 0.35],
  ])
  horn(m, [
    [117, 191, 0.012, 3.6],
    [84, 182, 0.023, 2.9],
    [53, 170, 0.03, 2.1],
    [32, 163, 0.033, 0.2],
  ])
  horn(
    m,
    [
      [288, 418, 0.013, 11.4],
      [318, 398, 0.008, 12],
      [349, 367, 0.007, 10.6],
      [369, 333, 0.003, 8.9],
      [382, 292, 0.004, 6.2],
      [387, 251, 0.012, 4.8],
      [385, 209, 0.019, 3.6],
      [384, 194, 0.029, 2.7],
      [388, 182, 0.033, 0.4],
    ],
    true
  )
  horn(m, [
    [357, 359, 0.009, 6.7],
    [393, 333, 0.007, 5.5],
    [439, 318, 0.003, 4.6],
    [477, 313, -0.003, 4.3],
    [510, 308, -0.005, 3.7],
    [555, 288, -0.022, 2.8],
    [596, 248, -0.047, 1.56],
    [618, 204, -0.061, 0.27],
  ])
  horn(m, [
    [510, 308, -0.005, 3.1],
    [544, 323, -0.001, 2.7],
    [584, 340, 0.033, 1.83],
    [606, 357, 0.051, 1],
    [628, 378, 0.068, 0.19],
  ])
}

// Two tips touch the near-equator of the pale orb. Sample only the
// interior of the painted disc, so neither the sky nor static birds
// bleed onto the silhouette as the spectator walks around it.
const centre = at(319, 195, 0.034)
const radius = 64.4 / span
function ball(m) {
  const blush = color(0xad6b62),
    chalk = color(0xe4d4b5),
    bloom = color(0xd3aa93)
  const orb = m.oval(
    centre,
    [radius, radius, radius],
    (x, y, z) => {
      const nx = (x - centre[0]) / radius,
        ny = (y - centre[1]) / radius,
        nz = (z - centre[2]) / radius
      const a = Math.atan2(nx, nz)
      const veil =
        0.026 * Math.sin(64 * nx + 3 * ny) + 0.019 * Math.sin(143 * nx - 18 * ny + 2 * Math.cos(6 * nz))
      const vein =
        0.088 * bell(Math.sin(8 * a + 0.29 * Math.sin(6 * ny + 1.3 * a)) / 0.138) * (1 - ny * ny)
      const light = 0.35 + 0.6 * smoothstep(ny, -1, 0.73) + 0.048 * nx + 0.049 * Math.cos(7 * a + 2 * ny)
      return blush
        .clone()
        .lerp(bloom, light)
        .lerp(chalk, light * 0.79)
        .multiplyScalar(1 + veil - vein)
    },
    [],
    74
  )
  const u = 552 + (674 * (1653 + (319 * 189) / 690)) / 2688
  const v = 304 + (674 * (43 + (195 * 189) / 690)) / 2688
  m.wash(orb, [u - 4.1, v - 4.1, 8.2, 8.2])
  const { art, normal: n } = orb.attributes
  for (let i = 0; i < n.count; i++) {
    const facing = n.getZ(i)
    art.setXYZ(
      i,
      (u - 432 + (facing < 0 ? -1 : 1) * 4.02 * n.getX(i)) / 944,
      1 - (v - 4.02 * n.getY(i)) / 1024,
      0.54 * smoothstep(Math.abs(facing), 0.14, 0.72)
    )
  }
}
function branches(w) {
  const m = new Model(w, 988, 328, 'Рогатая развилка со светлым шаром')
  handle(m)
  ball(m)
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}

export function carryBranches(w, rider, group) {
  const a = rider.actor
  a.trackMount = true
  const tree = branches(w)
  group.add(tree)
  const snow = snowBird(w)
  tree.add(snow)
  snow.position.set(-0.038, 0.251, 0.015)
  snow.rotation.y = -0.058
  const tan = longspur(w)
  tree.add(tan)
  tan.position.set(...at(154, 226.9, 0.015))
  tan.rotation.y = Math.PI - 0.181
  perch(w, tree, centre, radius, at)
}
function join(w, [{ group, actor: bear }]) {
  const [, rider, tree] = group.children
  const a = rider.actor
  delete bear.beast.ridge
  bear.beast.bounds = [
    [1.274, -0.275, 0.305, 3.7],
    [0.843, -0.303, 0.33, 3.864],
    [0.372, -0.245, 0.37, 4.148],
    [-0.04, -0.234, 0.289, 3.46],
    [-0.398, -0.215, 0.34, 3.44],
  ]
  // The branch carries the birds and fruit as one rigid load. Keep it
  // upright over the moving hand as the bear traverses a sloping bank.
  const follow = (t) => {
    tree.position.copy(a.perch).applyMatrix4(a.b[18]).applyMatrix4(rider.matrix)
    const phase = bear.pace * (bear.rideTime ?? t) + bear.phase
    const shift = 0.027 * Math.sin(phase + 0.21) * (bear.gaitWeight ?? 1)
    const tilt = pulse(t % 24.8, 8.73, 9.4, 9.99, 11.26)
    tree.rotation.set(
      0.026 * Math.sin(phase * 0.5) + 0.021 * tilt,
      -0.032 + 0.027 * Math.sin(phase - 0.9) - 0.07 * tilt,
      shift + 0.031 * tilt - 0.85 * group.rotation.z,
      'ZXY'
    )
    tree.updateWorldMatrix(false, true)
  }
  ;(w.afterHands ??= []).push(follow)
}

// Four feet on the ground at the held pose. The bear starts to sniff
// with its forepaws planted and pauses again for the low call.
export const tread = {
  count: 1,
  outside: -0.087,
  span: 1.54,
  scale: 0.667,
  frequency: 5.493,
  reach: 1.82,
  tail: 1.326,
  settle(t) {
    const u = (t + 2) % 24.8
    return pulse(u, 0.681, 1.48, 2.25, 3.18) + pulse(u, 5.243, 6.143, 7.062, 7.951)
  },
  join,
}
