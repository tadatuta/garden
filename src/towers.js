import { Forms, radial } from './forms.js'
import { clamp, color, fb, TAU } from './paint.js'
import { cascade } from './world/falls.js'
import { transplant } from './world/art.js'
import { riverGlass } from './world/riverGlass.js'
import { sweep } from './world/sculpt.js'

// Measured on a 700 x 1500 detail starting at (18200, 700) in the
// large reproduction. One scale throughout, including the two nozzles.
const y = (row) => (1384 - row) / 65
const ink = 0x182931,
  ivory = 0xf6dfae,
  russet = 0x8a3d28,
  scarlet = 0xb64020
function enamel(base, light, cx, width) {
  return (x, h, z) => {
    const band = (x - cx) / width + 0.29 + 0.092 * Math.sin(4.1 * h)
    const glaze = 0.16 + 0.16 * z + 0.1 * Math.cos(band * 6) + 0.095 * fb(x * 5, h * 3)
    return color(base).lerp(color(light), clamp(glaze + 0.57 * Math.exp(-band * band * 51)))
  }
}

function finial(f, x, row, size) {
  const p = (u, v, z = 0) => [x + (u * size) / 65, y(row + v * size), (z * size) / 65]
  const r = size / 65
  const spindle = (profile, c) =>
    f.lathe(
      [x, y(row), 0],
      profile.map(([a, b]) => [a * r, -b * r]),
      c,
      36
    )
  spindle(
    [
      [0, 0],
      [15, -8],
      [22, -31],
      [22, -51],
      [16, -62],
      [0, -68],
    ],
    enamel(0x25303a, 0xa1b3ab, x, 21 * r)
  )
  spindle(
    [
      [0, -32],
      [14, -51],
      [17, -66],
      [9, -110],
      [2, -156],
      [1, -201],
      [0, -209],
    ],
    enamel(scarlet, 0xffbe7d, x, 17 * r)
  )
  for (const d of [-1, 1]) {
    f.curl([p(d * 21, -65, 4), p(d * 14, -51, 13), p(0, -32, 21)], [1.3 * r, 2 * r, 0.3 * r], ink, 15)
    f.curl([p(0, -152), p(d * 18, -148), p(d * 29, -130)], [2.5 * r, 1.8 * r, 0.06 * r], russet, 19)
  }
  spindle(
    [
      [0, -200],
      [7, -207],
      [3, -215],
      [0, -232],
    ],
    enamel(0x95412c, 0xffcd91, x, 7 * r)
  )
  f.oval(p(-2, -207, 6), [1.6 * r, 2.8 * r, r], ivory, [], 9)
}
function colonnade(f) {
  // The dark intervals between the flutes are open all the way through.
  for (const d of [-1, 1]) {
    f.curl(
      [
        [0, y(958), 0],
        [d * 0.72, y(947), 0],
        [d * 1.22, y(911), 0],
        [d * 1.39, y(843), 0],
      ],
      [0.242, 0.227, 0.144, 0.009],
      enamel(0xc59667, 0xfff1cb, d * 0.78, 0.74),
      36,
      16
    )
  }
  f.oval([0, y(937), 0], [1.035, 0.4, 1.01], enamel(0xa97852, ivory, 0, 0.6), [], 32)
  radial(5, (a, b, angle, i) => {
    const x = 0.646 * a,
      z = 0.646 * b
    const base = y(929 - 10 * a * a)
    const marble = (u, h, v) => {
      const t = (u - x) * Math.cos(angle) - (v - z) * Math.sin(angle)
      const seam = Math.cos(t * 10 + 2.3 * h + 0.44 * Math.sin(6 * h))
      return color(i === 0 ? 0x355c75 : 0x143451).lerp(
        color(0x95bec9),
        clamp(0.21 + 0.19 * seam + 0.18 * fb(u * 5, h * 4) + 0.29 * Math.exp(-((t + 0.08) ** 2) * 440))
      )
    }
    f.lathe(
      [x, 0, z],
      [
        [0, base - 0.07],
        [0.295, base - 0.07],
        [0.31, base],
        [0.29, base + 0.056],
        [0.29, y(696)],
        [0.325, y(662)],
        [0, y(659)],
      ],
      marble,
      42
    )
    f.ring([x, base, z], 0.293, 0.022, ink)
  })
  f.lathe(
    [0, 0, 0],
    [
      [0, y(677)],
      [1.01, y(677)],
      [1.24, y(650)],
      [1.25, y(646)],
      [0, y(644)],
    ],
    enamel(ink, 0x9fbad0, 0, 1.26),
    60
  )
  f.ring([0, y(647), 0], 1.234, 0.018, 0xdcc292, undefined, 72)
}
// Small silhouettes at the very top are part of the fixed ornament.
// The two larger birds that react to the water live in scenes/rivers.
function crestBird(f, x, h, z, d, scale, back, wing, tail) {
  const at = (u, v, w = 0) => [x + d * u * scale, h + v * scale, z + w * scale]
  const ellipsoid = (u, v, w, a, b, c, tint, tilt) =>
    f.oval(at(u, v, w), [a * scale, b * scale, c * scale], tint, [0, 0, -d * tilt], 14)
  for (const k of [-1, 1]) {
    f.rod(
      at(-0.015, -0.025, k * 0.023),
      at(0, 0.141, k * 0.048),
      0.012 * scale,
      0.019 * scale,
      0x50372b,
      7
    )
  }
  ellipsoid(0, 0.158, 0, 0.109, 0.163, 0.109, back, 0.48)
  ellipsoid(0.084, 0.292, 0, 0.084, 0.089, 0.084, back, 0.4)
  for (const s of [-1, 1]) {
    ellipsoid(-0.042, 0.158, s * 0.078, 0.073, 0.146, 0.041, wing, 0.57)
    ellipsoid(0.107, 0.307, s * 0.068, 0.016, 0.016, 0.016, ink, 0)
    f.rod(
      at(-0.041, 0.142, s * 0.03),
      at(-0.16 - tail * 0.37, -tail, s * 0.014),
      0.041 * scale,
      0.01 * scale,
      wing,
      8
    )
  }
  f.rod(at(0.142, 0.289), at(0.284, 0.279), 0.031 * scale, 0.003 * scale, ink, 8)
}

