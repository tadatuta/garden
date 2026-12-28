import { Model } from './art.js'
import { sweep } from './sculpt.js'
import { color, clamp } from '../paint.js'
import { assign, bind, attach, pivot, pulse } from './rig.js'

// Atlas 111. Three pale beasts to the west, three yellow-green to
// the east. The most distant snout is in deep shadow. Keep independent
// shoulder heights and different bends at the hock and neck.
const pack = [
  ['Светлая гончая', 157, 0.896, 0.042, 0xd6d0aa, 0x585447, 2.17, 'huff', 1.27],
  ['Серая гончая', 193, 0.972, 0.012, 0x827965, 0x403833, 5.31, 'bark', 0.677],
  ['Чёрная гончая', 231, 1.023, -0.023, 0x534f44, 0x181818, 8.73, 'grunt', 0.889],
  ['Тёмно-зелёная гончая', 272, 1.017, -0.011, 0x827f29, 0x45430e, 3.61, 'grunt', 1.26],
  ['Оливковая гончая', 310, 1.076, 0.018, 0xa7a634, 0x655119, 11.93, 'huff', 0.764],
  ['Жёлтая гончая', 17, 1.076, 0.033, 0xcbbe48, 0x736523, 14.21, 'bark', 1.13],
]
const dark = 0x17130d

function paw(m, d, front, k, fur) {
  const hip = front ? 0.707 : 1.097
  const width = front ? 0.102 : 0.081
  const shift = 0.046 * Math.sin(k * 3.49 + d * 2.48)
  const bend = hip + (front ? 0.08 : -0.114) + shift
  const ankle = hip + (front ? -0.023 : 0.137) + shift
  const leg = sweep(
    m,
    [
      [hip, 0.515, d * width, 0.076, 0.046],
      [hip, 0.44, d * width, 0.085, 0.065],
      [hip + (bend - hip) * 0.52, 0.362, d * 0.109, 0.074, 0.061],
      [bend, 0.281, d * 0.124, 0.059, 0.051],
      [bend, 0.232, d * 0.133, 0.05, 0.045],
      [bend + (ankle - bend) * 0.25, 0.215, d * 0.137, 0.044, 0.041],
      [ankle - 0.028, 0.179, d * 0.142, 0.034, 0.031],
      [ankle + (front ? 0 : 0.015), 0.157, d * 0.145, 0.036, 0.033],
      [ankle, 0.111, d * 0.156, 0.023, 0.025],
      [ankle - 0.018, 0.053, d * 0.171, 0.031, 0.026],
      [ankle - 0.044, 0.038, d * 0.179, 0.015, 0.011],
    ],
    fur,
    m.world.cpu ? 10 : 15
  )
  bind(leg, 0, 1, (_, y) => clamp((y - 0.232) / 0.27))
  const pad = m.oval(
    [ankle - 0.042, 0.032, d * 0.177],
    [0.059, 0.032, 0.034],
    fur,
    [-0.23, d * 0.21, 0.15],
    14
  )
  pad.computeBoundingBox()
  pad.translate(0, -pad.boundingBox.min.y, 0)
  for (let j = -1; j <= 1; j++) {
    const x = ankle - 0.042,
      z = d * 0.177 + 0.018 * j
    m.curl(
      [
        [x, 0.031, z],
        [x - 0.052, 0.019, z + 0.014 * j],
        [x - 0.079, 0.014, z + 0.034 * j],
        [x - 0.099, 0.004, z + 0.041 * j],
      ],
      [0.011, 0.013, 0.007, 0.002],
      j === -1 ? 0xc4a253 : 0xb5a575,
      12,
      7
    )
  }
}

