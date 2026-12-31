import { supporting } from './cast.js'
import { deferSpan, tubeDigit } from './nativeSpan.js'
import { nativePalm } from './nativeHand.js'
import { tap } from './tavern/tap.js'
import { Group, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { Model, brown, gold, ink, cream, ivory } from './art.js'
import { X, Z, base } from './map.js'
import { mount, resonator, accents } from './chorus.js'
import { pulse } from './rig.js'
import { rings, sweep, placeParts } from './sculpt.js'

const pine = (x, y, z) =>
  color(0x976038).multiplyScalar(0.83 + 0.09 * Math.sin(y * 69 + x * 6) + 0.12 * Math.cos(43 * z + x * 3))
const cloth = (x, y, z) =>
  color(0x8d907e).multiplyScalar(
    0.89 + 0.13 * Math.cos(29 * x - 3 * y + z) + 0.073 * Math.sin(13 * x + z * 23)
  )
const wine = 0x882b20

// The opening in the egg is backed with umber. Its relief has to project
// past the rounded wall so that the faces and the candle wicks read from below.
export function shell(m) {
  m.oval(
    [-0.661, 7.965, 3.357],
    [2.675, 1.734, 0.243],
    (x, y) => color(0x572d1c).multiplyScalar(0.481 + 1.667 * Math.exp(-(0.27 * x * x + (y - 7.85) ** 2))),
    [],
    36
  )
  for (const d of [-1, 1]) {
    const x = -0.639 + 1.79 * d
    m.rod([x, 6.704, 3.424], [x - d * 0.231, 9.471, 3.417], 0.103, 0.092, pine, 8)
  }
  // A second, jagged, lip of warm ivory catches light at the break.
  const rim = Array.from({ length: 51 }, (_, j) => {
    const a = 0.137 + j * 0.125
    return [-0.759 + 3.15 * Math.cos(a), 7.924 + 2.12 * Math.sin(a), 3.125 + 0.108 * Math.sin(5 * a)]
  })
  m.curl(
    rim,
    rim.map((_, j) => 0.095 + 0.026 * Math.cos(j)),
    0xdec69e,
    121,
    8
  )
  for (let j = 0; j < rim.length - 1; j += 2) {
    const [x, y, z] = rim[j]
    const len = 0.148 + 0.286 * Math.abs(Math.sin(j * 8.26))
    m.rod(
      [x, y, z],
      [x - 0.182 * len * (x + 0.756), y - len * 0.437 * (y - 7.92), z + len],
      0.116,
      0.003,
      j % 3 ? ivory : 0xb9a888,
      6
    )
  }
  // Narrow shelf beside the ladder. The tap and hoops all share the
  // barrel axis, including the end grain on the face nearest the pilgrim.
  for (let k = 0; k < 5; k++) {
    m.box([-4.253, 6.646, 2.794 + 0.298 * k], [3.55, 0.105, 0.296], pine)
    for (const x of [-5.81, -4.39])
      m.oval([x, 6.698, 2.79 + 0.298 * k], [0.021, 0.005, 0.023], ink, [], 7)
  }
  const start = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.556],
      [0.395, -0.556],
      [0.434, -0.529],
      [0.47, -0.245],
      [0.481, 0.014],
      [0.464, 0.265],
      [0.42, 0.541],
      [0.39, 0.55],
      [0, 0.551],
    ],
    pine,
    32
  )
  for (const y of [-0.463, -0.164, 0.241, 0.463]) {
    const r = Math.abs(y) < 0.4 ? 0.479 : 0.442
    m.ring([0, y, 0], r, 0.023, ink, undefined, 28)
    m.ring([0, y + 0.015, 0], r, 0.014, 0x928066, undefined, 28)
  }
  for (let i = 0; i < 14; i++) {
    const a = (TAU * i) / 14
    const p = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]
    m.curl([p(0.433, -0.51), p(0.484, 0), p(0.426, 0.507)], [0.005, 0.008, 0.005], brown, 9, 5)
  }
  placeParts(m, start, [-3.542, 7.172, 3.317], [0, 0.51, 1.57])
  tap(m)
  for (let i = 0; i < 4; i++) {
    const x = -1.88 + i * 0.843
    const scale = [0.62, 0.48, 0.76, 0.55][i]
    const at = m.shapes.length
    const glaze = (x, y, z) =>
      color(i % 2 ? 0x794128 : 0xae7836).multiplyScalar(
        0.82 + 0.08 * Math.sin(16 * x + 4 * y) + 0.13 * Math.sin(y * 164)
      )
    m.lathe(
      [0, 0, 0],
      [
        [0, 0],
        [0.081, 0],
        [0.092, 0.009],
        [0.078, 0.022],
        [0.035, 0.037],
        [0.024, 0.066],
        [0.027, 0.095],
        [0.043, 0.109],
        [0.094, 0.138],
        [0.115, 0.191],
        [0.121, 0.261],
        [0.125, 0.268],
        [0.123, 0.274],
        [0.11, 0.274],
        [0.106, 0.253],
        [0.099, 0.19],
        [0.071, 0.149],
        [0, 0.129],
      ],
      glaze,
      32
    )
    m.ring([0, 0.265, 0], 0.122, 0.004, gold, undefined, 32)
    m.ring([0, 0.091, 0], 0.029, 0.005, gold)
    m.oval([0, 0.236, 0], [0.106, 0.006, 0.106], wine, [], 18)
    placeParts(m, at, [x, 7.17, 5.106], [0, 0, 0], [scale, scale, scale])
  }
}
export function drones(w, body) {
  const m = new Model(w, 1551, 524, 'Бурдоны волынки')
  // Two drones protrude on the right of the bag, with ivory ferrules.
  for (const d of [-1, 1]) {
    const j = m.shapes.length,
      h = d > 0 ? 3.986 : 2.716
    m.lathe(
      [0, 0, 0],
      [
        [0.145, 0],
        [0.107, h * 0.72],
        [0.181, h * 0.77],
        [0.273, h * 0.825],
        [0.284, h * 0.902],
        [0.146, h * 0.97],
        [0.109, h],
        [0.06, h],
        [0.04, h - 0.201],
      ],
      d > 0 ? 0xc46f66 : wine,
      23
    )
    for (const y of [0.858, h * 0.735, h * 0.964])
      m.ring([0, y, 0], y > h * 0.9 ? 0.158 : 0.141, 0.022, cream, undefined, 16)
    placeParts(m, j, [0, 0, d * 0.459], [0, 0.071, -0.833 + 0.224 * d])
  }
  const pipes = mount(m, body, [1.932, 14.122, -0.159])
  const source = resonator(w, 'bagpipe', pipes, [2.28, 3.26, 0.3])
  w.animate.push((t) => {
    pipes.rotation.z = 0.014 * Math.sin(t * 1.61) + 0.028 * source.vibration
  })
}

