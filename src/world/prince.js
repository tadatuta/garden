import { mantle, passage, gulps } from './abyss/mantle.js'
import { silk, drapeMotion, rustles, fold } from './abyss/silk.js'
import { restingArm, brace, taps, pad } from './abyss/brace.js'
import { gildedSeat } from './abyss/seat.js'
import { feetInClay, balance } from './abyss/ewers.js'
import { soot } from './abyss/soot.js'
import { portrait } from './portrait.js'
import { captiveBody, captiveEffort } from './abyss/captive.js'
import { flight, soar, originAt } from './abyss/fan.js'
import { stageAt, catches, plunges } from './cycle.js'
import { judgement } from './judgement.js'
import * as T from 'three'
import { Model, ivory, ink, cream } from './art.js'
import { X, Z, base } from './map.js'
import { TAU, color, fb, randomSeed } from '../paint.js'
import { rings } from './sculpt.js'
import { attach, assign, bind, palette, pivot, pulse } from './rig.js'

const woad = 0x3686b1,
  sky = 0x6d98ab,
  deep = 0x152e43
const glaze = (x, y, z) =>
  color(woad)
    .lerp(color(deep), 0.24 + 0.18 * Math.sin(9 * x + 6 * y + 4 * z))
    .multiplyScalar(
      1.07 + 0.085 * fb(27 * x + 9 * z, 6 * y - 13 * z) + 0.054 * Math.sin(35 * x + 28 * y + 17 * z)
    )
export function furniture(m, w, u, v) {
  gildedSeat(m, w, u, v)
  m.lathe(
    [0, 0, 0],
    [
      [0.001, 6.337],
      [0.86, 6.271],
      [0.93, 6.241],
      [1.049, 6.296],
      [1.49, 6.282],
      [1.618, 6.317],
      [1.65, 6.432],
    ],
    (x, y, z) => color(Math.hypot(x, z) < 0.99 ? deep : 0x804420),
    68
  )
  silk(m)
}
function robes(m) {
  mantle(m)
  feetInClay(m, glaze)
  restingArm(m, glaze)
  feedingArm(m)
}

function feedingArm(m) {
  const a = [-1.143, 9.936, 0.376]
  const b = [-1.849, 9.27, 1.343]
  const c = [-3.474, 10.071, 0.911]
  const first = m.shapes.length
  m.curl(
    [a, a.map((x, i) => x * 0.44 + b[i] * 0.56), b, c.map((x, i) => x * 0.61 + b[i] * 0.39), c],
    [0.332, 0.262, 0.204, 0.183, 0.112],
    glaze,
    34,
    19
  )
  m.oval(a, [0.296, 0.317, 0.298], woad, [], 22)
  // The panel shows three narrow blue claws around the thigh and
  // another reaching past the far knee, with ochre reflected at the root.
  m.curl(
    [c, [-3.52, 9.98, 0.72], [-3.58, 9.87, 0.44], [-3.63, 9.86, 0.22]],
    [0.119, 0.142, 0.119, 0.07],
    glaze,
    19,
    12
  )
  for (let i = 0; i < 4; i++) {
    const x = -3.226 - i * 0.239,
      z = i === 3 ? 0.16 : 0.818 - 0.037 * i
    const h = 10.279 - (i === 0 ? 0 : 0.119)
    m.curl(
      [
        [-3.53, 9.91, 0.56],
        [x + 0.031, 9.923, z],
        [x, h - 0.055, z + 0.011],
        [x - 0.082, h + 0.087, z - 0.042],
        [x - 0.211, h + (i === 3 ? 0.289 : 0.103), z - 0.113],
      ],
      [0.073, 0.064, 0.043, 0.029, 0.003],
      (x, y, z) =>
        glaze(x, y, z)
          .lerp(color(0x102231), 0.37)
          .multiplyScalar(1 + 0.19 * Math.sin(131 * y)),
      16,
      9
    )
  }
  for (const g of m.shapes.slice(first))
    bind(g, 0, 21, (x) => 1 - T.MathUtils.smoothstep(x, -2.917, -1.377))
}
// Position down the captive's spine, then along each shin. The jaw
// closes progressively, so the heels still occupy their full length
// while the shoulders have already gone inside the head.
const spine = [-0.546, -1.306, -2.02, -2.754, -3.148, -3.619, -4.105]
const limbs = [
  [16, 22, 23, 24, 25, 26, 27],
  [16, 22, 23, 24, 28, 29, 30],
]
function follow(g, joints) {
  const p = g.attributes.position
  const weights = bind(g, 16).attributes.joints
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    let j = 0
    while (j + 2 < spine.length && x < spine[j + 1]) j++
    const blend = T.MathUtils.clamp((x - spine[j]) / (spine[j + 1] - spine[j]), 0, 1)
    weights.setXYZ(i, joints[j], joints[j + 1], Math.round(255 * blend))
  }
}

