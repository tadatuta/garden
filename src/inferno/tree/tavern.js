import { Model, brown, gold, ink, cream, ivory, coral } from '../../world/art.js'
import { sweep, placeParts } from '../../world/sculpt.js'
import { mount, resonator } from '../../world/chorus.js'
import { smallFlame } from '../../world/firelight.js'
import { color, TAU } from '../../paint.js'
import { tap } from './tap.js'
import { bag } from './bellows.js'
import { lip } from './lip.js'
import { vault } from './vault.js'
const ash = 0xbaa886
const pine = (x, y, z) =>
  color(0x976038).multiplyScalar(0.83 + 0.09 * Math.sin(y * 69 + x * 6) + 0.12 * Math.cos(43 * z + x * 3))
const wine = 0x882b20

// The opening in the egg is backed with umber. Its relief has to project
// past the rounded wall so that the faces and the candle wicks read from below.
function shell(m) {
  m.oval(
    [-0.661, 7.965, 3.418],
    [2.675, 1.734, 0.243],
    (x, y) => color(0x572d1c).multiplyScalar(0.189 + 0.774 * Math.exp(-(0.27 * x * x + (y - 7.85) ** 2))),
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
  for (let k = 0; k < 5; k++) {
    m.box([-4.253, 6.646, 2.794 + 0.298 * k], [3.55, 0.105, 0.296], pine)
    for (const x of [-5.81, -4.39])
      m.oval([x, 6.698, 2.79 + 0.298 * k], [0.021, 0.005, 0.023], ink, [], 7)
  }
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
  placeParts(m, start, [-3.542, 7.172, 3.317], [0, 0.51, 1.57])
  tap(m)
  for (let i = 0; i < 4; i++) {
    const x = -1.88 + i * 0.843
    const scale = [0.62, 0.48, 0.76, 0.55][i]
    const at = m.shapes.length
    const glaze = (x, y, z) =>
      color(i % 2 ? 0x794128 : 0xae7836).multiplyScalar(
        0.82 + 0.08 * Math.sin(16 * x + 4 * y) + 0.13 * Math.sin(y * 164)
      )
    m.lathe(
      [0, 0, 0],
      [
        [0, 0],
        [0.081, 0],
        [0.092, 0.009],
        [0.078, 0.022],
        [0.035, 0.037],
        [0.024, 0.066],
        [0.027, 0.095],
        [0.043, 0.109],
        [0.094, 0.138],
        [0.115, 0.191],
        [0.121, 0.261],
        [0.125, 0.268],
        [0.123, 0.274],
        [0.11, 0.274],
        [0.106, 0.253],
        [0.099, 0.19],
        [0.071, 0.149],
        [0, 0.129],
      ],
      glaze,
      32
    )
    m.ring([0, 0.265, 0], 0.122, 0.004, gold, undefined, 32)
    m.ring([0, 0.091, 0], 0.029, 0.005, gold)
    m.oval([0, 0.236, 0], [0.106, 0.006, 0.106], wine, [], 18)
    placeParts(m, at, [x, 7.17, 5.106], [0, 0, 0], [scale, scale, scale])
  }
}
function drones(w, body) {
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

// All dimensions in the Tree Man's frame. The seat and the floor under
// the heels share a plane. The tabletop clears the raised knees.
function supper(w, m) {
  const wood = (x, y, z) =>
    color(0x804528).multiplyScalar(
      0.89 + 0.086 * Math.sin(83 * z + 1.9 * Math.sin(3 * x)) + 0.103 * Math.sin(25 * z - x)
    )
  for (let j = 0; j < 9; j++) {
    const z = 3.354 + 0.268 * j
    m.box([-0.62, 6.316, z], [4.29, 0.192, 0.264], j % 2 ? 0x53311c : 0x61391e)
    for (const d of [-1, 1]) m.oval([-0.62 + d * 1.991, 6.411, z], [0.023, 0.008, 0.021], 0x876845, [], 6)
  }
  for (const d of [-1, 1]) {
    const x = -0.62 + d * 1.88
    m.rod([x, 6.41, 4.99], [x, 7.131, 4.99], 0.105, 0.073, 0x572d1c)
    for (const y of [6.49, 6.54, 6.95, 7.03]) m.ring([x, y, 4.99], 0.104, 0.017, brown, undefined, 12)
    m.rod([x, 6.14, 3.08], [x, 6.236, 5.69], 0.077, 0.113, 0x513525)
  }
  m.box([-0.62, 7.125, 5.072], [4.245, 0.087, 0.733], wood)
  m.box([-0.62, 7.094, 5.438], [4.262, 0.048, 0.019], 0xc08043)
  m.box([-0.198, 6.316, 5.748], [2.01, 0.192, 0.301], wood)
  m.box([-0.62, 6.298, 5.647], [4.36, 0.157, 0.061], brown)
  // Wax drips, wick and a small warm centre instead of a row of bulbs.
  for (const [i, [x, h, z]] of [
    [-1.375, 0.23, 5.118],
    [0.185, 0.145, 5.063],
  ].entries()) {
    const y = 7.17
    m.lathe(
      [x, y, z],
      [
        [0.01, 0],
        [0.118, 0],
        [0.121, 0.019],
        [0.069, 0.027],
        [0.052, 0.051],
        [0.046, 0.081],
      ],
      gold,
      18
    )
    m.rod([x, y + 0.055, z], [x, y + h + 0.059, z], 0.047, 0.042, cream, 16)
    for (let j = 0; j < 5; j++) {
      const a = j * 1.275
      m.oval(
        [x + 0.041 * Math.sin(a), y + h + 0.031 - 0.009 * j, z + 0.042 * Math.cos(a)],
        [0.009, 0.041 + 0.012 * j, 0.009],
        0xeac699,
        [],
        6
      )
    }
    m.rod([x, y + h + 0.05, z], [x + 0.008, y + h + 0.105, z], 0.007, 0.006, ink)
    const flame = new Model(w, 1551, 524, 'Огонь свечи')
    flame.luminous(flame.oval([0, 0.045, 0], [0.036, 0.069, 0.034], 0xffbe40, [], 10))
    flame.luminous(flame.rod([0, 0.061, 0], [0.016, 0.166, 0.009], 0.034, 0.001, 0xffde78))
    const o = flame.place(0.95, 0, 0, 0.95 * (y + h + 0.093))
    o.material = smallFlame(w, 0.166)
    o.position.x += 0.95 * x
    o.position.z += 0.95 * z
    w.animate.push((t) => {
      o.rotation.z = 0.085 * Math.sin(5 * t + 2 * i) + 0.029 * Math.sin(18.3 * t + i)
      o.scale.y = 0.92 + 0.082 * Math.cos(8.1 * t + i) + 0.047 * Math.sin(4.27 * t)
    })
  }

  // The central pale flask catches the candlelight. Its neck meets
  // the lifted fingers of the second guest, between the two wine cups.
  m.lathe(
    [-0.881, 7.17, 4.886],
    [
      [0.048, 0],
      [0.067, 0.017],
      [0.084, 0.076],
      [0.072, 0.129],
      [0.034, 0.194],
      [0.021, 0.241],
      [0.032, 0.266],
      [0.036, 0.275],
      [0.024, 0.281],
      [0.014, 0.253],
    ],
    ivory,
    24
  )
  m.ring([-0.881, 7.426, 4.886], 0.028, 0.005, gold)
  m.rod([-0.881, 7.442, 4.886], [-0.881, 7.474, 4.886], 0.018, 0.021, 0x8a5426)
  for (let k = 0; k < 17; k++) {
    const x = -0.232 + Math.sin(k * 11) * 0.275,
      z = 5.259 + 0.126 * Math.cos(k * 9.41)
    m.oval(
      [x, 7.181, z],
      [0.019 + 0.009 * Math.cos(k * 4), 0.011, 0.015],
      k % 3 ? 0xd7a965 : 0x9a581d,
      [0, k, 0],
      6
    )
  }
  m.rod([1.219, 6.117, 5.531], [0.402, 6.932, 5.433], 0.078, 0.003, ivory, 13)
  m.box([-0.62, 6.723, 4.22], [3.87, 0.085, 0.395], wood)
  for (const x of [-2.32, -0.62, 1.08]) m.box([x, 6.55, 4.22], [0.1, 0.29, 0.31], brown)
  m.lathe(
    [-4.222, 6.7, 3.62],
    [
      [0.085, 0],
      [0.143, 0.09],
      [0.128, 0.158],
      [0.063, 0.212],
      [0.083, 0.261],
      [0.06, 0.262],
      [0.04, 0.155],
    ],
    0xddb18a,
    21
  )
  m.curl(
    [
      [-4.26, 6.914, 3.672],
      [-4.327, 6.96, 3.746],
      [-4.367, 6.849, 3.775],
      [-4.284, 6.796, 3.705],
    ],
    [0.013, 0.016, 0.015, 0.014],
    ivory,
    15,
    8
  )
  m.ring([-4.222, 6.941, 3.62], 0.071, 0.008, gold)
}

function platform(world, f) {
  f.oval([0, 8.12, 0], [4.3, 3.44, 3.48], ivory, [0, 0, -0.15], 35)
  f.oval([-0.8, 7.87, 2.52], [3.41, 2.33, 0.959], 0x291e1d, [0, 0, -0.06], 29)
  f.box([-0.72, 6.19, 3.12], [5.11, 0.16, 1.13], 0x86502b)
  for (let j = 0; j < 7; j++) {
    const x = -2.47 + j * 0.59
    f.rod([x, 6.24, 3.24], [x, 6.98, 3.24], 0.072, 0.057, gold)
    f.oval([x, 7.13, 3.24], [0.067, 0.164, 0.064], 0xff8c24)
  }
  // The neck disappears into the hollow shell. The sole portrait lives in tavern().
  sweep(
    f,
    [
      [2.12, 8.1, 1.12, 0.59, 0.54],
      [2.66, 8.44, 2.04, 0.98, 0.97],
      [3.22, 8.99, 2.63, 0.95, 0.85],
      [3.61, 9.54, 2.97, 0.72, 0.79],
      [3.78, 9.91, 3.17, 0.36, 0.54],
    ],
    ivory,
    26
  )
  for (let i = -4; i <= 4; i++) {
    const q = i * 0.17
    f.curl(
      [
        [1.93 + q, 8.16, 2.35],
        [2.49 + q, 8.33, 2.84 - q * q * 0.41],
        [2.88 + q, 8.94, 3.39 - q * q * 0.46],
        [3.07 + q, 9.57, 3.34 - q * q * 0.49],
      ],
      [0.006, 0.024, 0.014, 0.002],
      i % 2 ? ash : 0xffebc8,
      14,
      6
    )
  }
  // Complete the curve beneath the jaw and bury the neck cut in shell.
  f.oval([3.74, 8.789, 3.249], [0.736, 0.521, 0.689], 0xe1cfab, [], 28)
  sweep(
    f,
    [
      [2.718, 8.414, 2.124, 0.91, 0.88],
      [3.39, 8.55, 2.941, 0.782, 0.79],
      [3.69, 8.754, 3.23, 0.753, 0.702],
      [3.783, 9.145, 3.25, 0.554, 0.58],
      [3.78, 9.47, 3.26, 0.534, 0.526],
    ],
    0xe1cfab,
    32,
    [1, 0, 0]
  )
  // Turned underside of the platter, recessed bead and projecting lip.
  f.lathe(
    [1, 11.38, 0],
    [
      [4.3, 0.06],
      [4.42, -0.054],
      [4.51, -0.07],
      [4.63, 0.03],
      [5.89, 0.03],
      [6.26, -0.068],
      [6.57, -0.015],
      [6.64, 0.049],
      [6.63, 0.173],
      [6.53, 0.212],
    ],
    ivory,
    128
  )
  for (const [r, y, c] of [
    [4.52, 11.337, ash],
    [6.22, 11.316, 0xaa8c62],
    [6.6, 11.39, ash],
  ])
    f.ring([1, y, 0], r, 0.041, c, undefined, 128)
  f.rod([1, 11.39, 0], [1, 11.72, 0], 6.61, 6.51, ivory, 48)
  f.ring([1, 11.7, 0], 6.55, 0.091, gold)
  bag(world, f)
}
export function tavern(w) {
  const m = new Model(w, 1551, 524, 'Таверна внутри скорлупы')
  const point = (i, d) => [-3.8 + d * 0.37 + (i * 0.79) / 17, (i * 6.55) / 17, 5.9 - (i * 1.69) / 17]
  for (const d of [-1, 1]) m.rod(point(0, d), point(17, d), 0.051, 0.047, ash)
  for (let i = 1; i <= 17; i++) m.rod(point(i, -1), point(i, 1), 0.041, 0.041, brown)
  platform(w, m)
  shell(m)
  vault(m)
  lip(m)
  supper(w, m)
  m.rod([-1.89, 10.66, 0], [-2.2, 15.07, 0], 0.043, 0.029, ink)
  m.box([-2.88, 14.02, 0.01], [1.39, 1.33, 0.041], ash)
  for (const side of [-1, 1]) {
    m.oval([-2.87, 14.01, 0.041 * side], [0.26, 0.29, 0.04], coral, [], 24)
    m.rod([-2.92, 14.2, 0.049 * side], [-3.341, 14.53, 0.049 * side], 0.084, 0.019, coral, 11)
    m.rod([-2.744, 14.19, 0.049 * side], [-2.561, 14.47, 0.049 * side], 0.058, 0.039, coral, 10)
  }
  drones(w, m.place(0.95, 0, 0, 0))
}