export function pilgrim(w) {
  const part = (name) => new Model(w, 1551, 524, name)
  const ladder = new Group()
  ladder.position.set(X(1551), 0, Z(524))
  ladder.scale.setScalar(0.95)
  w.scene.add(ladder)
  const m = part('Паломник на лестнице')
  const folds = [
    [0.111, -0.012, 0.4],
    [0.394, -0.064, 0.38],
    [0.419, 0.118, 0.363],
    [0.381, 0.402, 0.287],
    [0.29, 0.626, 0.182],
    [0.38, 0.761, 0.143],
    [0.377, 0.836, 0.124],
    [0.268, 0.974, 0.074],
    [0.227, 1.198, 0.017],
    [0.153, 1.281, 0.002],
    [0.003, 1.35, -0.097],
  ]
  rings(
    m,
    folds.length,
    32,
    (j, a) => {
      const [r, y, z] = folds[j],
        k = r * (1 + 0.048 * Math.sin(8 * a + y)),
        hem = j >= 4 && j <= 6 ? 0.064 * Math.sin(a) : 0
      return [Math.sin(a) * k, y + hem, z + Math.cos(a) * k * 0.816]
    },
    cloth
  )
  const mantle = Array.from({ length: 33 }, (_, j) => {
    const a = (TAU * j) / 32,
      r = 0.38 * (1 + 0.048 * Math.sin(8 * a + 0.761))
    return [Math.sin(a) * r, 0.753 + 0.064 * Math.sin(a), 0.143 + Math.cos(a) * r * 0.816]
  })
  m.curl(
    mantle,
    mantle.map(() => 0.013),
    0x58584a,
    38,
    6
  )
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.081
    m.curl(
      [
        [x * 0.52, 1.161, 0.145],
        [x, 0.842, 0.417 - x * x],
        [x * 0.58, 0.644, 0.401],
        [x, 0.343, 0.622 - x * x],
        [x, 0.167, 0.674 - x * x],
      ],
      [0.003, 0.023, 0.004, 0.026, 0.002],
      i % 2 ? 0x635d4e : 0xafab8c,
      12,
      6
    )
  }
  m.curl(
    [
      [-0.311, 0.487, 0.202],
      [0.095, 0.391, 0.601],
      [0.326, 0.274, 0.401],
    ],
    [0.028, 0.047, 0.024],
    brown,
    15,
    7
  )
  m.oval([0.297, 0.281, 0.505], [0.134, 0.165, 0.071], brown, [0.08, 0, 0.167], 14)
  m.oval([0.279, 0.331, 0.569], [0.021, 0.022, 0.009], gold, [], 8)
  const body = mount(m, ladder, [0, 0, 0])
  const axis = new Vector3(0, 1, 0),
    to = new Vector3(),
    bend = new Vector3()
  function rung(p, k, side, z) {
    return p.set(-3.8 + k * 0.049 + side, k * 0.39, 4.9 - k * 0.086 + z)
  }
  function joint(out, a, b, pole, upper, lower) {
    to.subVectors(b, a)
    const span = to.length()
    to.divideScalar(span)
    bend.copy(pole).addScaledVector(to, -pole.dot(to)).normalize()
    const along = (span * span + upper * upper - lower * lower) / (2 * span)
    return out
      .copy(a)
      .addScaledVector(to, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)))
  }
  function limb(r, dye, gathers) {
    const p = part('Складки рукава')
    const profile = [
      [-0.13, 0],
      [-0.06, 0.84],
      [0.18, 1],
      [0.48, 0.93],
      [0.61, 0.84],
      [0.72, 0.9],
      [0.79, 0.76],
      [0.86, 0.82],
      [0.94, 0.71],
      [1.04, 0.66],
      [1.1, 0],
    ]
    rings(
      p,
      profile.length,
      16,
      (j, a) => {
        const [y, width] = profile[j]
        const radius = r * width * (1 + 0.066 * Math.sin(3 * a + y * 8))
        return [
          radius * Math.sin(a),
          y + gathers * width * Math.cos(a + y * 6),
          0.86 * radius * Math.cos(a),
        ]
      },
      dye
    )
    const mesh = mount(p, ladder, [0, 0, 0])
    return (a, b) => {
      to.subVectors(b, a)
      mesh.position.copy(a)
      mesh.scale.y = to.length()
      mesh.quaternion.setFromUnitVectors(axis, to.normalize())
    }
  }
  const joints = [-1, 1].map((d) => {
    const shoe = part('Башмак на перекладине')
    shoe.oval([0, 0.107, 0.005], [0.089, 0.067, 0.181], 0x2a2520, [-0.15, 0, 0.038 * d], 16)
    shoe.oval([0, 0.155, 0.083], [0.081, 0.077, 0.086], 0x3b3329, [-0.16, 0, 0], 14)
    const foot = mount(shoe, ladder, [0, 0, 0])
    if (d < 0) body.voiceAnchor = foot
    const hand = part('Рука на тетиве')
    hand.oval([0.039 * d, 0, 0.024], [0.052, 0.083, 0.054], 0x755d43, [], 11)
    for (let j = 0; j < 4; j++)
      hand.curl(
        [
          [0.059 * d, 0.045 - j * 0.03, 0.034],
          [0.046 * d, 0.045 - j * 0.03, -0.038],
          [-0.009 * d, 0.033 - j * 0.03, -0.054],
        ],
        [0.013, 0.015, 0.011],
        0x9e8462,
        6,
        6
      )
    hand.oval([-0.038 * d, 0.039, 0.038], [0.018, 0.043, 0.025], 0x9e8462, [0, 0, 0.35 * d], 9)
    const palm = mount(hand, ladder, [0, 0, 0])
    const arm = limb(0.127, cloth, 0.032),
      sleeve = limb(0.103, cloth, 0.023),
      thigh = limb(0.181, cloth, 0.035),
      shin = limb(0.112, cloth, 0.052)
    const elbow = new Vector3(),
      knee = new Vector3(),
      shoulder = new Vector3(),
      hip = new Vector3(),
      ankle = new Vector3(),
      wrist = new Vector3()
    const elbowPole = new Vector3(0.6 * d, -0.65, 0.7),
      kneePole = new Vector3(0.3 * d, 0.22, -1)
    return (step, reach, swing, grip, direction) => {
      const k = 4 + (d > 0 ? 1 : 0) + 2 * step
      rung(foot.position, k, d * (0.17 + 0.021 * swing), 0.27 * swing)
      foot.position.y += 0.14 * swing
      foot.rotation.set(direction * 0.48 * swing, -0.075 * d, d * 0.06 * swing)
      ankle.set(0, 0.2, 0.085).applyQuaternion(foot.quaternion).add(foot.position)

      rung(palm.position, 9 + (d < 0 ? 1 : 0) + 2 * reach, d * (0.37 + 0.055 * grip), 0.15 * grip)
      palm.rotation.x = -0.215 + 0.29 * grip
      palm.rotation.z = -0.125 - d * 0.28 * grip
      wrist
        .set(d * 0.045, -0.069, 0.038)
        .applyQuaternion(palm.quaternion)
        .add(palm.position)
      shoulder
        .set(0.276 * d, 0.739, 0.146)
        .applyQuaternion(body.quaternion)
        .add(body.position)
      hip
        .set(0.174 * d, 0.012, 0.344)
        .applyQuaternion(body.quaternion)
        .add(body.position)
      joint(elbow, shoulder, wrist, elbowPole, 0.58, 0.59)
      joint(knee, hip, ankle, kneePole, 0.59, 0.53)
      arm(shoulder, elbow)
      sleeve(elbow, wrist)
      thigh(hip, knee)
      shin(knee, ankle)
    }
  })
  const period = 19,
    firstLanding = 3.72
  body.userData.rungCues = [period, firstLanding]
  const arc = (phase) => 4 * phase * (1 - phase)
  function climb(t) {
    const at = t % period
    const a = pulse(at, 2.24, firstLanding, 12.78, 14.68),
      b = pulse(at, 4.98, 6.3, 10.24, 12.05),
      leftReach = pulse(at, 3.76, 4.79, 11.55, 12.71),
      rightReach = pulse(at, 0.91, 2.22, 14.43, 15.51)
    const leftSwing = arc(a),
      rightSwing = arc(b)
    // Shift over the planted boot before lifting the other one.
    const transfer = 0.72 * (leftSwing - rightSwing) + 0.36 * (arc(rightReach) - arc(leftReach))
    const rise = pulse(at, 2.69, 4.18, 12.65, 14.28) + pulse(at, 5.31, 6.82, 10.44, 11.81)
    const pull = 0.073 * (arc(leftReach) + arc(rightReach))
    rung(body.position, 6.707 + rise, 0.12 * transfer, 0.236 - pull - 0.04 * (leftSwing + rightSwing))
    body.rotation.set(-0.17 * pull, -0.11 * transfer, -0.14 * transfer)
    joints[0](a, leftReach, leftSwing, arc(leftReach), at < firstLanding ? 1 : -1)
    joints[1](b, rightReach, rightSwing, arc(rightReach), at < 6.3 ? 1 : -1)
  }
  climb(0)
  w.animate.push(climb)
}

