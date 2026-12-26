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

// The lip folds back into a dark funnel. The corners sit farther back
// than the snout, leaving the two lower tusks visible in profile.
function cantorMouth(j) {
  const rim = [
    [0.342, 0.15, -0.14, 0x87352b],
    [0.423, 0.219, 0.074, 0xb84e41],
    [0.427, 0.241, 0.197, 0xd77763],
    [0.416, 0.237, 0.242, 0xf2ab8d],
    [0.393, 0.212, 0.253, 0xac3929],
    [0.38, 0.199, 0.242, 0x5d1614],
    [0.33, 0.178, 0.196, 0x3e0c0e],
    [0.235, 0.139, 0.146, 0x210908],
    [0.001, 0.001, 0.126, 0x130909],
  ]
  const n = j.world.cpu ? 36 : 58
  rings(
    j,
    rim.length,
    n,
    (k, a) => {
      const [r, h, z] = rim[k],
        x = -r * Math.sin(a),
        c = Math.cos(a)
      return [x, -0.19 + h * c + 0.37 * x * x - 0.061 * x, z - 0.79 * x * x + 0.045 * h * c]
    },
    (x, y, z, i) =>
      color(rim[Math.floor(i / n)][3]).multiplyScalar(0.86 - 0.33 * y + 0.056 * Math.sin(51 * x + 7 * y))
  )
  for (const d of [-1, 1]) {
    j.curl(
      [
        [d * 0.239, -0.365, 0.189],
        [d * 0.218, -0.297, 0.218],
        [d * 0.21, -0.2 + 0.021 * d, 0.207],
      ],
      [0.028, 0.016, 0.001],
      cream,
      12,
      8
    )
  }
  // A broad, grooved root narrows to the gold thread over the score.
  sweep(
    j,
    [
      [0, -0.29, 0.115, 0.082, 0.041],
      [0, -0.292, 0.186, 0.128, 0.059],
      [-0.022, -0.31, 0.26, 0.111, 0.046],
      [-0.065, -0.344, 0.323, 0.066, 0.036],
      [-0.118, -0.389, 0.356, 0.031, 0.027],
    ],
    (x, y, z) => color(0x962e25).lerp(color(0xe3a064), Math.min(1, 2.6 * (z - 0.1))),
    16,
    [0, 1, 0]
  )
  j.curl(
    [
      [0, -0.236, 0.185],
      [-0.021, -0.267, 0.272],
      [-0.071, -0.311, 0.333],
      [-0.124, -0.379, 0.37],
    ],
    [0.002, 0.009, 0.005, 0.001],
    lake,
    15,
    6
  )
  j.curl(
    [
      [-0.09, -0.367, 0.338],
      [-0.221, -0.481, 0.437],
      [-0.495, -0.801, 0.639],
      [-0.793, -1.08, 0.896],
      [-1.448, -1.417, 1.242],
      [-1.859, -1.505, 1.366],
    ],
    [0.03, 0.019, 0.014, 0.011, 0.007, 0.001],
    (x, y, z) => color(0xeec186).multiplyScalar(0.9 + 0.26 * Math.max(0, Math.cos(27 * z - 5 * x)) ** 6),
    52,
    8
  )
}

