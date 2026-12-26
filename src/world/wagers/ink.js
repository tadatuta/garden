import { accents } from '../chorus.js'
import { TAU, color } from '../../paint.js'
import { Model, ivory, gold, ink } from '../art.js'
import { terrainY } from '../grove.js'
import { X, Z, base, height } from '../map.js'
import { rings, sweep, placeParts } from '../sculpt.js'

const iron = 0x494c50,
  edge = 0xbab8a6,
  black = 0x16131a,
  hide = 0x514238
const sides = [-1, 1]

// Broad patches of reflected sky and a narrow glint on the turned lip.
function polish(x, y, z) {
  const band = x + 0.28 * y
  const glint = Math.exp(-130 * (band - 0.27) ** 2 - 9 * (y + 0.05) ** 2)
  const light = Math.exp(-17 * (band - 0.12) ** 2) + 0.64 * Math.exp(-60 * (band + 0.5) ** 2)
  return color(0x373940)
    .lerp(color(0x949da1), light * 0.77 + 0.19 * y)
    .lerp(color(0xfff4db), 0.82 * glint)
}

function helm(m) {
  // Turn the shell over the rim and back into the black recess behind the bars.
  const profile = [
    [-0.79, 0.001],
    [-0.75, 0.25],
    [-0.67, 0.433],
    [-0.54, 0.573],
    [-0.4, 0.657],
    [-0.23, 0.698],
    [-0.075, 0.704],
    [-0.052, 0.701],
    [-0.046, 0.686],
    [-0.034, 0.686],
    [-0.026, 0.701],
    [0.108, 0.686],
    [0.252, 0.645],
    [0.369, 0.596],
    [0.476, 0.548],
    [0.5, 0.534],
    [0.498, 0.51],
    [0.473, 0.504],
    [0.278, 0.531],
    [0.276, 0.001],
  ]
  const n = m.world.cpu ? 28 : 48
  rings(
    m,
    profile.length,
    n,
    (j, t) => {
      const [x, r] = profile[j]
      return [x, r * Math.cos(t), 0.925 * r * Math.sin(t)]
    },
    (x, y, z, i) =>
      i >= 17 * n
        ? color(black)
        : i >= 15 * n
          ? color(edge)
          : i >= 8 * n && i < 10 * n
            ? color(ink)
            : polish(x, y, z)
  )
  for (const d of sides) {
    const z = d * 0.65
    m.rod([-0.158, 0.07, d * 0.57], [-0.158, 0.07, z + d * 0.025], 0.186, 0.174, iron, 22)
    m.ring([-0.158, 0.07, d * 0.676], 0.165, 0.013, edge, [0, 0, 0], 22)
    m.oval([-0.158, 0.07, d * 0.678], [0.145, 0.145, 0.034], 0x81898a)
    m.oval([-0.158, 0.07, d * 0.711], [0.045, 0.045, 0.031], ink, [], 11)
    m.oval([-0.168, 0.08, d * 0.733], [0.027, 0.026, 0.017], ivory, [], 9)
    for (let i = 0; i < 5; i++) {
      const a = 0.34 + 0.56 * i
      m.oval([0.107, 0.685 * Math.cos(a), d * 0.632 * Math.sin(a)], [0.022, 0.022, 0.022], edge, [], 8)
    }
    for (let j = 0; j < 3; j++) {
      const z = d * (0.092 + 0.144 * j),
        r = Math.sqrt(0.53 ** 2 - (z / 0.925) ** 2)
      m.curl(
        [
          [0.485, r, z],
          [0.57, r * 0.57, z],
          [0.606, 0, z],
          [0.562, -0.56 * r, z],
          [0.485, -r, z],
        ],
        [0.021, 0.017, 0.015, 0.017, 0.021],
        j === 2 ? edge : 0x989995,
        14,
        7
      )
    }
    // A pair of eyes deep under the raised brow.
    m.oval([0.32, 0.188, d * 0.167], [0.054, 0.05, 0.052], 0xe4b35f, [], 10)
    m.oval([0.361, 0.185, d * 0.172], [0.022, 0.04, 0.026], black, [], 9)
    m.oval([0.38, 0.2, d * 0.178], [0.009, 0.009, 0.009], ivory, [], 7)
  }
  placeParts(m, 0, [0, 0, 0], [0, 0, 0.555])

  // The two points emerge through the central gap. The shorter one holds the cords.
  m.rod([0.23, 0.148, 0], [1.296, 0.726, 0], 0.058, 0.004, ink)
  m.rod([0.265, 0.21, 0.032], [1.284, 0.724, 0.003], 0.01, 0.002, 0x9f8058)
  m.rod([0.24, 0.126, 0.03], [1.15, 0.413, 0.04], 0.03, 0.008, edge)
  for (const d of sides) {
    m.curl(
      [
        [0.484, 0.29, 0.038 * d],
        [0.69, 0.73, 0.09 * d],
        [0.63, 1.121, 0.115 * d],
        [0.397, 1.193, 0.16 * d],
        [0.302, 1.06, 0.217 * d],
      ],
      [0.01, 0.007, 0.006, 0.005, 0.002],
      0xefcc88,
      28,
      5
    )
  }
  // A fork at the back of the helmet carries the strapped foot.
  m.curl(
    [
      [-0.47, 0.24, 0],
      [-0.65, 0.759, 0],
      [-0.73, 0.893, 0.058],
      [-0.99, 1.029, 0.08],
      [-1.3, 1.084, 0.105],
    ],
    [0.146, 0.069, 0.044, 0.029, 0.008],
    iron,
    17,
    9
  )
  for (let i = 0; i < 3; i++) {
    const x = -0.618 - 0.093 * i
    m.rod([x, 0.782 + i * 0.053, 0], [x - 0.024, 1.007 + 0.066 * i, 0.026], 0.032, 0.002, iron)
  }
}

