import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { gold } from '../art.js'
import { ribbon } from '../eyes.js'
import { assign, bind, blink, chain, drift, pivot, random } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const { sin, cos, exp } = Math,
  { smoothstep, lerp } = MathUtils
const skin = 0xdea480,
  pearl = 0xeee9cb,
  hair = 0x503124
const neck = [0, 1.556, 0.129],
  knot = [0, 1.811, 0.033],
  mouth = [0, 1.614, 0.261]

// The front and back of each hoop are at different heights. At the tip of
// the train they have become the sole and ridge of one long folded shell.
function gown(m) {
  const hoops = [
    [0.046, -0.548, 0.046, -0.548, 0],
    [0.046, -0.453, 0.083, -0.458, 0.035],
    [0.046, -0.31, 0.137, -0.322, 0.082],
    [0.046, -0.18, 0.217, -0.222, 0.134],
    [0.047, -0.058, 0.319, -0.156, 0.17],
    [0.055, 0.082, 0.407, -0.125, 0.204],
    [0.079, 0.185, 0.511, -0.112, 0.217],
    [0.153, 0.273, 0.61, -0.112, 0.22],
    [0.29, 0.334, 0.69, -0.12, 0.222],
    [0.48, 0.365, 0.76, -0.129, 0.222],
    [0.7, 0.368, 0.84, -0.134, 0.218],
    [0.892, 0.351, 0.925, -0.122, 0.206],
    [1, 0.324, 1, -0.092, 0.183],
    [1.092, 0.277, 1.092, -0.046, 0.151],
    [1.153, 0.235, 1.153, -0.018, 0.118],
    [1.19, 0.23, 1.19, -0.026, 0.113],
    [1.25, 0.262, 1.25, -0.045, 0.129],
    [1.31, 0.28, 1.31, -0.06, 0.148],
    [1.372, 0.259, 1.372, -0.07, 0.169],
    [1.423, 0.213, 1.423, -0.058, 0.185],
    [1.464, 0.17, 1.464, -0.026, 0.148],
    [1.483, 0.15, 1.483, 0.006, 0.098],
    [1.487, 0.078, 1.487, 0.078, 0],
  ]
  const pleat = (j, a) => cos(10 * a + 0.27 * j) + 0.47 * sin(17 * a - 0.47 * j)
  const hoop = (j, a) => {
    const [y, z, b, c, w] = hoops[j],
      fold = 1 + (j < 14 ? 0.055 : 0.023) * pleat(j, a)
    const drape = j === 20 || j === 14 ? 0.012 * cos(2 * a) : 0
    return [
      0.106 * exp(-0.094 * j * j) + w * fold * sin(a),
      lerp(y, b, 0.5 - 0.5 * cos(a)) - drape,
      lerp(z, c, 0.5 - 0.5 * fold * cos(a)),
    ]
  }
  const n = m.world.cpu ? 40 : 60
  rings(m, hoops.length, n, hoop, (x, y, z, i) => {
    const j = Math.floor(i / n),
      a = (i * 2 * Math.PI) / n
    const silk = color(0x9e6326)
      .lerp(color(0xa8a043), smoothstep(y, 0.15, 1))
      .lerp(color(0x55531c), smoothstep(y, 1.04, 1.19))
    const stitch = 0.5 + 0.5 * cos(12 * a) * cos(j * 1.5)
    if (j > 14 && j < 21 && cos(a) > 0.93) silk.lerp(color(0xc0882f), 0.82 * stitch)
    return silk.multiplyScalar(
      0.75 + 0.16 * random(i, j) + 0.16 * pleat(j, a) + 0.2 * stitch - 0.19 * cos(a)
    )
  })
  for (const j of [14, 20]) {
    const p = Array.from({ length: n + 1 }, (_, i) => hoop(j, (i * 2 * Math.PI) / n))
    m.curl(p, [0.009, 0.009], j === 20 ? pearl : gold, n, 6)
    m.oval(p[0], [0.016, 0.022, 0.012], gold, [], 9)
    m.oval([0, p[0][1], p[0][2] + 0.008], [0.011, 0.017, 0.009], 0x882d1b, [], 8)
  }
  const throat = sweep(
    m,
    [
      [0, 1.44, 0.079, 0.104],
      [0, 1.485, 0.087, 0.081],
      [0, 1.526, 0.105, 0.062],
      [0, 1.566, 0.127, 0.056],
      [0, 1.638, 0.161, 0.064],
    ],
    (x, y, z) =>
      color(skin).multiplyScalar(0.86 + 0.09 * cos(42 * x) - 0.23 * smoothstep(y, 1.535, 1.62)),
    20
  )
  bind(throat, 2, 3, (_, y) => smoothstep(y, 1.5, 1.61))
}

