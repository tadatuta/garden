import { animateModel, animalMotion } from './wildlife.js'
import { assign, bind, chain } from './rig.js'
import { brown, ink, ivory, cream, gold } from './art.js'
import { sweep, tone, rings, placeParts, join } from './sculpt.js'
import { clamp, color, TAU } from '../paint.js'

// Profiles run from the rump to the withers. Keep a different ribcage,
// pelvis, muzzle and stance for each family even at the middle LOD.
export function animal(m, kind, c) {
  const pig = kind === 'boar',
    small = kind === 'dog' || kind === 'cat',
    cat = kind === 'cat',
    stag = kind === 'stag',
    goat = kind === 'goat',
    equine = kind === 'horse' || kind === 'ass' || kind === 'unicorn',
    h = pig ? 1 : small ? 0.765 : 1.29
  const reach = pig ? 1.012 : small ? 1.097 : equine ? 1.138 : 1.045
  const eye = h + (small ? 0.371 : pig ? 0.163 : stag ? 0.973 : 0.866)
  const coat = color(c),
    light = color(ivory),
    umber = color(0x402817)
  const shade = (x, y, z) => {
    const t = clamp((y - h) * 1.8 + 0.48),
      offset = Math.sin(x * 31 + y * 14 + Math.sin(z * 19)) * Math.sin(y * 31 - z * 14)
    const fleck = stag ? clamp(offset * 2.6 - 0.92) * 0.57 * clamp(t * 2) : 0.023 * offset
    return coat
      .clone()
      .lerp(light, (1 - t) ** 2 * (stag ? 0.44 : small ? 0.14 : 0.093) + fleck)
      .lerp(umber, 0.21 * t * t)
      .multiplyScalar(0.987 + 0.065 * Math.cos(x * 8))
  }
  const barrel = small ? 0.72 : pig ? 1.02 : stag ? 0.88 : 1
  const flanks = [
    [-1.113, 0, 0.04, 0.053],
    [-1.068, 0.017, 0.203, 0.235],
    [-0.926, 0.041, 0.356, 0.409],
    [-0.734, 0.057, 0.407, 0.49],
    [-0.566, 0.073, 0.414, 0.458],
    [-0.349, 0.069, 0.362, 0.388],
    [-0.11, 0.014, 0.373, 0.415],
    [0.147, -0.012, 0.418, 0.502],
    [0.406, 0.016, 0.401, 0.534],
    [0.559, 0.033, 0.392, 0.522],
  ].map(([x, y, r, w]) => [x, h + y, 0, r * barrel, w * barrel])
  // Carry the withers into the neck with no seam on the brisket.
  const long = !small && !pig
  const body = sweep(
    m,
    [
      ...flanks,
      [0.672, h + 0.079, 0, 0.381 * barrel, 0.489 * barrel],
      [0.758, h + (long ? 0.149 : 0.098), 0, 0.355 * barrel, (long ? 0.452 : 0.396) * barrel],
      [0.818, h + (eye - h) * 0.31, 0, 0.327 * barrel, (long ? 0.392 : 0.344) * barrel],
      [0.875, h + (eye - h) * 0.439, 0, 0.282 * barrel, 0.346 * barrel],
      [(reach + 0.708) / 2, h + (eye - h) * 0.577, 0, 0.264 * barrel, 0.316 * barrel],
      [reach - 0.134, eye - 0.158, 0, 0.211 * barrel, 0.271 * barrel],
      [reach - 0.082, eye + 0.018, 0, 0.163 * barrel, 0.195 * barrel],
      [reach - 0.054, eye + 0.104, 0, 0.089 * barrel, 0.09 * barrel],
    ],
    shade,
    m.world.cpu ? 18 : 28,
    [0, 1, 0]
  )
  chain(body, m.world.cpu ? 18 : 28, [1, 2, 3], [0.469, 0.689, 0.943])
  const feet = []
  for (const side of [-1, 1]) {
    for (const hind of [false, true]) {
      const hip = m.shapes.length
      limb(m, c, side, hind, h, small, pig, stag || goat)
      const i = 12 + 3 * feet.length
      feet.push({ i, d: side, hind, x: hind ? -0.696 : 0.669, z: side * 0.262 })
      chain(m.shapes[hip], m.world.cpu ? 12 : 16, [1, i, i + 1, i + 2], [0.025, 0.294, 0.553, 0.89])
      assign(m, hip + 1, i + 2)
      const centre = [hind ? -0.645 : 0.542, h + 0.018, 0.11 * side]
      for (const g of [body, m.shapes[hip]]) join(g, centre, [0.582, 0.71 * barrel, 0.55 * barrel], 0.877)
    }
  }

  const begin = m.shapes.length
  muzzle(m, kind, c, small, pig, cat, stag, goat)
  const scale = cat ? 0.921 : small ? 0.893 : stag ? 0.826 : goat ? 0.88 : 1
  placeParts(
    m,
    begin,
    [reach, eye, 0],
    [0, cat ? -0.19 : stag ? 0.227 : -0.086, pig ? 0.36 : cat ? 0.216 : stag ? 0.084 : 0],
    [scale, scale, scale]
  )
  assign(m, begin, 4)
  const hair = m.shapes.length
  if (equine || pig) crest(m, kind, c, h, reach, eye, pig)
  for (const g of m.shapes.slice(hair)) bind(g, 2, 4, (x, y) => clamp((x + y - h - 0.929) * 1.012))
  const root = m.shapes.length
  tail(m, c, h, small, pig, equine)
  for (const g of m.shapes.slice(root))
    bind(g, 10, 11, (x, y) => clamp((-x - 1.202) * 2.7 + Math.abs(y - h) * 0.694))
  const beast = { h, reach, eye, kind, feet }
  animateModel(m, animalMotion, { beast, fixed: m.u > 1376 })
}