export function cantor(w) {
  const part = (name) => new Model(w, 1495, 787, name)
  const m = part('Розовый запевала')
  const linen = (x, y, z) =>
    velvet(x, y, z)
      .lerp(color(0xffedcf), Math.min(0.78, 0.18 + 0.32 * y))
      .multiplyScalar(0.71 + 0.1 * y + 0.065 * Math.sin(29 * x - 4 * y + 7 * z))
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
    (x, y, z) => (y < 0.08 ? color(lake).lerp(linen(x, y, z), 0.35) : linen(x, y, z))
  )
  m.wash(cloth, [1487, 713, 34, 49], 0.27)
  for (const d of [-1, 1]) {
    // Velvet lining shows through the slit in the long hanging sleeve.
    const sleeve = [
      [0.773, 0.13, 0.72, 0.015, 0.028],
      [0.726, 0.174, 0.681, 0.089, 0.115],
      [0.68, 0.38, 0.56, 0.139, 0.198],
      [0.71, 0.729, 0.398, 0.217, 0.285],
      [0.739, 1.037, 0.296, 0.248, 0.274],
      [0.708, 1.291, 0.231, 0.235, 0.262],
      [0.668, 1.556, 0.138, 0.222, 0.26],
      [0.575, 1.826, 0.015, 0.203, 0.254],
      [0.473, 1.99, -0.074, 0.134, 0.173],
      [0.414, 2.042, -0.121, 0.038, 0.048],
    ]
    const side = w.cpu ? 24 : 36
    rings(
      m,
      sleeve.length,
      side,
      (i, a) => {
        const [x, y, z, r, h] = sleeve[i]
        const pleat = 1 + 0.056 * Math.cos(6 * a + y) + 0.032 * Math.sin(9 * a - y)
        return [d * x + r * Math.sin(a) * pleat, y, z + h * Math.cos(a) * pleat]
      },
      (x, y, z, i) => {
        const edge = Math.min(i % side, side - (i % side))
        if (edge === 0 && y < 1.56) return color(lake)
        if (edge === 1 && y < 1.83) return color(cream)
        return linen(x, y, z).multiplyScalar(0.94 + 0.113 * Math.sin(d * 17 * x - 4 * y))
      }
    )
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
  // Wrist breaking forward, index extended towards the singers.
  sweep(
    m,
    [
      [-0.69, 1.23, 0.411, 0.104],
      [-0.746, 1.262, 0.524, 0.081],
      [-0.766, 1.243, 0.608, 0.103, 0.069],
      [-0.783, 1.192, 0.682, 0.117, 0.056],
      [-0.798, 1.145, 0.696, 0.078, 0.03],
    ],
    0xaf5343,
    14,
    [0, 1, 0]
  )
  for (let i = 0; i < 4; i++) {
    const x = -0.874 + 0.052 * i,
      reach = i === 3 ? 0.128 : 0.027 * Math.sin(i)
    m.curl(
      [
        [x, 1.197, 0.688],
        [x - 0.016, 1.153, 0.72],
        [x - 0.047 + reach, 1.099, 0.747],
        [x - 0.058 + reach, 1.037 - reach * 0.44, 0.73],
        [x - 0.048 + reach, 1.016 - reach * 0.44, 0.719],
      ],
      [0.034, 0.028, 0.021, 0.014, 0.002],
      (x, y) => color(y < 1.05 ? 0xe7c99a : 0xa74130),
      14,
      7
    )
  }
  m.curl(
    [
      [-0.706, 1.252, 0.591],
      [-0.633, 1.218, 0.677],
      [-0.6, 1.167, 0.736],
      [-0.625, 1.124, 0.759],
    ],
    [0.046, 0.038, 0.027, 0.004],
    0xc3614b,
    12,
    8
  )
  const body = m.place(1.23, -0.487, 0.69, base(m.u, m.v))
  const h = part('Колпак запевалы')
  h.oval([0, 0.183, 0], [0.478, 0.437, 0.464], velvet, [], 28)
  const skin = (x, y, z) =>
    color(0xd57966).multiplyScalar(0.94 - 0.28 * Math.abs(x) + 0.077 * Math.sin(17 * x + 22 * y - 7 * z))
  h.oval([0, 0.135, 0.347], [0.451, 0.254, 0.216], skin, [], 28)
  h.oval([0, 0.316, -0.09], [0.538, 0.359, 0.511], ink, [], 25)
  h.oval([0, 0.196, 0.534], [0.094, 0.143, 0.066], skin, [-0.42, 0, 0], 20)
  const coif = (x, y, z) =>
    color(0xefe8d3).multiplyScalar(
      0.86 + 0.08 * Math.cos(22 * x + 14 * y - 9 * z) + 0.046 * Math.sin(59 * x - 5 * y + 12 * z)
    )
  const brim = [
    [0.453, 0.349, 0.419],
    [0.572, 0.416, 0.51],
    [0.625, 0.446, 0.56],
    [0.642, 0.486, 0.559],
    [0.61, 0.56, 0.53],
    [0.488, 0.686, 0.41],
    [0.326, 0.734, 0.31],
    [0.001, 0.732, 0.001],
  ]
  rings(
    h,
    brim.length,
    w.cpu ? 38 : 62,
    (k, a) => {
      const [r, y, d] = brim[k],
        x = r * Math.sin(a)
      return [x, y - 0.14 * x + 0.014 * Math.cos(6 * a), d * Math.cos(a) - 0.038]
    },
    coif
  )
  h.curl(
    [
      [0.198, 0.662, -0.028],
      [0.574, 0.674, -0.241],
      [0.796, 0.327, -0.43],
      [0.814, -0.157, -0.492],
      [0.713, -0.97, -0.572],
    ],
    [0.091, 0.145, 0.168, 0.131, 0.002],
    coif,
    24,
    10
  )
  for (const d of [-1, 1]) {
    const x = 0.239 * d
    h.oval([0.331 * d, 0.108, 0.371], [0.147, 0.165, 0.12], skin, [], 18)
    h.oval([x, 0.246, 0.48], [0.108, 0.068, 0.058], 0x792220, [0, 0.5 * d, -0.15 * d], 18)
    h.oval([x, 0.246, 0.5], [0.079, 0.043, 0.046], 0xc58359, [0, 0.43 * d, 0], 16)
    h.oval([x - 0.014, 0.24, 0.531], [0.046, 0.041, 0.034], 0x170f0c, [], 14)
    h.oval([x - 0.027, 0.257, 0.561], [0.011, 0.012, 0.009], ivory, [], 8)
    h.curl(
      [
        [0.144 * d, 0.234, 0.531],
        [x, 0.195, 0.519],
        [0.328 * d, 0.216, 0.431],
      ],
      [0.002, 0.016, 0.005],
      0xe99679,
      12,
      7
    )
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
    h.oval([0.064 * d, 0.153, 0.572], [0.065, 0.045, 0.047], skin, [], 16)
    h.oval([0.067 * d, 0.144, 0.612], [0.029, 0.015, 0.011], 0x5c1b18, [0, 0, 0.34 * d], 12)
  }
  const hood = mount(h, body, [-0.078, 1.997, 0.004])
  const j = part('Пасть запевалы')
  cantorMouth(j)
  const jaw = mount(j, hood, [0, 0.085, 0.462])
  const sing = accents(w, 'herald', jaw, 7.2, [0.34, 2.73, 3.94])
  w.animate.push((t) => {
    const beat = (t + 1.31) % 7.2
    const call = pulse(beat, 0.07, 0.34, 1.61, 2.37)
    const answer = pulse(beat, 2.52, 2.73, 3.07, 3.57)
    const hold = pulse(beat, 3.62, 3.94, 5.87, 6.82)
    const note = call + 0.83 * answer + hold
    const breath =
      pulse(beat, 0, 0.19, 0.23, 0.49) +
      pulse(beat, 2.37, 2.59, 2.65, 2.87) +
      pulse(beat, 3.42, 3.75, 3.8, 4.19)
    hood.rotation.set(
      0.147 - 0.215 * call - 0.14 * answer - 0.283 * hold + 0.07 * breath,
      -0.16 + 0.099 * Math.sin(0.814 * t) - 0.14 * answer + 0.082 * hold,
      -0.071 * Math.cos(1.2 * t) + 0.061 * answer,
      'YXZ'
    )
    jaw.rotation.x = -0.21 + 0.34 * note
    jaw.rotation.z = 0.035 * answer - 0.022 * call + 0.011 * Math.sin(19 * t) * hold
    jaw.scale.y = 0.721 + 0.29 * note + 0.023 * Math.sin(t * 21) * hold
    body.scale.y = 1.23 + 0.032 * note - 0.018 * breath
    sing(t + 1.31)
  })
}

export { triangle } from './triangle.js'
export { drummer } from './drummer.js'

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