function sleeve(m, d) {
  const raised = d > 0,
    start = m.shapes.length
  const arm = [
    [0.115, 1.397, 0.078, 0.047],
    [0.15, 1.399, 0.086, 0.063],
    [0.17, 1.387, 0.099, 0.068],
    [0.187, 1.357, 0.115, 0.061],
    [0.201, 1.286, 0.146, 0.051],
    [0.211, 1.214, 0.185, 0.044],
    [0.217, 1.161, 0.223, 0.043],
    [0.218, 1.145, 0.256, 0.04],
  ]
  const wrist = raised ? [0.166, 1.283, 0.426] : [-0.27, 0.925, 0.018]
  const lower = raised
    ? [
        [0.213, 1.161, 0.292, 0.04],
        [0.194, 1.214, 0.354, 0.033],
        [0.173, 1.263, 0.404, 0.027],
        [0.17, 1.27, 0.411, 0.032],
        [0.166, 1.283, 0.426, 0.031],
      ]
    : [
        [0.241, 1.143, 0.01, 0.044],
        [0.255, 1.097, -0.004, 0.039],
        [0.266, 1.003, 0.002, 0.033],
        [0.27, 0.949, 0.013, 0.027],
        [0.27, 0.944, 0.015, 0.032],
        [0.27, 0.925, 0.018, 0.031],
      ]
  const rows = (raised ? arm : arm.slice(0, 6)).concat(lower)
  rows.push(raised ? [0.165, 1.286, 0.43, 0] : [0.27, 0.921, 0.019, 0])
  sweep(
    m,
    rows.map(([x, y, z, r], j) => [d * x, y, !raised && j < 6 ? 0.078 - j * 0.008 : z, r]),
    (x, y, z, i) =>
      color(i >= 12 * (rows.length - 3) ? gold : 0x807526).multiplyScalar(
        0.93 + 0.19 * cos(i * 2.62) + 0.08 * sin(y * 71)
      ),
    12
  )
  // A counting gesture with two raised fingers and the others turning in.
  const hand = ([x, y, z, r, h]) => [wrist[0] + d * x, wrist[1] + (raised ? y : -y), wrist[2] + z, r, h]
  sweep(
    m,
    [
      [0, -0.012, -0.009, 0.023, 0.022],
      [0, 0.027, 0.012, 0.023, 0.035],
      [0, 0.063, 0.019, 0.017, 0.037],
      [0, 0.077, 0.017, 0.008, 0.022],
    ].map(hand),
    skin,
    10
  )
  for (let i = 0; i < 4; i++) {
    const z = 0.043 - 0.016 * i,
      f = raised && i < 2 ? 1 : 0.46,
      spread = raised ? 0.021 - i * 0.013 : 0.006
    sweep(
      m,
      [
        [0, 0.059, z, 0.01],
        [0.003, 0.088, z + 0.22 * spread, 0.009],
        [0.02 * (f - 1), 0.103 + 0.01 * f, z + 0.66 * spread, 0.008],
        [0.065 * (f - 1), 0.083 + (0.058 - 0.006 * i) * f, z + spread, 0.006],
        [0.07 * (f - 1), 0.088 + (0.058 - 0.006 * i) * f, z + spread, 0],
      ].map(hand),
      skin,
      6
    )
  }
  sweep(
    m,
    [
      [-0.008, 0.024, -0.005, 0.014],
      [-0.021, 0.049, -0.02, 0.013],
      [-0.028, 0.078, -0.039, 0.009],
      [-0.039, 0.086, -0.033, 0],
    ].map(hand),
    skin,
    7
  )
  for (const g of m.shapes.slice(start))
    bind(g, 2, raised ? 10 : 11, (_, y, z) =>
      raised ? smoothstep(z, 0.2, 0.343) : smoothstep(1.4 - y, 0.035, 0.183)
    )
}

