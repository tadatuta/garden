// Musicians in the right panel. A moving part has a local pivot, so a
// beater follows its own hand and the tongue stays attached to the mouth.
import { CylinderGeometry, Object3D } from 'three'
import { color } from '../paint.js'
import { Model, brown, cream, gold, ink, ivory } from './art.js'
import { base } from './map.js'
import { portrait } from './portrait.js'
import { hand } from './people.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { assign, attach, blink, drift, pulse } from './rig.js'
import { expression } from './acting.js'

const iron = 0x574942,
  pewter = 0xc2b79b,
  lake = 0x8c3229
const velvet = (x, y, z) =>
  color(0xe8998b).multiplyScalar(
    0.74 + 0.32 * y + 0.19 * Math.sin(23 * x - 3 * y + 8 * z) + 0.06 * Math.sin(89 * z - 5 * x + y)
  )

export function mount(m, parent, p) {
  const o = m.place(1, 0, 0, 0)
  parent.add(o)
  o.position.set(...p)
  return o
}

// Keep the acoustic centre with the woodwork, including all parent transforms.
export function resonator(w, name, parent, point) {
  const source = new Object3D()
  source.position.set(...point)
  source.vibration = 0
  parent.add(source)
  w.resonators ??= {}
  w.resonators[name] = source
  return source
}

// Detect crossings instead of testing a narrow frame window. Do not replay
// missed accents when a tab resumes or the visitor rewinds the clock.
export function accents(w, name, part, period, marks) {
  let last
  return (t) => {
    if (
      w.cue &&
      t > last &&
      t - last < period &&
      marks.some((at) => Math.floor((t - at) / period) > Math.floor((last - at) / period))
    ) {
      part.updateWorldMatrix(true, false)
      w.cue(name, part)
    }
    last = t
  }
}