function beast(m, k, h, base, deep) {
  const fur = (x, y, z) => {
    const fleck =
      0.083 * Math.sin(38 * x - 64 * y) +
      0.059 * Math.cos(93 * z + 36 * x) +
      0.077 * Math.sin(182 * x + 47 * y)
    return color(deep).lerp(color(base), clamp(0.31 + 0.69 * y + 0.193 * Math.cos(9 * z) + fleck))
  }
  const n = m.world.cpu ? 14 : 24
  const shell = sweep(
    m,
    [
      [0.471, 0.424, 0, 0.058, 0.056],
      [0.527, 0.465, 0, 0.076, 0.067],
      [0.614, 0.482 + h, 0, 0.111, 0.103],
      [0.694, 0.47 + h, 0, 0.154, 0.13],
      [0.788, 0.495 + h, 0, 0.137, 0.14],
      [0.91, 0.513 + h, 0, 0.101, 0.104],
      [1.041, 0.507 + h * 0.56, 0, 0.117, 0.115],
      [1.125, 0.48, 0, 0.113, 0.122],
      [1.19, 0.443, 0, 0.085, 0.089],
      [1.224, 0.432, 0, 0.014, 0.012],
    ],
    fur,
    n,
    [0, 0, 1]
  )
  bind(shell, 1, 2, (x) => clamp((0.625 - x) * 8))
  for (const d of [-1, 1]) {
    paw(m, d, true, k, fur)
    paw(m, d, false, k, fur)
    for (let j = 0; j < 4; j++) {
      const x = 0.707 + 0.038 * j
      bind(
        m.curl(
          [
            [x, 0.56 + h, d * 0.084],
            [x + 0.048, 0.536 + h, d * 0.122],
            [x + 0.061, 0.469 + h, d * 0.124],
          ],
          [0.001, 0.007, 0.001],
          deep,
          9,
          5
        ),
        1
      )
    }
  }
  // Long, whip-like tails. Keep their curled ends free of the adjacent
  // thighs and of the handles and walls on either side of the group.
  const sign = k % 2 === 0 ? -1 : 1
  const end = k === 0 || k === 5 ? 0.56 : 0.41
  const tail = m.curl(
    [
      [1.124, 0.524, 0.013],
      [1.346, 0.478 - 0.052 * (k % 3), 0.043 * sign],
      [1.473, 0.375 - 0.079 * (k % 3), 0.125 * sign],
      [1.556, 0.283 - 0.072 * (k % 3), 0.26 * sign],
      [1.648, 0.219 - 0.084 * (k % 3), 0.37 * sign],
      [1.715, 0.174 - 0.091 * (k % 3), end * sign],
    ],
    [0.032, 0.028, 0.019, 0.013, 0.008, 0.002],
    fur,
    28,
    8
  )
  bind(tail, 1, 4, (x) => clamp((x - 1.143) * 3))
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.193, 0.299 + h, 0, 0.009, 0.017],
      [0.223, 0.315 + h, 0, 0.025, 0.029],
      [0.305, 0.342 + h, 0, 0.032, 0.041],
      [0.366, 0.372 + h, 0, 0.039, 0.055],
      [0.397, 0.403 + h, 0, 0.062, 0.067],
      [0.448, 0.424 + h * 0.68, 0, 0.083, 0.08],
      [0.502, 0.451, 0, 0.075, 0.074],
      [0.563, 0.46, 0, 0.009, 0.011],
    ],
    fur,
    n,
    [0, 0, 1]
  )
  m.oval([0.212, 0.315 + h, 0], [0.023, 0.018, 0.028], 0x391911, [], 14)
  for (const d of [-1, 1]) {
    m.oval([0.419, 0.413 + h * 0.82, d * 0.064], [0.028, 0.021, 0.015], deep, [0.24, 0, 0.19], 13)
    m.oval([0.418, 0.415 + h * 0.82, d * 0.074], [0.012, 0.011, 0.007], dark, [], 11)
    m.oval([0.415, 0.419 + h * 0.82, d * 0.079], [0.004, 0.004, 0.003], 0xffe69a, [], 8)
    m.curl(
      [
        [0.38, 0.425 + h, d * 0.051],
        [0.413, 0.452 + h * 0.84, d * 0.059],
        [0.455, 0.471 + h * 0.56, d * 0.07],
      ],
      [0.002, 0.011, 0.002],
      base,
      12,
      7
    )
    const ear = 0.543 + 0.011 * Math.sin(3 * k + d)
    sweep(
      m,
      [
        [0.445, 0.469 + h * 0.64, d * 0.05, 0.032, 0.011],
        [0.464, 0.502 + h * 0.46, d * 0.058, 0.023, 0.02],
        [0.493, ear, d * 0.073, 0.015, 0.011],
        [0.501 + (k < 3 ? 0.007 : 0.037), ear + 0.029, d * 0.079, 0.004, 0.008],
      ],
      fur,
      13
    )
    m.curl(
      [
        [0.446, 0.484 + h * 0.54, d * 0.062],
        [0.467, 0.517 + h * 0.34, d * 0.072],
        [0.49, ear, d * 0.076],
      ],
      [0.008, 0.009, 0.001],
      deep,
      9,
      6
    )
    for (let j = 0; j < 4; j++) {
      const x = 0.24 + j * 0.031,
        y = 0.298 + h + j * 0.011
      m.rod(
        [x, y, d * (0.021 + 0.005 * j)],
        [x - 0.007, y - 0.017, d * (0.021 + 0.005 * j)],
        0.005,
        0.0007,
        0xf4ddaa,
        6
      )
    }
  }
  assign(m, start, 2)
  // Reconstruct the dark red patch between the breastplate and each
  // mouth. The inner ends remain attached to the open collar while the
  // animal tugs back. The outer ends move with the nose.
  const trace = m.curl(
    [
      [0.025, 0.225, 0.01],
      [0.076, 0.249 + h * 0.28, 0],
      [0.132, 0.261 + h * 0.73, -0.004],
      [0.209, 0.286 + h, 0.005],
      [0.255, 0.297 + h, 0.003],
    ],
    [0.031, 0.028, 0.019, 0.009, 0.002],
    k % 2 ? 0x702912 : 0x8a2914,
    18,
    9
  )
  bind(trace, 0, 2, (x) => clamp((x - 0.048) / 0.13))
  const jaw = m.shapes.length
  sweep(
    m,
    [
      [0.198, 0.277 + h, 0, 0.006, 0.007],
      [0.243, 0.276 + h, 0, 0.013, 0.02],
      [0.313, 0.299 + h, 0, 0.015, 0.034],
      [0.388, 0.342 + h, 0, 0.037, 0.049],
      [0.456, 0.375 + h * 0.82, 0, 0.021, 0.038],
    ],
    fur,
    n,
    [0, 0, 1]
  )
  m.curl(
    [
      [0.367, 0.341 + h, 0],
      [0.292, 0.308 + h, 0],
      [0.224, 0.287 + h, 0],
      [0.198, 0.278 + h, 0],
    ],
    [0.023, 0.016, 0.014, 0.002],
    0x821e10,
    17,
    7
  )
  assign(m, jaw, 3)
  assign(m, 0, 0)
}