function visage(m) {
  const profile = [
    [1.566, 0, 0.22, 0.22],
    [1.576, 0.026, 0.244, 0.171],
    [1.595, 0.047, 0.249, 0.119],
    [1.606, 0.054, 0.252, 0.1],
    [1.614, 0.059, 0.256, 0.092],
    [1.624, 0.064, 0.254, 0.086, 0.001],
    [1.635, 0.068, 0.25, 0.08, 0.004],
    [1.639, 0.069, 0.25, 0.077, 0.024],
    [1.644, 0.07, 0.251, 0.073, 0.046],
    [1.651, 0.072, 0.252, 0.07, 0.043],
    [1.66, 0.076, 0.253, 0.064, 0.033],
    [1.678, 0.08, 0.255, 0.06, 0.017],
    [1.689, 0.081, 0.251, 0.059, 0.012],
    [1.696, 0.082, 0.253, 0.059, 0.009],
    [1.711, 0.083, 0.26, 0.06, 0.003],
    [1.736, 0.083, 0.262, 0.068],
    [1.761, 0.076, 0.252, 0.081],
    [1.789, 0.054, 0.222, 0.098],
    [1.807, 0, 0.163, 0.163],
  ]
  const face = rings(
    m,
    profile.length,
    m.world.cpu ? 28 : 40,
    (j, a) => {
      const [y, w, f, b, n = 0] = profile[j]
      a -= 0.6 * sin(a)
      const x = w * sin(a),
        u = Math.abs(x)
      const bump = (cx, cy, w, h) => exp(-(((u - cx) / w) ** 2 + ((y - cy) / h) ** 2))
      const relief =
        n * exp(-((x / 0.012) ** 2)) +
        0.012 * bump(0.012, 1.645, 0.008, 0.007) -
        0.006 * bump(0.032, 1.689, 0.021, 0.014) +
        0.006 * bump(0.045, 1.666, 0.022, 0.016)
      return [x, y, lerp(b, f, 0.5 + 0.5 * cos(a)) + Math.max(0, cos(a)) * relief]
    },
    (x, y, z) =>
      color(skin)
        .lerp(
          color(0xae4931),
          0.38 * exp(-(((Math.abs(x) - 0.047) / 0.022) ** 2 + ((y - 1.658) / 0.017) ** 2))
        )
        .multiplyScalar(
          1 -
            0.28 * exp(-(((Math.abs(x) - 0.032) / 0.021) ** 2 + ((y - 1.691) / 0.012) ** 2)) -
            0.13 * smoothstep(y, 1.717, 1.759)
        )
  )
  const sample = surfaceSampler(face, 1.585, 1.723),
    pt = (x, y, h = 0.001) => [x, y, sample(x, y, 0.236) + h]
  for (const d of [-1, 1]) {
    m.curl(
      [
        [0.005, 1.64],
        [0.01, 1.641],
        [0.017, 1.643],
      ].map(([u, y]) => pt(d * u, y)),
      [0.0004, 0.0021, 0.0003],
      0x612f20,
      6,
      5
    )
    m.curl(
      [
        [0.013, 1.71],
        [0.028, 1.715],
        [0.047, 1.716],
        [0.064, 1.707],
      ].map(([u, y]) => pt(d * u, y + d * 0.001)),
      [0.001, 0.0026, 0.002, 0.0002],
      hair,
      12,
      6
    )
    const eye = (t, v) =>
      pt(
        0.032 * d + 0.018 * t,
        1.688 + 0.002 * t * d + (0.012 * v - 0.005) * (1 - t * t),
        0.001 + 0.003 * (1 - t * t)
      )
    bind(
      ribbon(m, 20, 7, eye, (x, y) => {
        const r = Math.hypot(x - 0.032 * d - 0.002, y - 1.687)
        return color(r < 0.0036 ? 0x201a18 : r < 0.0067 ? 0x544322 : 0xd1b897)
      }),
      4
    )
    bind(m.oval(eye(0.005, 0.55), [0.0013, 0.0013, 0.0013], pearl, [], 6), 4)
    bind(
      m.curl(
        [-0.99, -0.5, 0, 0.5, 0.99].map((t) => eye(t, 1)),
        [0.0002, 0.0014, 0.0016, 0.0014, 0.0002],
        0x361f17,
        12,
        6
      ),
      4
    )
  }
  const line = (t, d) => pt(0.022 * t, 1.612 + (0.003 + 0.003 * d) * (1 - t * t), 0.002)
  bind(
    ribbon(m, 16, 1, (t, v) => line(t, 1.5 * v - 0.68), 0x4b211e),
    3,
    5,
    (x, y, z, i) => (i < 17 ? 1 - (x / 0.022) ** 2 : 0)
  )
  for (const d of [-1, 1]) {
    const lip = m.curl(
      [-1, -0.66, -0.25, 0, 0.25, 0.66, 1].map((t) => line(t, d)),
      [0.0003, 0.002, 0.0027, 0.002, 0.0003],
      d < 0 ? 0xbd5c46 : 0x963f30,
      15,
      6
    )
    if (d < 0) bind(lip, 3, 5, (x) => 1 - (x / 0.022) ** 2)
  }
}

