import { Study, Model, ink, cream, gold, brown, teal, transplant } from './art.js'
import { base, X, Z } from './map.js'
import { TAU } from '../paint.js'
import { blade } from '../land.js'
import { radial } from '../forms.js'
const skin = 0xe3c996
function head(f, x, y, z, r, h, hair, len, side = 0) {
  f.egg(x, y, z, r, h, r, skin, 0, 0.99, 36)
  f.egg(x - side * 0.27 * r, y - 0.18 * h, z - 0.37 * r, r * 1.02, h * 1.02, r * 0.91, hair, 0, 0.73, 28)
  const r0 = f.world.r
  for (let j = 0; j < 31; j++) {
    const t = 0.5 * Math.PI + 0.9 * Math.PI * Math.cos(j * 7.25)
    const a = side > 0 ? Math.PI - t * 0.62 : side < 0 ? t * 0.62 : Math.PI * (j / 30)
    const dx = r * Math.cos(a),
      dz = -r * Math.sin(a)
    const l = len * r0(0.68, 1.09)
    f.line(
      [
        [x, y - h * 1.05, 0.61, z - r * 0.29],
        [x + dx * 0.86, y - h * 0.61, 1.43, z + dz],
        [x + dx, y + h * 0.11, 1.7, z + dz],
        [x + dx * 1.17, y + l * 0.61, 1.48, z + dz - r * 0.4],
        [x + dx * 1.28, y + l, 0.27, z + dz - r * 0.59],
      ],
      j % 4 ? hair : 0xa57835,
      0.68,
      6
    )
  }
  for (const s of [-1, 1]) f.egg(x + s * r * 0.96, y + 0.08 * h, z, 1.26, 2.73, 1.52, skin, 0, 0.7, 10)
  if (side) f.egg(x + side * r * 0.86, y + 1.3, z + r * 0.42, 2.12, 2.41, 2, skin, 0.27 * side, 0.96)
}
function digits(f, x, y, z, dx, dy, tint = skin, scale = 1) {
  f.egg(x, y, z, 4.1 * scale, 4.8 * scale, 2.51 * scale, tint, 0, 0.89, 14)
  for (let i = -2; i <= 2; i++) {
    const a = Math.atan2(dy, dx) + i * 0.12
    const d = (9 - Math.abs(i) * 1.45) * scale
    const bx = x - i * Math.sin(a) * 1.51 * scale,
      by = y + i * Math.cos(a) * 1.51 * scale
    f.line(
      [
        [bx, by, 0.89 * scale, z],
        [bx + Math.cos(a) * d * 0.67, by + Math.sin(a) * d * 0.67, 0.74 * scale, z + 1.11],
        [bx + Math.cos(a) * d, by + Math.sin(a) * d, 0.37 * scale, z + 0.69],
      ],
      tint,
      0.83,
      5
    )
  }
}
export function creation(w) {
  const f = new Study(w, 230, 830, 'Сотворение Евы', 232, 835),
    robe = 0xce8063
  f.cut(
    [
      [667, 228, 235, 2],
      [677, 211, 248, 16],
      [691, 209, 257, 21],
      [717, 214, 254, 17],
      [748, 209, 266, 23],
      [785, 212, 265, 19],
      [824, 205, 262, 25],
      [834, 218, 240, 9],
      [838, 226, 232, 2],
    ],
    robe,
    0.97,
    1
  )
  f.cut(
    [
      [677, 228, 244, 8, 10],
      [696, 209, 263, 19, 5],
      [727, 203, 255, 15, 10],
      [743, 208, 246, 9, 18],
      [758, 210, 221, 5, 16],
      [763, 214, 218, 2, 14],
    ],
    0xdd9675,
    0.95,
    1
  )
  f.egg(234, 687, 23, 3.04, 3.12, 1.79, gold)
  for (let j = 0; j < 8; j++) {
    f.line(
      [
        [214 + j * 5.2, 746, 1.67, 23],
        [216 + 4.55 * j, 780, 1.49, 24],
        [209 + j * 6.34, 824, 1.67, 23],
        [206 + j * 6.8, 830, 0.42, 23],
      ],
      j % 2 ? 0xad5645 : 0xe9ae94,
      0.81
    )
  }
  f.line(
    [
      [216, 688, 9, 1],
      [207, 709, 10, 5],
      [209, 734, 9, 18],
      [219, 716, 6, 27],
      [220, 703, 4, 29],
    ],
    0xe4a78c
  )
  f.line(
    [
      [251, 691, 10],
      [266, 707, 8, 2],
      [271, 728, 7, 9],
      [265, 738, 5, 14],
    ],
    robe
  )
  f.line(
    [
      [272, 733, 4.5, 13],
      [265, 742, 3, 16],
      [260, 745, 2, 17],
    ],
    skin
  )
  digits(f, 222, 703, 30, 0.15, -1, skin, 0.88)
  digits(f, 264, 742, 17, -0.45, 0.81)
  head(f, 229, 660, 4, 11.4, 14.7, 0x715020, 29)
  for (let j = 0; j < 16; j++) {
    const x = 227 + j * 0.76
    f.line(
      [
        [x, 665, 0.7, 12],
        [x - 0.77, 672, 1.14, 13],
        [x + 1, 680 - Math.abs(j - 7) * 0.83, 0.14, 12],
      ],
      0x654b34,
      0.93,
      5
    )
  }
  // Adam leans back on his extended arm. Both feet meet the hem.
  f.cut(
    [
      [722, 129, 135, 3],
      [734, 123, 146, 9],
      [748, 125, 151, 9],
      [769, 129, 152, 8],
      [789, 134, 163, 13],
      [802, 146, 158, 4],
    ],
    skin
  )
  head(f, 133, 723, 2, 10.34, 12.1, 0x745426, 18, 1)
  f.line(
    [
      [127, 739, 4.87, 5],
      [121, 763, 3.84, 8],
      [123, 791, 3.4, 9],
      [122, 810, 2.31, 12],
    ],
    skin
  )
  digits(f, 121, 812, 12, -1, 0.64)
  f.line(
    [
      [146, 743, 5, -5],
      [153, 769, 4.31, -6],
      [162, 780, 3.4, -5],
      [173, 786, 2.53, -3],
    ],
    skin
  )
  digits(f, 173, 786, -3, 0.6, 0.8)
  for (const j of [-1, 1]) {
    const d = j * 6
    f.line(
      [
        [145, 789, 9.76, d],
        [162, 794, 9.16, d],
        [182, 804 + j * 2.8, 6, d + 1],
        [199, 817 + j * 2.1, 5.42, d + 3],
        [216, 831 + j * 2, 3.46, d + 4],
        [224, 833, 3.9, d + 4],
        [232, 831, 1, d + 3],
      ],
      skin
    )
  }
  const eve = 0xeddab4
  f.cut(
    [
      [697, 310, 318, 5],
      [708, 302, 324, 10],
      [720, 299, 325, 11],
      [739, 297, 319, 9],
      [757, 294, 322, 14],
      [772, 300, 323, 12],
      [779, 309, 317, 3],
    ],
    eve
  )
  head(f, 315, 689, 3, 10.81, 13.38, 0xb2853d, 72, -1)
  f.line(
    [
      [304, 714, 5.22, 0],
      [289, 727, 4.02, 4],
      [277, 732, 3.35, 8],
      [264, 734, 2.1, 13],
    ],
    eve
  )
  digits(f, 264, 734, 13, -1, -0.35, eve)
  f.line(
    [
      [324, 714, 5.33, 4],
      [329, 735, 4.64, 6],
      [329, 754, 3.1, 9],
      [329, 767, 2.29, 9],
    ],
    eve
  )
  digits(f, 329, 768, 9, 0.16, 1, eve)
  for (const j of [-1, 1]) {
    const d = j * 7
    f.line(
      [
        [310, 757, 10.1, d],
        [307, 775, 8.31, d],
        [312, 797 + j * 4, 6.08, d],
        [326, 805 + j * 3, 5.88, d - 2],
        [343, 819 + j * 3, 3.42, d - 4],
        [344, 827 + j * 3, 3.56, d - 4],
        [340, 835 + j * 2, 1.42, d - 5],
      ],
      eve
    )
  }
  const s = 0.044
  const o = f.place(s, 0, 0.0)
  for (const x of [137, 166, 191, 230, 307, 328])
    w.block(o.position.x + (x - 232) * s, o.position.z, x === 230 ? 1.22 : 0.57)
  w.animate.push((t) => (o.scale.y = s * (1 + 0.0027 * Math.sin(t * 1.6))))
  tree(w)
}
function tree(w) {
  const m = new Model(w, 78, 814, 'Драконово дерево'),
    bark = 0x968057
  m.curl(
    [
      [0, -0.46, 0],
      [0.34, 3, 0],
      [0, 8, 0],
      [0.18, 10, 0],
    ],
    [0.8, 0.55, 0.47, 0.15],
    bark,
    25,
    15
  )
  radial(12, (dx, dz, a, i) => {
    const h = w.r(7.06, 13.56),
      d = w.r(1.26, 4.15),
      x = dx * d,
      z = dz * d
    m.curl(
      [
        [0, 4 + i * 0.23, 0],
        [x * 0.46, 6 + i * 0.14, z * 0.56],
        [x * 0.94, h - 2, z * 0.94],
        [x, h, z],
      ],
      [0.45, 0.44, 0.32, 0.23],
      bark,
      17,
      11
    )
    radial(13, (u, v, b) =>
      blade(
        m,
        x,
        h,
        z,
        b,
        w.r(0.6, 2.16),
        0.229,
        w.r(0.6, 1.78),
        w.r() > 0.5 ? 0x82862f : 0x657522,
        0.024
      )
    )
    m.curl(
      [
        [x, h, z],
        [x + 0.36, h + 1.26, z],
        [x + 0.5, h + 2.32, z + 0.45],
      ],
      [0.061, 0.04, 0.014],
      gold
    )
    for (let k = 0; k < 9; k++)
      m.oval(
        [x + 0.4 + w.r(-0.21, 0.21), h + 1.39 + k * 0.09, z + 0.4],
        [0.041, 0.071, 0.044],
        cream,
        [],
        6
      )
  })
  for (let j = 0; j < 3; j++) {
    const nodes = Array.from({ length: 38 }, (_, k) => [
      0.72 * Math.cos(k * 0.38 + j * 2),
      k * 0.213,
      0.72 * Math.sin(k * 0.38 + j * 2),
    ])
    m.curl(
      nodes,
      nodes.map(() => 0.031),
      0x475324,
      65,
      5
    )
    nodes.forEach(([x, y, z], i) => {
      m.oval(
        [x * 1.4, y, z * 1.4],
        [0.171, 0.205, 0.066],
        i % 3 ? 0x83912c : 0x586426,
        [0.46, i * 0.38, 0.5],
        8
      )
      if (i % 7 === 1)
        for (let k = 0; k < 21; k++)
          m.oval(
            [x * 1.48 + 0.124 * Math.cos(k * 2.4), y - k * 0.018, z * 1.48 + 0.126 * Math.sin(k * 2.4)],
            [0.074, 0.091, 0.082],
            0x492326,
            [],
            7
          )
    })
  }
  m.place(0.94, 0, 0.68)
}
