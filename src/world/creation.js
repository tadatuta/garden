import { rings, sweep } from './sculpt.js'
import * as T from 'three'
import { palm, sitter } from './sitters.js'
import { tableau } from './acting.js'
import { attach, assign } from './rig.js'
import { portrait } from './portrait.js'
import { Study, Model, cream, gold } from './art.js'
import { TAU, color } from '../paint.js'
import { blade } from '../land.js'
import { radial } from '../forms.js'
const skin = 0xe3c996
function head(f, x, y, z, r, h, hair, len, side = 0) {
  // Keep the tableau's seeded stream independent of the portrait detail.
  for (let j = 0; j < 31; j++) f.world.r()
  const pose =
    side > 0 ? [-0.28, 0.927, 0.119] : side < 0 ? [0.204, -0.994, -0.084] : [0.046, 0.139, 0.011]
  portrait(f, f.p(x, y, z + r * 0.13), side > 0 ? 1 : side < 0 ? 2 : 0, pose, {
    size: h,
    skin: side < 0 ? 0xf0d7b5 : skin,
    wig: hair,
    length: len / h - 0.16,
    hero: true,
    beard: !side,
  })
}
function vestment(f) {
  const silk = 0xe09b80,
    rose = 0xbe5f4f,
    flax = 0xf6c59b,
    gilt = 0xe4ae53
  const path = new T.CatmullRomCurve3(
    [
      [230, 669, 6],
      [230, 679, 13],
      [233, 688, 19.4],
      [235, 702, 19],
      [236, 719, 16.8],
      [236, 732, 18],
      [236, 759, 19.87],
      [235, 792, 21.53],
      [232, 823, 25.9],
      [232, 831, 25],
    ].map((v) => new T.Vector3(...v))
  )
  const pleat = (a, t) => {
    const spread = Math.sin(a * 3 - t * 3.3) * 0.38
    const ridge = a * 12 + Math.sin(t * 3 + a) * 1.72 + spread
    return (
      (Math.cos(ridge) + 0.34 * Math.sin(2 * ridge + 0.73) + 0.43 * Math.sin(19 * a + 5 * t + spread)) *
      (0.54 + 1.33 * t)
    )
  }
  const hem = (t, a) => {
    const { x, y, z: r } = path.getPointAt(t),
      k = pleat(a, t)
    const pull = 6.3 * Math.sin(2 * a + 0.3) + 2.4 * Math.cos(5 * a)
    return f.p(
      x + Math.sin(a) * (r * 1.276 + k),
      y + pull * t ** 3 + 1.26 * k * t * t,
      (r + 1.38 * k) * Math.cos(a) + 0.87
    )
  }
  const gown = rings(
    f,
    93,
    132,
    (j, a) => hem(j / 92, a),
    (x, y, z, i) => {
      const a = ((i % 132) / 132) * TAU,
        t = Math.floor(i / 132) / 92
      return color(silk)
        .lerp(color(rose), 0.29 + 0.21 * Math.sin(a + 1.16))
        .multiplyScalar(1 + 0.077 * pleat(a, t) + 0.018 * Math.sin(y * 3.61))
    }
  )
  f.surface(gown, 0.62)
  // The edge follows the actual pleat profile, including the return at the back.
  for (const t of [0.978, 0.992]) {
    const seam = Array.from({ length: 165 }, (_, i) => hem(t, (i / 164) * TAU))
    f.curl(seam, [0.38, 0.37], t > 0.98 ? flax : gilt, 282, 7)
  }
  // Crossed mantle gathered at the hip. Each row is a strip of draped
  // fabric between two seams, with the lower edge hanging in a catenary.
  function sash(curves, dye) {
    const [top, bottom] = curves.map((c) => new T.CatmullRomCurve3(c.map((v) => new T.Vector3(...v))))
    const point = (t, u) => {
      const p = top.getPoint(t).lerp(bottom.getPoint(t), u)
      const fall = Math.sin(t * Math.PI)
      p.y += fall * (3.8 * u + 1.72 * Math.sin(4 * u + t * 3))
      p.z +=
        fall *
        (1.04 * Math.cos(11 * u + 3 * t) + 1.92 * Math.sin(u * 6 + t) + 0.43 * Math.sin(u * 27 - t * 8))
      return f.p(p.x, p.y, p.z)
    }
    const g = new T.PlaneGeometry(1, 1, 62, 31)
    const p = g.attributes.position
    for (let j = 0; j <= 31; j++)
      for (let i = 0; i <= 62; i++) p.setXYZ(j * 63 + i, ...point(i / 62, j / 31))
    g.computeVertexNormals()
    f.surface(
      f.ink(g, (x, y, z, i) =>
        color(dye).multiplyScalar(
          0.936 + 0.093 * Math.cos((11 * Math.floor(i / 63)) / 31 + (3 * (i % 63)) / 62)
        )
      ),
      0.55
    )
    for (const u of [0, 0.93, 1]) {
      const edge = Array.from({ length: 51 }, (_, i) => point(i / 50, u))
      f.curl(
        edge,
        [0.31, u === 0.93 ? 0.262 : 0.66, 0.31],
        u === 0.93 ? gilt : u === 1 ? rose : flax,
        84,
        8
      )
    }
  }
  sash(
    [
      [
        [206, 731, 8],
        [217, 729, 18],
        [236, 722, 23],
        [248, 715, 19],
        [252, 712, 8],
      ],
      [
        [209, 749, 14],
        [219, 752, 20],
        [235, 746, 24],
        [249, 729, 19],
        [253, 718, 9],
      ],
    ],
    0xe8af93
  )
  sash(
    [
      [
        [227, 674, 9],
        [240, 676, 13],
        [255, 682, 10],
        [262, 695, 7],
        [267, 707, 4],
      ],
      [
        [219, 682, 13],
        [234, 687, 21],
        [249, 701, 19],
        [258, 709, 12],
        [268, 714, 6],
      ],
    ],
    0xb2594c
  )
  for (const d of [-1, 1]) {
    const stations =
      d < 0
        ? [
            [216, 686, 3, 10],
            [210, 696, 6, 11.24],
            [206, 707, 9, 10.41],
            [205, 719, 13, 10.9],
            [207, 727, 16, 12.54],
            [211, 728, 20, 11.76],
            [216, 721, 25, 9.77],
            [219, 714, 28, 7.91],
            [221, 708, 29, 7.24],
          ]
        : [
            [249, 688, 3, 9.6],
            [259, 697, 3, 10.1],
            [265, 706, 5, 9.39],
            [269, 715, 7, 8.93],
            [271, 725, 10, 10.71],
            [270, 729, 13, 9.77],
            [269, 732, 17, 8.3],
          ]
    const sections = stations.map(([x, y, z, r]) => [...f.p(x, y, z), r])
    const cloth = sweep(f, sections, d < 0 ? silk : rose, 36)
    const p = cloth.attributes.position
    for (let j = 0; j < p.count; j++) {
      const [cx, cy, cz] = sections[Math.floor(j / 36)],
        k = 1 + 0.074 * Math.cos((j * TAU * 7) / 36 + 0.3 * Math.floor(j / 36))
      p.setXYZ(j, cx + (p.getX(j) - cx) * k, cy + (p.getY(j) - cy) * k, cz + (p.getZ(j) - cz) * k)
    }
    cloth.computeVertexNormals()
    f.surface(cloth, 0.38)
    const edge = Array.from({ length: 37 }, (_, i) =>
      new T.Vector3().fromBufferAttribute(p, p.count - 36 + (i % 36)).toArray()
    )
    f.curl(edge, [0.54, 0.61, 0.54], gilt, 74, 8)
    const wrist = d < 0 ? [222, 704, 30] : [266, 740, 19]
    const arm =
      d < 0
        ? [
            [219, 715, 28, 5.63],
            [221, 708, 29, 4.61],
            [222, 704, 30, 2.47],
          ]
        : [
            [271, 727, 13, 5.71],
            [269, 733, 17, 4.57],
            [266, 740, 19, 2.94],
          ]
    sweep(
      f,
      arm.map(([x, y, z, r]) => [...f.p(x, y, z), r]),
      skin,
      18
    )
    palm(f, wrist, d < 0 ? -1.38 : 2.032, d, skin, d < 0 ? 'bless' : 'hold')
  }
  f.oval(f.p(230, 672, 5), [6.94, 11, 7.3], skin, [], 30)
  f.oval(f.p(234, 687, 22), [3.48, 4.17, 1.64], gilt, [], 26)
  f.oval(f.p(234, 687, 23.3), [2.31, 2.9, 1.07], 0x6d2521, [], 28)
  f.oval(f.p(233.57, 686.08, 24.24), [0.73, 0.89, 0.17], 0xf5ac77, [], 16)
  radial(14, (x, y) =>
    f.oval(f.p(234 + 3 * x, 687 + 3.56 * y, 23.01), [0.371, 0.386, 0.393], flax, [], 9)
  )
}
export function creation(w) {
  const f = new Study(w, 230, 830, 'Сотворение Евы', 232, 835)
  vestment(f)
  head(f, 229, 660, 4, 11.4, 14.7, 0x715020, 29)
  sitter(f, false, skin)
  head(f, 133, 723, 2, 10.34, 12.1, 0x745426, 18, 1)
  sitter(f, true, 0xf0d7b5)
  head(f, 315, 689, 3, 10.81, 13.38, 0xb2853d, 72, -1)
  const s = 0.044
  assign(f, 0, 0)
  const o = f.place(s, 0, 0.0)
  o.material = w.creationPaint
  attach(w, o, tableau, { faces: f.faces })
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
