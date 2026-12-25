import { color } from '../paint.js'
import { skinCage } from './anatomy.js'
import { bind } from './rig.js'
import { rings, sweep } from './sculpt.js'

// Coordinates follow the painted study. The depth of the palm and the
// foreshortening of the thumb are independent of the direction in the panel.
export function palm(f, [x, y, z], angle, d, tint, gesture = 'relax') {
  const ax = Math.cos(angle),
    ay = Math.sin(angle)
  const point = (u, v, h) => f.p(x + ax * u - ay * d * v, y + ay * u + ax * d * v, z + h)
  // Roll the carpus into the heel of the hand, including bent wrists.
  f.oval(point(0.14, 0, 0.04), [2.31, 2.48, 2.19], tint, [], 24)
  const warm = color(tint).lerp(color(0xc17252), 0.19)
  const knuckle = () => warm
  sweep(
    f,
    [
      [-2, 0, 0, 1.96, 1.72],
      [0.6, 0, 0, 2.46, 1.82],
      [3.4, 0.1, 0.21, 3.48, 1.58],
      [5, 0.1, 0.31, 3.37, 1.27],
      [6.1, 0, 0.38, 2.7, 0.96],
      [6.8, 0, 0.41, 0.61, 0.27],
    ].map(([a, b, c, r, t]) => [...point(a, b, c), r, t]),
    knuckle,
    18
  )
  for (let j = 0; j < 4; j++) {
    const k = j - 1.5,
      long = [6.67, 7.24, 6.39, 5.04][j]
    const fold = gesture === 'bless' && j >= 2 ? 1 : gesture === 'hold' ? 0.84 : 0
    const path = (t) =>
      point(
        5.34 + long * t * (1 - 0.747 * fold * t),
        k * (1.61 + t * (gesture === 'rest' ? 0.92 : 0.46)),
        0.26 + (fold ? fold * 4.09 : 1.04) * t * t + 0.34 * Math.sin(t * 4 + j * 0.36)
      )
    sweep(
      f,
      [
        [0, 0.872],
        [0.23, 0.797],
        [0.49, 0.752],
        [0.54, 0.791],
        [0.72, 0.649],
        [0.87, 0.61],
        [0.96, 0.501],
        [1, 0.13],
      ].map(([t, r]) => [...path(t), r, r * 0.91]),
      knuckle,
      10
    )
    if (!fold)
      f.oval(
        path(0.843).map((q, i) => (i === 2 ? q + 0.479 : q)),
        [0.371, 0.74, 0.121],
        0xf4d6b2,
        [0.18, 0, Math.PI / 2 - angle],
        11
      )
  }
  f.curl(
    [
      point(0.7, -1.073, 0),
      point(2.07, -2.89, 0.29),
      point(4.51, -4.1, 0.9),
      point(gesture === 'hold' ? 7.63 : 6.1, -4.92, 1.96),
    ],
    [1.47, 1.26, 0.981, 0.404],
    knuckle,
    18,
    12
  )
}
function foot(f, eve, d, tint) {
  const x = eve ? 341 + d * 2 : 215,
    y = eve ? 818 + d * 2 : 829 - d * 2,
    z = eve ? d * 6 - 4 : 4 - d * 6.9
  const angle = eve ? 1.37 : -0.07
  const q = (u, v, h) =>
    f.p(
      x + Math.cos(angle) * u - Math.sin(angle) * v,
      y + Math.sin(angle) * u + Math.cos(angle) * v,
      z + h
    )
  const pad = () => color(tint).lerp(color(0xc56c44), 0.133)
  sweep(
    f,
    [
      [-2, 0, 2.94, 2.9],
      [0.4, 1.23, 3.7, 3.02],
      [3, 1.71, 3.74, 3.07],
      [5.3, 1.03, 2.83, 3.42],
      [9.64, 0.91, 2.32, 4.33],
      [11.55, 0.79, 1.79, 4.23],
      [12.67, 0.71, 0.69, 3.41],
      [12.99, 0.69, 0.04, 0.17],
    ].map(([u, v, a, b]) => [...q(u, v, 0), a, b]),
    pad,
    18
  )
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * d * 1.51,
      t = 16.6 - 0.62 * i
    f.curl(
      [q(10.22, 0.66, z), q(12.71, 0.61, z), q(t - 0.51, 0.11, z * 1.03), q(t, 0.19, z * 1.02)],
      [1.02, 0.981, 0.944, 0.34].map((v) => v * (1 - 0.08 * i)),
      pad,
      14,
      9
    )
  }
}
const bell = (x) => Math.exp(-x * x)
export function sitter(f, eve, tint) {
  // A single subdivision cage from the neck to the wrists and ankles.
  // Turn the hip across the profile, then let the shoulders unwind.
  const rows = eve
    ? [
        [759, 309, 16, 12],
        [754, 308, 16, 13],
        [748, 308, 15, 12],
        [743, 308, 13.5, 11],
        [738, 309, 12.3, 10],
        [734, 310, 12, 9.58],
        [730, 311, 12.53, 10],
        [727, 312, 13.47, 10.5],
        [723, 312, 14.34, 10.71],
        [720, 313, 15, 10.16],
        [716, 313, 16, 9.95],
        [713, 313, 16.22, 9.43],
        [710, 313, 14.1, 8],
        [707, 314, 10.48, 7.28],
        [705, 314, 7.61, 6.1],
        [701, 314, 5.81, 5.8],
        [695, 315, 5.79, 5.08],
      ]
    : [
        [787, 147, 16.54, 13.18],
        [782, 146, 16.78, 12.3],
        [777, 144, 15, 11],
        [771, 142, 13.7, 10.78],
        [767, 141, 13.29, 10.49],
        [762, 140, 13.71, 10],
        [758, 139, 14.94, 10.43],
        [754, 138, 15.41, 10.9],
        [750, 137, 16.34, 11],
        [746, 137, 16.71, 11.27],
        [743, 136, 17.53, 10.58],
        [740, 136, 17.79, 9.81],
        [737, 135, 15.2, 8.91],
        [735, 134, 11.63, 7.37],
        [733, 134, 7.95, 6.27],
        [729, 134, 5.89, 6.19],
        [724, 133, 5.76, 5.97],
      ]
  const section = (j, side, front, dy = 0) => {
    const [y, x] = rows[j],
      a = (eve ? -1 : 1) * (1.25 - 0.042 * j)
    return f.p(
      x + side * Math.cos(a) + front * Math.sin(a),
      y + dy,
      front * Math.cos(a) - side * Math.sin(a)
    )
  }
  const trunk = rings(
    f,
    rows.length,
    24,
    (j, a) => {
      const [, , w, h] = rows[j],
        v = Math.sin(a),
        b = Math.cos(a),
        k = Math.abs(v)
      const collar = 0.97 * bell((j - 11.91 - k * 0.9) / 0.58)
      const ribs =
        bell((j - 8.61) / 1.77) * ((eve ? 2.7 : 1.36) * bell((k - 0.48) / 0.31) - 0.91 * bell(k / 0.129))
      const back = 1.3 * bell((k - 0.47) / 0.31) * bell((j - 10) / 2.1) - 1.22 * bell(k / 0.148)
      return section(j, w * v, b * (h + (b > 0 ? collar + ribs + 1.34 * bell((j - 3) / 1.9) : back)))
    },
    tint
  )
  bind(trunk, 0)
  const limbs = [],
    saddle = [
      [0, 10],
      [5.61, 8.63],
      [9.74, 3],
      [10.71, -3],
      [6.7, -9],
      [1, -12],
    ].map(([dy, z]) => section(0, 0, z, dy))
  for (const d of [-1, 1]) {
    const leg = eve
      ? [
          [309 + 3 * d, 758, 7 * d, 8, 8],
          [308 + 3 * d, 766, 7 * d, 9.74, 7.67],
          [307 + 3 * d, 774, 7 * d, 8.4, 7.27],
          [308 + 3 * d, 786, 7 * d, 6.71, 6.33],
          [310 + 3 * d, 794 + 2 * d, 7 * d, 5.39, 5.61],
          [312 + 3 * d, 798 + 2 * d, 7 * d, 5.82, 5.67],
          [315 + 3 * d, 800 + 2 * d, 7 * d, 5.42, 5.51],
          [320 + 2 * d, 802 + 2 * d, 6 * d, 5.26, 5.17],
          [326 + 2 * d, 805 + 2 * d, 6 * d - 2, 5.77, 5.32],
          [332 + 2 * d, 810 + 2 * d, 6 * d - 3, 4.74, 4.39],
          [339 + 2 * d, 815 + 2 * d, 6 * d - 4, 3.23, 3.31],
          [341 + 2 * d, 819 + 2 * d, 6 * d - 4, 3.17, 3.2],
        ]
      : [
          [147, 786, -7 * d, 10, 7.68],
          [154, 790, -7 * d, 10.47, 8.16],
          [162, 794, -7 * d, 9.54, 7.44],
          [173, 799 - 2 * d, -7 * d, 7.44, 6.52],
          [180, 803 - 2 * d, -7 * d, 5.91, 5.77],
          [184, 805 - 2 * d, -7 * d, 6.53, 5.84],
          [187, 808 - 2 * d, 1 - 7 * d, 5.43, 5.36],
          [192, 811 - 2 * d, 1 - 7 * d, 5.67, 5.21],
          [198, 815 - 2 * d, 2 - 7 * d, 6.02, 5.36],
          [203, 820 - 2 * d, 2 - 7 * d, 5.14, 4.27],
          [211, 826 - 2 * d, 3 - 7 * d, 3.32, 3.07],
          [216, 830 - 2 * d, 4 - 7 * d, 3.28, 3.2],
        ]
    const arm = eve
      ? d < 0
        ? [
            [303, 713, -6, 5.69],
            [300, 717, -5, 5.11],
            [294, 722, -3, 4.6],
            [290, 726, -1, 3.66],
            [288, 728, 1, 3.97],
            [285, 729, 4, 3.87],
            [280, 731, 12, 3.59],
            [276, 734, 18, 2.62],
            [272, 736, 22, 2.27],
          ]
        : [
            [324, 712, 9, 5.34],
            [327, 716, 10, 5.32],
            [329, 724, 10, 4.53],
            [330, 734, 10, 3.57],
            [330, 738, 10, 3.96],
            [330, 742, 10, 4.12],
            [329, 750, 11, 3.58],
            [329, 760, 11, 2.42],
            [329, 765, 11, 2.21],
          ]
      : d < 0
        ? [
            [123, 740, 10, 5.82],
            [121, 745, 11, 5.63],
            [121, 754, 12, 4.98],
            [121, 764, 13, 3.96],
            [121, 768, 13, 4.1],
            [122, 774, 13, 4.53],
            [123, 784, 13, 3.63],
            [123, 800, 13, 2.44],
            [122, 809, 13, 2.32],
          ]
        : [
            [148, 740, -11, 5.83],
            [150, 746, -12, 5.61],
            [151, 754, -12, 5.17],
            [153, 764, -12, 4.13],
            [154, 768, -11, 4.34],
            [157, 773, -10, 4.62],
            [163, 777, -9, 3.71],
            [168, 781, -6, 2.81],
            [172, 784, -4, 2.36],
          ]
    function part(rows, n) {
      return bind(
        sweep(
          f,
          rows.map(([x, y, z, r, h]) => [...f.p(x, y, z), r, h ?? r * 0.94]),
          tint,
          n
        ),
        0
      )
    }
    limbs.push(
      { g: part(leg, 18), n: 18, cut: 1, side: d, curve: saddle },
      { g: part(arm, 18), n: 18, cut: 0, port: d < 0 ? 0 : 1 }
    )
    foot(f, eve, d, tint)
    palm(
      f,
      arm.at(-1),
      eve ? (d < 0 ? 3.17 : 1.43) : d < 0 ? 2.54 : 0.86,
      d,
      tint,
      eve ? 'relax' : 'rest'
    )
  }
  const skin = skinCage(
    f,
    trunk,
    24,
    0,
    rows.length - 1,
    [
      [15, 6, 6, 7],
      [3, 6, 6, 7],
    ],
    limbs,
    (p, c) => {
      const y = f.oy - p.y,
        x = p.x + f.ox
      const shadow = 0.13 * bell((y - (eve ? 701 : 735)) / 5) + 0.064 * bell((y - (eve ? 767 : 797)) / 6)
      const rose = 0.103 * bell((y - (eve ? 797 : 804)) / 5) + 0.089 * bell((y - (eve ? 737 : 767)) / 5)
      c.multiplyScalar(1 - shadow + 0.028 * Math.cos(x * 0.36 + y * 0.14))
      c.y *= 1 - 0.62 * rose
      c.z *= 1 - rose
    }
  )
  // Keep the saddle in the same frame as the otherwise stationary figures.
  bind(skin, 0)
  f.surface(skin, 0.37)
}
