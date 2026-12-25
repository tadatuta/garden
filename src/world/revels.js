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
    const x = -1.909 + i * 0.782
    m.lathe(
      [x, 7.067, 4.207],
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
    m.oval([x, 7.362, 4.207], [0.097, 0.006, 0.097], wine, [], 11)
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
    color(0x887358).multiplyScalar(
      0.82 + 0.14 * Math.cos(53 * x - 3 * y + 41 * z) + 0.127 * Math.sin(16 * y + z * 29)
    )
  const hide = (x, y, z) =>
    color(0x402b27).multiplyScalar(0.93 + 0.196 * Math.sin(29 * x + y * 7 + z * 22))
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
  for (const y of [1.051, 1.17]) m.ring([0, y, 0], 1, 0.037, gold, undefined, 24).scale(0.446, 1, 0.349)
  m.curl(
    [
      [-0.347, 1.697, 0.162],
      [-0.196, 1.563, 0.351],
      [-0.011, 1.409, 0.364],
      [0.313, 1.123, 0.163],
    ],
    [0.041, 0.052, 0.049, 0.032],
    brown,
    16,
    7
  )
  m.oval([-0.126, 1.507, 0.369], [0.056, 0.067, 0.026], gold, [], 10)
  m.oval([-0.329, 0.98, 0.277], [0.287, 0.231, 0.157], 0xaa7c54, [0, 0.21, 0.167], 15)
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
  m.rod([-1.729, 2.619, 0.456], [1.555, 0.966, 0.546], 0.026, 0.034, 0x805028)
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
        [0.571 * d, 1.398, 0.133, 0.135],
        [0.662 * d, y - 0.148, 0.309, 0.127],
        [0.694 * d, y, 0.426, 0.077],
      ],
      hide,
      15
    )
    for (let i = 0; i < 4; i++)
      m.curl(
        [
          [d * 0.67 + i * 0.024, y - 0.055, 0.386],
          [d * 0.674 + i * 0.022, y + 0.061 - i * 0.007, 0.463],
          [d * 0.68 + i * 0.021, y + 0.019 - i * 0.005, 0.554],
          [d * 0.681 + i * 0.023, y - 0.029, 0.551],
        ],
        [0.024, 0.021, 0.019, 0.009],
        fur,
        9,
        6
      )
  }
  const body = m.place(1.424, 0.231, 0.424)
  const h = part('Заячья голова с рогом')
  sweep(
    h,
    [
      [-0.146, 0.354, -0.281, 0.011],
      [-0.086, 0.36, -0.231, 0.155, 0.163],
      [0.012, 0.356, -0.128, 0.282, 0.264],
      [0.074, 0.323, 0.114, 0.273, 0.281],
      [0.124, 0.253, 0.266, 0.209, 0.21],
      [0.158, 0.144, 0.411, 0.127, 0.142],
      [0.18, 0.131, 0.518, 0.016, 0.067],
    ],
    fur,
    26,
    [1, 0, 0]
  )
  h.oval([-0.038, 0.069, -0.043], [0.224, 0.394, 0.189], fur, [0, 0, -0.224], 22)
  for (const d of [-1, 1]) {
    h.oval([0.161 + d * 0.061, 0.109, 0.411], [0.104, 0.111, 0.094], 0xbeaa85, [], 14)
    const x = 0.077 + 0.209 * d
    h.oval([x, 0.373, 0.231], [0.09, 0.095, 0.084], 0xa08a63, [], 16)
    h.oval([x + d * 0.017, 0.373, 0.257], [0.069, 0.071, 0.065], ink, [], 16)
    h.oval([x + d * 0.021, 0.392, 0.312], [0.021, 0.017, 0.008], ivory, [], 9)
    for (let i = 0; i < 6; i++)
      h.curl(
        [
          [0.164 + 0.072 * d, 0.119, 0.454],
          [0.165 + 0.141 * d, 0.146 - 0.009 * i, 0.497],
          [0.155 + d * (0.227 + 0.026 * i), 0.17 - 0.031 * i, 0.533],
        ],
        [0.006, 0.004, 0.001],
        cream,
        9,
        4
      )
  }
  h.oval([0.168, 0.17, 0.498], [0.074, 0.049, 0.049], ink, [], 14)
  h.curl(
    [
      [0.161, 0.073, 0.441],
      [0.391, 0.128, 0.574],
      [0.692, 0.254, 0.514],
      [0.914, 0.48, 0.398],
      [0.886, 0.681, 0.274],
    ],
    [0.018, 0.031, 0.066, 0.088, 0.159],
    ink,
    31,
    11
  )
  h.rod([0.886, 0.681, 0.274], [0.88, 0.71, 0.252], 0.147, 0.154, gold, 21)
  h.rod([0.88, 0.71, 0.252], [0.878, 0.714, 0.249], 0.128, 0.133, ink, 21)
  h.curl(
    [
      [0.2, 0.091, 0.474],
      [0.399, -0.016, 0.559],
      [0.681, 0.088, 0.522],
      [0.851, 0.389, 0.363],
    ],
    [0.01, 0.014, 0.01, 0.007],
    brown
  )
  const head = mount(h, body, [0, 1.792, 0.031])
  const ears = [-1, 1].map((d) => {
    const e = part('Ухо охотника')
    const l = d > 0 ? 0.998 : 0.79
    sweep(
      e,
      [
        [0, 0, 0, 0.041],
        [0, 0.14, 0, 0.066, 0.039],
        [0, l * 0.421, -0.069, 0.121, 0.062],
        [0, l * 0.726, -0.14, 0.119, 0.051],
        [0, l * 0.941, -0.194, 0.069, 0.024],
        [0, l, -0.209, 0.004],
      ],
      fur,
      16
    )
    e.curl(
      [
        [0, 0.141, 0.028],
        [0, l * 0.42, -0.021],
        [0, l * 0.746, -0.104],
        [0, l * 0.942, -0.201],
      ],
      [0.021, 0.051, 0.052, 0.003],
      0xba8170,
      16,
      9
    )
    return mount(e, head, [0.094 * d, 0.469, -0.085])
  })
  w.animate.push((t) => {
    const calling = pulse(t % 12, 1, 2.12, 5.384, 6.73)
    head.rotation.set(
      0.092 - 0.192 * calling,
      0.284 + 0.144 * Math.sin(t * 0.67),
      0.098 * Math.cos(0.734 * t),
      'YXZ'
    )
    for (const [i, e] of ears.entries()) {
      const twitch = pulse((t + 0.14 * i) % 4.79, 1.13, 1.207, 1.243, 1.587)
      e.rotation.set(
        -0.586 + 0.078 * Math.sin(t + i),
        0.28,
        0.753 - i * 0.498 + 0.24 * twitch - 0.113 * calling
      )
    }
  })
  return head
}

// The bell moves both with the head and with the raised muzzle.
export function huntingCall(w, head) {
  const horn = resonator(w, 'horn', head, [0.878, 0.714, 0.249])
  w.animate.push(accents(w, 'horn', horn, 12, [2.12]))
}