export function predators(w, root) {
  for (const [i, [name, degrees, scale, h, c, a, at, voice, rate]] of pack.entries()) {
    const m = new Model(w, 1701, 457, name)
    beast(m, i, h, c, a)
    const o = m.place(scale, (-degrees * Math.PI) / 180)
    root.add(o)
    o.position.set(-0.17, 0, 0.172)
    o.material = w.flesh
    attach(
      w,
      o,
      ({ b }, t) => {
        const s = t % 17,
          bite = pulse(s, at - 0.49, at + 0.05, at + 0.179, at + 0.493)
        const heave = pulse(s, at + 0.13, at + 0.537, at + 0.723, at + 1.46)
        const tense = pulse(s, at - 0.95, at - 0.42, at + 0.24, at + 0.792)
        pivot(b[1], b[0], [0.87, 0.316, 0], 0, 0, 0.026 * tense, 0, 0.011 * heave)
        pivot(b[2], b[1], [0.552, 0.429, 0], 0, 0.024 * tense, 0.104 * bite - 0.109 * heave)
        pivot(b[3], b[2], [0.416, 0.364, 0], 0, 0, 0.087 * tense - 0.053 * bite)
        pivot(b[4], b[1], [1.183, 0.421, 0], 0, (i % 2 ? -1 : 1) * 0.134 * heave, 0.105 * tense)
      },
      {
        additional: true,
        masque: { voice, gain: 0.076, origin: [0.218, 0.291 + h, 0], rate, cue: [17, at], joint: 2 },
      }
    )
  }
}