function foot(m) {
  m.ring([0, -0.057, 0], 0.082, 0.014, ink, [0, 0, 0], 17)
  sweep(
    m,
    [
      [0, -0.106, 0, 0.012],
      [0, -0.116, 0, 0.061],
      [0.022, -0.288, 0, 0.088],
      [0.107, -0.48, 0, 0.127],
      [0.073, -0.615, 0, 0.155, 0.133],
      [-0.035, -0.784, 0, 0.115, 0.163],
      [-0.13, -0.9, 0, 0.077, 0.165],
      [-0.149, -0.941, 0, 0.016, 0.119],
    ],
    0xe3caa7,
    15
  )
  for (const y of [-0.166, -0.247]) m.ring([0.012, y, 0], 0.078, 0.017, 0x593927, [1.57, 0, 0.142], 18)
  for (let i = 0; i < 5; i++) {
    const z = (2 - i) * 0.066
    m.curl(
      [
        [-0.106, -0.855, z],
        [-0.179, -0.946, z],
        [-0.202, -1.018 + 0.021 * i, z],
        [-0.219, -1.036 + 0.021 * i, z],
      ],
      [0.035, 0.039 - 0.003 * i, 0.035 - 0.003 * i, 0.006],
      ivory,
      10,
      7
    )
  }
}

function haunches(m) {
  const x = X(1742) - 4.5,
    z = Z(949) - 0.68
  const floor = (u, v) => {
    const g = m.world.ground
    return (g ? terrainY(g, x + u, z + v) : height(x + u, z + v)) - base(1742, 949) - 1.4
  }
  m.oval([-0.29, -0.701, 0], [0.458, 0.697, 0.386], 0x30282a, [0, 0, 0.31], 22)
  m.oval([-0.226, -0.825, 0.233], [0.3, 0.479, 0.196], iron, [0, 0, 0.34], 21)
  m.oval([-0.121, -0.853, 0.407], [0.093, 0.167, 0.037], 0x87867c, [0, 0, 0.251], 15)
  m.oval([-0.108, -0.849, 0.446], [0.025, 0.025, 0.013], ivory, [], 9)
  for (const d of sides) {
    const a = d > 0 ? -0.83 : 0.046,
      v = 0.431 * d
    const ground = floor(a, v)
    const knee = a + 0.309
    const hip = d > 0 ? -0.72 : -0.15
    sweep(
      m,
      [
        [hip, -0.404, v * 0.49, 0.058],
        [hip, -0.571, v * 0.684, 0.229],
        [hip, -0.737, v * 0.859, 0.264],
        [knee - 0.12, -0.889, v, 0.223],
        [knee, -1.063, v, 0.177],
        [knee - 0.011, -1.177, v, 0.159],
        [a + 0.138, ground + 0.485, v, 0.143],
        [a, ground + 0.218, v, 0.103],
        [a, ground + 0.105, v, 0.09],
        [a + 0.052, ground + 0.072, v, 0.066, 0.104],
        [a + 0.182, floor(a + 0.182, v) + 0.052, v, 0.053, 0.136],
        [a + 0.241, floor(a + 0.241, v) + 0.051, v, 0.018, 0.11],
      ],
      (_x, y) =>
        color(hide).lerp(
          color(d === 1 ? 0xe7d3b4 : 0x8f7455),
          Math.min(1, Math.max(0, 2.9 * (y + 1.47)))
        ),
      16
    )
    m.oval([hip, -0.628, v * 0.769], [0.316, 0.321, 0.299], polish, [0, 0, 0.34], 19)
    m.ring([hip, -0.74, v * 0.769], 0.301, 0.023, edge, [Math.PI / 2, 0, 0.34], 23)
    for (let j = -1; j <= 1; j++) {
      const px = a + 0.483 - 0.047 * j * j,
        pz = v + 0.182 * j
      const h = floor(px, pz)
      m.curl(
        [
          [a + 0.117, floor(a + 0.117, v) + 0.057, v + j * 0.066],
          [a + 0.282, floor(a + 0.282, v + j * 0.107) + 0.045, v + j * 0.107],
          [px - 0.032, h + 0.034, pz],
          [px, h + 0.004, pz],
        ],
        [0.049, 0.041, 0.018, 0.001],
        ink,
        12,
        7
      )
    }
  }
}