// Between the tilted board and the throne stands the hunter turned hare.
// The curved black horn and its carrying cord move with the muzzle.
export function huntsman(w) {
  const part = (name) => new Model(w, 1545, 901, name)
  const m = part('Заяц-охотник')
  const fur = (x, y, z) =>
    color(0x6d6141).multiplyScalar(
      0.91 +
        0.11 * Math.cos(38 * x - 24 * y + 13 * z) +
        0.08 * Math.sin(95 * x - 86 * y + 24 * z) +
        0.055 * Math.cos(151 * x + 173 * y - 57 * z)
    )
  const hide = (x, y, z) =>
    color(0x30201c).multiplyScalar(
      0.85 +
        0.15 * Math.sin(32 * x + y * 9 + z * 22) +
        0.095 * Math.sin(91 * z + 53 * x - 9 * y) +
        0.055 * Math.cos(166 * x + 67 * y - 39 * z)
    )
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    sweep(
      m,
      [
        [d * 0.379, -0.072, 0.11, 0.081],
        [d * 0.369, 0.097, 0.126, 0.11],
        [d * 0.305, 0.418, -0.073, 0.148],
        [d * 0.288, 0.648, 0.047, 0.12],
        [d * 0.217, 0.932, 0, 0.171],
        [d * 0.16, 1.231, 0.041, 0.169],
      ],
      hide,
      13
    )
    m.oval([d * 0.365, 0.083, 0.185], [0.151, 0.143, 0.312], ink, [-0.091, 0.354 * d, 0.01], 17)
    for (let i = -1; i < 2; i++)
      m.oval(
        [d * 0.437 + 0.064 * i, 0.047, 0.4 - d * i * 0.037],
        [0.031, 0.036, 0.104],
        0xb39873,
        [-0.128, d * 0.412, 0],
        10
      )
    m.ring([d * 0.332, 0.306, 0.004], 0.142, 0.026, 0x916848, undefined, 14)
    // Account for the slope across the stance. Blend to the fixed belt.
    const x = 0.365 * d,
      z = 0.185,
      a = 0.231
    const du = (1.424 * (x * Math.cos(a) + z * Math.sin(a))) / 0.08
    const dv = (1.424 * (z * Math.cos(a) - x * Math.sin(a))) / 0.12
    const dy = (base(1545 + du, 901 + dv) - base(1545, 901)) / 1.424 + 0.031
    for (const g of m.shapes.slice(start)) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++)
        p.setY(i, p.getY(i) + dy * Math.min(1, Math.max(0, (0.923 - p.getY(i)) / 0.56)))
      g.computeVertexNormals()
    }
  }
  const coat = [
    [0.117, 0.872, 0, 0.7],
    [0.428, 0.887, 0, 0.72],
    [0.468, 0.958, 0, 0.75],
    [0.448, 1.039, 0, 0.75],
    [0.386, 1.217, -0.018, 0.75],
    [0.419, 1.395, -0.018, 0.82],
    [0.458, 1.551, -0.021, 0.81],
    [0.474, 1.678, -0.028, 0.79],
    [0.414, 1.753, -0.039, 0.8],
    [0.286, 1.824, -0.028, 0.86],
    [0.171, 1.871, -0.015, 0.9],
    [0.074, 1.906, 0, 0.9],
  ]
  rings(
    m,
    coat.length,
    w.cpu ? 32 : 44,
    (j, a) => {
      const [r, y, z, depth] = coat[j],
        hem = Math.max(0, 1 - (y - 0.9) * 1.6),
        fold = (0.012 + 0.027 * hem) * Math.sin(7 * a - 2.7 * y),
        v = r * (1 + fold + 0.02 * Math.sin(3 * a - 3.4 * y))
      return [
        v * Math.sin(a) + 0.047 * Math.max(0, y - 1.2),
        y + 0.037 * Math.sin(2 * a) * Math.min(1, 3.9 * r),
        z + v * depth * Math.cos(a),
      ]
    },
    hide
  )

  // A stitched belt beneath the brass clasp of the game bag.
  rings(
    m,
    4,
    36,
    (j, a) => {
      const r = [0.385, 0.49, 0.434, 0.344][j]
      return [r * Math.sin(a), j < 2 ? 1.051 : 1.17, 0.746 * r * Math.cos(a)]
    },
    0x472417
  )
  for (const [y, r] of [
    [1.051, 0.49],
    [1.17, 0.434],
  ])
    m.ring([0, y, 0], 1, 0.014, 0xa58452, undefined, 38).scale(r, 1, r * 0.746)
  for (let i = 0; i < 9; i++) {
    const a = i * 0.31
    m.oval([0.463 * Math.sin(a), 1.11, 0.346 * Math.cos(a)], [0.014, 0.014, 0.014], gold, [], 8)
  }
  m.ring([0, 1.788, 0], 0.248, 0.061, 0x211810, undefined, 28).scale(1.13, 1, 0.94)
  m.oval([-0.28, 1.121, 0.38], [0.217, 0.111, 0.061], 0x704d2b, [], 19)
  m.rod([-0.497, 1.169, 0.428], [-0.074, 1.162, 0.418], 0.017, 0.017, 0xc19d67)
  m.curl(
    [
      [-0.48, 1.16, 0.421],
      [-0.412, 1.043, 0.449],
      [-0.216, 1.02, 0.45],
      [-0.081, 1.162, 0.418],
    ],
    [0.009, 0.011, 0.01, 0.009],
    0xc19d67
  )
  m.curl(
    [
      [-0.347, 1.697, 0.232],
      [-0.196, 1.563, 0.373],
      [-0.011, 1.409, 0.364],
      [0.313, 1.123, 0.163],
    ],
    [0.041, 0.052, 0.049, 0.032],
    brown,
    16,
    7
  )
  m.oval([-0.126, 1.507, 0.416], [0.056, 0.067, 0.026], gold, [], 10)
  m.oval([-0.329, 0.98, 0.277], [0.287, 0.231, 0.157], 0x956b41, [0, 0.21, 0.167], 15)
  for (let i = -2; i <= 2; i++)
    m.curl(
      [
        [-0.339, 1.161, 0.318],
        [-0.32 + i * 0.089, 1.049, 0.418],
        [-0.327 + i * 0.101, 0.919, 0.419],
        [-0.326 + i * 0.057, 0.807, 0.355],
      ],
      [0.004, 0.017, 0.011, 0.002],
      brown,
      10,
      6
    )
  const shaft = new Vector3(-1.729, 2.619, 0.664)
  const butt = new Vector3(1.555, 0.966, 0.754)
  const alongShaft = (x) => shaft.clone().lerp(butt, (x - shaft.x) / (butt.x - shaft.x))
  const wood = (x, y, z) =>
    color(0x633b23).multiplyScalar(0.84 + 0.13 * Math.sin(650 * (z - 0.0274 * x)) + 0.1 * Math.cos(3 * y))
  m.rod(shaft.toArray(), butt.toArray(), 0.026, 0.034, wood)
  for (const x of [-1.356, -1.031]) {
    const { y, z } = alongShaft(x)
    m.curl(
      [
        [x, y, z],
        [x - 0.132, y - 0.15, z],
        [x - 0.203, y - 0.324, z + 0.003],
        [x - 0.164, y - 0.483, z + 0.005],
      ],
      [0.031, 0.024, 0.017, 0.001],
      ink,
      13,
      6
    )
  }
  m.rod(alongShaft(-1.702).toArray(), [-1.941, 2.728, 0.652], 0.041, 0.002, 0xc7a574)

  const grip = alongShaft(-0.105)
  sweep(
    m,
    [
      [-0.292, 1.678, 0.06, 0.138, 0.145],
      [-0.417, 1.657, 0.114, 0.155, 0.147],
      [-0.501, 1.529, 0.194, 0.143, 0.127],
      [-0.519, 1.414, 0.327, 0.132, 0.114],
      [-0.454, 1.433, 0.442, 0.126, 0.11],
      [-0.343, 1.51, 0.528, 0.118, 0.105],
      [-0.224, 1.623, 0.588, 0.093, 0.084],
      [grip.x - 0.03, grip.y - 0.127, grip.z - 0.07, 0.063, 0.07],
    ],
    hide,
    w.cpu ? 12 : 18
  )
  deferSpan(m.shapes.at(-1), supporting(), 0, w.cpu ? 12 : 18, 0, 7, 3)
  const paw = m.shapes.length
  // The narrow metacarpus opens into four curled digits along the shaft.
  sweep(
    m,
    [
      [-0.025, -0.157, -0.081, 0.055, 0.058],
      [-0.017, -0.099, -0.077, 0.07, 0.049],
      [0, -0.046, -0.057, 0.078, 0.038],
      [0.011, -0.009, -0.041, 0.068, 0.021],
    ],
    fur,
    14
  )
  nativePalm(m.shapes.at(-1), supporting(), 14)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.032,
      y = -0.503 * x,
      pad = 0.038 - 0.004 * Math.abs(j - 1)
    m.curl(
      [
        [x - 0.011, y - 0.07, -0.067],
        [x, y + 0.003, -0.049],
        [x + 0.01, y + pad, -0.008],
        [x + 0.011, y + pad * 0.7, 0.028],
        [x + 0.008, y - 0.008, 0.036],
      ],
      [0.019, 0.018, 0.015, 0.012, 0.007],
      fur,
      w.cpu ? 8 : 13,
      6
    )
    tubeDigit(m.shapes.at(-1), supporting(), 4 - j)
    m.rod([x + 0.008, y + 0.007, 0.043], [x + 0.005, y - 0.024, 0.03], 0.009, 0.002, 0x49382a, 5)
  }
  m.curl(
    [
      [0.027, -0.108, -0.083],
      [0.062, -0.075, -0.048],
      [0.066, -0.063, 0.005],
      [0.042, -0.043, 0.036],
    ],
    [0.028, 0.023, 0.016, 0.008],
    fur,
    11,
    7
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  placeParts(m, paw, grip.toArray(), [0, 0, 0])

  const elbow = new Vector3(0.574, 1.446, 0.194)
  sweep(
    m,
    [
      [0.315, 1.677, -0.043, 0.148],
      [0.442, 1.681, 0.029, 0.157, 0.14],
      [0.538, 1.598, 0.097, 0.143, 0.124],
      [0.585, 1.503, 0.16, 0.132, 0.114],
      [...elbow.toArray(), 0.106, 0.09],
      [0.567, 1.432, 0.204, 0.064],
    ],
    hide,
    w.cpu ? 12 : 18
  )
  deferSpan(m.shapes.at(-1), supporting(), 0, w.cpu ? 12 : 18)
  const body = m.place(1.424, 0.231, 0.424)
  const h = part('Заячья голова с рогом')
  // Inclined forehead, high cheek and white chin. Work in the plane of
  // the snout until the whole mask is turned toward the mouthpiece.
  const skull = [
    [-0.285, 0.355, 0.004, 0.008],
    [-0.254, 0.347, 0.142, 0.16],
    [-0.185, 0.342, 0.228, 0.231],
    [-0.074, 0.332, 0.272, 0.274],
    [0.034, 0.318, 0.288, 0.285],
    [0.13, 0.3, 0.266, 0.275],
    [0.205, 0.282, 0.243, 0.259],
    [0.271, 0.251, 0.211, 0.222],
    [0.325, 0.218, 0.18, 0.184],
    [0.39, 0.194, 0.155, 0.157],
    [0.451, 0.178, 0.131, 0.12],
    [0.493, 0.164, 0.111, 0.089],
    [0.522, 0.162, 0.074, 0.061],
    [0.539, 0.155, 0.002, 0.003],
  ]
  const eyeY = 0.377,
    eyeZ = 0.208
  const section = (i, a, k = 1) => {
    const [z, y, width, height] = skull[i]
    return [width * Math.sin(a) * k, y - height * Math.cos(a) * k, z]
  }
  const subdivisions = w.cpu ? 2 : 3
  rings(
    h,
    (skull.length - 1) * subdivisions + 1,
    w.cpu ? 40 : 64,
    (j, a) => {
      const i = Math.min(skull.length - 2, Math.floor(j / subdivisions))
      const t = j / subdivisions - i
      const [x, y, z] = section(i, a).map((v, axis) => v + t * (section(i + 1, a)[axis] - v))
      const socket = Math.exp(-(((y - eyeY) / 0.068) ** 2) - ((z - eyeZ) / 0.09) ** 2)
      return [x * (1 - 0.17 * socket), y, z]
    },
    (x, y, z) => {
      const cheek = Math.max(0, Math.min(1, 1.32 - 5.6 * y + 0.84 * z))
      const eyeR = ((y - eyeY) / 0.082) ** 2 + ((z - eyeZ) / 0.103) ** 2
      const rim = Math.exp(-((eyeR - 0.86) ** 2) / 0.33) * (y > eyeY ? 0.11 : 0.19)
      return fur(x, y, z).lerp(color(0xcaaf78), cheek * 0.6 + rim)
    }
  )
  h.oval([-0.022, 0.038, -0.061], [0.221, 0.334, 0.191], fur, [0, 0, -0.12], 21)
  h.oval([0, 0.085, 0.403], [0.134, 0.046, 0.124], 0xcfc3a5, [], 19)
  h.oval([0, 0.099, 0.44], [0.137, 0.021, 0.091], 0x261611, [], 16)
  const turn = 0.324
  const muzzle = part('Усы и ноздри зайца')
  for (const d of [-1, 1]) {
    // Short, tapered guard hairs that run back along the cheek.
    for (let j = 0; j < (w.cpu ? 15 : 32); j++) {
      const i = 5 + (j % 5),
        a = d * (0.65 + 1.6 * ((j * 0.618) % 1))
      const mid = section(i, a, 1.002)
      h.rod(mid, section(i - 1, a + d * 0.043, 1.014), 0.0023, 0.0003, j % 3 ? 0x59472c : 0x958158, 4)
    }
    muzzle.oval(
      [d * 0.054, 0.14, 0.469],
      [0.074, 0.046, 0.062],
      (x, y) => color(0xa48c59).lerp(color(0xcfc4a6), Math.max(0, Math.min(1, 4.5 - 31 * y))),
      [],
      20
    )
    muzzle.curl(
      [
        [d * 0.045, 0.209, 0.511],
        [d * 0.022, 0.182, 0.537],
        [0, 0.16, 0.546],
        [0, 0.106, 0.529],
      ],
      [0.002, 0.011, 0.007, 0.003],
      ink,
      10,
      6
    )
    for (let i = 0; i < 7; i++) {
      const root = [d * (0.062 + 0.024 * (i % 3)), 0.175 - 0.008 * i, 0.523 - 0.009 * (i % 3)]
      muzzle.oval(root, [0.006, 0.007, 0.006], ink, [], 8)
      muzzle.curl(
        [
          root,
          [0.183 * d, 0.221 - 0.027 * i, 0.561 - 0.01 * (i % 3)],
          [d * (0.308 + 0.027 * (i % 4)), 0.303 - 0.064 * i, 0.571 - 0.036 * (i % 3)],
        ],
        [0.0023, 0.0015, 0.0003],
        i % 2 ? 0xd8c7a2 : 0x493122,
        8,
        4
      )
    }
  }
  placeParts(h, 0, [0, 0, 0], [0, turn, 0])
  // Polished black horn. The bell folds back on itself into a deep bore.
  const horn = [
    [0.161, 0.073, 0.441, 0.017],
    [0.213, 0.074, 0.521, 0.026],
    [0.302, 0.07, 0.556, 0.021],
    [0.427, 0.087, 0.572, 0.023],
    [0.562, 0.122, 0.564, 0.033],
    [0.679, 0.184, 0.539, 0.043],
    [0.793, 0.268, 0.485, 0.053],
    [0.872, 0.376, 0.424, 0.063],
    [0.917, 0.485, 0.369, 0.07],
    [0.921, 0.562, 0.329, 0.079],
    [0.909, 0.621, 0.292, 0.102],
    [0.878, 0.714, 0.249, 0.141],
  ]
  const jet = (x, y, z) =>
    color(0x181411).lerp(
      color(0xada791),
      0.84 * Math.max(0, Math.cos(34 * (x + 0.28 * y - 0.48 * z) + 1)) ** 24
    )
  sweep(h, horn, jet, 22)
  const rim = h.shapes.length
  h.lathe(
    [0, 0, 0],
    [
      [0.141, -0.005],
      [0.148, 0],
      [0.143, 0.009],
      [0.129, 0.009],
      [0.125, 0],
      [0.092, -0.065],
      [0.048, -0.134],
      [0, -0.15],
    ],
    (x, y) => color(y >= -0.006 ? 0xd6b874 : y < -0.07 ? 0x090708 : 0x281c18),
    32
  )
  placeParts(h, rim, [0.878, 0.714, 0.249], [-0.435, 0, 0.298])
  h.rod([0.164, 0.075, 0.48], [0.214, 0.074, 0.523], 0.033, 0.036, 0x36201a, 16)
  h.curl(
    [
      [0.2, 0.073, 0.503],
      [0.396, -0.101, 0.564],
      [0.662, -0.023, 0.498],
      [0.852, 0.36, 0.425],
    ],
    [0.009, 0.014, 0.012, 0.009],
    brown
  )
  const head = mount(h, body, [0, 1.792, 0.031])
  const nose = mount(muzzle, head, [0, 0, 0])
  nose.rotation.y = turn
  const eyes = [-1, 1].map((d) => {
    const e = part('Янтарный глаз зайца')
    const eye = [d * 0.196, eyeY, eyeZ]
    const bearing = d * 0.983
    // In the recessed orbit, only the shallow corneal dome stands out.
    e.oval(
      [0, 0, 0.014],
      [0.071, 0.059, 0.033],
      (x, y) => {
        const r = Math.hypot(x * 0.91, y)
        const fibre = 0.12 * Math.cos(22 * Math.atan2(y, x)) + 0.065 * Math.sin(185 * r)
        const amber = Math.max(0, 1 - ((r - 0.039) / 0.021) ** 2)
        const corner = Math.exp(-(((r - 0.058) / 0.0048) ** 2)) * (0.4 + Math.abs(x) * 9)
        return color(0x170f0b)
          .lerp(color(0xc88438), amber * (0.85 + fibre - 5 * y))
          .lerp(color(0xf4dfb4), corner)
      },
      [],
      w.cpu ? 24 : 36
    )
    e.oval([0, 0, 0.045], [0.022, 0.025, 0.004], 0x100a07, [], 16)
    e.oval([d * 0.015, 0.019, 0.046], [0.007, 0.009, 0.0025], 0xfff5d7, [0, 0, -0.36], 10)
    const globe = mount(e, head, eye)
    globe.position.applyAxisAngle(new Vector3(0, 1, 0), turn)
    globe.rotation.set(-0.14, turn + bearing, -0.076 * d, 'YXZ')
    return globe
  })
  const ears = [-1, 1].map((d) => {
    const e = part('Ухо охотника')
    const l = d > 0 ? 0.998 : 0.824
    // Rolled pale margins catch the light either side of a recessed channel.
    const profile = [
      [0, 0.047],
      [0.13, 0.067],
      [0.26, 0.089],
      [0.42, 0.118],
      [0.57, 0.127],
      [0.71, 0.12],
      [0.84, 0.099],
      [0.938, 0.066],
      [0.982, 0.038],
      [1, 0.001],
    ]
    const n = w.cpu ? 20 : 32
    rings(
      e,
      profile.length,
      n,
      (j, a) => {
        const [t, r] = profile[j],
          c = Math.cos(a)
        return [r * Math.sin(a), l * t, -0.207 * t * t + r * (0.52 * c - 0.65 * Math.max(0, c) ** 6)]
      },
      (x, y, z, i) => {
        const t = y / l,
          c = Math.cos((TAU * i) / n)
        return color(c > 0.77 ? 0x4b3423 : c > 0.19 ? 0xd4bd8d : 0x685738)
          .lerp(color(0x211b16), Math.min(1, Math.max(0, 7 * (t - 0.784))))
          .multiplyScalar(0.9 + 0.14 * Math.sin(101 * x + 3 * y) + 0.13 * c)
      }
    )
    return mount(e, head, [0.094 * d, 0.47, -0.085])
  })
  const hornPaw = part('Лапа у рога')
  sweep(
    hornPaw,
    [
      [0, -0.172, -0.11, 0.053, 0.051],
      [-0.015, -0.092, -0.079, 0.066, 0.046],
      [-0.026, -0.044, -0.053, 0.069, 0.037],
      [-0.025, -0.016, -0.042, 0.059, 0.026],
    ],
    fur,
    14
  )
  nativePalm(hornPaw.shapes.at(-1), supporting(), 14, -1)
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 0.029,
      y = 0.78 * x
    hornPaw.curl(
      [
        [x - 0.024, y - 0.055, -0.06],
        [x - 0.01, y - 0.018, -0.047],
        [x + 0.002, y + 0.024, -0.033],
        [x + 0.01, y + 0.045, 0.005],
        [x + 0.008, y + 0.036, 0.04],
      ],
      [0.019, 0.017, 0.014, 0.01, 0.004],
      fur,
      w.cpu ? 8 : 12,
      6
    )
    tubeDigit(hornPaw.shapes.at(-1), supporting(), j + 1)
  }
  hornPaw.curl(
    [
      [-0.045, -0.09, -0.057],
      [-0.068, -0.071, -0.012],
      [-0.057, -0.042, 0.032],
      [-0.034, -0.026, 0.049],
    ],
    [0.024, 0.02, 0.013, 0.006],
    fur,
    10,
    6
  )
  tubeDigit(hornPaw.shapes.at(-1), supporting(), 0)
  const hand = mount(hornPaw, head, [0.793, 0.268, 0.485])

  const forearm = part('Рукав у рога')
  sweep(
    forearm,
    [
      [0, -0.084, -0.017, 0.067],
      [0, 0.018, 0.008, 0.104, 0.099],
      [0.015, 0.164, 0.029, 0.117, 0.103],
      [0.017, 0.335, 0.032, 0.103, 0.091],
      [0.006, 0.484, 0.018, 0.08, 0.071],
      [0, 0.566, 0, 0.061, 0.064],
    ],
    hide,
    w.cpu ? 12 : 18
  )
  deferSpan(forearm.shapes.at(-1), supporting(), 0, w.cpu ? 12 : 18)
  const sleeve = mount(forearm, body, elbow.toArray())
  const up = new Vector3(0, 1, 0)
  const wrist = new Vector3(0, -0.16, -0.101).add(hand.position)
  const reach = new Vector3()
  const pose = (t) => {
    const at = t % 12,
      phase = at * (TAU / 12),
      calling = pulse(at, 1, 2.12, 5.384, 6.73)
    const air = pulse(at, 1.07, 2.04, 2.12, 5.26)
    const breath = 0.011 * Math.sin(6 * phase + 0.37 * Math.cos(phase)) * (1 - calling) + 0.046 * air
    head.position.y = 1.792 + breath
    head.rotation.set(
      0.092 - 0.192 * calling - 0.38 * breath,
      0.235 + 0.063 * Math.sin(phase),
      0.049 * Math.cos(phase),
      'YXZ'
    )
    reach.copy(wrist).applyQuaternion(head.quaternion).add(head.position).sub(elbow)
    sleeve.scale.y = reach.length() / 0.566
    sleeve.quaternion.setFromUnitVectors(up, reach.normalize())
    const sniff = (1 - 0.91 * calling) * (0.5 + 0.5 * Math.sin(9 * phase)) * Math.sin(49 * phase)
    nose.position.y = 0.005 * sniff
    nose.scale.x = 1 + 0.032 * sniff + 0.032 * calling
    const shut = pulse(at, 1.73, 1.803, 1.84, 1.976) + pulse(at, 8.19, 8.28, 8.33, 8.47)
    const glance = pulse(at, 6.88, 7.12, 8.05, 8.45)
    for (const [i, e] of ears.entries()) {
      const twitch = pulse(at, 0.97 + 0.14 * i, 1.11 + 0.14 * i, 1.16 + 0.14 * i, 1.48 + 0.14 * i)
      e.rotation.set(
        -0.586 + 0.078 * Math.sin(2 * phase + i),
        0.28 - 0.31 * twitch,
        0.753 - i * 0.498 + 0.19 * twitch - 0.113 * calling
      )
      const eye = eyes[i]
      eye.scale.y = (1 - 0.9 * shut) * (1 - 0.08 * calling)
      eye.position.y = eyeY - 0.005 * glance
    }
  }
  pose(0)
  w.animate.push(pose)
  return head
}

// The bell moves both with the head and with the raised muzzle.
export function huntingCall(w, head) {
  const horn = resonator(w, 'horn', head, [0.878, 0.714, 0.249])
  w.animate.push(accents(w, 'horn', horn, 12, [2.12]))
}
