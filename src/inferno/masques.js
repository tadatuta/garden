// Three separate pieces from the musical hell. Model units here are world
// units, and each mask and its veil ride the same animated SOMA-X head.
import { color } from '../paint.js'
import { cream, ink, ivory, gold } from '../world/art.js'
import { rings } from '../world/sculpt.js'

const { sin, cos, PI } = Math
const wet = 0x2b0d0c,
  enamel = 0xe9d5aa,
  black = 0x1a1517

function stroke(m, path, r, dye) {
  m.curl(path, [0.004, r, r, 0.003], dye, 16, 7)
}
export function cantor(m) {
  const paint = (x, y, z) =>
    color(0xe7968d).multiplyScalar(0.88 + 0.11 * sin(x * 131 + y * 75) + 0.06 * cos(z * 180))
  // Deep palate, separate upper muzzle, chin and lower lip.
  m.oval([0, -0.15, -0.052], [0.204, 0.235, 0.206], paint, [0, 0, 0], 21)
  m.oval([0, 0.084, -0.033], [0.266, 0.25, 0.244], black, [], 22)
  m.oval([0, 0.091, 0.104], [0.228, 0.185, 0.167], paint, [0.28, 0, 0], 22)
  m.oval([0, 0.018, 0.225], [0.189, 0.103, 0.16], paint, [0.19, 0, 0], 23)
  m.oval([0, -0.091, 0.212], [0.19, 0.139, 0.093], wet, [-0.23, 0, 0], 25)
  m.oval([0, -0.178, 0.183], [0.164, 0.059, 0.138], 0xb65a49, [0.14, 0, 0], 24)
  m.oval([0, -0.162, 0.245], [0.137, 0.05, 0.084], 0x671d1d, [0.17, 0, 0], 24)
  m.curl(
    [
      [-0.19, -0.068, 0.216],
      [-0.133, -0.079, 0.334],
      [0, -0.04, 0.385],
      [0.133, -0.079, 0.334],
      [0.19, -0.068, 0.216],
    ],
    [0.005, 0.014, 0.019, 0.014, 0.005],
    0xa34539,
    22,
    8
  )
  m.curl(
    [
      [-0.189, -0.077, 0.212],
      [-0.119, -0.201, 0.287],
      [0, -0.22, 0.3],
      [0.119, -0.201, 0.287],
      [0.189, -0.077, 0.212],
    ],
    [0.006, 0.012, 0.016, 0.012, 0.006],
    paint,
    22,
    8
  )
  for (const s of [-1, 1]) {
    const x = s * 0.093
    m.oval([x, 0.122, 0.236], [0.057, 0.043, 0.027], 0x913e31, [0, 0.21 * s, -s * 0.24], 18)
    m.oval([x, 0.123, 0.252], [0.038, 0.026, 0.022], ivory, [], 14)
    m.oval([x - 0.004, 0.121, 0.27], [0.022, 0.023, 0.009], wet, [], 14)
    m.oval([x, 0.132, 0.278], [0.007, 0.006, 0.004], ivory, [], 8)
    stroke(
      m,
      [
        [0.021 * s, 0.164, 0.235],
        [0.082 * s, 0.163, 0.261],
        [0.147 * s, 0.181, 0.204],
      ],
      0.014,
      0x5a221b
    )
    m.rod([s * 0.085, -0.047, 0.359], [s * 0.087, -0.132, 0.35], 0.019, 0.002, enamel, 9)
    m.rod([s * 0.13, -0.168, 0.291], [s * 0.138, -0.12, 0.285], 0.013, 0.003, enamel, 8)
    m.oval([0.064 * s, 0.025, 0.366], [0.018, 0.008, 0.005], 0x7b2822, [], 11)
  }
  // The pearl and the two dark borders on the trailing cloth.
  const shade = (x, y, z) =>
    color(0xe5debe).multiplyScalar(0.91 + 0.07 * sin(33 * x + 7 * z) + 0.06 * cos(y * 41 + x * 67))
  m.oval([0, 0.307, -0.041], [0.366, 0.111, 0.324], shade, [0.18, 0, -0.138], 29)
  for (const [y, r, c] of [
    [0.231, 0.026, 0x676455],
    [0.288, 0.06, shade],
    [0.35, 0.018, 0xb6ad92],
  ]) {
    m.ring([0, y, -0.002], 0.302, r, c, [1.75, 0, -0.138], 37)
  }
  m.rod([0, 0.331, 0], [0, 0.451, 0], 0.017, 0.022, gold)
  m.oval([0, 0.48, 0], [0.052, 0.052, 0.052], 0x496779, [], 16)
  m.oval([-0.012, 0.504, 0.036], [0.012, 0.012, 0.012], ivory, [], 9)
  const edge = (t, a) => [
    sin(a) * (0.287 + 0.291 * t + 0.03 * sin(15 * a)),
    0.326 - 1.423 * t + 0.093 * cos(7 * a) * t * t,
    -0.03 - (0.29 + 0.248 * t) * cos(a) - 0.303 * t,
  ]
  rings(
    m,
    24,
    43,
    (i, a) => {
      const k = a / PI,
        t = i / 23
      const p = edge(t, (k < 1 ? k : 2 - k) * 3.72 - 1.86)
      if (k > 1) p[2] += 0.023
      return p
    },
    shade
  )
  for (const sign of [-1, 1]) {
    m.curl(
      Array.from({ length: 15 }, (_, i) => edge(i / 14, sign * 1.839)),
      [0.019, 0.033, 0.043, 0.011],
      0x526365,
      25,
      9
    )
  }
  // Bosch's thin pointed tongue is strung with glints like a rosary.
  const tongue = (t) => [-0.39 * t * t, -0.114 - 1.71 * t + 0.41 * t * t, 0.296 + 1.71 * t]
  m.curl(
    Array.from({ length: 12 }, (_, i) => tongue(i / 11)),
    [0.023, 0.017, 0.011, 0.004],
    0xa46039,
    27,
    8
  )
  for (let i = 1; i < 15; i++) {
    const p = tongue(i / 15)
    p[0] -= 0.014
    m.oval(p, [0.022, 0.022, 0.022], cream, [], 10)
  }
}

