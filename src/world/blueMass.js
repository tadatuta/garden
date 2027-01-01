import { nativePad, nativePalm } from './nativeHand.js'
import { nativeSpan, nativeTrunk } from './nativeSpan.js'
import { supporting } from './cast.js'
// The blue figures below the skull, atlas 1379–1497 by 478–564.
// The three planes occupy the same slope and local frame as the skull.
// The attachment of the left threads is lost in shadow. We continue
// them to the nearest page corner and fold, without naming the rite.
import { skinCage } from './anatomy.js'
import { torsoStudy } from './torso.js'
import * as T from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'
import { portrait } from './portrait.js'
import { expression } from './acting.js'
import { digit, hand, foot } from './extremities.js'
import { assign, bind, attach, pivot, pulse, blink } from './rig.js'
import { rings, sweep, placeParts, surfaceSampler, join } from './sculpt.js'

const { sin, cos, PI } = Math
const { smoothstep, lerp } = T.MathUtils
const u = 1417,
  v = 405,
  origin = base(u, v),
  period = 17.42
const ink = 0x191f22,
  brass = 0x987b48,
  chalk = 0xf1dfbc,
  iron = 0x676862
const lapis = 0x265572,
  flesh = 0xc5b293
const model = (w, name) => new Model(w, u, v, name)
const ground = (w, x, z) => terrainY(w.ground, X(u) + x, Z(v) + z) - origin
const bell = (x) => Math.exp(-x * x)
const patina =
  (hex, gain = 1) =>
  (x, y, z) =>
    color(hex).multiplyScalar(
      gain * (0.94 + 0.075 * sin(33 * x + 25 * y - 16 * z) + 0.04 * sin(133 * y + 122 * z))
    )