function crown(f) {
  const p = (x, row, z = 0) => [x / 65, y(row), z / 65]
  f.lathe(
    [0, 0, 0],
    [
      [0, y(590)],
      [0.38, y(583)],
      [0.4, y(355)],
      [0.58, y(350)],
      [0.87, y(334)],
      [0, y(334)],
    ],
    enamel(0x11212c, 0xb3c6c8, 0, 0.39),
    56
  )
  f.oval(p(0, 593), [0.66, 0.98, 0.66], enamel(0xb87552, 0xffe6bf, 0, 0.63), [], 38)
  radial(4, (x, z) => {
    const spine = (d, h) => p(d * x, h, d * z)
    f.curl(
      [spine(10, 644), spine(47, 619), spine(50, 585), spine(32, 542)],
      [0.105, 0.19, 0.147, 0.1],
      enamel(0x9e432a, 0xffae7b, 0.69 * x, 0.19),
      28,
      13
    )
    f.oval(spine(32, 537), [0.19, 0.23, 0.19], 0xbb5229)
    f.rod(spine(32, 538), spine(29, 505), 0.197, 0.006, scarlet, 16)
  })
  for (const d of [-1, 1]) {
    const q = (x, row, z) => p(d * x, row, z)
    const glass = enamel(0x6c5650, 0xb9d1d0, d * 0.99, 0.37)
    sweep(
      f,
      [
        [54, 644, 3],
        [74, 625, 12],
        [89, 585, 21],
        [95, 532, 25],
        [89, 488, 21],
        [80, 456, 6],
      ].map(([x, h, r]) => [...q(x, h), r / 65]),
      glass,
      24
    )
    for (const k of [-1, 1]) {
      f.curl(
        [q(67, 633), q(88 + k * 17, 579, 13), q(94 + k * 19, 535, 15), q(83 + k * 12, 478, 12)],
        [0.003, 0.014, 0.009, 0.003],
        k === 1 ? 0xd4cbaa : 0x452b28,
        25,
        6
      )
    }
    f.curl([q(86, 463), q(65, 413), q(45, 383), q(40, 337)], [0.09, 0.136, 0.093, 0.055], 0xd6b99d)
    f.oval(
      q(72, 448),
      [0.3, 0.368, 0.277],
      enamel(0x88321f, 0xe48454, 1.1 * d, 0.28),
      [0, 0, -d * 0.32],
      24
    )
    for (const k of [-1, 0, 1])
      f.rod(
        q(73 + k * 11, 445, k === 0 ? 9 : 0),
        q(57 + k * 23, 408 + Math.abs(k) * 12, k === 0 ? 8 : 0),
        0.143,
        0.008,
        scarlet,
        12
      )
    f.curl(
      [q(52, 411), q(47, 391), q(39, 351), q(45, 308), q(67, 284), q(91, 305), q(82, 336)],
      [0.02, 0.13, 0.06, 0.035, 0.026, 0.02, 0.005],
      enamel(0x65402d, 0xf0c6a3, d * 0.74, 0.19),
      42,
      10
    )
  }
  f.lathe(
    [0, 0, 0],
    [
      [0, y(285)],
      [0.19, y(285)],
      [0.27, y(266)],
      [0.26, y(239)],
      [0.13, y(199)],
      [0.02, y(145)],
      [0.013, y(102)],
      [0, y(99)],
    ],
    enamel(0xb43b1b, 0xff9651, 0, 0.243),
    34
  )
  f.curl(
    [p(-49, 201), p(-32, 173), p(0, 165), p(31, 174), p(47, 199)],
    [0.002, 0.032, 0.05, 0.028, 0.002],
    0x6b2a22,
    30
  )
  f.lathe(
    [0, 0, 0],
    [
      [0, y(117)],
      [0.13, y(103)],
      [0.05, y(86)],
      [0, y(58)],
    ],
    enamel(0x5f3025, 0xf6a36e, 0, 0.12),
    24
  )
}
const outlet = 224 / 65,
  height = y(866),
  lip = outlet + 0.348
