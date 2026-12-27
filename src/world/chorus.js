// Musicians in the right panel. A moving part has a local pivot, so a
// beater follows its own hand and the tongue stays attached to the mouth.
import { CylinderGeometry, Object3D, Vector3 } from 'three'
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
export function accents(w, name, part, period, marks, at, object = part) {
  const emitter = at && { object, point: new Vector3(...at) }
  let last
  return (t) => {
    if (
      w.cue &&
      t > last &&
      t - last < period &&
      marks.some((at) => Math.floor((t - at) / period) > Math.floor((last - at) / period))
    ) {
      part.updateWorldMatrix(true, false)
      w.cue(name, part, emitter)
    }
    last = t
  }
}

// The snout overhangs a deep mouth, with a broad upper edge and a narrow jaw.
function cantorMouth(j) {
  const rim = [
    [0.354, 0.171, -0.128, 0x9e5146],
    [0.419, 0.219, 0.078, 0xb7594c],
    [0.431, 0.254, 0.187, 0xc47b66],
    [0.416, 0.249, 0.232, 0xe4aa92],
    [0.4, 0.225, 0.253, 0x952e2c],
    [0.383, 0.218, 0.232, 0x511817],
    [0.332, 0.186, 0.19, 0x2d1010],
    [0.224, 0.131, 0.145, 0x190b0a],
    [0.001, 0.001, 0.127, 0x100808],
  ]
  const n = j.world.cpu ? 30 : 54
  rings(
    j,
    rim.length,
    n,
    (k, a) => {
      const [r, h, z] = rim[k],
        c = Math.cos(a),
        x = -r * Math.sin(a) * (1 + 0.23 * c)
      const crease = (0.057 * Math.cos(a * 3) + 0.022 * Math.sin(a * 5)) * h
      return [x, -0.178 + h * c + crease - 0.184 * x, z - 0.91 * x * x + 0.166 * h * c]
    },
    (x, y, z, i) => {
      const k = Math.floor(i / n)
      const dye = color(rim[k][3])
      if ((k === 3 || k === 4) && y < -0.28) dye.lerp(color(0xf5c5a1), 0.48)
      return dye.multiplyScalar(0.91 - 0.13 * y + 0.055 * Math.sin(64 * x + 26 * y))
    }
  )
  // The two small teeth hang from the upper lip in the painted silhouette.
  for (const d of [-1, 1]) {
    j.curl(
      [
        [d * 0.208, 0.033 - 0.039 * d, 0.235],
        [d * 0.209, -0.016 - 0.039 * d, 0.248],
        [d * 0.198, -0.07 - 0.047 * d, 0.232],
      ],
      [0.021, 0.013, 0.001],
      0xe2c4a2,
      10,
      7
    )
  }
  // The warm root emerges over the lower lip before narrowing into the
  // fine painted line. Both meshes share the same jaw displacement there.
  sweep(
    j,
    [
      [0.046, -0.216, 0.128, 0.054, 0.033],
      [0.022, -0.266, 0.192, 0.084, 0.038],
      [-0.036, -0.314, 0.249, 0.071, 0.031],
      [-0.09, -0.359, 0.303, 0.043, 0.024],
      [-0.129, -0.404, 0.369, 0.018, 0.017],
    ],
    (x, y, z) => color(0x652a20).lerp(color(0xd89154), Math.min(1, 3.8 * (z - 0.1))),
    14,
    [0, 1, 0]
  )
  j.curl(
    [
      [0.052, -0.186, 0.149],
      [0.019, -0.235, 0.21],
      [-0.032, -0.284, 0.269],
      [-0.085, -0.34, 0.324],
      [-0.127, -0.392, 0.373],
    ],
    [0.001, 0.005, 0.006, 0.004, 0.001],
    0x6a271f,
    16,
    6
  )
  j.curl(
    [
      [-0.09, -0.359, 0.303],
      [-0.129, -0.404, 0.369],
      [-0.221, -0.481, 0.437],
      [-0.495, -0.801, 0.639],
      [-0.793, -1.08, 0.896],
      [-1.448, -1.417, 1.242],
      [-1.859, -1.505, 1.366],
    ],
    [0.014, 0.016, 0.014, 0.011, 0.008, 0.005, 0.001],
    (x, y, z) => {
      const light = Math.max(0, Math.cos(43 * z - 5 * x)) ** 12
      return color(0xc39969).lerp(color(0xffde99), light * 0.85)
    },
    76,
    8
  )
}