const sides = (m, n) => (m.world.cpu ? Math.max(9, Math.round(0.64 * n)) : n)
const band = (m, rows, tone, axis, n = 16) => sweep(m, rows, tone, sides(m, n), axis)
function animate(m, voice, rate, gain, event, point, joint, pose) {
  assign(m, 0, 0)
  const o = m.place(1, 0, 0, origin)
  o.material = m.world.flesh
  const masque = { voice, rate, gain, origin: point, joint, cue: [period, event] }
  const a = attach(m.world, o, (a, time) => pose(a.b, time % period), { additional: true, masque })
  pose(a.b, 0)
  return a
}
// The hem follows actual terrain triangles, while the highlights and the
// small line at the edge follow the pleats rather than the camera.
function mantle(m, rows, shade, floor, n = m.world.cpu ? 32 : 64) {
  const silk = color(shade)
  return rings(
    m,
    rows.length,
    n,
    (i, t) => {
      const [x, y, z, r, d, fold = 0.045] = rows[i]
      const a = 9 * t + 0.7 * sin(t * 3 + y) + 0.52 * y
      const w = 1 + fold * (sin(a) + 0.31 * cos(a * 2.1 - 0.9) + 0.22 * sin(15 * t))
      const px = x + r * sin(t) * w,
        pz = z + d * cos(t) * w
      const y0 = floor ? ground(m.world, px, pz) : y
      const h = floor && i < 2 ? y0 + 0.003 + i * 0.032 : floor ? Math.max(y0 + 0.036, y) : y
      return [px, h, pz]
    },
    (x, y, z, i) => {
      const t = ((i % n) * 2 * PI) / n,
        a = 9 * t + 0.7 * sin(t * 3 + y) + 0.52 * y
      return silk
        .clone()
        .lerp(color(0xb5d3d7), 0.12 * Math.max(0, sin(a)) ** 5)
        .multiplyScalar(
          (i < n * 2 ? 1.21 : 1) *
            (0.83 + 0.18 * sin(a) + 0.054 * cos(18 * t - 0.7 * y) + 0.025 * sin(126 * x + 193 * y))
        )
    }
  )
}
function limb(m, a, b, c, r, dye, part = 0) {
  const row = (p, q, t, k = 1) => [...p.map((v, i) => lerp(v, q[i], t)), r * k, r * k * 0.91]
  // Turn a round elbow even for the acute bend of the carrying arm.
  const bend = (t) => {
    const near = row(a, b, 0.818),
      far = row(b, c, 0.182)
    const pt = b.map((x, i) => x + (1 - t) ** 2 * (near[i] - x) + t * t * (far[i] - x))
    return pt.concat(r * 0.783, r * 0.781)
  }
  const guide = band(
    m,
    [
      row(a, b, -0.064, 0.36),
      row(a, b, 0.003, 0.92),
      row(a, b, 0.094, 1.12),
      row(a, b, 0.21, 1.14),
      row(a, b, 0.38, 1.05),
      row(a, b, 0.6, 0.93),
      bend(0),
      bend(0.29),
      bend(0.5),
      bend(0.71),
      bend(1),
      row(b, c, 0.31, 0.841),
      row(b, c, 0.57, 0.71),
      row(b, c, 0.73, 0.56),
      row(b, c, 0.94, 0.452),
      row(b, c, 1, 0.47),
    ],
    dye,
    [0, 0, 1],
    18
  )
  return nativeSpan(guide, supporting(), part, sides(m, 18), 0, 15, 8)
}
function spoonbill(w) {
  const m = model(w, 'Колпица над книгой')
  mantle(
    m,
    [
      [-2.32, 0, 0.91, 0.209, 0.28, 0.084],
      [-2.32, 0, 0.91, 0.21, 0.28, 0.081],
      [-2.34, 0.55, 0.9, 0.19, 0.244],
      [-2.36, 1.19, 0.88, 0.157, 0.19],
      [-2.33, 1.58, 0.88, 0.201, 0.22],
      [-2.33, 1.78, 0.88, 0.178, 0.219],
      [-2.29, 1.91, 0.88, 0.115, 0.147],
      [-2.27, 1.95, 0.88, 0.06, 0.07],
    ],
    lapis,
    true
  )
  const cloak = patina(0x7394a5)
  mantle(
    m,
    [
      [-2.321, 1.587, 0.88, 0.232, 0.353],
      [-2.32, 1.615, 0.88, 0.231, 0.355],
      [-2.313, 1.702, 0.88, 0.226, 0.332],
      [-2.303, 1.819, 0.88, 0.182, 0.268],
      [-2.282, 1.906, 0.88, 0.118, 0.155],
    ],
    0x437083,
    false
  )
  for (const d of [-1, 1]) {
    const z = 0.88 + d * 0.139
    limb(m, [-2.3, 1.74, z], [-2.271, 1.447, z + d * 0.096], [-2.021, 1.665, z + d * 0.053], 0.112, cloak)
    const cuff = [-2.091, 1.604, z + d * 0.076]
    band(
      m,
      [
        [-2.315, 1.485, z + d * 0.098, 0.087, 0.098],
        [-2.27, 1.434, z + d * 0.09, 0.09, 0.126],
        [-2.191, 1.459, z + d * 0.084, 0.097, 0.122],
        [-2.117, 1.534, z + d * 0.091, 0.085, 0.113],
        [-2.088, 1.607, z + d * 0.077, 0.064, 0.072],
      ],
      cloak
    )
    m.rod(cuff, [-2.075, 1.623, z + d * 0.065], 0.099, 0.079, 0x234d5b)
    m.rod([-2.075, 1.623, z + d * 0.065], [-2.067, 1.633, z + d * 0.062], 0.083, 0.082, 0x719294)
    m.oval([-2.016, 1.666, z + d * 0.053], [0.053, 0.049, 0.044], 0x39667a)
    nativePad(m.shapes.at(-1), supporting())
    const start = m.shapes.length
    if (d === 1) {
      for (let i = 0; i < 4; i++) {
        const l = i ? 0.07 - 0.005 * i : 0.172
        digit(
          m,
          (t) => [
            -2.023 + l * t,
            1.688 - 0.016 * i + 0.041 * sin(2.86 * t) - (i ? 0.022 : 0.01) * t,
            z + 0.068 - 0.015 * i,
          ],
          0.0118,
          0x538498,
          [0, 1, 0],
          0.86,
          1,
          i + 1
        )
      }
      digit(
        m,
        (t) => [-2.038 + 0.095 * t, 1.662 - 0.034 * sin(3 * t), z + 0.018],
        0.015,
        0x6595a9,
        [0, 0, -1],
        0.86,
        1,
        0
      )
    } else {
      hand(m, [-2.27, 1.447, z - 0.096], [-2.021, 1.665, z - 0.053], -1, 0x51849b, true)
    }
    assign(m, start, 2)
  }
  const head = m.shapes.length
  // The base folds over the nape, then opens into a long oval spoon.
  band(
    m,
    [
      [-2.351, 1.821, 0.88, 0.096],
      [-2.321, 1.899, 0.88, 0.137],
      [-2.31, 1.938, 0.88, 0.156],
      [-2.292, 2.022, 0.88, 0.163],
      [-2.285, 2.104, 0.88, 0.141],
      [-2.272, 2.149, 0.88, 0.08],
      [-2.263, 2.16, 0.88, 0.048],
      [-2.253, 2.164, 0.88, 0.001],
    ],
    cloak,
    [0, 0, 1],
    26
  )
  band(
    m,
    [
      [-2.341, 1.98, 0.88, 0.06],
      [-2.299, 2.029, 0.88, 0.113],
      [-2.201, 2.035, 0.88, 0.127],
      [-2.127, 2.001, 0.88, 0.102],
      [-2.056, 1.968, 0.88, 0.04],
      [-2.013, 1.955, 0.88, 0.023],
    ],
    patina(0xb6c3bc)
  )
  for (const d of [-1, 1]) {
    m.curl(
      [
        [-2.31, 2.137, 0.88],
        [-2.281, 2.07, 0.88 + d * 0.142],
        [-2.24, 1.97, 0.88 + d * 0.139],
        [-2.201, 1.897, 0.88 + d * 0.079],
        [-2.17, 1.896, 0.88],
      ],
      [0.006, 0.013, 0.016, 0.009, 0.005],
      0xa7c6d0,
      21,
      7
    )
    m.oval([-2.154, 2.036, 0.88 + 0.106 * d], [0.035, 0.036, 0.021], 0x698088, [], 15)
    m.oval([-2.151, 2.041, 0.88 + 0.119 * d], [0.027, 0.028, 0.018], ink, [], 16)
    m.oval([-2.145, 2.05, 0.88 + 0.134 * d], [0.007, 0.007, 0.004], chalk)
  }
  for (const side of [1, -1]) {
    const lower = side < 0
    const rows = [
      [0, 0.048, 0.034],
      [0.1, 0.032, 0.022],
      [0.57, 0.024, 0.016],
      [0.702, 0.038, 0.021],
      [0.817, 0.076, 0.023],
      [0.904, 0.096, 0.024],
      [0.973, 0.064, 0.019],
      [0.996, 0.028, 0.009],
      [1, 0.004, 0.003],
    ]
    band(
      m,
      rows.map(([t, r, d]) => [
        -2.09 + 1.18 * t,
        1.975 - 0.394 * t - 0.039 * t * t + side * (d * 0.84 + 0.0018),
        0.88 + 0.273 * t,
        r,
        d,
      ]),
      (x, y, z) =>
        color(lower ? 0x8e8d78 : 0xaab1a3).multiplyScalar(
          0.95 + 0.077 * cos(118 * x) + 0.065 * sin(218 * z)
        ),
      [0, 1, 0],
      24
    )
  }
  assign(m, head, 1)
  return animate(m, 'brush', 1.28, 0.074, 2.52, [-1.89, 1.67, 1.05], 2, (b, t) => {
    const cue = pulse(t, 1.09, 2.48, 3.18, 4.57)
    pivot(b[1], b[0], [-2.277, 1.91, 0.88], 0, -0.047 * cue, -0.028 * cue)
    pivot(b[2], b[0], [-2.021, 1.665, 1.081], 0, 0, -0.19 * cue)
  })
}
function captive(w) {
  const m = model(w, 'Живая скамья')
  const skin = 0xae9879
  const c = (x, y, z) => {
    const spine = bell((x + 1.649) / 0.023) * bell((z - 1.442) / 0.32)
    const shoulder = bell((Math.abs(x + 1.664) - 0.083) / 0.055) * bell((z - 1.564) / 0.113)
    const scrim = 0.03 * sin(y * 107 + z * 88 + x * 25) + 0.017 * cos(y * 278 + x * 106)
    return color(skin).multiplyScalar(0.935 + scrim - 0.19 * spine + 0.14 * shoulder)
  }
  // Torso is horizontal under the reader. The centre of the back bears
  // on his seat, while the near elbow and the two knees take the load.
  const trunk = band(
    m,
    [
      [-1.627, 0.676, 0.899, 0.02, 0.044],
      [-1.626, 0.695, 0.982, 0.12, 0.087],
      [-1.626, 0.704, 1.068, 0.175, 0.132],
      [-1.632, 0.679, 1.238, 0.131, 0.142],
      [-1.638, 0.667, 1.385, 0.147, 0.156],
      [-1.656, 0.66, 1.536, 0.169, 0.146],
      [-1.676, 0.678, 1.616, 0.197, 0.131],
      [-1.708, 0.696, 1.695, 0.128, 0.09],
      [-1.735, 0.713, 1.747, 0.085, 0.075],
      [-1.759, 0.732, 1.789, 0.067, 0.066],
      [-1.792, 0.739, 1.86, 0.057, 0.058],
      [-1.822, 0.747, 1.91, 0.052, 0.049],
    ],
    c,
    [0, 1, 0],
    26
  )
  for (const d of [-1, 1]) {
    const x = -1.626 + 0.087 * d,
      y = ground(w, x, 1.105)
    const thigh = band(
      m,
      [
        [x, 0.756, 1.059, 0.068, 0.072],
        [x, 0.711, 1.073, 0.089, 0.105],
        [x, 0.657, 1.07, 0.093, 0.106],
        [x, 0.539, 1.102, 0.082, 0.091],
        [x, y + 0.123, 1.104, 0.06, 0.071],
        [x, y + 0.078, 1.095, 0.053, 0.062],
        [x, y + 0.065, 1.037, 0.05, 0.053],
        [x, y + 0.085, 0.932, 0.057, 0.062],
        [x, y + 0.159, 0.731, 0.046, 0.049],
        [x, y + 0.189, 0.648, 0.032, 0.031],
        [x, y + 0.135, 0.589, 0.039, 0.037],
        [x, y + 0.039, 0.575, 0.035, 0.023],
        [x, y + 0.025, 0.571, 0.008, 0.008],
      ],
      c,
      [1, 0, 0],
      16
    )
    nativeSpan(thigh, supporting(), 2, sides(m, 16), 0, 9, 5)
    for (const shell of [trunk, thigh]) join(shell, [x, 0.694, 1.066], [0.118, 0.166, 0.184])
    m.oval([x, y + 0.066, 1.092], [0.054, 0.064, 0.056], skin)
    for (let i = 0; i < 5; i++)
      m.oval([x + 0.013 * d * (i - 2), y + 0.034 + i * 0.004, 0.568], [0.01, 0.019, 0.014], skin, [], 9)
  }
  const right = [-1.935, ground(w, -1.935, 1.826) + 0.0185, 1.826]
  const nearArm = limb(m, [-1.815, 0.662, 1.581], right, [-1.947, 0.66, 1.956], 0.064, c)
  for (const g of [nearArm, trunk]) join(g, [-1.814, 0.66, 1.587], [0.148, 0.147, 0.167])
  const left = [-1.385, 0.414, 1.813],
    palm = [-1.519, ground(w, -1.519, 2.022) + 0.0257, 2.022]
  const flatArm = limb(m, [-1.501, 0.662, 1.572], left, palm, 0.065, c)
  for (const g of [flatArm, trunk]) join(g, [-1.505, 0.668, 1.565], [0.148, 0.147, 0.167])
  nativeSpan(trunk, supporting(), 4, sides(m, 26))
  m.oval([-1.557, palm[1], 2.053], [0.062, 0.025, 0.046], skin, [0, -0.67, 0])
  nativePad(m.shapes.at(-1), supporting())
  for (let i = 0; i < 4; i++)
    digit(
      m,
      (t) => {
        const x = -1.564 - 0.105 * t + 0.012 * i,
          z = 2.029 + 0.083 * t + 0.013 * i
        return [x, ground(w, x, z) + 0.008 + 0.011 * (1 - t), z]
      },
      0.011,
      skin,
      [0, 1, 0],
      0.86,
      1,
      i + 1
    )
  digit(
    m,
    (t) => [-1.565 - 0.078 * t, palm[1] + 0.012, 2.029 - 0.022 * t],
    0.013,
    skin,
    [0, 1, 0],
    0.86,
    1,
    0
  )
  const head = [-1.834, 0.771, 1.934]
  portrait(m, head, 3, [-0.27, 0.42, 0.34], { skin, wig: 0x291e15, length: 0.43, sitter: true })
  band(
    m,
    [
      [-1.948, 0.634, 1.951, 0.024, 0.027],
      [-1.947, 0.662, 1.955, 0.027, 0.037],
      [-1.945, 0.703, 1.963, 0.026, 0.043],
      [-1.942, 0.741, 1.956, 0.021, 0.042],
      [-1.942, 0.755, 1.958, 0.016, 0.029],
    ],
    c
  )
  nativePalm(m.shapes.at(-1), supporting(), sides(m, 16))
  for (let i = 0; i < 4; i++)
    digit(
      m,
      (t) => [
        -1.947 - 0.017 * sin(2.8 * t),
        0.739 + 0.095 * t - 0.009 * i,
        1.987 - 0.018 * i - 0.029 * t,
      ],
      0.011,
      skin,
      [-1, 0, 0],
      0.86,
      1,
      i + 1
    )
  digit(
    m,
    (t) => [-1.95 + 0.039 * t, 0.698 + 0.061 * t, 1.981 + 0.049 * t],
    0.014,
    skin,
    [0, 0, 1],
    0.86,
    1,
    0
  )
  return animate(m, 'groan', 0.864, 0.092, 4.027, [-1.789, 0.715, 2.027], 3, (b, t) => {
    const turn = pulse(t, 3, 4, 4.82, 6.95)
    pivot(b[3], b[0], head, -0.065 * turn, 0.039 * turn)
    expression(
      b,
      m.faces[0],
      blink(t, 413),
      0.43 * turn,
      0.63 * turn,
      0.56 * turn,
      -0.19 * turn,
      0.73 * turn
    )
  })
}
// An open codex. The sewing line stays between both palms when a corner
// lifts. Rubrics and the double torn edge follow the page's curvature.
function pagePoint(t, f, d, height = 0) {
  const x = 0.222 * t
  const h = 0.058 * f - 0.018 * sin(f * PI) + height
  return [-1.136 + 0.856 * x - 0.517 * h, 1.184 + 0.517 * x + 0.856 * h, 1.355 + 0.161 * d * f]
}
function codex(m) {
  const point = pagePoint
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    const page = d > 0 ? 14 : 15
    // The boards remain in the hands. Only the upper leaves flex.
    const leaf = (g, h) => bind(g, 0, page, smoothstep(h, -0.018, 0))
    for (const [h, col] of [
      [-0.025, 0x512817],
      [-0.019, brass],
      [-0.015, 0x927855],
      [-0.01, 0xcbb88c],
      [-0.005, 0xa28f6d],
      [0, 0xe4d1a2],
    ]) {
      const g = new T.PlaneGeometry(1, 1, 5, 10),
        p = g.attributes.position
      for (let j = 0; j < 11; j++)
        for (let i = 0; i < 6; i++) p.setXYZ(j * 6 + i, ...point((d > 0 ? i : 5 - i) / 5, j / 10, d, h))
      g.computeVertexNormals()
      leaf(m.ink(g, patina(col)), h)
    }
    for (let l = 0; l < 9; l++)
      for (let k = 0; k < 4; k++) {
        const f = 0.168 + k * 0.169 + 0.016 * sin(l * 3 + k * 4),
          t = 0.135 + l * 0.084
        m.curl(
          [
            point(t, f, d, 0.0015),
            point(t - 0.009, f + 0.043, d, 0.0016),
            point(t, f + 0.077 + 0.048 * sin(l * 2 + k), d, 0.0016),
          ],
          [0.0011, 0.0021, 0.0009],
          k === 0 && l % 3 === 1 ? 0xae3926 : 0x725a40,
          5,
          4
        )
      }
    for (let i = 0; i < 6; i++)
      leaf(
        m.curl(
          [0, 0.4, 0.75, 1].map((t) => point(t, 1, d, -0.005 * i)),
          [0.0021, 0.0021],
          i === 5 ? 0x4c2714 : 0xd1bb81,
          8,
          5
        ),
        -0.005 * i
      )
    assign(m, start, page)
  }
  m.rod(point(-0.02, 0, 1, -0.014), point(1.02, 0, 1, -0.014), 0.015, 0.015, 0x704522)
}
function reader(w, carrier) {
  const m = model(w, 'Чтец с открытой книгой')
  const x = -1.602,
    z = 1.355,
    sleeve = patina(0x8bb1c6)
  // The saddle bridges the back, with separate knees and hanging skirts
  // on the two sides. The knee on the far side is further forward.
  const seat = mantle(
    m,
    [
      [x, 0.822, z, 0.11, 0.052],
      [x, 0.868, z, 0.17, 0.147],
      [x, 0.922, z, 0.177, 0.175],
      [x, 0.997, z, 0.144, 0.151],
      [x + 0.039, 1.194, z, 0.155, 0.171],
      [x + 0.053, 1.355, z, 0.133, 0.198],
      [x + 0.059, 1.398, z, 0.122, 0.114],
      [x + 0.068, 1.442, z, 0.081, 0.078],
    ],
    0x457995,
    false,
    64
  )
  // The coarse dorsal mesh has a narrow ridge between the pleats. Keep
  // the complete contact rim and lower it onto the actual back surface.
  const back = surfaceSampler(carrier.o.geometry.clone().rotateX(PI / 2), -1.45, -1.25)
  const rim = seat.attributes.position
  let height = -Infinity
  for (let j = 0; j < 64; j++) height = Math.max(height, back(rim.getX(j), -rim.getZ(j), 0))
  for (let j = 0; j < 64; j++) rim.setY(j, height + 0.001)
  seat.computeVertexNormals()
  for (const d of [-1, 1]) {
    const k = z + d * 0.246,
      dx = d < 0 ? 0.07 : 0
    const y = ground(w, -1 + dx, k)
    const robe = mantle(
      m,
      [
        [-0.978 + dx, y, k, 0.16, 0.139, 0.137],
        [-0.993 + dx, y, k, 0.169, 0.142, 0.137],
        [-1.054 + dx, y + 0.146, k, 0.158, 0.126, 0.096],
        [-1.088 + dx, 0.494, k, 0.149, 0.136, 0.084],
        [-1.148 + dx, 0.62, k, 0.137, 0.129, 0.086],
        [-1.222 + dx, 0.787, k, 0.124, 0.12],
        [-1.26 + dx, 0.847, k, 0.117, 0.109],
        [-1.287 + dx, 0.919, k, 0.082, 0.071],
      ],
      lapis,
      true
    )
    const knee = band(
      m,
      [
        [x - 0.085, 0.921, z + 0.124 * d, 0.067, 0.055],
        [x, 0.948, z + 0.161 * d, 0.12, 0.106],
        [x + 0.092, 0.936, z + 0.203 * d, 0.12, 0.109],
        [-1.296 + dx, 0.856, k, 0.124, 0.108],
        [-1.216 + dx, 0.828, k, 0.113, 0.097],
        [-1.161 + dx, 0.791, k, 0.068, 0.069],
        [-1.149 + dx, 0.762, k, 0.003, 0.004],
      ],
      patina(0x326783),
      [0, 1, 0],
      24
    )
    nativeSpan(knee, supporting(), 9, sides(m, 24))
    for (const g of [robe, knee]) join(g, [-1.253 + dx, 0.829, k], [0.241, 0.226, 0.22])
    const a = [-1.577, 1.351, z + 0.137 * d],
      b = [-1.503, 1.055, z + 0.231 * d],
      c = [-1.244, 1.123, z + 0.15 * d]
    limb(m, a, b, c, 0.098, sleeve)
    // The full blue sleeve hangs from the elbow almost to the knee.
    band(
      m,
      [
        [b[0], 1.018, b[2], 0.088, 0.117],
        [-1.412, 1.034, z + 0.212 * d, 0.087, 0.125],
        [-1.355, 1.076, z + 0.193 * d, 0.077, 0.088],
        [-1.282, 1.11, z + 0.167 * d, 0.067, 0.066],
        c.concat(0.05, 0.044),
      ],
      sleeve,
      [0, 1, 0]
    )
    m.oval([-1.209, 1.137, z + d * 0.138], [0.061, 0.022, 0.043], flesh, [0, 0, 0.26], 15)
    nativePad(m.shapes.at(-1), supporting())
    for (let i = 0; i < 4; i++) {
      const span = 0.151 - 0.018 * i
      const end = pagePoint(0.16 + 0.068 * sin(i * 1.28), span / 0.161, d, -0.0285)
      digit(
        m,
        (t) => [
          lerp(-1.186, end[0], t) + 0.002 * sin(PI * t),
          lerp(1.131, end[1], t) - 0.013 * sin(PI * t),
          z + d * span,
        ],
        0.01,
        flesh,
        [0, -1, 0],
        0.86,
        1,
        i + 1
      )
    }
    digit(
      m,
      (t) => [-1.229 + 0.062 * t, 1.145 + 0.078 * t, z + d * (0.151 + 0.022 * sin(2.9 * t))],
      0.013,
      flesh,
      [0, 0.21, d],
      0.86,
      1,
      0
    )
  }
  // A short cowl laid over the shoulders and a lined throat. The mouth
  // of the hood looks down along the nose, towards the illuminated page.
  mantle(
    m,
    [
      [-1.556, 1.197, z, 0.198, 0.333],
      [-1.555, 1.218, z, 0.199, 0.327],
      [-1.557, 1.325, z, 0.186, 0.295],
      [-1.566, 1.392, z, 0.146, 0.203],
      [-1.558, 1.431, z, 0.093, 0.109],
      [-1.542, 1.481, z, 0.059, 0.081],
    ],
    0x477493,
    false
  )
  band(
    m,
    [
      [-1.526, 1.39, z, 0.079, 0.083],
      [-1.486, 1.477, z, 0.061, 0.064],
      [-1.45, 1.554, z, 0.064, 0.063],
    ],
    patina(0x966f48)
  )
  codex(m)
  const head = [-1.42, 1.573, z]
  portrait(m, head, 4, [0.605, 1.53, -0.03], {
    length: 0.39,
    skin: 0xb59a69,
    wig: 0x2e2519,
    sitter: true,
  })
  const hood = m.shapes.length
  // The face is seen inside a forward-canted hood, open at the rim.
  const profile = [
    [-1.893, 0.002, 0.002, 1.114],
    [-1.769, 0.098, 0.091, 1.355],
    [-1.653, 0.191, 0.168, 1.469],
    [-1.548, 0.213, 0.179, 1.53],
    [-1.46, 0.178, 0.162, 1.557],
    [-1.337, 0.148, 0.149, 1.557],
    [-1.316, 0.143, 0.142, 1.564],
    [-1.328, 0.135, 0.135, 1.563],
    [-1.468, 0.129, 0.127, 1.545],
    [-1.532, 0.113, 0.105, 1.554],
    [-1.609, 0.002, 0.002, 1.553],
  ]
  const n = w.cpu ? 24 : 44
  rings(
    m,
    profile.length,
    n,
    (i, a) => {
      const [cx, r, h, y] = profile[i]
      const ripple = sin(7 * a + cx * 11) + 0.655 * sin(a * 3 + 0.11)
      const pleat = (i < 4 ? 0.057 : 0.038) * ripple
      return [cx + 0.39 * h * cos(a), y + h * (1 + pleat) * cos(a), z - r * (1 + pleat) * sin(a)]
    },
    (x, y, z, i) =>
      color(i >= n * 7 ? 0x163240 : i >= n * 6 ? 0xa6bad0 : 0x50809d).multiplyScalar(
        0.87 + 0.117 * sin(z * 69 + 13 * y)
      )
  )
  assign(m, hood, 3)
  const axis = new T.Vector3(0.856, 0.517, 0).normalize()
  const spine = new T.Vector3(-1.136, 1.184, z),
    offset = new T.Vector3()
  return animate(m, 'silk', 1.137, 0.081, 6.18, [-1.105, 1.208, 1.369], 14, (b, t) => {
    const tip = pulse(t, 4.46, 5.94, 6.47, 7.98)
    const page = pulse(t, 5.86, 6.22, 6.27, 7.1)
    pivot(b[3], b[0], head, 0, 0.089 * tip, -0.087 * tip)
    expression(b, m.faces[0], blink(t, 352), 0.21 * tip, -0.33, 0.24 * tip, 0, 0.27 * tip)
    for (const d of [-1, 1]) {
      const mat = b[d > 0 ? 14 : 15]
      mat.makeRotationAxis(axis, -d * page * (d > 0 ? 0.044 : 0.025))
      mat.setPosition(offset.copy(spine).applyMatrix4(mat).negate().add(spine))
    }
  })
}
const fork = [-0.16, 2.22, 1.16]
function marionette(w, readerBody) {
  const m = model(w, 'Зверёк на раздвоенной нити')
  const [x, , z] = fork
  const dye = (x, y, z) =>
    color(0x73603d).lerp(
      color(0x292322),
      0.35 + 0.21 * sin(51 * x + 3 * sin(y * 32)) + 0.07 * cos(189 * z)
    )
  const head = [x, 1.383, z + 0.053]
  // The suspension, fingers and wrists rotate about one point. The four
  // finer stays have a fixed end and a mobile end at a limb.
  band(
    m,
    [
      [x, 0.958, z, 0.034, 0.044],
      [x, 0.987, z, 0.118, 0.111],
      [x, 1.045, z, 0.156, 0.133],
      [x, 1.131, z + 0.013, 0.182, 0.151],
      [x, 1.243, z, 0.173, 0.127],
      [x, 1.295, z, 0.19, 0.094],
      [x, 1.334, z, 0.098, 0.072],
      [x, 1.371, z, 0.06, 0.06],
    ],
    dye,
    [0, 0, 1],
    24
  )
  for (let i = -7; i <= 7; i++) {
    const k = i * 0.011 + 0.005 * sin(i * 5),
      h = 0.119 - 0.031 * (k / 0.077) ** 2
    m.curl(
      [
        [x + k, 1.293, z + 0.093],
        [x + k * 1.39, 1.203, z + h + 0.01],
        [x + k * 1.51 + 0.006 * sin(i * 2.33), 1.123 + 0.031 * cos(i), z + h + 0.045],
        [x + k, 1.076 + 0.016 * cos(i * 4), z + 0.118],
      ],
      [0.001, 0.005, 0.002, 0.0001],
      0x675739,
      10,
      4
    )
  }
  m.curl(
    [
      [x - 0.022, 1.118, z + 0.157],
      [x, 1.11, z + 0.159],
      [x + 0.019, 1.119, z + 0.159],
    ],
    [0.001, 0.008, 0.001],
    0x44311c
  )
  const tail = m.shapes.length
  m.curl(
    [
      [x, 1.024, z - 0.068],
      [x + 0.061, 0.827, z - 0.08],
      [x + 0.03, 0.706, z],
      [x - 0.194, 0.558, z + 0.076],
      [x - 0.16, 0.437, z + 0.081],
      [x + 0.147, 0.476, z + 0.084],
      [x + 0.191, 0.417, z + 0.08],
      [x + 0.162, 0.401, z + 0.09],
    ],
    [0.035, 0.024, 0.016, 0.013, 0.012, 0.008, 0.005, 0.0007],
    0x736046,
    43,
    10
  )
  assign(m, tail, 4)
  for (const d of [-1, 1]) {
    const wrist = [x + 0.211 * d, 1.693, z]
    m.rod(fork, wrist, 0.008, 0.006, 0xbe9656, 11)
    for (let i = 0; i < 3; i++)
      m.ring([wrist[0] - d * 0.007 * i, 1.701 + 0.016 * i, z], 0.014, 0.005, brass, [0, 0, d * 0.38], 13)
    limb(m, [x + 0.126 * d, 1.277, z], [x + 0.391 * d, 1.363, z - 0.026], wrist, 0.054, dye)
    m.oval(wrist, [0.043, 0.051, 0.034], 0x60472b)
    nativePad(m.shapes.at(-1), supporting())
    for (let i = 0; i < 4; i++)
      digit(
        m,
        (t) => [
          wrist[0] + d * 0.032 * cos(t * 3.85),
          1.721 - i * 0.015 + 0.006 * t,
          z + 0.034 * sin(t * 3.85),
        ],
        0.009,
        0x86683d,
        [0, 1, 0],
        0.86,
        1,
        4 - i
      )
    digit(
      m,
      (t) => [wrist[0] - 0.024 * d + 0.034 * d * t, 1.655 + 0.047 * t, z + 0.019 + 0.015 * sin(PI * t)],
      0.011,
      0x997e4b,
      [0, 0, 1],
      0.86,
      1,
      0
    )
    const k = [x + d * 0.327, 1.114 + 0.047 * d, z + 0.138],
      ankle = [x + d * (d > 0 ? 0.295 : 0.179), d > 0 ? 0.799 : 0.853, z + 0.127]
    limb(m, [x + 0.079 * d, 1.011, z - 0.002], k, ankle, 0.077, dye, 2)
    m.oval(ankle, [0.044, 0.042, 0.051], 0x806146)
    for (let i = 0; i < 4; i++) {
      const t = i * 0.016
      m.curl(
        [
          [ankle[0], ankle[1] + t - 0.02, ankle[2]],
          [ankle[0] + 0.089 * d, ankle[1] + t + 0.024, ankle[2] + 0.086 - t],
          [ankle[0] + 0.123 * d, ankle[1] + t - 0.019, ankle[2] + 0.107 - t],
        ],
        [0.012, 0.009, 0.001],
        0xa48760,
        12,
        6
      )
    }
    for (const [p, dy] of [
      [wrist, 0],
      [k, -0.174],
    ]) {
      const page = d < 0 && !dy
      const far = page
        ? pagePoint(1, 1, -1)
        : d < 0
          ? [-0.988, 0.597, 1.127]
          : dy
            ? [0.792, 0.791, 0.928]
            : [0.803, 1.565, 0.955]
      const g = m.curl(
        [p, [lerp(p[0], far[0], 0.4), p[1] + dy - 0.119, z + 0.011], far],
        [0.0038, 0.0029, 0.003],
        0x9b8357,
        16,
        5
      )
      bind(g, 1, page ? 5 : 0, (a) => smoothstep((a - p[0]) / (far[0] - p[0]), 0.006, 0.99))
    }
  }
  assign(m, 0, 1)
  const root = m.shapes.length
  m.oval(head, [0.123, 0.108, 0.109], dye, [], 23)
  m.oval([x, 1.351, z + 0.138], [0.081, 0.058, 0.059], 0x53442d, [], 16)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.015
    m.curl(
      [
        [x + a, 1.358, z + 0.151],
        [x + a * 1.26, 1.338, z + 0.122],
        [x + a * 0.86, 1.285 + 0.022 * cos(i * 2), z + 0.102],
      ],
      [0.003, 0.007, 0.0003],
      0x564328,
      8,
      4
    )
  }
  for (const d of [-1, 1]) {
    m.oval([x + 0.126 * d, 1.401, z + 0.022], [0.055, 0.054, 0.025], dye)
    m.oval([x + 0.131 * d, 1.408, z + 0.045], [0.033, 0.041, 0.009], 0x32231b)
    m.curl(
      [
        [x + 0.006 * d, 1.431, z + 0.154],
        [x + 0.042 * d, 1.437, z + 0.143],
        [x + 0.075 * d, 1.419, z + 0.126],
      ],
      [0.006, 0.009, 0.002],
      0x403323
    )
    m.oval([x + 0.044 * d, 1.411, z + 0.153], [0.019, 0.016, 0.013], 0x0c0805)
    m.oval([x + 0.041 * d, 1.417, z + 0.165], [0.003, 0.003, 0.003], chalk)
    m.oval([x + 0.014 * d, 1.377, z + 0.19], [0.011, 0.008, 0.006], ink)
  }
  m.curl(
    [
      [x - 0.043, 1.341, z + 0.181],
      [x, 1.33, z + 0.191],
      [x + 0.043, 1.341, z + 0.181],
    ],
    [0.001, 0.009, 0.001],
    0x2e1c16
  )
  assign(m, root, 3)
  return animate(m, 'creak', 1.27, 0.093, 7.65, [-0.371, 1.693, 1.16], 1, (b, t) => {
    const release = pulse(t, 7.16, 7.68, 8.487, 13.89)
    const swing = 0.075 * sin((t - 7.35) * 3.268) * release * Math.exp(-0.26 * Math.max(0, t - 7.68))
    pivot(b[1], b[0], fork, 0.33 * swing, 0, swing)
    pivot(b[3], b[1], head, -0.16 * release, 0.28 * release, -0.093 * release)
    pivot(b[4], b[1], [x, 1.024, z - 0.068], 0, 0, -2.23 * swing)
    b[5].copy(readerBody.b[15])
  })
}
function officiant(w) {
  const m = model(w, 'Синяя мантия с диском и серпом')
  const blue = 0x184267,
    x = 1.147,
    z = 0.84
  mantle(
    m,
    [
      [1.038, 0, z, 0.36, 0.289, 0.094],
      [1.029, 0, z, 0.35, 0.29, 0.104],
      [1.089, 0.31, z, 0.312, 0.292, 0.087],
      [1.131, 0.741, z, 0.218, 0.207],
      [x, 1.14, z, 0.164, 0.181],
      [x, 1.425, z, 0.161, 0.19],
      [x, 1.54, z, 0.149, 0.198],
      [x, 1.608, z, 0.093, 0.108],
      [x, 1.66, z, 0.049, 0.073],
    ],
    blue,
    true
  )
  // The train tapers over the slope all the way to the little weight.
  const n = w.cpu ? 18 : 33
  rings(
    m,
    n,
    21,
    (i, t) => {
      const s = i / (n - 1)
      const a = -0.625 + 1.72 * s,
        b = 0.722 + 0.112 * s + 0.196 * sin(t) * s
      const h = 0.01 + 0.021 * s + 0.39 * s ** 7
      return [a, ground(w, a, b) + 0.004 + h * (1 + 0.92 * cos(t)), b]
    },
    patina(0x1b4162)
  )
  // A long tapering tongue, with bright knots, descending from the
  // horizontal pin. The little stay lines from the animal meet it.
  m.curl(
    [
      [0.682, 1.979, 0.955],
      [0.803, 1.967, 0.955],
      [1.098, 1.925, 0.955],
      [1.228, 1.904, 0.955],
    ],
    [0.003, 0.014, 0.025, 0.035],
    0xaca580
  )
  const shade = patina(iron)
  m.rod([0.803, 1.965, 0.955], [0.803, 1.02, 0.955], 0.072, 0.009, shade, 18)
  const beadY = ground(w, 0.398, 0.872) + 0.05
  m.curl(
    [
      [0.803, 1.031, 0.955],
      [0.766, 0.704, 0.922],
      [0.659, 0.39, 0.883],
      [0.398, beadY, 0.872],
    ],
    [0.009, 0.004],
    0xb8b08c
  )
  m.oval([0.398, beadY, 0.872], [0.044, 0.047, 0.042], 0xb8b19a)
  for (const y of [1.69, 1.565, 1.326, 0.987, 0.791, 0.659, 0.477]) {
    const a = 0.803 - Math.max(0, 1.02 - y) ** 2 * 0.31
    m.oval(
      [a, y, 0.955 - 0.128 * Math.max(0, 1 - y)],
      [0.018 + 0.064 * Math.max(0, y - 1), 0.009, 0.013],
      0xd1c7a1,
      [],
      11
    )
  }
  band(
    m,
    [
      [x, 1.571, z, 0.063],
      [x + 0.008, 1.675, z, 0.061],
      [x + 0.015, 1.718, z, 0.09],
      [x, 1.81, z, 0.101],
      [x - 0.011, 1.878, z, 0.084],
      [x - 0.011, 1.906, z, 0.003],
    ],
    patina(0x918456)
  )
  m.curl(
    [
      [1.195, 1.828, 0.85],
      [1.289, 1.809, 0.86],
      [1.364, 1.769, 0.867],
      [1.353, 1.748, 0.872],
    ],
    [0.031, 0.024, 0.013, 0.002],
    0xcfbd79
  )
  for (const d of [-1, 1]) {
    m.oval([1.223, 1.809, z + d * 0.064], [0.012, 0.013, 0.009], ink)
    m.oval([1.197, 1.796, z + d * 0.076], [0.015, 0.004, 0.009], 0xcdbb80)
  }
  // Both faces of the foreshortened disk are circular.
  const hub = [1.045, 1.892, 0.953]
  m.rod([0.968, 1.909, 1.004], [1.018, 1.892, 0.97], 0.207, 0.209, patina(0x989987), 40)
  m.rod([0.958, 1.912, 1.011], [1.028, 1.889, 0.963], 0.183, 0.184, patina(0x737664), 38)
  m.oval(hub, [0.07, 0.055, 0.061], brass)
  m.rod(hub, [1.107, 1.86, 0.895], 0.039, 0.044, patina(0x857654), 15)
  const silk = patina(0x322329),
    handY = 2.296
  limb(m, [x, 1.504, z - 0.121], [1.236, 1.863, 0.636], [1.281, 2.178, 0.683], 0.081, silk)
  // Four fingers follow the circumference of the handle and close on
  // its near side. Keep the palm below the grip, opposite the thumb.
  band(
    m,
    [
      [1.281, 2.163, 0.683, 0.026, 0.023],
      [1.283, 2.189, 0.674, 0.031, 0.021],
      [1.286, 2.212, 0.659, 0.037, 0.022],
      [1.284, 2.237, 0.645, 0.04, 0.017],
      [1.281, 2.262, 0.641, 0.043, 0.017],
      [1.281, 2.276, 0.638, 0.037, 0.012],
    ],
    patina(0xaf9876),
    [0, 0, 1],
    18
  )
  nativePalm(m.shapes.at(-1), supporting(), sides(m, 18))
  m.rod([1.261, 2.126, 0.679], [1.267, 2.165, 0.682], 0.065, 0.064, chalk)
  for (let i = 0; i < 4; i++)
    digit(
      m,
      (t) => {
        const a = -0.839 + (4.56 - 0.145 * i) * t
        const r = 0.031 - 0.002 * t + 0.011 * bell(t / 0.26)
        return [
          1.252 + 0.019 * i - 0.007 * t,
          handY + sin(a) * r,
          0.678 - cos(a) * r - 0.01 * bell(t / 0.13),
        ]
      },
      0.0106,
      0xb7a583,
      [0, 0, -1],
      0.86,
      1,
      4 - i
    )
  digit(
    m,
    (t) => [1.318 + 0.004 * sin(t * PI) - 0.032 * t * t, 2.234 + 0.038 * t, 0.648 + 0.046 * t],
    0.013,
    0xc0ad85,
    [1, 0, 0],
    0.86,
    1,
    0
  )
  m.rod([1.189, handY, 0.678], [1.383, handY, 0.678], 0.018, 0.02, ink, 15)
  m.rod([1.179, handY, 0.678], [1.206, handY, 0.678], 0.022, 0.023, iron, 14)
  m.oval([1.396, handY, 0.678], [0.026, 0.026, 0.026], iron)
  band(
    m,
    [
      [1.196, handY, 0.678, 0.009, 0.012],
      [1.166, 2.282, 0.68, 0.011, 0.019],
      [1.148, 2.27, 0.681, 0.014, 0.032],
      [1.098, 2.249, 0.681, 0.014, 0.044],
      [1.009, 2.204, 0.689, 0.013, 0.041],
      [0.928, 2.156, 0.699, 0.011, 0.037],
      [0.852, 2.098, 0.703, 0.009, 0.031],
      [0.793, 2.038, 0.707, 0.008, 0.025],
      [0.739, 1.961, 0.72, 0.005, 0.014],
      [0.701, 1.895, 0.729, 0.002, 0.001],
    ],
    (x, y, z) => color(0x96978e).lerp(color(0xd6d2b8), 0.76 * bell((y - 1.386 - 0.764 * x) / 0.033)),
    [0, 1, 0],
    16
  )
  const hinge = [1.399, 2.136, 0.798]
  m.curl([[1.253, 2.146, 0.675], hinge, [1.443, 2.169, 0.825]], [0.017, 0.012, 0.002], 0xbdb094)
  const start = m.shapes.length
  const bellProfile = [
    [0.002, -0.026],
    [0.027, -0.038],
    [0.034, -0.062],
    [0.046, -0.105],
    [0.074, -0.161],
    [0.077, -0.17],
    [0.09, -0.17],
    [0.087, -0.152],
    [0.054, -0.112],
    [0.042, -0.038],
    [0.029, -0.017],
    [0.012, 0],
  ]
  m.lathe(hinge, bellProfile, patina(0x635d50))
  m.ring([hinge[0], hinge[1] - 0.164, hinge[2]], 0.09, 0.006, 0xaba081)
  assign(m, start, 1)
  const clapper = m.shapes.length
  m.rod(hinge, [1.399, 1.941, 0.798], 0.007, 0.015, 0x342e22)
  m.oval([1.399, 1.947, 0.798], [0.024, 0.029, 0.024], brass)
  assign(m, clapper, 2)
  return animate(m, 'chain', 1.43, 0.083, 9.57, hinge, 1, (b, t) => {
    const swing = pulse(t, 8.88, 9.28, 9.86, 11.75) * sin((t - 9.331) * 6.64)
    pivot(b[1], b[0], hinge, 0.093 * swing, 0, 0.288 * swing)
    pivot(b[2], b[1], hinge, 0, 0, -0.269 * swing)
  })
}
// The man's back turns towards us. The bird's three claws reach the
// nearer arm and its open bill stops short of the chin (atlas tile 141).
function penitent(w) {
  const m = model(w, 'Пленник перед ночной птицей')
  const x = 1.448,
    z = 1.588,
    y = ground(w, x, z)
  const pelvis = 0.813,
    theta = 0.264,
    c = cos(theta),
    s = sin(theta)
  const shade = (x, y, z) => {
    const scapula = bell((Math.abs(x) - 0.09) / 0.062) * bell((y - 1.292) / 0.094)
    const spine = bell(x / 0.014) * bell((y - 1.137) / 0.228)
    return color(0xc0b292).multiplyScalar(
      0.968 + 0.11 * scapula - 0.139 * spine + 0.033 * sin(187 * x + 23 * z + 80 * y)
    )
  }
  const shape = { pose: 'stand', hips: 0, pelvis, theta, yaw: 0, dip: 0, feminine: false, arms: [] }
  m.body = shape
  const study = torsoStudy(shape, 5, w.cpu, true)
  const point = (a, h, b) => [a, pelvis + c * h - s * b, s * h + c * b]
  const rows = [
    [0.036, 0.175, 0.133],
    [0.092, 0.17, 0.121],
    [0.146, 0.15, 0.117],
    [0.211, 0.135, 0.111],
    [0.269, 0.149, 0.115],
    [0.319, 0.167, 0.12],
    [0.383, 0.163, 0.115],
    [0.426, 0.167, 0.117],
    [0.45, 0.175, 0.11],
    [0.478, 0.182, 0.105],
    [0.489, 0.186, 0.097],
    [0.501, 0.188, 0.095],
    [0.516, 0.182, 0.087],
    [0.527, 0.177, 0.084],
    [0.542, 0.16, 0.083],
    [0.554, 0.133, 0.08],
    [0.567, 0.095, 0.073],
    [0.598, 0.062, 0.068],
    [0.662, 0.054, 0.062],
    [0.712, 0.043, 0.05],
  ]
  const torso = rings(
    m,
    rows.length,
    24,
    (i, t) => {
      const [h, r, d] = rows[i]
      const a = sin(t) * r,
        back = Math.max(0, -cos(t))
      const arch = 0.014 * bell((Math.abs(a) - 0.082) / 0.056) * bell((h - 0.43) / 0.094)
      const centre = 0.013 * bell(a / 0.023)
      return point(a, h, d * cos(t) - back * (arch - centre + 0.027 * bell(h / 0.114)))
    },
    shade
  )
  bind(torso, 1)
  const limbs = []
  const saddle = [
    [0, 0.115],
    [-0.068, 0.096],
    [-0.106, 0.033],
    [-0.114, -0.039],
    [-0.055, -0.111],
    [0, -0.146],
  ].map(([h, b]) => point(0, h, b))
  for (const d of [-1, 1]) {
    const ankle = [0.096 * d, 0.079, 0.143 - 0.037 * d]
    const high = d < 0 ? 0.03 : 0
    const A = d * 0.091,
      F = 0.103 * d
    const leg = band(
      m,
      [
        [A, 0.742, 0.066, 0.088, 0.096],
        [F, 0.667, 0.12, 0.094, 0.108],
        [F, 0.529, 0.246, 0.078, 0.083],
        [F, 0.486, 0.266, 0.067, 0.074],
        [F, 0.459, 0.282, 0.056, 0.068],
        [F, 0.424, 0.283, 0.054, 0.063],
        [F, 0.395, 0.26, 0.047, 0.053],
        [F, 0.349, 0.232, 0.058, 0.064],
        [F, 0.305, 0.224, 0.057, 0.061],
        [F, 0.219, 0.167 - 0.021 * d, 0.04, 0.043],
        [F, 0.158, 0.145 - 0.033 * d, 0.031, 0.034],
        [F, 0.118, 0.139 - 0.035 * d, 0.028, 0.03],
        ankle.concat(0.031, 0.027),
      ],
      shade,
      [0, 0, 1],
      24
    )
    const n = leg.attributes.position.count / 13,
      slot = d < 0 ? 19 : 22
    bind(leg, slot)
    const start = m.shapes.length
    foot(m, ankle, false, d, 0xc0ab87, false)
    for (const g of m.shapes.slice(start)) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const lift = ground(w, x + p.getZ(i), z - p.getX(i)) - y
        p.setY(i, p.getY(i) + lift * (1 - smoothstep(p.getY(i), 0.006, 0.11)))
      }
      bind(g, slot)
    }
    limbs.push({ g: leg, n, cut: 0, side: d, curve: saddle, foot: m.shapes[start] })
    const shoulder = [d * 0.168, 1.303, 0.131]
    shape.arms.push({ shoulder })
    const elbow = [d * 0.186, 0.997 + high, 0.236]
    const wrist = [d * 0.052, 1.046 + high * 3, 0.356]
    const arm = band(
      m,
      [
        [d * 0.223, 1.248, 0.154, 0.057],
        [d * 0.228, 1.166, 0.176, 0.052],
        [d * 0.219, 1.116, 0.19, 0.049],
        [d * 0.193, 1.046 + high, 0.21, 0.046],
        elbow.concat(0.041),
        [d * 0.161, 1.012 + high, 0.271, 0.043],
        [d * 0.126, 1.019 + high * 2, 0.315, 0.04],
        wrist.concat(0.026),
      ],
      shade,
      [0, 0, 1],
      28
    )
    bind(arm, 1)
    limbs.push({ g: arm, n: arm.attributes.position.count / 8, cut: 0, port: d < 0 ? 0 : 1 })
    const fingers = m.shapes.length
    m.oval([0.026 * d, wrist[1], 0.374], [0.048, 0.029, 0.041], flesh)
    nativePad(m.shapes.at(-1), supporting())
    for (let i = 0; i < 4; i++)
      digit(
        m,
        (t) => [
          d * (0.022 - 0.068 * t),
          wrist[1] - 0.024 + 0.015 * i + 0.01 * sin(3 * t),
          0.385 + 0.021 * sin(4 * t),
        ],
        0.0095,
        flesh,
        [0, 0, 1],
        0.86,
        1,
        4 - i
      )
    digit(
      m,
      (t) => [d * (0.05 - 0.063 * t), wrist[1] + 0.021 + 0.011 * sin(2 * t), 0.373 - 0.028 * t],
      0.011,
      flesh,
      [0, 1, 0],
      0.86,
      1,
      0
    )
    assign(m, fingers, 1)
  }
  // Open the side of the chest down to the axilla. Starting the opening
  // higher would fold the inner deltoid through the ribs on this pose.
  const skin = skinCage(
    m,
    nativeTrunk(torso, supporting()),
    24,
    0,
    rows.length - 1,
    [
      [15, 6, 6, 9],
      [3, 6, 6, 9],
    ],
    limbs,
    study.model,
    [study.sharpen, study.crease]
  )
  study.finish(skin)
  placeParts(m, 0, [x, y, z], [0, PI / 2, 0])
  const head = [x + 0.224, y + 1.547, z + 0.02]
  portrait(m, head, 5, [0.161, 1.29, -0.03], {
    skin: 0xc4b594,
    wig: 0x332d24,
    length: 0.486,
    sitter: true,
  })
  return animate(
    m,
    'huff',
    0.87,
    0.117,
    12.27,
    [head[0] + 0.079, head[1] - 0.061, head[2] + 0.03],
    3,
    (b, t) => {
      const fear = pulse(t, 10.22, 11.7, 12.64, 15.035)
      const inhale = pulse(t, 11.4, 12.192, 12.34, 13.41)
      pivot(b[1], b[0], [x, y + pelvis, z], 0.014 * fear, 0, 0.015 * inhale)
      pivot(b[3], b[1], [head[0], head[1] - 0.109, z], -0.028 * fear, -0.093 * fear, 0.11 * fear)
      expression(
        b,
        m.faces[0],
        blink(t, 779),
        -0.46 * fear,
        0.38 * fear,
        0.67 * fear,
        -0.41 * inhale,
        0.77 * inhale
      )
    }
  )
}
function mantleWing(m, d) {
  const anchor = [2.396, 1.279, 1.625 + d * 0.141],
    cols = m.world.cpu ? 44 : 64,
    rows = m.world.cpu ? 12 : 22
  // The two wings curve in opposite directions from the shoulders.
  // The vein ridges, pores and eyespots share those curved surfaces.
  const at = (s, t, h = 0) => {
    const spread = sin(PI * t)
    const edge = 0.053 * sin(9 * t * PI + 0.82) * spread ** 0.72 + 0.009 * sin(t * 44 * PI)
    const l = 0.66 - 0.086 * s + 0.111 * spread - s * edge - 0.197 * s * bell((t - 0.458) / 0.043)
    const a = -0.362 + t * 2.62
    const r = (0.035 + 0.965 * s) * l
    const x = anchor[0] + r * cos(a)
    const y = anchor[1] - r * sin(a)
    const z = anchor[2] + d * (0.28 * s + 0.095 * spread * sin(s * PI) + 0.006 * sin(PI * t * 24) * s + h)
    return [x, y, z]
  }
  const g = new T.PlaneGeometry(1, 1, cols, rows),
    p = g.attributes.position
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) p.setXYZ(j * (cols + 1) + i, ...at(j / rows, i / cols))
  g.computeVertexNormals()
  m.ink(g, (x, y, z, k) => {
    const s = Math.floor(k / (cols + 1)) / rows,
      t = (k % (cols + 1)) / cols
    const eye = Math.min(
      Math.hypot((s - 0.761) * 6, (t - 0.766) * 9),
      Math.hypot((s - 0.784) * 6, (t - 0.142) * 9)
    )
    const grain = sin(266 * y + 33 * z) * sin(183 * x + 68 * y)
    const dust = 0.12 * grain + 0.036 * sin(302 * x - 65 * y) + 0.047 * sin(60 * t)
    return color(0x695f45)
      .lerp(color(0xc4b879), 0.61 * s + 0.2 * bell((s - 0.65) / 0.223))
      .lerp(color(0xf5d16a), 0.68 * bell((eye - 0.62) / 0.32))
      .lerp(color(0x1a1714), bell(eye / 0.4))
      .multiplyScalar(0.88 + dust + 0.136 * bell((s - 0.96) / 0.034) + 0.21 * bell((t - 0.06) / 0.03))
  })
  for (let i = 0; i < 14; i++) {
    const t = 0.044 + i * 0.071
    m.curl(
      Array.from({ length: 8 }, (_, j) => at(j / 7, t - 0.038 * sin((PI * j) / 7), 0.002)),
      [0.006, 0.003, 0.0008],
      0x726449,
      19,
      5
    )
  }
  m.curl(
    Array.from({ length: 65 }, (_, j) => at(1, j / 64)),
    [0.006, 0.004, 0.003],
    0xd0be7d,
    99,
    6
  )
  for (let i = 0; i < 13; i++) {
    const size = 0.008 + 0.007 * cos(i * 2.3)
    m.oval(
      at(0.371 + 0.032 * i, 0.193 + 0.203 * (0.5 + 0.5 * sin(2.3 * i)) - 0.124, 0.007),
      [size, size * 0.87, 0.003],
      0xe5c464,
      [],
      8
    )
  }
  m.oval(at(0.78, 0.14, 0.003), [0.031, 0.023, 0.009], 0x4a3827, [], 12)
  m.oval(at(0.778, 0.142, 0.012), [0.009, 0.008, 0.003], chalk, [], 8)
  m.oval(at(0.758, 0.765, 0.005), [0.046, 0.036, 0.009], 0x423725, [], 15)
  m.oval(at(0.754, 0.761, 0.013), [0.032, 0.026, 0.009], ink, [], 12)
  m.oval(at(0.746, 0.766, 0.024), [0.01, 0.009, 0.003], chalk, [], 8)
  return anchor
}
function farSide(g) {
  // Mirror only positions for the far-side contact query. Keep the
  // original topology, and avoid duplicating every portrait attribute.
  const side = new T.BufferGeometry()
  side.setAttribute('position', g.attributes.position.clone())
  side.setIndex(g.index)
  return side.scale(1, 1, -1)
}
function moth(w, man) {
  const m = model(w, 'Ночная птица в поножах')
  const c = patina(0x454236)
  band(
    m,
    [
      [2.536, 0.564, 1.616, 0.021],
      [2.582, 0.731, 1.614, 0.12],
      [2.523, 0.901, 1.609, 0.164, 0.151],
      [2.426, 1.128, 1.622, 0.186, 0.174],
      [2.389, 1.235, 1.624, 0.16, 0.154],
      [2.347, 1.32, 1.622, 0.103, 0.103],
      [2.296, 1.383, 1.628, 0.081],
    ],
    c
  )
  const joints = []
  for (const d of [-1, 1]) {
    const x = 2.463 + d * 0.18,
      z = 1.559 + d * 0.116
    const y = ground(w, x, z)
    band(
      m,
      [
        [2.468, 0.846, 1.581 + 0.074 * d, 0.078],
        [x + 0.097, 0.697, z, 0.086],
        [x + 0.034, 0.523, z, 0.072],
        [x, 0.345, z, 0.056],
        [x - 0.014, y + 0.093, z, 0.032],
        [x - 0.011, y + 0.052, z, 0.021],
      ],
      c
    )
    const steel = (x, y, z) =>
      color(0x888479).multiplyScalar(0.68 + 0.64 * bell((sin(27 * x + 12 * z) - 0.216) / 0.34))
    m.rod([x, 0.369, z], [x + 0.048, 0.708, z], 0.079, 0.106, steel, 22)
    for (let j = 0; j < 3; j++)
      m.ring([x + 0.015 * j, 0.369 + 0.113 * j, z], 0.08 + 0.008 * j, 0.008, 0x3b372c, [PI / 2, 0, -0.14])
    for (let i = 0; i < 11; i++) {
      const a = (i * 2 * PI) / 11
      m.oval([x + 0.106 * sin(a) + 0.036, 0.641, z + 0.104 * cos(a)], [0.01, 0.01, 0.01], 0xe4d5a6, [], 8)
      // The metal fringe follows the slanted rim of each greave.
      // A short pin takes the top link. Its neighbour turns through it.
      const rimX = x + 0.08 * sin(a)
      const rimZ = z + 0.08 * cos(a)
      const rimY = 0.369 - 0.011 * sin(a)
      m.rod([rimX, rimY, rimZ], [rimX, rimY - 0.019, rimZ], 0.006, 0.004, iron)
      for (let j = 0; j < 3; j++)
        m.ring(
          [rimX, rimY - 0.032 - 0.027 * j, rimZ],
          0.018,
          0.0037,
          0x8c8b75,
          [0, a + (j * PI) / 2, 0],
          9
        )
    }
    for (let i = -1; i < 3; i++) {
      const span = i === 2 ? 0.136 : -0.216
      const points = [0, 0.326, 0.6, 0.91, 1].map((t) => {
        const a = x - 0.014 + span * t,
          b = z + 0.073 * (i === 2 ? 0 : i) * t
        return [a, ground(w, a, b) + 0.005 + 0.056 * (1 - t) ** 2 + 0.011 * sin(PI * t), b]
      })
      m.curl(points, [0.022, 0.015, 0.012, 0.008, 0.001], 0xa88e54, 14, 6)
    }
    const start = m.shapes.length
    joints.push(mantleWing(m, d))
    assign(m, start, d < 0 ? 4 : 5)
  }
  band(
    m,
    [
      [2.487, 1.132, 1.543, 0.041],
      [2.69, 0.921, 1.527, 0.056],
      [2.847, 0.586, 1.55, 0.047],
      [3.031, 0.169, 1.551, 0.002],
    ],
    patina(0xb1963d),
    [0, 0, 1],
    12
  )
  m.rod([2.528, 0.949, 1.556], [2.773, 1.065, 1.56], 0.016, 0.011, brass)
  // The thin foreclaw follows the upper-arm frame at its tips. Its
  // proximal knuckle stays on the bird throughout the short recoil.
  for (const d of [-1, 1]) {
    const mesh = man.o.geometry
    const shoulder = surfaceSampler(d > 0 ? mesh : farSide(mesh), 1.16, 1.4)
    const z = 1.588 + 0.211 * d
    const g = m.curl(
      [
        [2.376, 1.215, 1.627 + d * 0.113],
        [2.189, 1.109, 1.62 + d * 0.127],
        [2.039, 1.277, z],
        [1.78, 1.28, z],
      ],
      [0.038, 0.032, 0.022, 0.012],
      0x565548
    )
    const follow = (x) => smoothstep(-x, -2.181, -1.824)
    bind(g, 0, 6, follow)
    for (let i = -1; i < 2; i++) {
      const x = 1.626 + 0.008 * i,
        y = 1.279 + 0.083 * i
      const tip = d * (shoulder(x, y, d * z + 0.056) + 0.001)
      bind(
        m.curl(
          [
            [1.79, 1.28, z],
            [1.707, 1.284 + 0.064 * i, z + 0.069 * d],
            [1.65, 1.28 + 0.079 * i, z + 0.086 * d],
            [x, y, tip],
          ],
          [0.014, 0.011, 0.008, 0.0005],
          0xb9af8f,
          14,
          6
        ),
        6
      )
    }
  }
  const head = m.shapes.length,
    hinge = [2.281, 1.409, 1.63]
  band(
    m,
    [
      [2.398, 1.334, 1.63, 0.04],
      [2.342, 1.423, 1.63, 0.109],
      [2.244, 1.449, 1.63, 0.131],
      [2.143, 1.458, 1.63, 0.09],
      [2.085, 1.454, 1.63, 0.039],
    ],
    c,
    [0, 1, 0],
    22
  )
  for (const d of [-1, 1]) {
    m.oval([2.195, 1.467, 1.63 + 0.099 * d], [0.038, 0.036, 0.019], 0xb5a46a)
    m.oval([2.192, 1.47, 1.63 + 0.109 * d], [0.03, 0.03, 0.022], ink, [], 17)
    m.oval([2.179, 1.482, 1.63 + 0.129 * d], [0.009, 0.008, 0.004], chalk, [], 9)
    m.curl(
      [
        [2.309, 1.519, 1.63 + 0.076 * d],
        [2.47, 1.667, 1.63 + 0.131 * d],
        [2.512, 1.851, 1.63 + 0.158 * d],
        [2.488, 1.898, 1.63 + 0.173 * d],
      ],
      [0.012, 0.011, 0.006, 0.001],
      0xb1a375
    )
    m.curl(
      [
        [2.47, 1.667, 1.63 + 0.131 * d],
        [2.506, 1.772, 1.63 + 0.164 * d],
        [2.554, 1.815, 1.63 + 0.176 * d],
        [2.612, 1.808, 1.63 + 0.182 * d],
      ],
      [0.009, 0.006, 0.001],
      0xb1a375
    )
  }
  band(
    m,
    [
      [2.179, 1.477, 1.63, 0.086, 0.055],
      [2.088, 1.508, 1.63, 0.044, 0.032],
      [1.97, 1.555, 1.63, 0.002, 0.002],
    ],
    patina(0xb2a481),
    [0, 1, 0]
  )
  assign(m, head, 1)
  bind(
    band(
      m,
      [
        [2.213, 1.391, 1.63, 0.063, 0.037],
        [2.088, 1.415, 1.63, 0.037, 0.021],
        [1.992, 1.449, 1.63, 0.002, 0.002],
      ],
      patina(0x9e936f),
      [0, 1, 0]
    ),
    2
  )
  return animate(m, 'croak', 1.38, 0.096, 11.07, [2.104, 1.486, 1.63], 1, (b, t) => {
    const call = pulse(t, 10.77, 11.145, 11.323, 11.83)
    const span = pulse(t, 10.154, 10.91, 11.342, 13.4)
    const flutter = 0.097 * span * sin(t * 17.28)
    pivot(b[1], b[0], hinge, 0, 0, -0.109 * call)
    pivot(b[2], b[1], [2.214, 1.403, 1.63], 0, 0, 0.21 * call)
    for (const [i, d] of [
      [0, -1],
      [1, 1],
    ])
      pivot(b[i + 4], b[0], joints[i], -d * (0.122 * span + flutter), 0.14 * span, 0.083 * d * span)
    b[6].copy(man.b[1])
  })
}
export function blueMass(w) {
  const readerMount = captive(w),
    readerBody = reader(w, readerMount)
  const spoon = spoonbill(w),
    animal = marionette(w, readerBody),
    robe = officiant(w)
  const man = penitent(w),
    bird = moth(w, man)
  for (const [x, z, r] of [
    [-2.29, 0.901, 0.305],
    [-1.632, 1.188, 0.389],
    [-1.71, 1.798, 0.348],
    [-1.143, 1.431, 0.393],
    [-0.16, 1.16, 0.492],
    [1.13, 0.843, 0.336],
    [1.568, 1.625, 0.34],
    [2.396, 1.626, 0.424],
  ])
    w.block(X(u) + x, Z(v) + z, r)
  return { readerMount, readerBody, spoon, animal, robe, man, bird }
}