// During the handoff the head and arms are briefly visible below the
// beak. The forearms fold up under the cheek on both sides of the neck.
function offering(f) {
  const first = f.shapes.length
  const skin = 0xe5c9a4
  f.curl(
    [
      [-0.729, 0.041, 0.147],
      [-0.558, 0.033, 0.137],
      [-0.399, 0.054, 0.139],
    ],
    [0.141, 0.116, 0.133],
    skin,
    14,
    12
  )
  portrait(f, [-0.341, 0.045, 0.145], 0, [1.06, 0.22, -1.46], {
    size: 0.242,
    skin,
    length: 0.47,
    wig: 0x634432,
  })
  for (const side of [-1, 1]) {
    const z = 0.16 + side * 0.26
    const tone = side === 1 ? skin : 0xc59876
    f.curl(
      [
        [-0.938, 0.002, z],
        [-0.837, -0.094, z + side * 0.053],
        [-0.723, -0.226, z + side * 0.049],
        [-0.576, -0.289, z],
        [-0.375, -0.247, z - side * 0.098],
      ],
      [0.104, 0.119, 0.084, 0.072, 0.052],
      tone,
      18,
      11
    )
    f.oval([-0.323, -0.233, z - side * 0.096], [0.094, 0.044, 0.065], tone, [0, 0.12, 0.32], 14)
    for (let j = 0; j < 4; j++) {
      const tip = z - side * (0.135 - 0.027 * j)
      f.curl(
        [
          [-0.28, -0.224, tip],
          [-0.209, -0.191, tip],
          [-0.183 + 0.009 * j, -0.149, tip - 0.012 * side],
        ],
        [0.018, 0.015, 0.008],
        tone,
        7,
        5
      )
    }
  }
  for (const piece of f.shapes.slice(first)) bind(piece, 18)
}
const palm = new T.Vector3(),
  grip = new T.Matrix4(),
  tilt = new T.Euler()