// A conical cap worn backwards, a pointed shoe and a fine gold pointer
// running from the open mouth to the page below the lute.
export function cantor(w) {
  const part = (name) => new Model(w, 1495, 787, name)
  const m = part('Розовый запевала')
  const outline = [
    [-0.134, 0.89, 0.673, 0.09],
    [0.024, 0.96, 0.701, 0.095],
    [0.071, 0.946, 0.678, 0.107],
    [0.102, 0.704, 0.585, 0.077],
    [0.242, 0.667, 0.491, 0.086],
    [0.438, 0.649, 0.556, 0.113],
    [0.837, 0.745, 0.617, 0.064],
    [1.237, 0.797, 0.612, 0.022],
    [1.657, 0.759, 0.55, -0.017],
    [1.942, 0.613, 0.511, -0.047],
    [2.067, 0.497, 0.412, -0.069],
    [2.13, 0.372, 0.35, -0.071],
    [2.15, 0.01, 0.01, 0],
  ]
  const cloth = rings(
    m,
    outline.length,
    62,
    (j, a) => {
      const [y, r, d, c] = outline[j],
        fold = 1 + 0.035 * Math.sin(a * 12 + 1.3 * y) + 0.034 * Math.sin(a * 7 - 1.8 * y)
      return [c + r * Math.sin(a) * fold, y + 0.019 * Math.cos(a * 6 + y), d * Math.cos(a) * fold]
    },
    velvet
  )
  m.wash(cloth, [1487, 713, 34, 49], 0.27)
  for (const d of [-1, 1]) {
    sweep(
      m,
      [
        [d * 0.46, 1.978, -0.075, 0.138, 0.174],
        [d * 0.553, 1.82, 0.012, 0.22, 0.268],
        [d * 0.647, 1.432, 0.173, 0.208, 0.311],
        [d * 0.697, 0.914, 0.311, 0.23, 0.281],
        [d * 0.728, 0.638, 0.487, 0.185, 0.216],
        [d * 0.759, 0.48, 0.566, 0.099, 0.117],
        [d * 0.793, 0.4, 0.629, 0.012, 0.013],
      ],
      velvet,
      18
    )
    for (let j = 0; j < 3; j++) {
      const x = d * (0.62 + 0.082 * j)
      m.curl(
        [
          [d * 0.54, 1.94, 0.125],
          [x, 1.501, 0.416],
          [x, 0.972, 0.544],
          [d * 0.787, 0.412, 0.66],
        ],
        [0.004, 0.022, 0.019, 0.003],
        j === 1 ? 0xf7dbc3 : lake,
        16,
        6
      )
    }
    m.curl(
      [
        [d * 0.367, 0.395, 0.051],
        [d * 0.528, 0.114, 0.442],
        [d * 0.701, 0.077, 0.742],
        [d * 1.09, 0.051, 0.94],
        [d * 1.188, 0.104, 0.965],
      ],
      [0.155, 0.126, 0.099, 0.045, 0.002],
      lake,
      22,
      9
    )
  }
  m.curl(
    [
      [-0.686, 1.21, 0.455],
      [-0.821, 1.356, 0.626],
      [-0.895, 1.261, 0.758],
    ],
    [0.083, 0.128, 0.046],
    0xb45343
  )
  for (let j = 0; j < 4; j++)
    m.curl(
      [
        [-0.851, 1.342, 0.704],
        [-0.931 + 0.038 * j, 1.266, 0.793],
        [-0.949 + 0.033 * j, 1.117 + 0.019 * j, 0.825],
      ],
      [0.035, 0.022, 0.002],
      j % 2 ? 0xe3b697 : 0x963c2d,
      8,
      6
    )
  const body = m.place(1.23, -0.487, 0.69, base(m.u, m.v))
  const h = part('Колпак запевалы')
  h.oval([0, 0.183, 0], [0.478, 0.437, 0.464], velvet, [], 28)
  h.oval([0, 0.135, 0.36], [0.425, 0.243, 0.193], 0xd7857d, [], 26)
  h.oval([0, 0.316, -0.09], [0.538, 0.359, 0.511], ink, [], 25)
  h.oval([0, 0.559, -0.048], [0.674, 0.19, 0.548], ivory, [-0.116, 0.173, -0.126], 26)
  h.oval([0.08, 0.671, -0.019], [0.457, 0.108, 0.416], 0x90916f, [-0.116, 0.173, -0.126], 20)
  h.curl(
    [
      [0.198, 0.662, -0.028],
      [0.574, 0.674, -0.241],
      [0.796, 0.327, -0.43],
      [0.814, -0.157, -0.492],
      [0.713, -0.61, -0.572],
    ],
    [0.091, 0.135, 0.128, 0.113, 0.002],
    cream,
    24,
    10
  )
  for (const d of [-1, 1]) {
    const x = 0.253 * d
    h.oval([x, 0.246, 0.471], [0.078, 0.061, 0.047], 0x701d1b, [0, 0.55 * d, 0.25 * d], 14)
    h.oval([x, 0.249, 0.503], [0.046, 0.044, 0.041], ink, [], 14)
    h.oval([x - 0.012, 0.268, 0.539], [0.012, 0.012, 0.009], ivory, [], 8)
    h.curl(
      [
        [0.113 * d, 0.288, 0.507],
        [0.205 * d, 0.321, 0.496],
        [0.319 * d, 0.311, 0.427],
        [0.389 * d, 0.268, 0.289],
      ],
      [0.006, 0.022, 0.028, 0.001],
      lake,
      12,
      6
    )
    h.oval([0.056 * d, 0.136, 0.545], [0.028, 0.019, 0.011], lake, [], 11)
  }
  const hood = mount(h, body, [-0.078, 1.997, 0.004])
  const j = part('Пасть запевалы')
  j.oval([0, -0.184, 0], [0.413, 0.251, 0.171], 0xac493f, [-0.24, 0, 0], 24)
  j.oval([0, -0.176, 0.042], [0.374, 0.225, 0.167], 0x2f0e13, [-0.24, 0, 0], 24)
  j.curl(
    [
      [-0.39, -0.14, 0.046],
      [-0.287, -0.042, 0.154],
      [0.003, 0.015, 0.174],
      [0.291, -0.049, 0.153],
      [0.39, -0.141, 0.044],
    ],
    [0.019, 0.032, 0.039, 0.033, 0.013],
    0xd5786a,
    22,
    8
  )
  j.curl(
    [
      [-0.383, -0.13, 0.014],
      [-0.237, -0.361, 0.132],
      [0, -0.449, 0.198],
      [0.243, -0.333, 0.128],
      [0.383, -0.13, 0.014],
    ],
    [0.013, 0.032, 0.036, 0.03, 0.013],
    0xe0a08d,
    22,
    8
  )
  for (const d of [-1, 1])
    j.rod([d * 0.249, -0.309, 0.151], [d * 0.204, -0.169, 0.157], 0.022, 0.001, cream, 8)
  j.curl(
    [
      [0, -0.284, 0.239],
      [-0.134, -0.339, 0.314],
      [-0.5, -0.757, 0.619],
      [-0.781, -1.032, 0.896],
      [-1.448, -1.599, 1.242],
      [-1.859, -1.737, 1.366],
    ],
    [0.037, 0.021, 0.012, 0.011, 0.006, 0.001],
    0xeac490,
    37,
    7
  )
  const jaw = mount(j, hood, [0, 0.085, 0.462])
  const sing = accents(w, 'herald', jaw, 7.2, [0.34, 2.73, 3.94])
  w.animate.push((t) => {
    const beat = (t + 1.31) % 7.2
    const note =
      pulse(beat, 0, 0.55, 1.61, 2.37) +
      pulse(beat, 2.57, 2.8, 3.07, 3.6) +
      pulse(beat, 3.71, 4.08, 5.87, 6.82)
    hood.rotation.set(
      0.147 - 0.245 * note,
      -0.156 + 0.153 * Math.sin(0.814 * t),
      -0.097 * Math.cos(1.2 * t),
      'YXZ'
    )
    jaw.rotation.x = -0.26 + 0.4 * note
    jaw.scale.y = 0.722 + 0.36 * note + 0.021 * Math.sin(t * 21) * note
    body.scale.y = 1.23 + 0.037 * note
    sing(t + 1.31)
  })
}