function limb(m, c, d, hind, h, small, pig, slim) {
  const step = d * (hind ? -0.117 : 0.124),
    x = hind ? -0.696 : 0.669,
    z = d * (small ? 0.169 : 0.235)
  const width = (slim ? 0.82 : 1) * (small ? 0.79 : 1),
    r = width * (pig ? 1.08 : 1)
  // Stifle forward, hock back. Forelimb is straighter below the carpus.
  const levels = hind
    ? [
        [-0.054, 1.295, 0.101, 0.093],
        [-0.021, 1.213, 0.162, 0.212],
        [0, 1.081, 0.192, 0.283],
        [0.028, 0.919, 0.191, 0.289],
        [0.068, 0.766, 0.181, 0.251],
        [0.079, 0.675, 0.133, 0.192],
        [-0.038, 0.553, 0.091, 0.133],
        [-0.144, 0.432, 0.071, 0.092],
        [-0.147, 0.368, 0.063, 0.081],
        [-0.131, 0.32, 0.044, 0.065],
        [-0.113, 0.248, 0.039, 0.058],
        [-0.094, 0.176, 0.044, 0.054],
        [-0.079, 0.144, 0.058, 0.07],
        [-0.041, 0.099, 0.051, 0.059],
        [0, 0.051, 0.056, 0.047],
      ]
    : [
        [-0.129, 1.316, 0.073, 0.117],
        [-0.086, 1.173, 0.147, 0.196],
        [-0.04, 1.014, 0.175, 0.216],
        [-0.036, 0.883, 0.16, 0.191],
        [-0.075, 0.743, 0.118, 0.139],
        [-0.068, 0.634, 0.093, 0.105],
        [-0.034, 0.516, 0.061, 0.073],
        [-0.005, 0.442, 0.07, 0.078],
        [-0.014, 0.392, 0.058, 0.066],
        [-0.03, 0.341, 0.045, 0.054],
        [-0.047, 0.225, 0.039, 0.049],
        [-0.052, 0.162, 0.053, 0.065],
        [-0.047, 0.134, 0.059, 0.063],
        [-0.016, 0.085, 0.05, 0.058],
        [0.022, 0.043, 0.058, 0.066],
      ]
  sweep(
    m,
    levels.map(([a, b, u, v]) => [
      x + a + step * clamp(1 - b),
      h * b,
      z * (1.12 - 0.17 * b),
      r * u,
      r * v,
    ]),
    (x, y) => color(c).multiplyScalar(0.57 + 0.453 * clamp((y / h) * 1.97)),
    m.world.cpu ? 12 : 16,
    [1, 0, 0]
  )
  const X = x + step + 0.049,
    Z = z * 1.1
  if (small) {
    m.oval([X, 0.061, Z], [0.132, 0.07, 0.08], c, [0, 0, -0.187], 12)
    for (let j = -1; j < 2; j++)
      m.oval([X + 0.084, 0.045, Z + j * 0.047], [0.072, 0.041, 0.032], tone(c, 1.15), [], 9)
  } else {
    const hoof = [
      [0, 0.103, 0.076],
      [0.016, 0.112, 0.083],
      [0.052, 0.101, 0.081],
      [0.122, 0.066, 0.061],
      [0.137, 0.052, 0.048],
    ]
    rings(
      m,
      hoof.length,
      11,
      (i, t) => {
        const [y, w, r] = hoof[i]
        return [X + y * -0.34 + w * Math.sin(t) * width, y, Z + r * Math.cos(t) * width]
      },
      (x, y) => color(ink).lerp(color(brown), 0.135 + 2.6 * y)
    )
  }
}
function muzzle(m, kind, c, small, pig, cat, stag, goat) {
  const length = cat ? 0.501 : small ? 0.805 : pig ? 0.864 : stag ? 0.83 : goat ? 0.91 : 1
  const face = [
    [-0.233, -0.015, 0.029, 0.044],
    [-0.202, -0.02, 0.123, 0.156],
    [-0.133, -0.049, 0.203, 0.222],
    [-0.021, -0.061, 0.231, 0.248],
    [0.116, -0.075, 0.228, 0.237],
    [0.202, -0.121, 0.201, 0.212],
    [0.294, -0.169, 0.153, 0.173],
    [0.369, -0.226, 0.134, 0.147],
    [0.439, -0.264, 0.143, 0.151],
    [0.526, -0.298, 0.147, 0.155],
    [0.598, -0.33, 0.119, 0.114],
    [0.642, -0.349, 0.078, 0.071],
    [0.65, -0.351, 0.029, 0.029],
  ]
  sweep(
    m,
    face.map(([x, y, w, r]) => [
      x * (cat && x < 0 ? 0.78 : length),
      y * (cat ? 0.675 : 1),
      0,
      cat ? w * 1.14 : w,
      cat ? r * 1.14 : r,
    ]),
    (x, y, z) =>
      color(c)
        .lerp(color(small || stag ? ink : 0x47352c), clamp((x / length - 0.388) * 4.85) * 0.89)
        .lerp(
          color(cream),
          clamp(1 - Math.abs(z) * 13) * clamp((x - 0.04) * 6) * clamp((y + 0.324) * 5) * 0.75
        ),
    m.world.cpu ? 24 : 32,
    [0, 1, 0]
  )
  const lower = m.shapes.length
  const jaw = cat ? 0.776 : 1
  m.oval(
    [0.375 * length, -0.336 * jaw, 0],
    [0.228 * length, 0.089, 0.117],
    tone(c, 0.694),
    [0, 0, -0.332],
    17
  )
  bind(m.shapes[lower], 5)
  if (pig || small || stag)
    m.oval(
      [0.608 * length, -0.29 * jaw, 0],
      [0.071, 0.076, 0.119],
      pig ? 0x985948 : ink,
      [0, 0, -0.61],
      14
    )
  for (const d of [-1, 1]) {
    const startEye = m.shapes.length
    // Eye, warm rim, asymmetric lids and a tiny light reflected in the iris.
    const x = 0.105,
      y = -0.002,
      z = (cat ? 0.249 : 0.218) * d
    m.oval(
      [x - 0.026, y - 0.003, z * 0.943],
      [0.117, 0.084, 0.037],
      tone(c, 0.64),
      [0, 0.202 * d, 0.071],
      15
    )
    m.oval([x, y, z * 1.055], [0.061, 0.04, 0.027], 0x211a18, [0, 0.21 * d, 0.072], 15)
    m.oval(
      [x + 0.016, y + 0.003, z * 1.123],
      [0.032, 0.033, 0.014],
      cat ? 0xa59436 : 0x85552a,
      [0, 0.204 * d, 0],
      14
    )
    m.oval([x + 0.023, y + 0.004, z * 1.16], [cat ? 0.009 : 0.026, 0.023, 0.012], 0x171416, [], 11)
    m.oval([x + 0.031, y + 0.018, z * 1.202], [0.009, 0.01, 0.009], ivory, [], 7)
    const lid = [
      [-0.006, 0.011, 0.217 * d],
      [0.061, 0.046, 0.243 * d],
      [0.133, 0.039, 0.24 * d],
      [0.183, -0.004, 0.212 * d],
    ]
    m.curl(lid, [0.008, 0.022, 0.019, 0.005], tone(c, 1.12), 12, 6)
    m.curl(
      lid.map(([a, b, f]) => [a, b - 0.012, f + 0.003 * d]),
      [0.002, 0.009, 0.006, 0.001],
      ink,
      10,
      5
    )
    for (let j = 0; j < 5; j++) {
      const v = 0.019 * j
      m.curl(
        [
          [0.024 + v, 0.037, 0.235 * d],
          [0.034 + v, 0.049, 0.259 * d],
          [0.025 + v, 0.057 + 0.009 * Math.sin(j), 0.274 * d],
        ],
        [0.004, 0.003, 0.0004],
        ink,
        7,
        4
      )
    }
    m.curl(
      [
        [0.056, -0.028, 0.229 * d],
        [0.099, -0.043, 0.235 * d],
        [0.148, -0.029, 0.219 * d],
        [0.178, -0.011, 0.212 * d],
      ],
      [0.003, 0.009, 0.006, 0.001],
      tone(c, 1.142),
      14,
      6
    )
    assign(m, startEye + 1, d < 0 ? 8 : 9)
    // A separate fold at each nostril, and the corner of the mouth.
    if (!cat) {
      m.oval([0.56 * length, -0.276, 0.125 * d], [0.063, 0.033, 0.013], ink, [0, 0.272 * d, -0.72], 12)
      m.curl(
        [
          [0.489 * length, -0.262, 0.15 * d],
          [0.552 * length, -0.219, 0.134 * d],
          [0.602 * length, -0.26, 0.116 * d],
          [0.58 * length, -0.327, 0.136 * d],
        ],
        [0.006, 0.019, 0.015, 0.007],
        tone(c, 0.62),
        12,
        6
      )
    }
    m.curl(
      [
        [0.291 * length, -0.286 * jaw, 0.11 * d],
        [0.417 * length, -0.357 * jaw, 0.124 * d],
        [0.53 * length, -0.401 * jaw, 0.104 * d],
        [0.621 * length, -0.408 * jaw, 0.028 * d],
      ],
      [0.003, 0.009, 0.009, 0.004],
      0x37241d,
      12,
      5
    )
    if (!small && !pig) {
      for (let i = 0; i < 7; i++) {
        const a = 0.022 * i
        m.curl(
          [
            [0.428 + a, -0.342 - 0.019 * Math.sin(i), d * (0.13 - 0.003 * i)],
            [0.49 + a, -0.36 - 0.012 * i, d * 0.165],
            [0.559 + a, -0.38 - 0.049 * Math.sin(i * 2), d * (0.208 + 0.049 * Math.sin(i * 4))],
          ],
          [0.0021, 0.0016, 0.0002],
          tone(c, 0.615),
          7,
          4
        )
      }
    }
    if (cat) {
      m.oval([0.217, -0.24, 0.121 * d], [0.108, 0.078, 0.092], tone(c, 1.43), [], 13)
      for (let i = -2; i <= 2; i++)
        m.curl(
          [
            [0.26, -0.211 + i * 0.014, 0.16 * d],
            [0.312, -0.205 + i * 0.03, 0.285 * d],
            [0.323, -0.196 + i * 0.051, 0.461 * d],
          ],
          [0.006, 0.004, 0.001],
          cream,
          8,
          4
        )
    }
    if (pig)
      m.curl(
        [
          [0.42, -0.357, 0.115 * d],
          [0.493, -0.27, 0.211 * d],
          [0.501, -0.109, 0.237 * d],
          [0.469, -0.037, 0.221 * d],
        ],
        [0.052, 0.041, 0.019, 0.002],
        ivory,
        14,
        7
      )
    const root = m.shapes.length
    ear(m, c, d, kind)
    assign(m, root, d < 0 ? 6 : 7)
    if (stag || goat) antler(m, d, goat)
  }
  if (goat)
    for (let j = -3; j <= 3; j++)
      m.curl(
        [
          [0.24, -0.28, j * 0.031],
          [0.238, -0.443, j * 0.023],
          [0.172, -0.631 + Math.abs(j) * 0.039, j * 0.024],
        ],
        [0.023, 0.041, 0.003],
        tone(c, 0.81),
        10,
        5
      )
  if (kind === 'unicorn') {
    // Flutes follow the twist of a single taper, visible in silhouette.
    rings(
      m,
      82,
      11,
      (j, t) => {
        const a = j / 81,
          r = 0.087 * (1.009 - a) * (1 + 0.181 * Math.cos(t + a * TAU * 11))
        return [
          0.198 + 0.764 * a - 0.74 * r * Math.sin(t),
          0.081 + 0.91 * a + 0.65 * r * Math.sin(t),
          r * Math.cos(t),
        ]
      },
      (x, y, z, i) =>
        color(ivory).lerp(
          color(gold),
          0.261 + 0.23 * Math.cos(((i % 11) / 11 + (Math.floor(i / 11) * 11) / 81) * TAU)
        )
    )
  }
}