const support = [-2.422, -0.317, 0.378]
function feed(b, pose) {
  const { loading, swallow, lift, bill, carry, turn, approach, catchWeight } = pose
  const settle = loading ? T.MathUtils.smootherstep(lift, 0.3, 1) : 1
  // Sweep outside the tip first. Straightening the captive too early
  // brings the temple across the cornea instead of through the gape.
  const arc = loading ? Math.sin(Math.PI * T.MathUtils.smoothstep(lift, 0.175, 0.825)) : 0
  pivot(
    b[21],
    b[0],
    [-1.849, 9.27, 1.343],
    0,
    0,
    carry + 0.091 * catchWeight,
    0.183 * bill - 0.53 * Math.max(carry, 0) - 0.641 * arc,
    0,
    -0.17 * bill - 0.19 * arc
  )
  if (loading) {
    // Work in the elbow's frame first. In the last part of the lift the
    // weight passes to the lower bill, and the palm opens below the knees.
    orient(tilt, pose)
    tilt.x *= -1
    tilt.y *= -1
    tilt.z *= -1
    tilt.order = 'ZYX'
    palm.set(-3.55, 9.981, 0.533).applyMatrix4(b[21])
    palm.x += 1.06
    palm.y -= 10.341
    palm.z -= 0.28
    palm.applyEuler(tilt)
    // The approach is outside the beak, offset to the left of the
    // wrist and above the elbow. Only the catch and lift use its frame.
    const empty = 1 - settle
    const fall = approach * (0.58 + approach * 0.42)
    const reach = approach * (turn ? 2.89 : 3.93)
    palm.x -= reach
    palm.y += fall * (turn ? 4.87 : 6.75)
    palm.z += approach * (turn ? 1.2 : -0.82)
    pivot(
      grip,
      b[0],
      support,
      (turn ? 0.17 : -0.13) * empty + (turn ? 0.69 : -0.52) * approach,
      -1.09 * (1 - T.MathUtils.smootherstep(lift, 0.21, 0.669)),
      0.125 * empty - 0.084 * arc + 0.31 * approach - 0.049 * catchWeight,
      (palm.x - support[0]) * empty - 0.37 * arc,
      (palm.y - support[1]) * empty + 0.072 * bill * settle,
      (palm.z - support[2]) * empty
    )
  }
  const strength = loading
    ? T.MathUtils.smootherstep(lift, 0.04, 0.51)
    : 1 - T.MathUtils.smootherstep(swallow, 0.56, 0.985)
  for (let side = 0; side < 2; side++) {
    const kick = captiveEffort(pose, side)
    const knee = b[17 + side]
    pivot(
      knee,
      b[0],
      [-2.754, side === 0 ? -0.355 : -0.223, side === 0 ? -0.016 : 0.378],
      0,
      (side === 0 ? 0.08 : -0.07) * bill * strength,
      (side === 0 ? -0.216 : 0.279) * kick * strength
    )
    for (let j = side === 0 ? 0 : 4; j < spine.length; j++) {
      const m = b[limbs[side][j]]
      const x = spine[j]
      if (!loading) {
        // Draw a length through the gape, pause on the hips, then pull
        // the last shin through. Each bite travels in the same direction.
        const pull =
          0.56 * T.MathUtils.smootherstep(swallow, 0, 0.48) +
          0.44 * T.MathUtils.smootherstep(swallow, 0.43, 1)
        const target = x + 4.24 * pull
        const inside =
          T.MathUtils.smootherstep(target, -0.82, -0.06) * T.MathUtils.smootherstep(swallow, 0, 0.11)
        const width = 1 - 0.999 * inside
        // Shrink only the section already inside the opaque head.
        const short = 1 - 0.999 * T.MathUtils.smootherstep(target, -0.16, 0.05)
        m.makeScale(short, width, width).setPosition(
          Math.min(-0.022, target) - x * short,
          0.284 * inside + 0.072 * bill * width,
          -0.045 * inside
        )
      } else {
        m.copy(grip)
      }
      if (j >= 4) m.multiply(knee)
    }
  }
  // The clenched knee has been copied into the shin matrices.
  pivot(b[17], b[0], pin, 0, 0, swing(pose.t))
  // Slot 18 was a temporary knee pivot. The face follows the neck
  // until the upper mandible occludes it, then stays inside the skull.
  const draw = loading ? T.MathUtils.smootherstep(settle, 0.49, 0.807) : 1
  const size = 1 - 0.999 * draw
  b[18].makeScale(size, size, size).setPosition(-0.23 * draw, 0.224 * draw, 0.094 * draw)
  if (draw < 1) b[18].premultiply(grip)
}
// The clutch in the left gauntlet follows the bill on the way up,
// empty on the way down. The bracing wrist has its own palette on the seat.
function feedArms(w, m) {
  assign(m, 0, 0)
  const chair = m.place()
  chair.material = w.earthenware ?? w.tableau
  w.judgement.chair = chair
  // This is part of the prince, sharing his palette and acoustic source.
  return chair
}
// A thin keratin shell over the palate. Each pair of edges follows the
// same gape, leaving a hollow between the jaws even at the hinge.
function bill(f) {
  // x, seam, depth centre, span, culmen, undercut
  const profile = [
    [-1.666, 0.114, 0.177, 0.009, 0.009, 0.002],
    [-1.642, 0.134, 0.172, 0.102, 0.074, 0.064],
    [-1.584, 0.151, 0.167, 0.194, 0.166, 0.142],
    [-1.444, 0.132, 0.15, 0.333, 0.268, 0.188],
    [-1.258, 0.114, 0.123, 0.353, 0.319, 0.204],
    [-1.054, 0.084, 0.093, 0.361, 0.364, 0.225],
    [-0.864, 0.049, 0.084, 0.396, 0.406, 0.271],
    [-0.679, -0.009, 0.067, 0.425, 0.483, 0.308],
    [-0.42, -0.08, 0.053, 0.412, 0.556, 0.336],
  ]
  for (const upper of [true, false]) {
    const first = f.shapes.length
    const surface = (j, a) => {
      const [x, y, z, w, h, d] = profile[j]
      const room = 1 - T.MathUtils.smoothstep(x, -1.42, -0.36)
      const rim = w * Math.cos(a)
      const rise = Math.sin(a)
      const arch = rise > 0 ? rise : -rise * 0.56
      return upper
        ? [x, y + h * arch + 0.237 * room, z + rim]
        : [x + 0.075 * Math.abs(x + 0.42), y - 0.131 - d * arch - 0.106 * room, z + 0.97 * rim]
    }
    const sides = 40
    const sheath = rings(f, profile.length, sides, surface, (x, y, z, i) => {
      const q = Math.sin((TAU * (i % sides)) / sides)
      if (q < 0) return color(0x572b24).lerp(color(0x1f1418), -q)
      return color(upper ? 0xc2af7a : 0x685c42)
        .lerp(color(upper ? ivory : 0xd0bf92), q * 0.93)
        .lerp(color(0x674530), T.MathUtils.smoothstep(-x, 1.46, 1.81))
        .multiplyScalar(0.97 + 0.052 * Math.sin(63 * x + 31 * y + 32 * z))
    })
    const brush = new T.BufferAttribute(new Float32Array(3 * sheath.attributes.position.count), 3)
    for (let j = 0; j < brush.count; j++) brush.setZ(j, -0.27)
    sheath.setAttribute('art', brush)
    for (const side of [-1, 1]) {
      const stroke = (a, dye, width) => {
        const points = profile.map((_, j) => surface(j, side > 0 ? a : Math.PI - a))
        f.curl(
          points,
          points.map((_, j) => width * Math.min(j * 0.5 + 0.09, 1)),
          dye,
          24,
          6
        )
      }
      stroke(0, 0x48291b, 0.014)
      stroke(0.133, 0xf5d790, 0.009)
      if (upper) {
        stroke(0.823, 0xf3d8a6, 0.008)
        const nostril = [-1.044, 0.405, 0.093 + side * 0.332]
        const tilt = [-0.412 * side, -0.107 * side, 0.013]
        f.oval(nostril, [0.124, 0.046, 0.024], 0xb07d46, tilt, 21)
        f.oval([nostril[0], 0.412, nostril[2] + 0.017 * side], [0.098, 0.025, 0.018], ink, tilt, 18)
      }
    }
    if (!upper) {
      f.curl(
        [
          [-0.442, -0.133, 0.071],
          [-0.78, -0.135, 0.093],
          [-1.133, -0.212, 0.107],
          [-1.39, -0.176, 0.129],
        ],
        [0.161, 0.113, 0.067, 0.004],
        0x893d33,
        18,
        10
      )
      assign(f, first, 19)
    }
  }
}