// Keep the socket fixed and let the player's eyes watch the beater.
function peephole(m, x, y, z, size, cap) {
  portrait(m, [x, y, z], 1, cap ? [0.149, -0.18, -0.19] : [-0.384, -0.42, -0.174], {
    size,
    skin: 0xe8b887,
    wig: 0x462719,
    length: 0.214,
  })
  if (cap) {
    m.rod([x + 0.113, y, 0.71], [x, y, z - 0.075], 0.168, 0.212, 0xa89069, 18)
    m.oval([x, y + 0.135, z - 0.078], [0.271, 0.246, 0.317], ivory, [0.163, 0, -0.215], 22)
    m.curl(
      [
        [x + 0.181, y - 0.174, z + 0.006],
        [x + 0.194, y + 0.18, z + 0.067],
        [x + 0.05, y + 0.244, z + 0.152],
        [x - 0.164, y + 0.132, z + 0.116],
        [x - 0.214, y - 0.123, z + 0.007],
      ],
      [0.059, 0.053, 0.067, 0.071, 0.014],
      cream,
      21,
      8
    )
  }
}

function player(m, scale, yaw, side) {
  assign(m, 0, 0)
  const w = m.world,
    o = m.place(scale, yaw),
    face = m.faces[0]
  o.material = w.tableau
  attach(
    w,
    o,
    ({ b, id }, t) => {
      const watch = drift(t, id, 8, 2.51)
      expression(b, face, blink(t, id), side * 0.54 + watch * 0.29, -0.54, watch * 0.32, -0.41, 0.12)
    },
    { face, u: m.u, v: m.v }
  )
  return o
}