function bottle(m) {
  for (const d of sides)
    m.curl(
      [
        [0, 0, 0],
        [0.095 * d, -0.083, 0],
        [0.08 * d, -0.154, 0],
        [0.06 * d, -0.172, 0],
      ],
      [0.009, 0.008, 0.008, 0.011],
      0x60412b,
      11,
      6
    )
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.342],
      [0.074, -0.342],
      [0.118, -0.307],
      [0.13, -0.257],
      [0.118, -0.214],
      [0.066, -0.182],
      [0.061, -0.128],
      [0.046, -0.128],
      [0.045, -0.207],
      [0, -0.211],
    ],
    (x, y, z) =>
      color(black).lerp(color(0x8d9297), Math.exp(-817 * (x + 0.058) ** 2 - 500 * (y + 0.23) ** 2)),
    23
  )
  for (const [r, y] of [
    [0.113, -0.31],
    [0.067, -0.174],
    [0.062, -0.13],
  ])
    m.ring([0, y, 0], r, 0.009, y === -0.174 ? gold : edge, undefined, 21)
  m.oval([0, -0.15, 0], [0.05, 0.005, 0.05], 0x07050b, [], 12)
  m.rod([0.049, -0.115, 0], [0.129, -0.052, 0], 0.062, 0.053, ink, 15)
  m.ring([0.051, -0.114, 0], 0.062, 0.006, gold, [1.57, 0, -0.9], 15)
}

function tassel(m) {
  m.rod([0, 0, 0], [0, -0.408, 0], 0.012, 0.01, ink)
  m.oval([0, -0.444, 0], [0.076, 0.107, 0.076], black, [], 13)
  m.ring([0, -0.498, 0], 0.064, 0.009, gold, undefined, 16)
  m.rod([0, -0.505, 0], [0, -1.164, 0], 0.058, 0.048, black)
  for (let j = 0; j < 11; j++) {
    const a = (TAU * j) / 11,
      x = Math.cos(a),
      z = Math.sin(a)
    m.curl(
      [
        [0.043 * x, -0.469, 0.043 * z],
        [0.05 * x, -0.654, 0.05 * z],
        [0.051 * x, -1.032, 0.051 * z],
        [0.061 * x, -1.226 + 0.04 * x, 0.063 * z],
      ],
      [0.012, 0.021, 0.018, 0.005],
      j % 3 ? ink : 0x503832,
      11,
      5
    )
  }
}

export function inkwell(w) {
  const mount = (build, name) => {
    const m = new Model(w, 1742, 949, name)
    build(m)
    return m.place()
  }
  const body = mount(haunches, 'Лапы чернильщика')
  body.position.x -= 4.5
  body.position.y += 1.4
  body.position.z -= 0.68
  w.block(body.position.x - 0.225, body.position.z, 0.894)
  const head = mount(helm, 'Забрало чернильщика')
  const hang = (fn, name, x, y, z) => {
    const o = mount(fn, name)
    head.add(o)
    o.position.set(x, y, z)
    return o
  }
  const pot = hang(bottle, 'Чернильница', 1.032, 0.376, 0.039)
  const silk = hang(tassel, 'Кисть на шнуре', 0.828, 0.312, 0.037)
  const ankle = hang(foot, 'Стопа на крюке', -0.99, 1.029, 0.08)
  const chime = accents(w, 'ink', pot, 21, [5.25, 15.75])
  const move = (t) => {
    const a = (t * TAU) / 21,
      breath = Math.sin(5 * a),
      reach = (0.5 - 0.5 * Math.cos(2 * a)) ** 3
    head.position.copy(body.position)
    head.position.y += 0.022 * breath
    head.position.x += 0.059 * reach
    const nod = 0.018 * breath - 0.076 * reach + 0.027 * Math.sin(3 * a)
    head.rotation.set(0.017 * Math.sin(4 * a), -0.295 + 0.048 * Math.sin(a), nod, 'YXZ')
    pot.rotation.z = -nod + 0.066 * Math.sin(17 * a - 0.3)
    silk.rotation.z = -nod + 0.088 * Math.sin(11 * a - 0.7)
    ankle.rotation.z = -nod + 0.06 * Math.sin(13 * a + 0.41)
    chime(t)
  }
  move(0)
  w.animate.push(move)
}