// The inner edge of each eyelid closes over a dark cornea. The outer
// skin is sewn to a fixed socket, so the cheek retains its volume.
function princeEye(f, side) {
  const rim = [
    [0.001, 0.824, 0x080e0e, 1],
    [0.119, 0.814, 0x0a1011, 1],
    [0.151, 0.802, 0x101613, 1],
    [0.162, 0.798, 0x282d22, 1],
    [0.186, 0.784, 0x1b241e, 1],
    [0.227, 0.751, 0x201e1b, 1],
    [0.266, 0.711, 0x100f10, 1],
    [0.273, 0.724, 0x503321, 1],
    [0.283, 0.721, 0x9d4d32, 0.84],
    [0.294, 0.706, 0x933d28, 0.55],
    [0.303, 0.694, 0x562f20, 0.29],
    [0.342, 0.668, 0xd9b677, 0],
    [0.397, 0.556, 0xe0c79d, 0],
    [0.432, 0.321, 0x9d7c56, 0],
  ]
  const n = 60
  const disc = rings(
    f,
    rim.length,
    n,
    (j, a) => {
      const [r, z] = rim[j]
      const q = Math.cos(a)
      return [-0.157 + r * q, 0.447 + r * (0.975 - 0.085 * q) * Math.sin(a), side * (z + 0.054 * r * q)]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const glint = j >= 3 && j <= 5 ? 0.25 * Math.sin(i * 2.41) + 0.08 * Math.cos(i * 5.66) : 0
      const dye = color(rim[j][2]).multiplyScalar(1 + glint - 0.48 * (y - 0.447))
      if (j < 8) return dye
      // The dark arch sweeps out towards the bill. Break its outer
      // contour into short, dry strokes above the red inner lid.
      const stroke = fb(43 * x + 27 * y, 18 * y)
      const arch = T.MathUtils.smoothstep(y - 0.29 * x + 0.036 * stroke, 0.592, 0.781)
      const shadow = j === 8 ? 0.21 : j > 11 ? 0.46 : 0.94
      return dye.lerp(color(0x262a21), arch * shadow).multiplyScalar(0.89 + 0.24 * stroke)
    }
  )
  const gloss = new T.BufferAttribute(new Float32Array(3 * disc.attributes.position.count), 3)
  for (let i = 0; i < gloss.count; i++) gloss.setXYZ(i, Math.floor(i / n), 0, -0.25)
  disc.setAttribute('art', gloss)
  bind(disc, 0, 20, (_x, _y, _z, i) => rim[Math.floor(i / n)][3])
  const first = f.shapes.length
  f.oval(
    [-0.078, 0.509, 0.832 * side],
    [0.024, 0.018, 0.012],
    ivory,
    [-0.24 * side, -0.12 * side, 0.46],
    14
  )
  f.oval([-0.102, 0.557, 0.828 * side], [0.011, 0.009, 0.006], cream, [], 10)
  f.curl(
    [
      [-0.069, 0.315, 0.811 * side],
      [-0.039, 0.331, 0.807 * side],
      [-0.018, 0.353, 0.802 * side],
    ],
    [0.001, 0.009, 0.001],
    0x947759,
    9,
    5
  )
  for (const [x, y, r] of [
    [-0.267, 0.452, 0.012],
    [-0.247, 0.431, 0.005],
    [-0.049, 0.47, 0.006],
    [-0.061, 0.531, 0.008],
  ]) {
    f.oval([x, y, 0.828 * side], [r, r * 1.62, r * 0.62], 0xc5b88c, [], 8)
  }
  assign(f, first, 20)
}