export function riverSpouts() {
  return [-1, 1].map((d) => [d, 0, lip, 4.33, height, d < 0 ? 0.082 : 0.068])
}

function arm(f, d) {
  const p = (x, row, z = 0) => [(x * d) / 65, y(row), z / 65]
  const cream = enamel(0xc09673, 0xffffdc, d * 2, 0.37)
  f.rod(p(39, 786), p(230, 870), 0.364, 0.119, cream, 30)
  f.rod(p(47, 987), p(224, 866), 0.288, 0.079, cream, 30)
  const stations = [
    [139, 775, 6],
    [137, 799, 12],
    [134, 846, 19],
    [142, 887, 27],
    [151, 938, 43],
    [149, 977, 47],
    [140, 1002, 37],
    [133, 1018, 11],
  ]
  sweep(
    f,
    stations.map(([x, row, r]) => [...p(x, row), r / 65, (r * 0.83) / 65]),
    enamel(0x963728, 0xfbaf7b, d * 2.23, 0.68),
    32
  )
  f.curl(
    [p(159, 961), p(169, 1019), p(186, 1057), p(d > 0 ? 229 : 203, d > 0 ? 1085 : 1075)],
    [0.27, 0.246, 0.15, 0.003],
    enamel(russet, 0xe17548, d * 2.7, 0.29),
    24,
    14
  )
  // The thin flared cups above the pale, crazed balls carry the red points.
  const x = (d * 137) / 65
  f.lathe(
    [x, 0, 0],
    [
      [0, y(720)],
      [0.21, y(708)],
      [0.49, y(703)],
      [0.731, y(684)],
      [0.725, y(681)],
      [0, y(686)],
    ],
    enamel(0x263446, 0xe3c9a1, x, 0.75),
    48
  )
  f.ring([x, y(683), 0], 0.721, 0.016, 0xcda178)
  finial(f, x, 687, 1)
  // A hollow bronze boss on a triangular brace. The water starts just
  // inside the rolled lip. Its throat is dark even when viewed upstream.
  const metal = enamel(0x342129, 0xb0a088, d * outlet, 0.36)
  f.oval([d * outlet, height, 0], [0.35, 0.412, 0.352], metal, [], 32)
  f.rod([d * (outlet + 0.28), height, 0], [d * lip, height, 0], 0.123, 0.112, ink, 24)
  f.ring([d * lip, height, 0], 0.107, 0.019, 0x775543, [0, Math.PI / 2, 0], 32)
}
export function fountainForms(world) {
  const { r } = world
  const f = new Forms()
  // Give the crown bead the old core's tessellation and pigment draws.
  // This preserves the towers stream without a hidden solid in the door.
  const glaze = enamel(0x5b3640, 0xd2a78e, 0, 0.43)
  f.oval(
    [0, y(309), 0],
    [0.435, 0.445, 0.43],
    (x, h, z) => glaze(x, h, z).multiplyScalar(1 + r(-0.052, 0.052)),
    [],
    52
  )
  riverGlass(f, world.cpu)
  // Hairlines on the reverse use the old crack sequence.
  for (let j = 0; j < 16; j++) {
    const a = TAU * (0.29 + (0.42 * j) / 15) + r(-0.045, 0.045)
    const path = []
    for (let k = 0; k < 13; k++) {
      const t = a + r(-0.026, 0.026),
        v = -0.47 + 0.125 * k
      const x = 3.7538 * Math.sin(t) * Math.cos(v)
      path.push([x, 168 / 65 + 3.7538 * Math.sin(v), 3.7538 * Math.cos(t) * Math.cos(v)])
    }
    f.curl(path, [0.001, 0.009, 0.003], 0x102739, 46, 5)
  }
  colonnade(f)
  for (const side of [-1, 1]) arm(f, side)
  crown(f)
  crestBird(f, -0.283, y(165), 0, -1, 0.92, 0x133852, 0x367779, 0.32)
  crestBird(f, 0.34, y(169), 0, 1, 0.78, 0x877967, 0x433828, 0.12)
  crestBird(f, 0.3, y(334), 0.58, -1, 1.18, 0x677028, 0x9d9737, 0.23)
  crestBird(f, 0.99, y(284), 0, 1, 1.29, 0x2a6054, 0x4e8a83, 0.45)
  crestBird(f, -1.49, y(684), 0.25, -1, 1.1, 0xa0775d, 0xd1b785, 0.26)
  crestBird(f, 1.58, y(684), 0.27, -1, 0.88, 0x744c2f, 0x996740, 0.2)
  return f
}
function fountain(world, impact) {
  const { scene, paint, block } = world
  const o = fountainForms(world).mesh(paint)
  o.name = 'Фонтан четырёх рек'
  o.position.z = -9
  scene.add(o)
  block(0, -9, 3.83)
  cascade(world, -9, riverSpouts(), impact)
}

// The sound handler is installed after the scene is constructed. Resolve
// it on the live world when the ripple begins, not on the transplanted copy.
export function riverFountain(w) {
  const impact = (...args) => w.pitSound?.(...args)
  return transplant(w, (local) => fountain(local, impact), 907, 313, 1.06, 0, -9)
}
