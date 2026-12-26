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
  m.box([-3.427, 6.646, 3.286], [1.892, 0.105, 1.268], pine)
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
  m.rod([0.19, 0.519, -0.068], [0.19, 0.743, -0.068], 0.037, 0.051, gold)
  m.rod([0.19, 0.743, -0.068], [0.341, 0.743, -0.068], 0.044, 0.032, gold)
  placeParts(m, start, [-3.542, 7.172, 3.317], [0, 0.51, 1.57])
  for (let i = 0; i < 4; i++) {
    const x = -1.88 + i * 0.843
    m.lathe(
      [x, 7.17, 5.106],
      [
        [0.115, 0],
        [0.042, 0.036],
        [0.027, 0.146],
        [0.096, 0.187],
        [0.126, 0.335],
        [0.105, 0.327],
        [0.069, 0.235],
        [0, 0.211],
      ],
      gold,
      16
    )
    m.oval([x, 7.465, 5.106], [0.097, 0.006, 0.097], wine, [], 11)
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
        k = r * (1 + 0.048 * Math.sin(8 * a + y))
      return [Math.sin(a) * k, y, z + Math.cos(a) * k * 0.816]
    },
    cloth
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
    to = new Vector3()
  const rung = (k, side, z) => new Vector3(-3.8 + k * 0.049 + side, k * 0.39, 4.9 - k * 0.086 + z)
  function limb(r, dye) {
    const p = part('Складки рукава')
    p.lathe(
      [0, 0, 0],
      [
        [0, -0.08],
        [r * 0.89, -0.039],
        [r, 0.192],
        [r * 0.941, 0.612],
        [r * 0.741, 0.98],
        [0, 1.05],
      ],
      dye,
      14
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
    shoe.oval([0, 0.11, 0.093], [0.097, 0.081, 0.193], 0x382c24, [0.184, 0, 0.067 * d], 13)
    const foot = mount(shoe, ladder, [0, 0, 0])
    const hand = part('Рука на тетиве')
    hand.oval([0, 0, 0], [0.071, 0.097, 0.063], brown, [], 11)
    for (let j = 0; j < 4; j++)
      hand.oval([0.019 * d, 0.052 - j * 0.032, -0.039], [0.067, 0.018, 0.051], 0xb89667, [], 9)
    const palm = mount(hand, ladder, [0, 0, 0])
    const arm = limb(0.124, cloth),
      sleeve = limb(0.109, cloth),
      thigh = limb(0.164, cloth),
      shin = limb(0.11, 0x66523c)
    const elbow = new Vector3(),
      knee = new Vector3(),
      shoulder = new Vector3(),
      hip = new Vector3()
    return (step, reach) => {
      const k = 4 + (d > 0 ? 1 : 0) + 2 * step
      foot.position.copy(rung(k, 0.173 * d, 0.133 * Math.sin(step * Math.PI)))
      palm.position.copy(
        rung(9 + (d < 0 ? 1 : 0) + 2 * reach, 0.37 * d, 0.182 * Math.sin(reach * Math.PI))
      )
      shoulder.copy(body.position)
      shoulder.x += 0.291 * d
      shoulder.y += 0.729
      shoulder.z += 0.146
      elbow.lerpVectors(shoulder, palm.position, 0.56)
      elbow.x += 0.151 * d
      elbow.z += 0.127
      hip.copy(body.position)
      hip.x += 0.184 * d
      hip.z += 0.364
      knee.lerpVectors(hip, foot.position, 0.502)
      knee.x += 0.116 * d
      knee.z -= 0.16
      arm(shoulder, elbow)
      sleeve(elbow, palm.position)
      thigh(hip, knee)
      shin(knee, foot.position)
    }
  })
  function climb(t) {
    const at = t % 19
    const a = pulse(at, 2, 3.69, 12.51, 14.81),
      b = pulse(at, 4.21, 5.81, 10.24, 12.05)
    body.position.copy(rung(6.707 + a + b, 0, 0.236))
    body.rotation.z = 0.073 * (a - b)
    joints[0](a, pulse(at, 3.31, 4.73, 11.83, 13.28))
    joints[1](b, pulse(at, 0.916, 2.21, 13.91, 15.33))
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
    color(0x766137).multiplyScalar(
      0.82 + 0.14 * Math.cos(53 * x - 3 * y + 41 * z) + 0.127 * Math.sin(16 * y + z * 29)
    )
  const hide = (x, y, z) =>
    color(0x30201c).multiplyScalar(
      0.89 + 0.21 * Math.sin(29 * x + y * 7 + z * 22) + 0.119 * Math.sin(91 * z + 53 * x - 9 * y)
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
    [0.117, 0.872],
    [0.439, 0.887],
    [0.471, 0.958],
    [0.451, 1.039],
    [0.363, 1.217],
    [0.457, 1.514],
    [0.521, 1.649],
    [0.438, 1.704],
    [0.237, 1.842],
    [0.077, 1.906],
  ]
  rings(
    m,
    coat.length,
    38,
    (j, a) => {
      const [r, y] = coat[j],
        v = r * (1 + 0.045 * Math.sin(9 * a - 4 * y))
      return [v * Math.sin(a), y + 0.041 * Math.sin(2 * a), v * 0.746 * Math.cos(a)]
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
  // The point and the two backward-facing barbs silhouette above the dice.
  m.rod([-1.729, 2.619, 0.456], [1.555, 0.966, 0.546], 0.026, 0.034, 0x542510)
  for (const x of [-1.356, -1.031]) {
    const y = 1.767 - 0.503 * x
    m.curl(
      [
        [x, y, 0.456],
        [x - 0.132, y - 0.15, 0.456],
        [x - 0.203, y - 0.324, 0.459],
        [x - 0.164, y - 0.483, 0.461],
      ],
      [0.031, 0.024, 0.017, 0.001],
      ink,
      13,
      6
    )
  }
  m.rod([-1.702, 2.603, 0.456], [-1.941, 2.728, 0.444], 0.041, 0.002, 0xc7a574)
  for (const d of [-1, 1]) {
    const y = 1.767 - 0.348 * d
    sweep(
      m,
      [
        [0.346 * d, 1.597, 0.044, 0.167],
        [0.493 * d, 1.651, 0.088, 0.173],
        [0.571 * d, 1.398, 0.133, 0.139],
        [0.61 * d, 1.324 - 0.081 * d, 0.225, 0.141],
        [0.643 * d, y - 0.235, 0.313, 0.13],
        [0.678 * d, y - 0.128, 0.383, 0.109],
        [0.694 * d, y - 0.063, 0.416, 0.078],
      ],
      hide,
      15
    )

    const z = 0.503 + 0.019 * d
    m.oval([0.69 * d, y - 0.033, z - 0.061], [0.1, 0.106, 0.069], fur, [0.28, 0, -0.442], 18)
    m.curl(
      [
        [0.619 * d, y - 0.06, z - 0.04],
        [0.621 * d, y - 0.045, z + 0.023],
        [0.663 * d, y - 0.059, z + 0.049],
      ],
      [0.044, 0.033, 0.012],
      fur,
      10,
      6
    )
    for (let i = 0; i < 4; i++) {
      const x = 0.691 * d + (i - 1.5) * 0.042,
        grip = 1.749 - 0.503 * x
      m.curl(
        [
          [x, grip + 0.015, z - 0.06],
          [x, grip + 0.056, z],
          [x, grip + 0.018, z + 0.044],
          [x, grip - 0.025, z + 0.039],
        ],
        [0.032, 0.027, 0.023, 0.009],
        fur,
        11,
        7
      )
      m.rod([x, grip + 0.002, z + 0.049], [x, grip - 0.04, z + 0.024], 0.014, 0.002, ink, 7)
    }
  }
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
    [0.13, 0.301, 0.273, 0.273],
    [0.205, 0.283, 0.244, 0.26],
    [0.271, 0.255, 0.209, 0.231],
    [0.325, 0.222, 0.18, 0.194],
    [0.39, 0.194, 0.155, 0.157],
    [0.451, 0.178, 0.131, 0.12],
    [0.493, 0.164, 0.111, 0.089],
    [0.522, 0.162, 0.074, 0.061],
    [0.539, 0.155, 0.002, 0.003],
  ]
  const section = (i, a, k = 1) => {
    const [z, y, width, height] = skull[i]
    return [width * Math.sin(a) * k, y - height * Math.cos(a) * k, z]
  }
  rings(h, skull.length, w.cpu ? 32 : 48, section, (x, y, z) => {
    const cheek = Math.max(0, Math.min(1, 1.55 - 9 * y + z))
    return fur(x, y, z).lerp(color(0xd9c28b), cheek * 0.82)
  })
  h.oval([-0.022, 0.038, -0.061], [0.221, 0.334, 0.191], fur, [0, 0, -0.12], 21)
  h.oval([0, 0.071, 0.398], [0.139, 0.062, 0.118], 0xddd1b6, [], 19)
  h.oval([0, 0.099, 0.44], [0.137, 0.021, 0.091], 0x261611, [], 16)
  const turn = 0.324
  const muzzle = part('Усы и ноздри зайца')
  for (const d of [-1, 1]) {
    // Short, tapered guard hairs that run back along the cheek.
    for (let j = 0; j < (w.cpu ? 15 : 32); j++) {
      const i = 5 + (j % 5),
        a = d * (0.65 + 1.6 * ((j * 0.618) % 1))
      const mid = section(i, a, 1.008)
      h.rod(mid, section(i - 1, a + d * 0.056, 1.026), 0.005, 0.0004, j % 3 ? 0x59472c : 0xaa9462, 4)
    }
    const brow = h.shapes.length
    h.oval(
      [0, 0, 0],
      [0.144, 0.119, 0.052],
      (x, y) =>
        color(y > 0.049 ? 0x817041 : 0xe4d5b0).multiplyScalar(0.88 + 0.12 * Math.sin(x * 105 + y * 17)),
      [],
      24
    )
    h.curl(
      [
        [-0.145, 0.018, 0],
        [-0.088, -0.068, 0.026],
        [-0.022, -0.091, 0.028],
        [0.113, -0.068, 0.017],
      ],
      [0.003, 0.013, 0.009, 0.002],
      0x4b4029,
      14,
      6
    )
    placeParts(h, brow, [d * 0.21, 0.37, 0.203], [0, d * 0.98, -d * 0.12])
    muzzle.oval(
      [d * 0.054, 0.14, 0.469],
      [0.086, 0.059, 0.065],
      (x, y) => color(y < 0.121 ? 0xebdcbb : 0xa48c59),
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
        [0.0035, 0.0028, 0.0004],
        i % 2 ? cream : 0x493122,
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
    e.oval([0, 0, 0], [0.101, 0.09, 0.052], 0x160e0b, [], 26)
    e.oval(
      [0, 0, 0.021],
      [0.077, 0.074, 0.046],
      (x, y) => color(0xb77727).multiplyScalar(0.72 - 3.1 * y + 0.13 * Math.cos(18 * Math.atan2(y, x))),
      [],
      28
    )
    e.oval([0, 0, 0.049], [0.041, 0.047, 0.024], 0x120a09, [], 22)
    e.oval([-0.026, 0.032, 0.069], [0.01, 0.021, 0.006], ivory, [0, 0, -0.52], 12)
    const eye = mount(e, head, [d * 0.21, 0.37, 0.203])
    eye.position.applyAxisAngle(new Vector3(0, 1, 0), turn)
    eye.rotation.y = turn + d * 0.98
    eye.translateZ(0.046)
    return eye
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
  w.animate.push((t) => {
    const at = t % 12,
      calling = pulse(at, 1, 2.12, 5.384, 6.73)
    const air = pulse(at, 1.07, 2.04, 2.12, 5.26)
    const breath = 0.011 * Math.sin(3.2 * t + 0.37 * Math.cos(t)) * (1 - calling) + 0.046 * air
    head.position.y = 1.792 + breath
    head.rotation.set(
      0.092 - 0.192 * calling - 0.38 * breath,
      0.284 + 0.144 * Math.sin(t * 0.67),
      0.098 * Math.cos(0.734 * t),
      'YXZ'
    )
    const sniff = (1 - 0.91 * calling) * (0.5 + 0.5 * Math.sin(4.91 * t)) * Math.sin(t * 26)
    nose.position.y = 0.009 * sniff
    nose.scale.x = 1 + 0.07 * sniff + 0.075 * calling
    const shut = pulse(t % 4.73, 1.73, 1.803, 1.84, 1.976)
    const glance = pulse(t % 6.14, 3.19, 3.31, 4.25, 4.42)
    for (const [i, e] of ears.entries()) {
      const twitch = pulse((t + 0.14 * i) % 4.79, 1.13, 1.207, 1.243, 1.587)
      e.rotation.set(
        -0.586 + 0.078 * Math.sin(t + i),
        0.28 - 0.42 * twitch,
        0.753 - i * 0.498 + 0.24 * twitch - 0.113 * calling
      )
      const eye = eyes[i]
      eye.scale.y = (1 - 0.965 * shut) * (1 - 0.124 * calling)
      eye.rotation.y = turn + (2 * i - 1) * 0.98 - 0.143 * glance
      eye.rotation.x = 0.119 * glance
    }
  })
  return head
}

// The bell moves both with the head and with the raised muzzle.
export function huntingCall(w, head) {
  const horn = resonator(w, 'horn', head, [0.878, 0.714, 0.249])
  w.animate.push(accents(w, 'horn', horn, 12, [2.12]))
}