export function triangle(w) {
  const part = (name) => new Model(w, 1540, 758, name)
  const m = part('Треугольник в колёсной лире')
  peephole(m, -0.833, 7.49, 1.479, 0.256, true)
  const skin = 0xe0ad80,
    elbow = [1.073, 7.51, 1.464],
    wrist = [1.61, 7.247, 1.534]
  sweep(
    m,
    [
      [0.429, 7.744, 1.079, 0.162],
      [0.66, 7.67, 1.357, 0.16],
      [...elbow, 0.111],
      [1.252, 7.401, 1.509, 0.119],
      [...wrist, 0.053],
    ],
    skin,
    14
  )
  const start = m.shapes.length
  hand(m, elbow, wrist, 1, skin, true)
  for (const g of m.shapes.slice(start))
    g.translate(...wrist.map((x) => -x))
      .scale(2.05, 2.05, 2.05)
      .translate(...wrist)
  m.ring([1.785, 7.064, 1.539], 0.143, 0.018, iron, [0, 0, 0], 18)
  m.rod([1.785, 6.943, 1.539], [1.79, 6.833, 1.539], 0.015, 0.012, brown)
  const chest = player(m, 1, -0.147, 1)
  const frame = part('Звенящие кольца')
  const pts = [
    [0.46, -1.616, 0],
    [-0.512, -1.616, 0],
    [-0.557, -1.579, 0],
    [-0.045, -0.037, 0],
    [0, 0, 0],
    [0.045, -0.037, 0],
    [0.546, -1.592, 0],
  ]
  for (let k = 1; k < pts.length; k++)
    frame.rod(pts[k - 1], pts[k], 0.025, 0.025, k % 2 ? pewter : iron, 10)
  for (const x of [-0.452, -0.376, 0.113, 0.168, 0.226, 0.372])
    frame.ring([x, -1.671, 0], 0.091, 0.016, x < 0 ? gold : pewter, [0, 1.1, x * 0.52], 15)
  const bell = mount(frame, chest, [1.785, 6.854, 1.539])
  const striker = part('Палочка треугольника')
  striker.curl(
    [
      [-0.527, 0.24, -0.417],
      [-0.225, 0.141, -0.122],
      [0.019, 0.063, 0.001],
      [0.203, 0.047, 0.013],
    ],
    [0.097, 0.091, 0.126, 0.058],
    0x544336
  )
  for (let j = 0; j < 4; j++)
    striker.oval(
      [0.109 + j * 0.036, 0.064 - j * 0.037, 0.064],
      [0.086, 0.027, 0.053],
      iron,
      [0.19, 0.07, 0.529],
      10
    )
  striker.rod([-0.186, 0.292, 0.081], [1.576, -0.994, 0.081], 0.021, 0.014, pewter, 8)
  const stick = mount(striker, chest, [1.01, 6.071, 1.559])
  const ring = accents(w, 'triangle', bell, 2.4, [0.075])
  w.animate.push((t) => {
    const beat = (t + 0.143) % 2.4
    const hit = pulse(beat, 0, 0.218, 0.251, 0.657)
    stick.rotation.x = 0.213 * hit - 0.071
    stick.rotation.z = 0.368 * (1 - hit)
    const release = Math.max(beat - 0.218, 0)
    bell.rotation.z = 0.067 * Math.sin(release * 13) * Math.exp(-release * 2.2)
    bell.rotation.y = 0.17 * Math.sin(release * 9) * Math.exp(-release * 2.7)
    ring(t)
  })
}

// Leave a real opening under the little blue lid. The three courses
// meet on the same angular stations, including on the low-detail model.
export function drumShell(m) {
  const blue = (x, y, z) =>
    color(0x277291).multiplyScalar(0.94 + 0.1 * Math.sin(z * 28 + 5 * x) + 0.09 * Math.cos(y * 23 - z))
  for (const [a, b, n] of [
    [-1.63, -0.151, 40],
    [-0.151, 0.929, 36],
    [0.929, 1, 40],
  ]) {
    const shell = new CylinderGeometry(1, 1, b - a, n, 3, true, 0, (Math.PI * n) / 20)
    m.ink(shell.rotateX(-Math.PI / 2).translate(0, 1, (a + b) / 2), blue)
  }
}

export function drummer(w) {
  const part = (name) => new Model(w, 1594, 759, name)
  const m = part('Ударник в синем барабане')
  peephole(m, -0.322, 2.008, 0.455, 0.219, false)
  const edge = [
    [-0.577, 1.827, 0.932],
    [-0.633, 1.77, -0.017],
    [-0.094, 1.999, -0.161],
    [-0.049, 1.995, 0.921],
  ]
  for (let j = 0; j < 4; j++) m.rod(edge[j], edge[(j + 1) % 4], 0.019, 0.019, gold)
  m.oval([-0.307, 1.674, 0.377], [0.362, 0.098, 0.635], ink, [0, 0, 0.361], 21)
  m.box([-0.035, 2.155, 0.391], [0.026, 0.354, 1.076], 0x20668a, [0, 0, -0.19])
  m.rod([0, 2.335, -0.166], [0, 2.335, 0.935], 0.023, 0.023, pewter)
  for (const z of [-1.581, 1.055])
    for (let j = 0; j < 22; j++) {
      const a = (j * 2 * Math.PI) / 22
      m.oval([0.898 * Math.sin(a), 1 + 0.898 * Math.cos(a), z], [0.024, 0.024, 0.018], gold, [], 7)
    }
  const shell = player(m, 1.14, 0.31, -1)
  const arm = part('Колотушка барабана')
  arm.curl(
    [
      [-0.061, 0.12, -0.17],
      [-0.061, 0.161, 0.076],
      [0, 0, 0.209],
      [0.114, -0.214, 0.148],
      [0.176, -0.251, 0.139],
    ],
    [0.052, 0.061, 0.071, 0.082, 0.031],
    0xbd8d3c,
    14,
    8
  )
  arm.rod([0.071, -0.109, 0.149], [0.624, -0.746, 0.004], 0.024, 0.019, brown)
  arm.oval([0.624, -0.746, 0.004], [0.089, 0.096, 0.083], 0xc8944e, [], 14)
  const hammer = mount(arm, shell, [-0.582, 1.806, 1.11])
  const strike = accents(w, 'drum', hammer, 4.8, [1.185, 2.386, 4.797])
  w.animate.push((t) => {
    const beat = t % 4.8
    const kick =
      pulse(beat, 0, 0.41, 0.548, 1.185) +
      pulse(beat, 1.2, 1.561, 1.68, 2.386) +
      pulse(beat, 2.4, 3.04, 3.183, 4.797)
    hammer.rotation.x = -0.652 * kick
    hammer.rotation.z = 0.096 * kick
    strike(t)
  })
}