function ear(m, c, d, kind) {
  const a = kind === 'ass' ? 0.575 : kind === 'cat' ? 0.301 : 0.274
  const skew = kind === 'stag' || kind === 'goat' ? 0.237 : 0.057
  const ear = (f, t) => {
    const r = (0.28 + 0.72 * Math.sin(Math.PI * (f + 0.15 * f))) * (1 - f * 0.56)
    return [
      -0.099 + Math.cos(t) * 0.067 * r - 0.117 * f,
      0.083 + a * f,
      (0.129 + skew * f + Math.sin(t) * 0.101 * r) * d,
    ]
  }
  // The darker inner shell is recessed between the raised edges.
  rings(
    m,
    10,
    12,
    (i, t) => ear(i / 9, t),
    (x, y, z, i) => color(c).lerp(color(0x66392f), clamp((Math.cos(((i % 12) / 12) * TAU) - 0.53) * 1.74))
  )
  for (const j of [-1, 1])
    m.curl(
      [0, 0.22, 0.57, 0.84, 1].map((f) => ear(f, j * 1.04)),
      [0.007, 0.019, 0.018, 0.011, 0.001],
      tone(c, 1.25),
      10,
      5
    )
}
function antler(m, d, goat) {
  if (goat) {
    m.curl(
      [
        [0, 0.112, 0.119 * d],
        [-0.113, 0.441, 0.211 * d],
        [-0.35, 0.652, 0.27 * d],
        [-0.56, 0.532, 0.237 * d],
        [-0.49, 0.393, 0.206 * d],
      ],
      [0.072, 0.067, 0.054, 0.032, 0.003],
      cream,
      22,
      9
    )
    return
  }
  const branch = (p, r) =>
    m.curl(
      p.map(([a, b, c]) => [a, b, c * d]),
      r,
      0x8f6137,
      19,
      7
    )
  branch(
    [
      [-0.067, 0.096, 0.114],
      [-0.126, 0.301, 0.161],
      [-0.328, 0.608, 0.302],
      [-0.687, 0.826, 0.409],
      [-0.752, 1.112, 0.47],
      [-0.653, 1.274, 0.415],
    ],
    [0.079, 0.062, 0.048, 0.035, 0.022, 0.001]
  )
  branch(
    [
      [-0.115, 0.263, 0.17],
      [0.044, 0.417, 0.223],
      [0.211, 0.639, 0.181],
    ],
    [0.046, 0.033, 0.002]
  )
  branch(
    [
      [-0.273, 0.539, 0.275],
      [-0.121, 0.79, 0.321],
      [-0.102, 1.042, 0.217],
    ],
    [0.046, 0.027, 0.001]
  )
  branch(
    [
      [-0.553, 0.761, 0.372],
      [-0.434, 1.048, 0.321],
      [-0.253, 1.203, 0.245],
    ],
    [0.042, 0.024, 0.002]
  )
  branch(
    [
      [-0.669, 0.842, 0.397],
      [-0.944, 1.022, 0.442],
      [-1.03, 1.171, 0.466],
    ],
    [0.029, 0.02, 0.001]
  )
}
function crest(m, kind, c, h, x, y, pig) {
  const tint = kind === 'unicorn' ? 0xdbc181 : 0x482b20
  if (!pig)
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.017
      m.curl(
        [
          [x - 0.131, y + 0.075, z],
          [x + 0.018, y + 0.214, z * 1.17],
          [x + 0.141, y + 0.167, z + 0.019],
          [x + 0.219, y + 0.064, z * 1.36 + 0.039],
          [x + 0.291 - 0.013 * Math.cos(i * 4), y - 0.036 + 0.01 * i, z + 0.016],
        ],
        [0.023, 0.029, 0.025, 0.017, 0.001],
        tone(tint, 1 + 0.36 * Math.sin(i * 3.69)),
        14,
        5
      )
    }
  const n = m.world.cpu ? 16 : 26
  for (let i = 0; i < n; i++) {
    const a = i / (n - 1),
      u = x - 0.091 - 0.661 * a,
      v = y + 0.143 - (y - h - 0.35) * a
    const f = 0.066 * Math.sin(12.6 * a)
    for (const d of [-1, 1])
      m.curl(
        [
          [u + 0.012, v - 0.133, 0.046 * d],
          [u - 0.044, v + 0.026, 0.068 * d],
          [u - 0.141, v - 0.064 + f, 0.187 * d],
          [u - 0.146, v - 0.282, 0.251 * d],
          [u - 0.28 + f, v - 0.41 + f, 0.251 * d],
        ].slice(0, pig ? 3 : 5),
        pig ? [0.027, 0.061, 0.003] : [0.035, 0.051, 0.046, 0.027, 0.002],
        tone(tint, 0.81 + 0.3 * Math.cos(i * 12.11)),
        pig ? 7 : 13,
        5,
        0.008
      )
  }
}
function tail(m, c, h, small, pig, equine) {
  if (equine) {
    for (let j = -6; j <= 6; j++) {
      const t = j / 6,
        x = t * 0.12,
        b = 0.127 * Math.sin(j * 4.09)
      m.curl(
        [
          [-0.885, h + 0.269, x],
          [-1.131, h + 0.302, x],
          [-1.304, h + 0.052, x * 1.23],
          [-1.298 + b * 0.44, h - 0.34, x * 1.32],
          [-1.43 + b * 0.44, h - 0.659, x * 1.3 + 0.114],
          [-1.55 + b, h - 0.844 + b, 0.19 + x * 0.89],
        ],
        [0.028, 0.069, 0.064, 0.048, 0.026, 0.002],
        tone(c === ivory ? 0xc5a368 : 0x47291e, 0.88 + 0.24 * Math.sin(j * 4.1)),
        20,
        6,
        (y) => clamp(1 - y / h) * 0.163
      )
    }
  } else if (pig)
    m.curl(
      [
        [-0.879, h + 0.311, 0],
        [-1.18, h + 0.36, 0],
        [-1.33, h + 0.16, 0],
        [-1.22, h + 0.133, 0.045],
        [-1.249, h + 0.214, 0.019],
        [-1.386, h + 0.26, 0],
      ],
      [0.037, 0.025, 0.017, 0.016, 0.013, 0.004],
      tone(c, 0.77),
      18,
      6
    )
  else if (small)
    m.curl(
      [
        [-0.84, h + 0.219, 0],
        [-1.237, h + 0.334, 0],
        [-1.415, h + 0.723, 0.11],
        [-1.604, h + 0.99, 0.103],
        [-1.791, h + 0.863, 0.141],
        [-1.688, h + 0.799, 0.165],
      ],
      [0.079, 0.068, 0.061, 0.049, 0.041, 0.017],
      c,
      25,
      7,
      0.032
    )
  else
    m.curl(
      [
        [-0.907, h + 0.265, 0],
        [-1.105, h + 0.288, 0],
        [-1.19, h + 0.152, 0],
        [-1.209, h + 0.011, 0.055],
      ],
      [0.052, 0.083, 0.056, 0.008],
      cream,
      11,
      7
    )
}