function plumage(f, side) {
  const rand = randomSeed(1573 + side)
  const lite = f.world.cpu
  const rows = lite ? 8 : 13
  const n = lite ? 8 : 12
  const umber = color(0x654833)
  const milk = color(0xffefca)
  const root = new T.Vector3()
  const tangent = new T.Vector3()
  // Each vane tapers along the curve. A low folded ridge and the short
  // dark barbs share the shaft's motion. Anchor the root in the cheek.
  function vane(points, width, tone, sway, ridge) {
    const curve = new T.CubicBezierCurve3(...points.map((p) => new T.Vector3(...p)))
    const base = color(tone).multiplyScalar(rand(0.89, 1.09))
    const grain = rand(0, 7)
    const g = rings(
      f,
      rows,
      n,
      (j, a) => {
        const t = j / (rows - 1)
        curve.getPoint(t, root)
        curve.getTangent(t, tangent)
        const h = Math.hypot(tangent.x, tangent.y)
        const x = -tangent.y / h
        const y = tangent.x / h
        const span = Math.sin(a)
        const breadth = width * (0.025 + (0.36 + 0.7 * Math.sin(3.08 * t)) * (1 - t * t * t))
        const cross = breadth * span * (1 + 0.089 * Math.sin(j * 7.4 + grain + span))
        const raised = breadth * (0.24 * Math.cos(a) - 0.21 * Math.abs(span) + 0.13 * Math.cos(a) ** 8)
        return [
          root.x + cross * x + raised * y * tangent.z,
          root.y + cross * y - raised * x * tangent.z,
          side * (root.z + raised * h),
        ]
      },
      (x, y, z, i) => {
        const j = Math.floor(i / n)
        const t = j / (rows - 1)
        const u = ((i % n) * TAU) / n
        const streak = Math.sin(3.62 * j + grain + 1.39 * Math.abs(Math.sin(u)))
        const light = 0.85 + 0.082 * streak + 0.19 * Math.cos(u)
        return base
          .clone()
          .lerp(umber, 0.46 * (1 - t) ** 3)
          .multiplyScalar(light)
          .lerp(milk, ridge * Math.max(0, Math.cos(u)) ** 19 * (0.39 + 0.55 * t))
      }
    )
    bind(
      g,
      0,
      31,
      (_x, _y, _z, i) => sway * T.MathUtils.smootherstep(Math.floor(i / n) / (rows - 1), 0.19, 0.98)
    )
  }
  // Ochre under the eye. Follow the curve of the skull and tuck the
  // points back into the lower cheek instead of ending on a cut edge.
  const count = lite ? 18 : 29
  const z = (x, y) =>
    0.681 * Math.sqrt(Math.max(0.06, 1 - ((x + 0.043) / 0.847) ** 2 - ((y - 0.36) / 0.743) ** 2))
  for (let i = 0; i < count; i++) {
    const a = 0.18 + (2.27 * i) / (count - 1) + rand(-0.025, 0.025)
    const u = Math.cos(a)
    const v = Math.sin(a)
    const spots = [
      [0.287, -0.021],
      [0.416, 0.03],
      [0.61, 0.026],
      [rand(0.633, 0.707), -0.012],
    ].map(([r, d], k) => {
      const x = -0.157 + u * r + 0.043 * k
      const y = 0.447 - r * v - 0.043 * k
      return [x, y, z(x, y) + d]
    })
    vane(spots, rand(0.04, 0.056), i % 4 === 1 ? 0xc39e62 : 0xe3c88a, 0.09, 0.29)
  }
  // White lines originate just ahead of the cornea. The dark fan
  // crosses the bill and turns down over the captive on the panel.
  const lengths = lite ? 23 : 37
  for (let j = 0; j < lengths; j++) {
    const k = j / (lengths - 1)
    const a = rand(-0.024, 0.024)
    const d = rand(-0.027, 0.027)
    const end = rand(-0.069, 0.043)
    const strand = j % 3 === 1 && k > 0.27
    const s = strand ? 0.38 : 0.72 + 0.28 * Math.sin(k * Math.PI)
    const tone = k < 0.25 ? 0x3b433c : k < 0.64 ? 0x7a8073 : 0xb4ad91
    vane(
      [
        [-0.348, 0.685 - 0.146 * k, 0.621],
        [-0.546, 0.691 - 0.34 * k, 0.721 + d + (strand ? 0.057 : 0)],
        [-0.791 + 0.092 * k, 0.649 - 0.578 * k, 0.587 + d + (strand ? 0.072 : 0)],
        [-1.254 + 0.578 * k + end, 0.621 - 0.795 * k + a, 0.372 + 0.147 * k + d + (strand ? 0.061 : 0)],
      ],
      s * rand(0.019, 0.034),
      strand ? 0xffefc9 : tone,
      rand(0.45, 0.78),
      strand ? 1 : j % 3 === 0 ? 0.73 : 0.25
    )
  }
  // Short pale strokes against the soot under the kettle.
  const brow = lite ? 16 : 26
  for (let i = 0; i < brow; i++) {
    const k = i / (brow - 1)
    const x = 0.105 - 0.546 * k
    vane(
      [
        [x, 0.717 - 0.144 * k, 0.474],
        [x - 0.06, 0.808 - 0.042 * k, 0.63],
        [x - 0.244, 0.916 - 0.161 * k, 0.605],
        [
          x - 0.339 + rand(-0.047, 0.025),
          1.045 - 0.173 * k + rand(-0.045, 0.057),
          0.392 + rand(-0.025, 0.069),
        ],
      ],
      rand(0.017, 0.036),
      i % 4 === 0 ? 0x312c25 : 0xe1c691,
      0.39,
      i % 4 === 0 ? 0.13 : 0.9
    )
  }
}