export function coif(m) {
  // The creature peering over the gambler wears two long leaf-shaped
  // panels edged with pearls, set asymmetrically round the forehead.
  for (const s of [-1, 1]) {
    const flap = (t, a) => [
      s * (0.1 + 0.57 * t),
      0.25 + t * (s > 0 ? 0.158 : -0.615) + 0.197 * sin(PI * t) * sin(a),
      0.032 + 0.155 * t + 0.056 * cos(a) * sin(PI * t),
    ]
    rings(m, 21, 18, (i, a) => flap(s > 0 ? i / 20 : 1 - i / 20, a), 0xe6d4b6)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 15; j++)
        m.oval(flap(j / 15, (side * PI) / 2), [0.016, 0.016, 0.016], ivory, [], 8)
    }
    for (let i = 1; i <= 4; i++)
      for (let j = 0; j < 3; j++) {
        const p = flap(i / 5, (j - 1) * 0.7)
        p[2] += 0.003
        m.oval(p, [0.012, 0.013, 0.009], ink, [], 7)
      }
    const tip = flap(1, 0)
    m.oval(tip, [0.045, 0.045, 0.045], gold)
    stroke(
      m,
      [tip, [tip[0] + s * 0.052, tip[1] - 0.16, 0.16], [tip[0], tip[1] - 0.42, 0.19]],
      0.009,
      cream
    )
  }
  m.oval([0, 0.267, -0.028], [0.268, 0.112, 0.24], 0xf0dabe, [], 21)
  for (let i = -5; i <= 5; i++)
    m.oval([i * 0.03, 0.21 + 0.002 * i * i, 0.181], [0.018, 0.018, 0.018], cream, [], 8)
}

export function cat(m) {
  const fur = (x, y, z) => color(0x231d17).multiplyScalar(0.83 + 0.24 * sin(x * 128 + z * 142))
  m.oval([0, -0.105, 0], [0.155, 0.219, 0.133], fur, [], 18)
  m.oval([0, 0.051, 0], [0.193, 0.193, 0.182], fur, [], 22)
  m.oval([0, -0.066, 0.143], [0.109, 0.095, 0.071], wet, [], 19)
  for (const s of [-1, 1]) {
    m.rod([0.097 * s, 0.124, -0.016], [0.166 * s, 0.252, -0.024], 0.087, 0.009, fur)
    m.oval([s * 0.08, 0.087, 0.147], [0.034, 0.024, 0.012], gold, [], 12)
    m.oval([s * 0.08, 0.087, 0.158], [0.009, 0.022, 0.006], black, [], 11)
    m.oval([s * 0.049, 0.013, 0.164], [0.061, 0.044, 0.071], fur, [], 16)
    m.rod([s * 0.063, -0.016, 0.214], [s * 0.052, -0.074, 0.213], 0.013, 0.002, ivory, 8)
    for (let i = -1; i <= 1; i++)
      stroke(
        m,
        [
          [s * 0.054, 0.012, 0.232],
          [s * 0.154, 0.012 + i * 0.023, 0.218],
          [s * 0.347, 0.013 + i * 0.043, 0.162],
        ],
        0.004,
        cream
      )
  }
  m.oval([0, 0.038, 0.225], [0.032, 0.019, 0.012], 0x916354, [], 12)
}