// A rolled, open bell instead of a capped cone. The pale hand inside
// clears the rim as it rises, and folds back into the throat of the horn.
export function shawm(m) {
  const first = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0.269, -1.76],
      [0.307, -1.24],
      [0.407, -0.784],
      [0.59, -0.316],
      [0.806, -0.087],
      [0.916, -0.029],
      [0.92, 0.021],
      [0.867, 0.046],
      [0.837, 0.015],
    ],
    gold,
    40
  )
  m.lathe(
    [0, 0, 0],
    [
      [0.842, 0.021],
      [0.737, -0.104],
      [0.501, -0.371],
      [0.347, -0.91],
      [0.247, -1.389],
      [0.218, -1.706],
      [0, -1.707],
    ],
    (x, y) => color(0x542d17).multiplyScalar(Math.max(0.12, 0.93 + y)),
    40
  )
  m.ring([0, 0.024, 0], 0.891, 0.027, cream, undefined, 40)
  for (let k = 0; k < 36; k++) {
    const a = (2 * Math.PI * k) / 36
    const p = (r, y, q) => [r * Math.sin(a + q), y, r * Math.cos(a + q)]
    m.curl(
      [p(0.89, -0.039, -0.07), p(0.742, -0.158, 0), p(0.89, -0.039, 0.07)],
      [0.021, 0.009, 0.017],
      cream,
      6,
      5
    )
  }
  const angles = [-0.029, 0, -0.617]
  placeParts(m, first, [4.15, 7.41, 0.18], angles)
  const w = m.world,
    arm = new Model(w, m.u, m.v, 'Рука в раструбе шалмея')
  const elbow = [0.056, 0.51, -0.027],
    wrist = [0.197, 1.237, -0.018]
  sweep(
    arm,
    [
      [0, -0.412, 0, 0.193],
      [0.04, 0.207, 0, 0.159],
      [...elbow, 0.123],
      [0.079, 0.683, -0.021, 0.141],
      [...wrist, 0.078],
    ],
    0xeec5a0,
    14
  )
  const start = arm.shapes.length
  hand(arm, elbow, wrist, -1, 0xf2cca7, false, 1.81)
  for (const g of arm.shapes.slice(start))
    g.translate(...wrist.map((v) => -v))
      .scale(2.89, 2.89, 2.89)
      .rotateY(1.13)
      .translate(...wrist)
  const palm = arm.place(1.14, 0.31)
  palm.geometry.translate(0, -0.55, 0)
  const tip = palm.position
    .clone()
    .set(4.15, 7.41, 0.18)
    .multiplyScalar(1.14)
    .applyEuler(palm.rotation)
    .add(palm.position)
  w.animate.push((t) => {
    const cry = w.resonators?.reed?.vibration ?? 0
    const reach = 0.84 * pulse(t % 9, 0, 3.5, 5.19, 8.79) + 0.16 * cry
    palm.rotation.set(
      -0.029 + 0.14 * Math.sin(0.86 * t) + 0.082 * cry,
      0.31,
      -0.617 + 0.193 * Math.cos(t * 1.31),
      'YXZ'
    )
    palm.position
      .set(0, reach - 0.686, 0)
      .applyEuler(palm.rotation)
      .add(tip)
  })
}