// Hammered, soot-darkened kettle. The scraped cross catches the same
// ochre light as the rolled lip, with green oxide beneath the eyelets.
function kettle(f) {
  const start = f.shapes.length
  const iron = (x, y, z) => {
    const tarnish = fb(9 * x + z * 2, 8 * y + z * 3)
    const hammer = fb(x * 24 + z * 7, y * 11 - 3 * z)
    const line = Math.sin(61 * y + 2 * tarnish)
    return color(0x1d201e)
      .lerp(color(0x545846), 0.32 + 0.14 * tarnish + 0.06 * hammer)
      .multiplyScalar(0.77 + 0.27 * Math.abs(z) + 0.055 * line)
  }
  // Inverted cooking pot. A pinched neck, a rolled lip and three feet
  // on the base distinguish the silhouette from a helmet with a finial.
  const profile = [
    [0.692, 0.23],
    [0.702, 0.024],
    [0.728, -0.031],
    [0.791, -0.036],
    [0.826, 0.002],
    [0.831, 0.061],
    [0.796, 0.109],
    [0.772, 0.154],
    [0.781, 0.215],
  ]
  for (let i = 0; i <= 43; i++) {
    const a = -0.69 + ((Math.PI / 2 + 0.69) * i) / 43
    profile.push([0.006 + 1.027 * Math.cos(a), 0.882 + 0.997 * Math.sin(a)])
  }
  const shell = f.lathe([0, 0, 0], profile, iron, 112)
  // Hand-beaten iron. Two shallow flats at the bail, smaller dents
  // around the heel, and a dark solder line above the turned rim.
  const wall = shell.attributes.position
  for (let j = 0; j < wall.count; j++) {
    const x = wall.getX(j),
      y = wall.getY(j),
      z = wall.getZ(j)
    const dent = 0.013 * fb(3 * x + z, 5 * y - z) - 0.023 * Math.exp(-((x * x + (y - 0.38) ** 2) * 24))
    const radius = 1 + dent * T.MathUtils.smoothstep(y, 0.13, 0.52)
    wall.setXYZ(j, x * radius, y + 0.007 * fb(7 * x, 6 * z), z * radius)
  }
  shell.computeVertexNormals()
  // Store kettle coordinates in bind space so the reflected four panes
  // break across the hammered wall and do not swim as the head nods.
  const pos = shell.attributes.position
  const mark = new T.BufferAttribute(new Float32Array(3 * pos.count), 3)
  for (let i = 0; i < pos.count; i++) mark.setXYZ(i, pos.getX(i), pos.getY(i), -0.22)
  shell.setAttribute('art', mark)
  for (const [h, r, s, dye] of [
    [0.032, 0.824, 0.021, 0x48432b],
    [0.128, 0.782, 0.012, 0x161c1b],
    [0.204, 0.779, 0.011, 0x433e2a],
  ])
    f.ring([0, h, 0], r, s, dye, undefined, 88)
  for (let j = 0; j < 3; j++) {
    const a = 0.194 + (j * TAU) / 3
    const foot = (r, h) => [r * Math.sin(a), h, r * Math.cos(a)]
    f.oval(
      foot(0.734, 1.565),
      [0.152, 0.115, 0.134],
      iron,
      [0.69 * Math.cos(a), 0, -0.69 * Math.sin(a)],
      17
    )
    f.curl(
      [foot(0.693, 1.534), foot(0.746, 1.638), foot(0.79, 1.798), foot(0.814, 1.859)],
      [0.123, 0.079, 0.058, 0.062],
      iron,
      14,
      9
    )
    f.oval(foot(0.814, 1.847), [0.079, 0.032, 0.078], 0x20211c, [], 13)
    f.curl(
      [foot(0.773, 1.579), foot(0.829, 1.674), foot(0.856, 1.803)],
      [0.006, 0.014, 0.002],
      j === 0 ? 0xe6ca73 : 0x655f44,
      9,
      5
    )
  }
  for (const sign of [-1, 1]) {
    // The lug has a broad black root and a rubbed edge where the handle turns.
    f.oval([0, 0.161, 0.774 * sign], [0.147, 0.174, 0.061], 0x171b18, [], 21)
    f.oval([0, 0.156, 0.792 * sign], [0.091, 0.136, 0.069], iron, [], 18)
    const at = (r) => [0, 0.123, r * sign]
    f.rod(at(0.814), at(0.973), 0.059, 0.056, iron, 23)
    f.ring(at(0.853), 0.071, 0.015, 0x1c201e, [0, 0, 0], 30)
    bind(f.ring(at(0.9), 0.077, 0.021, iron, [0, 0, 0], 30), 17)
    f.ring(at(0.95), 0.068, 0.012, 0x847348, [0, 0, 0], 30)
    f.oval(at(0.961), [0.073, 0.073, 0.029], iron, [], 22)
    f.oval([-0.019, 0.154, 0.985 * sign], [0.027, 0.006, 0.004], 0xcaa95a, [0, 0, 0.27], 12)
  }
  for (const g of f.shapes.slice(start)) {
    if (g !== shell) {
      const detail = new T.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
      for (let i = 0; i < detail.count; i++) detail.setZ(i, -0.28)
      g.setAttribute('art', detail)
    }
    g.rotateZ(-0.681).translate(0.227, 0.727, -0.097)
  }
  // The dark arc under the eye is one piece of iron. Bend forward
  // around the shoulder before crossing under the open bill.
  const cheek = (d) => [
    [pin[0] - 0.017, pin[1] - 0.074, 0.9 * d - 0.097],
    [0.18, 0.471, 0.91 * d - 0.066],
    [-0.113, 0.05, 0.955 * d - 0.03],
    [-0.681, -0.3, 0.904 * d],
    [-0.994, -0.537, 0.718 * d],
    [-1.11, -0.698, 0.429 * d],
    [-1.163, -0.787, 0.221 * d],
  ]
  const radii = [0.031, 0.032, 0.034, 0.033, 0.032, 0.029, 0.027]
  const bail = f.curl(
    [...cheek(1), [-1.187, -0.822, 0], ...cheek(-1).reverse()],
    [...radii, 0.028, ...radii.reverse()],
    (x, y, z) => iron(x, y, z).lerp(color(0xa78e56), 0.1 + 0.11 * fb(24 * x + 13 * z, 21 * y)),
    94,
    14
  )
  bind(bail, 17)
  const detail = new T.BufferAttribute(new Float32Array(3 * bail.attributes.position.count), 3)
  for (let i = 0; i < detail.count; i++) detail.setZ(i, -0.28)
  bail.setAttribute('art', detail)
}
const pin = [0.227 + 0.123 * Math.sin(0.681), 0.727 + 0.123 * Math.cos(0.681), 0.803]
const clinks = [8.78, 15.565]
function swing(t) {
  const dt = t - clinks[t < 13 ? 0 : 1]
  return 0.064 * pulse(dt, -0.29, 0, 0.19, 1.58) * Math.cos(9 * dt) * Math.exp(-1.69 * Math.max(0, dt))
}
function orient(rotation, pose) {
  const { bill, breath, jaw, gulp, second } = pose
  rotation.y = -0.067 + 0.118 * bill
  rotation.z = -0.149 * bill + 0.052 * breath + 0.041 * jaw - 0.087 * gulp + 0.061 * second
  rotation.x = 0.035 * second - 0.021 * gulp
}
function head(w, u, v, y, chair) {
  const f = new Model(w, u, v, 'Птицеголовый князь · взгляд')
  f.oval(
    [-0.043, 0.36, 0],
    [0.847, 0.743, 0.681],
    (x, y, z) =>
      color(0xe5ce9f)
        .lerp(color(0xd8a145), 0.57 * Math.exp(-((x + 0.06) ** 2 * 8 + (y - 0.093) ** 2 * 11)))
        .lerp(color(0x594530), T.MathUtils.smoothstep(y + 0.084 * x, 0.559, 0.947))
        .multiplyScalar(0.951 + 0.115 * fb(9 * x + 2 * z, 7 * y)),
    [0, 0, 0.091],
    42
  )
  bill(f)
  for (const side of [-1, 1]) {
    const pouch = f.curl(
      [
        [-0.272, 0.07, 0.31 * side],
        [-0.462, -0.211, 0.387 * side],
        [-0.754, -0.391, 0.368 * side],
        [-1.056, -0.316, 0.351 * side],
        [-1.274, -0.405, 0.32 * side],
        [-1.413, -0.56, 0.207 * side],
      ],
      [0.085, 0.124, 0.095, 0.051, 0.029, 0.002],
      (x, y, z) =>
        color(0x192328).lerp(color(0x4d503f), 0.33 + 0.167 * Math.cos(49 * x - 16 * y + 13 * z)),
      19,
      12
    )
    bind(pouch, 0, 31, (x) => T.MathUtils.smoothstep(-x, 0.351, 1.26))
    plumage(f, side)
    princeEye(f, side)
  }
  kettle(f)
  captiveBody(f, { follow, limbs })
  offering(f)
  const inverse = new T.Matrix4()
  const sample = palette(),
    rotation = new T.Euler()
  const flock = flight(f, (time, point) => {
    const pose = stageAt(time)
    orient(rotation, pose)
    feed(sample, pose)
    const p = point ? point.clone() : originAt(new T.Vector3(), sample)
    return p.applyEuler(rotation)
  })
  assign(f, 0, 0)
  const o = f.place(1, 0, 0, y + 10.341)
  o.position.x -= 1.06
  o.position.z += 0.28
  o.material = w.feast ?? w.tableau
  // The same mesh carries the birds far beyond the head. Give the
  // frustum a flight envelope without changing the geometry's LOD radius.
  o.boundingSphere = new T.Sphere(new T.Vector3(-14, 7, 0), 28)
  w.judgement.head = o
  soot(w, o, flock)
  const actor = attach(
    w,
    o,
    ({ b }) => {
      const { flutter, t, jaw, gulp } = w.judgement.pose
      pivot(
        b[19],
        b[0],
        [-0.591, -0.084, 0.07],
        0,
        0,
        0.283 * jaw - 0.296 * (pulse(t, 8.8, 10, 11.39, 11.92) + pulse(t, 15.95, 16.92, 23.42, 24.88))
      )
      const closed =
        0.988 *
        (pulse(t, 7.61, 7.83, 8.08, 8.54) +
          pulse(t, 12.26, 12.36, 12.419, 12.647) +
          pulse(t, 15.02, 15.19, 15.42, plunges[0].t - 0.038) +
          pulse(t, 18.4, 18.51, 18.55, 18.75) +
          pulse(t, 23.26, 23.49, 23.57, 24.08))
      // Both pupils follow the approaching palm, then break fixation
      // twice towards the well. Leave the sockets and outer lids at rest.
      const palm =
        pulse(t - catches[0], -0.76, -0.54, 0.35, 1.13) + pulse(t - catches[1], -1.63, -1.34, 0.13, 0.78)
      const rise =
        pulse(t - catches[0], -0.73, -0.59, -0.45, 0.02) +
        pulse(t - catches[1], -1.59, -1.31, -0.86, -0.02)
      const well =
        pulse(t - plunges[0].t, -0.42, -0.12, 0.38, 0.89) +
        pulse(t - plunges[4].t, -1.01, -0.74, 0.39, 0.97)
      const open = 1 - closed
      b[20]
        .makeScale(1, open, 1)
        .setPosition(
          open * (0.012 * well - 0.043 * palm),
          0.419 * closed + open * (0.036 * rise - 0.017 * palm - 0.047 * well),
          0
        )
      const shudder = flutter * Math.sin(t * 13.26) + 0.54 * gulp * Math.sin(t * 22)
      pivot(
        b[31],
        b[0],
        [-0.411, 0.176, 0],
        0.069 * shudder,
        0,
        0.054 * jaw + 0.019 * shudder,
        0.063 * gulp,
        -0.125 * gulp
      )
      soar(b, flock, w.judgement.pose, inverse)
    },
    { flock }
  )
  // The legs, bracing arm, cloth and torso occupy fifteen slots used by birds in the other mesh.
  // Share the forearm transform, keep the flights independent.
  const seat = actor.b.slice()
  for (let i = 1; i <= 15; i++) seat[i] = new T.Matrix4()
  const billow = drapeMotion(seat, w.judgement.mirrorMount)
  w.judgement.chairBones = seat
  chair.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = seat
    material.uniformsNeedUpdate = true
  }
  w.judgement.arm = actor.b[21]
  w.judgement.heel = actor.b[30]
  // Local transients live outside the ambient voice budget. The other
  // instruments and the voices behind the curtain keep their own slots.
  const contact = new T.Vector3()
  let previous
  const score = [
    [catches[0], 'clutch'],
    [catches[1], 'clutch'],
    ...taps.map((at) => [at, 'rub']),
    ...rustles.map((at) => [at, 'linen']),
    [gulps[0], 'gulp'],
    [gulps[1], 'swallow'],
    ...clinks.map((at) => [at, 'iron']),
    [9.69, 'snap'],
    [16.52, 'snap'],
  ]
  w.animate.push(() => {
    feed(actor.b, w.judgement.pose)
    balance(seat, w.judgement.pose.t)
    brace(seat, w.judgement.pose)
    billow(w.judgement.pose.t)
    if (w.uniforms.arrival) w.uniforms.arrival.value = w.judgement.pose.reveal
    passage(seat, w.judgement.pose)
    orient(o.rotation, w.judgement.pose)
    inverse.makeRotationFromEuler(o.rotation).invert()
    const { t } = w.judgement.pose
    if (w.pitSound && previous != null && t > previous && t - previous <= 0.45) {
      for (const [at, kind] of score) {
        if (at <= previous || at > t) continue
        if (kind === 'gulp' || kind === 'swallow') {
          contact.set(-1.41, 10.185, 0.209).applyMatrix4(seat[15]).add(chair.position)
        } else if (kind === 'linen') {
          contact.fromArray(fold).applyMatrix4(seat[10]).add(chair.position)
        } else if (kind === 'rub') {
          contact.fromArray(pad).applyMatrix4(seat[4]).add(chair.position)
        } else if (kind === 'clutch') {
          contact.set(-3.55, 9.981, 0.533).applyMatrix4(actor.b[21]).add(chair.position)
        } else {
          if (kind === 'iron') contact.fromArray(pin)
          else contact.set(-1.62, 0.102, 0.17)
          contact.applyEuler(o.rotation).add(o.position)
        }
        w.pitSound(contact.x, contact.z, kind, contact.y)
      }
    }
    previous = t
  })
  return o
}
export function prince(w, u, v) {
  const m = new Model(w, u, v, 'Птицеголовый князь на стуле')
  furniture(m, w, u, v)
  judgement(w, u, v)
  robes(m)
  const chair = feedArms(w, m)
  for (const [x, z, r] of [
    [-6.42, 1.33, 0.68],
    [-5.52, 1.24, 0.73],
  ])
    w.block(X(u) + x, Z(v) + z, r)
  return head(w, u, v, base(u, v), chair)
}