function bonnet(m) {
  // Ribbed linen folded into two tall, forward-curving points.
  const linen = (x, y, z, i) =>
    color(0xa6b6a7)
      .lerp(color(pearl), smoothstep(y, 1.75, 1.94))
      .multiplyScalar(0.96 + 0.092 * cos(i * Math.PI * 0.5))
  rings(
    m,
    13,
    36,
    (j, a) => {
      const h = (Math.PI * j) / 12,
        r = sin(h) * (1 + 0.049 * cos(12 * a + 3 * h))
      return [0.098 * r * sin(a), 1.69 - 0.107 * cos(h), 0.113 + 0.096 * r * cos(a)]
    },
    (x, y, z, i) =>
      color(hair).multiplyScalar(1 + 0.17 * cos(i * 2.09 + (Math.PI * Math.floor(i / 36)) / 4))
  )
  for (const d of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      m.curl(
        [
          [d * (0.066 + j * 0.005), 1.762, 0.207 - j * 0.013],
          [d * (0.084 + j * 0.002), 1.693, 0.174 - j * 0.014],
          [d * 0.069, 1.633, 0.118 - j * 0.01],
          [d * 0.029, 1.603, 0.068],
        ],
        [0.008, 0.012, 0.012, 0.005],
        j % 2 ? 0x452a20 : 0x644028,
        11,
        6
      )
    m.oval([0.087 * d, 1.653, 0.155], [0.009, 0.014, 0.009], pearl, [], 8)
    sweep(
      m,
      [
        [0.056 * d, 1.769, 0.146, 0.058, 0.116],
        [0.071 * d, 1.813, 0.141, 0.076, 0.135],
        [0.097 * d, 1.858, 0.155, 0.072, 0.12],
        [0.129 * d, 1.922, 0.181, 0.063, 0.098],
        [0.154 * d, 2.005, 0.207, 0.044, 0.071],
        [0.17 * d, 2.072, 0.231, 0.022, 0.037],
        [0.17 * d, 2.103, 0.25, 0],
      ],
      linen,
      32
    )
  }
  sweep(
    m,
    [
      [0, 1.736, 0.141, 0.084, 0.119],
      [0, 1.748, 0.14, 0.109, 0.14],
      [0, 1.771, 0.14, 0.116, 0.15],
      [0, 1.801, 0.14, 0.114, 0.144],
      [0, 1.832, 0.142, 0.084, 0.11],
      [0, 1.841, 0.144, 0],
    ],
    (x, y, z, i) => (i < 48 ? color(0x637476) : linen(x, y, z, i)),
    24
  )
  for (let j = -5; j <= 5; j++)
    m.oval(
      [0.114 * sin(j * 0.26), 1.762, 0.14 + 0.147 * cos(j * 0.26)],
      [0.006, 0.007, 0.006],
      pearl,
      [],
      6
    )
  const path = new CatmullRomCurve3(
    [
      knot,
      [0.051, 1.789, -0.172],
      [0.114, 1.764, -0.272],
      [0.134, 1.698, -0.214],
      [0.16, 1.668, -0.318],
      [0.217, 1.59, -0.421],
      [0.253, 1.467, -0.421],
      [0.244, 1.362, -0.333],
      [0.286, 1.28, -0.36],
      [0.357, 1.307, -0.424],
      [0.385, 1.398, -0.425],
      [0.352, 1.452, -0.368],
      [0.325, 1.419, -0.332],
    ].map((p) => new Vector3(...p))
  )
  const n = m.world.cpu ? 40 : 60
  const strip = sweep(
    m,
    path
      .getPoints(n)
      .map((p, i) => [...p.toArray(), 0.002 + 0.029 * (1 - i / n) ** 2, 0.001 + 0.006 * (1 - i / n)]),
    linen,
    8,
    [1, 0, 0]
  )
  const stations = [0, 0.22, 0.45, 0.66, 1]
  chain(strip, 8, [3, 6, 7, 8, 9], stations)
  return stations.map((u) => path.getPoint(u).toArray())
}