function cantorJaw(jaw) {
  const g = jaw.geometry
  const p = g.attributes.position
  const rest = p.array.slice()
  const follow = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const lower = Math.min(1, Math.max(0, (-p.getY(i) - 0.055) / 0.32))
    const free = 1 - Math.min(1, Math.max(0, (p.getZ(i) - 0.37) / 0.7))
    follow[i] = lower * free
  }
  let previous = 0
  return (close) => {
    if (Math.abs(close - previous) < 0.002) return
    previous = close
    for (let i = 0; i < p.count; i++) {
      const travel = close * follow[i]
      p.setY(i, rest[3 * i + 1] + 0.128 * travel)
      p.setZ(i, rest[3 * i + 2] - 0.044 * travel)
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  }
}

export function cantor(w) {
  const part = (name) => new Model(w, 1495, 787, name)
  const m = part('Розовый запевала')
  const linen = (x, y, z) => {
    const fold = 0.23 + 0.092 * Math.sin(1.85 * y + 0.8)
    const pale = Math.exp(-(((x - fold) / 0.37) ** 2)) * Math.max(0, z) * 0.73
    const warp = 0.032 * Math.sin(96 * x + 4 * z) + 0.022 * Math.sin(138 * y + 7 * x)
    return velvet(x, y, z)
      .lerp(color(0xf2dbc7), Math.min(0.94, 0.22 + 0.21 * y + pale))
      .multiplyScalar(0.76 + 0.066 * y + warp)
  }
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
    w.cpu ? 44 : 72,
    (j, a) => {
      const [y, r, d, c] = outline[j]
      const face = Math.cos(a)
      const ridge = Math.exp(-(((Math.sin(a) - 0.43 - 0.093 * Math.sin(2.4 * y)) / 0.28) ** 2))
      const fall = 0.18 * Math.max(0, face) * ridge * Math.sin(Math.PI * Math.min(1, y / 2.18))
      const fold = 1 + 0.031 * Math.sin(a * 12 + 1.3 * y) + 0.064 * Math.sin(a * 6 - 1.6 * y)
      return [c + r * Math.sin(a) * fold, y + 0.019 * Math.cos(a * 6 + y), d * face * fold + fall]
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
        const pleat = 1 + 0.076 * Math.cos(5 * a + y) + 0.029 * Math.sin(9 * a - y)
        const hang = Math.sin((Math.PI * (i + 1)) / (sleeve.length + 1))
        return [
          d * x + r * Math.sin(a) * pleat,
          y + d * 0.08 * hang,
          z + h * Math.cos(a) * pleat - 0.09 * hang * d,
        ]
      },
      (x, y, z, i) => {
        const edge = Math.min(i % side, side - (i % side))
        const dye = linen(x, y, z).multiplyScalar(0.94 + 0.113 * Math.sin(d * 17 * x - 4 * y))
        if (edge === 0 && y < 1.56) return dye.lerp(color(lake), 0.42)
        const shade = 0.29 * Math.max(0, Math.cos(d * 7 * x - 1.6 * y))
        return dye.lerp(color(0x9c4944), shade)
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
  h.oval([0, 0.18, 0], [0.478, 0.437, 0.464], velvet, [], 28)
  const skin = (x, y, z) => {
    const warmth = 0.41 + 0.16 * Math.sin(8.8 * x + 4 * y) + 0.12 * Math.cos(28 * y - 18 * x)
    return color(0xb75c52)
      .lerp(color(0xe9aa93), warmth)
      .multiplyScalar(0.91 + 0.14 * z + 0.063 * Math.sin(51 * x + 39 * y))
  }
  h.oval([0, 0.135, 0.343], [0.443, 0.254, 0.215], skin, [0, -0.08, -0.07], 30)
  h.oval([0, 0.316, -0.09], [0.538, 0.359, 0.511], 0x1e1e1a, [], 25)
  sweep(
    h,
    [
      [-0.021, 0.284, 0.474, 0.012, 0.012],
      [-0.033, 0.234, 0.53, 0.059, 0.047],
      [-0.051, 0.173, 0.581, 0.082, 0.067],
      [-0.055, 0.114, 0.589, 0.093, 0.054],
      [-0.033, 0.077, 0.55, 0.038, 0.022],
    ],
    skin,
    18
  )
  const coif = (x, y, z) => {
    const white = Math.max(0, Math.min(1, 0.51 + 0.73 * z + 0.126 * Math.sin(5 * y + 9 * x)))
    const threads = 0.059 * Math.cos(53 * x + 19 * y - 17 * z) + 0.035 * Math.sin(98 * y + 12 * z)
    return color(0x737e7d)
      .lerp(color(0xf1e7cb), white)
      .multiplyScalar(0.93 + threads)
  }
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
  const capSides = w.cpu ? 38 : 62
  rings(
    h,
    brim.length,
    capSides,
    (k, a) => {
      const [r, y, d] = brim[k],
        x = r * Math.sin(a)
      return [x, y - 0.14 * x + 0.014 * Math.cos(6 * a), d * Math.cos(a) - 0.038]
    },
    (x, y, z, i) => coif(x, y, z).multiplyScalar(i < capSides ? 0.72 : 1)
  )
  // Two lengths of cloth descend from the band. The near end settles
  // against the shoulder, while the far edge falls beside the hand.
  for (const [path, shade] of [
    [
      [
        [0.198, 0.662, -0.028, 0.066, 0.044],
        [0.526, 0.616, -0.129, 0.144, 0.065],
        [0.681, 0.326, -0.23, 0.175, 0.092],
        [0.769, -0.132, -0.365, 0.156, 0.071],
        [0.735, -0.566, -0.406, 0.108, 0.052],
        [0.704, -0.77, -0.428, 0.012, 0.014],
      ],
      1,
    ],
    [
      [
        [-0.337, 0.489, 0.252, 0.044, 0.038],
        [-0.502, 0.262, 0.233, 0.087, 0.052],
        [-0.543, -0.12, 0.193, 0.067, 0.045],
        [-0.574, -0.47, 0.261, 0.062, 0.033],
        [-0.615, -0.789, 0.407, 0.013, 0.014],
      ],
      0.7,
    ],
  ]) {
    sweep(
      h,
      path,
      (x, y, z) => coif(x, y, z).multiplyScalar(shade * (0.91 + 0.13 * Math.cos(29 * x + 3 * y))),
      w.cpu ? 12 : 20
    )
  }
  for (const d of [-1, 1]) {
    const x = 0.239 * d
    const near = d > 0
    const y = near ? 0.228 : 0.252
    h.oval([0.326 * d, 0.096, 0.36], [0.137, 0.154, 0.132], skin, [0, 0.12 * d, -0.23 * d], 20)
    h.oval([x, y, 0.489], [near ? 0.097 : 0.073, 0.055, 0.05], 0x702e29, [0, 0.45 * d, -0.13 * d], 18)
    h.oval(
      [x - 0.007, y - 0.005, 0.522],
      [near ? 0.069 : 0.054, 0.028, 0.026],
      0xbc8d6e,
      [0, 0.38 * d, -0.16 * d],
      16
    )
    h.oval([x - 0.026, y - 0.003, 0.541], [0.037, 0.027, 0.017], 0x2e1817, [], 14)
    h.oval([x - 0.036, y + 0.006, 0.557], [0.012, 0.008, 0.004], 0xe8c9a8, [], 8)
    h.curl(
      [
        [0.142 * d, y + 0.006, 0.528],
        [x - 0.014, y - 0.029, 0.545],
        [0.317 * d, y - 0.007, 0.483],
      ],
      [0.002, 0.014, 0.002],
      skin,
      12,
      7
    )
    h.curl(
      [
        [0.113 * d, y + 0.036, 0.517],
        [0.205 * d, y + 0.066, 0.537],
        [0.295 * d, y + 0.043, 0.49],
        [0.36 * d, y + 0.014, 0.391],
      ],
      [0.004, 0.022, 0.02, 0.001],
      0x713931,
      14,
      7
    )
    h.oval([0.049 * d - 0.034, 0.116, 0.611], [0.026, 0.013, 0.013], 0x642924, [0, 0, 0.38 * d], 12)
  }
  const hood = mount(h, body, [-0.078, 1.997, 0.004])
  const j = part('Пасть запевалы')
  cantorMouth(j)
  const jaw = mount(j, hood, [0, 0.085, 0.462])
  const closeJaw = cantorJaw(jaw)
  const sing = accents(w, 'herald', jaw, 7.2, [0.34, 2.73, 3.94], [0, -0.08, 0.19])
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
      0.095 - 0.138 * call - 0.09 * answer - 0.169 * hold + 0.043 * breath,
      -0.16 + 0.071 * Math.sin(0.814 * t) - 0.1 * answer + 0.062 * hold,
      -0.038 * Math.cos(1.2 * t) + 0.047 * answer,
      'YXZ'
    )
    closeJaw(1 - note + 0.027 * Math.sin(t * 21) * hold)
    body.scale.y = 1.23 + 0.022 * note - 0.012 * breath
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