export default function sculpt(m) {
  gown(m)
  for (const d of [-1, 1]) sleeve(m, d)
  const head = m.shapes.length
  visage(m)
  const pins = bonnet(m)
  assign(m, head, 3)
  return {
    name: 'Дама с белыми рогами',
    voice: 'sigh',
    rate: 1.17,
    origin: mouth,
    joint: 3,
    animate({ b }, t, step, signal) {
      const bow = 0.099 + 0.044 * sin(step) - 0.127 * signal,
        turn = 0.113 + 0.142 * drift(t, 96, 2, 3.4)
      pivot(b[3], b[2], neck, bow, turn, 0.044 * sin(step * 0.5))
      const squint = 1 - 0.951 * blink(t, 96)
      b[4]
        .makeScale(1, squint, 1)
        .setPosition(0, 1.688 * (1 - squint), 0)
        .premultiply(b[3])
      pivot(b[5], b[3], mouth, 0, 0, 0, 0, -0.009 * signal, 0.003 * signal)
      pivot(b[6], b[3], knot, -0.61 * bow, -0.64 * turn)
      for (let j = 7; j <= 9; j++)
        pivot(
          b[j],
          b[j - 1],
          pins[j - 6],
          0.078 * sin(step - j),
          0.063 * cos(2 * t - j),
          0.074 * sin(3 * t - j)
        )
      pivot(b[10], b[2], [0.215, 1.146, 0.238], -0.154 * signal + 0.064 * cos(step), 0.058 * sin(step))
      pivot(b[11], b[2], [-0.146, 1.415, 0.072], 0.13 * sin(step))
    },
  }
}
