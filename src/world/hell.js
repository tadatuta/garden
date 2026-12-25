import { portrait } from './portrait.js'
import { attach, blink, drift, pivot } from './rig.js'
import { expression } from './acting.js'
import { Study, Model, brown, ivory, gold, cream, blue, teal, ink, coral } from './art.js'
import { person } from './people.js'
import { X, Z, base } from './map.js'
import { radial } from '../forms.js'
import { animal } from './fauna.js'
const ash = 0xbaa886,
  steel = 0x797c73
function ears(w) {
  const f = new Study(w, 1474, 369, 'Нож между ушами', 1491, 343)
  f.cut(
    [
      [274, 1579, 1581, 0.1],
      [280, 1535, 1572, 2],
      [294, 1491, 1555, 4],
      [309, 1461, 1527, 4],
      [318, 1474, 1490, 3],
    ],
    steel
  )
  for (const i of [-1, 1]) {
    const x = 1490 + i * 11,
      z = -i * 17
    f.egg(x, 300, z, 21, 32, 11, ash, -0.19)
    f.line(
      [
        [x + 4, 331, 4, z + 6],
        [x + 14, 315, 5, z + 8],
        [x + 16, 286, 4, z + 7],
        [x + 9, 270, 4, z + 3],
        [x - 13, 274, 3, z + 6],
        [x - 20, 293, 3, z + 5],
        [x - 17, 313, 2, z + 6],
      ],
      cream
    )
    f.line(
      [
        [x - 2, 317, 3, z + 10],
        [x - 3, 306, 3, z + 11],
        [x + 8, 290, 3, z + 12],
        [x + 5, 281, 2, z + 8],
      ],
      ash
    )
  }
  f.line(
    [
      [1453, 299, 1.5, 28],
      [1494, 283, 1.01, 6],
      [1514, 271, 0.31, -22],
    ],
    gold
  )
  const o = f.place(0.067, 0, 0, 4.28)
  w.animate.push((t) => (o.position.y = 4.28 + 0.195 * Math.sin(0.65 * t)))
}
function tavern(w) {
  const m = new Model(w, 1551, 524, 'Таверна внутри скорлупы')
  for (const j of [-1, 1]) {
    // Uneven splinters and veins run down both white trunks.
    for (let i = 0; i < 11; i++) {
      const t = i * 0.561,
        x = 0.523 * Math.cos(t),
        z = 0.552 * Math.sin(t)
      m.curl(
        [
          [4 * j + x, 0.27, z],
          [3.38 * j + x * 1.52, 4, z * 1.5],
          [3.77 * j + x, 6, z],
          [3.16 * j + x, 9, z],
          [2.95 * j + x * 0.16, 12, z * 0.4],
        ],
        [0.033, 0.047, 0.038, 0.061, 0.006],
        i % 3 ? ash : ivory,
        19,
        5
      )
    }
    for (let i = 0; i < 8; i++) {
      const h = 2.68 + i * 0.51
      m.curl(
        [
          [3.4 * j, h, 0],
          [(4.15 + i * 0.062) * j, h + 0.38, 0.32],
          [4.35 * j, h + 1.11, 0.87],
          [(5 + i * 0.17) * j, h + 2.55, 0.98],
        ],
        [0.228, 0.11, 0.044, 0.004],
        ash
      )
    }
    for (let k = 0; k < 6; k++) {
      const h = k * 0.087
      m.curl(
        [
          [4 * j - 3, 0.97 + h, 0],
          [4 * j - 2, 0.24 + h, 1.1],
          [4 * j, 0.06 + h, 1.52],
          [4 * j + 2, 0.29 + h, 1.21],
          [4 * j + 3, 0.98 + h, 0],
        ],
        [0.049, 0.091, 0.081, 0.084, 0.057],
        k % 2 ? brown : ink,
        23
      )
    }
    m.rod([-3.8 + j * 0.37, 0, 4.9], [-2.67 + j * 0.37, 9, 2.91], 0.051, 0.047, ash)
  }
  for (let k = 0; k < 23; k++) {
    const x = -3.8 + k * 0.049,
      y = 0.39 * k,
      z = 4.9 - 0.086 * k
    m.rod([x - 0.37, y, z], [x + 0.37, y, z], 0.041, 0.041, brown)
  }
  m.ring([1, 11.89, 0], 5.92, 0.051, ash)
  for (let k = 0; k < 29; k++) {
    const a = (k * 6.283) / 29
    const x = 3.11 * Math.cos(a) - 0.71,
      y = 7.98 + 2.13 * Math.sin(a)
    m.rod(
      [x, y, 3.03],
      [x + 0.44 * Math.sin(k * 9.2), y + 0.72 * Math.cos(k * 5), 3.56],
      0.24,
      0.003,
      ivory
    )
  }
  for (let i = 0; i < 6; i++) {
    const x = -2.12 + i * 0.62
    m.luminous(m.oval([x, 7.29, 3.7], [0.063, 0.126, 0.059], 0xffbe37))
  }
  m.box([-0.65, 7, 3.41], [4, 0.12, 0.61], brown)
  m.rod([-1.89, 10.66, 0], [-2.2, 15.07, 0], 0.043, 0.029, ink)
  m.box([-2.88, 14.02, 0.01], [1.39, 1.33, 0.041], ash)
  m.oval([-2.87, 14.01, 0.041], [0.29, 0.31, 0.05], coral)
  m.place(0.95, 0, 0, 0)
  for (let i = 0; i < 4; i++) person(w, 1525 + i * 9, 549, 0.77, 0.4 - i * 0.22, 'sit', i, 6.31)
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * Math.PI) / 10
    person(
      w,
      1563 + 57 * Math.sin(a),
      524 + 39 * Math.cos(a),
      0.87,
      a + 1.5,
      i % 2 ? 'open' : 'guard',
      i % 4,
      11.12
    )
  }
  // One volume from the nape to the eyelids. Keep the crown tucked
  // beneath the disk and let the eyes follow the procession at its foot.
  const face = new Model(w, 1596, 549, 'Лицо человека-дерева')
  portrait(face, [0, 0, 0], 1, [0.19, -0.11, -0.058], {
    hero: true,
    size: 1.73,
    skin: 0xe2d4b4,
    wig: 0x594637,
    length: 1.47,
  })
  const head = face.place(1, 0, 0, 9.45)
  head.material = w.flesh
  attach(
    w,
    head,
    (actor, t) => {
      const f = actor.faces[0],
        look = drift(t, 674, 0, 5.73)
      pivot(actor.b[f.slot], actor.b[0], [0, 0.76, 0], 0.018 * Math.sin(0.63 * t), 0.044 * look, 0)
      expression(actor.b, f, blink(t * 0.72, 674), 0.52 * look, -0.42, 0.16 * look, -0.16, 0.014)
    },
    { faces: face.faces }
  )
  for (let i = 0; i < 20; i++) {
    const u = w.r(1390, 1790),
      v = w.r(489, 614)
    if (Math.abs(u - 1551) < 109) continue
    const p = person(w, u, v, w.r(0.78, 1.24), w.r(0, 6), i % 2 ? 'bend' : 'open', 1, 0.01)
    const z = p.position.z
    w.animate.push((t) => {
      p.position.z = z + Math.sin(t * 0.47 + i) * 0.68
      p.rotation.z = 0.19 * Math.sin(t + i)
    })
  }
}
function king(w) {
  // Legs of the high chair enclose the suspended blue vessel.
  const u = 1718,
    v = 835
  const f = new Study(w, u, v, 'Птицеголовый князь на стуле', 1716, 844)
  for (const j of [-1, 1])
    for (const k of [-1, 1]) {
      const x = 1719 + j * 28
      f.line(
        [
          [x, 687, 3, k * 27],
          [x, 746, 2, k * 27],
          [x + j * 3, 845, 2.5, k * 29],
        ],
        gold
      )
    }
  f.egg(1718, 751, 0, 24, 31, 24, blue)
  f.cut(
    [
      [675, 1678, 1757, 38],
      [685, 1682, 1757, 38],
      [721, 1687, 1752, 32],
      [727, 1691, 1749, 29],
    ],
    gold
  )
  for (const y of [678, 683, 721]) f.ring(f.p(1719, y), y === 721 ? 33 : 38, 1.34, 0xe9be63)
  f.egg(1711, 685, 3, 22, 32, 17, blue, 0.36)
  f.line(
    [
      [1709, 697, 11],
      [1675, 700, 9, 12],
      [1669, 705, 8, 16],
      [1680, 747, 4, 19],
      [1686, 761, 4, 15],
    ],
    blue
  )
  f.line(
    [
      [1706, 694, 8, 17],
      [1671, 712, 9, 19],
      [1644, 759, 12, 19],
      [1606, 783, 17, 22],
      [1605, 816, 14, 24],
      [1586, 840, 19, 26],
    ],
    0xdeada0
  )
  f.line(
    [
      [1716, 664, 6, 8],
      [1737, 692, 5, 29],
      [1737, 704, 4, 32],
      [1703, 691, 3.5, 36],
    ],
    blue
  )
  f.line(
    [
      [1693, 661, 6],
      [1696, 679, 4, 21],
      [1708, 691, 3, 32],
    ],
    blue
  )
  f.egg(1697, 655, 5, 18, 14, 14, ash)
  f.line(
    [
      [1690, 657, 8, 11],
      [1672, 654, 6, 13],
      [1663, 658, 2, 15],
      [1657, 664, 0.3, 17],
    ],
    gold
  )
  f.egg(1710, 639, -3, 18, 17, 19, 0x322c1e, 0.72)
  f.line(
    [
      [1692, 638, 2, 13],
      [1708, 650, 2.3, 17],
      [1724, 656, 2, 9],
    ],
    ink
  )
  f.egg(1719, 622, 0, 3, 6, 3, gold)
  for (const j of [-1, 1]) {
    f.egg(1699, 652, 6 + 13 * j, 4.13, 4, 2.2, ink, 0, 0.54)
    f.egg(1700, 651, 6 + 15 * j, 0.9, 0.84, 0.81, ivory, 0, 0)
  }
  f.place(0.055, 0)
  for (const j of [-1, 1]) for (const k of [-1, 1]) w.block(X(u) + j * 1.59, Z(v) + k * 1.52, 0.19)
  person(w, 1681, 841, 1.24, -1.27, 'bend', 1, base(u, v) + 9.95, 1.57)
  for (let i = 0; i < 12; i++)
    person(
      w,
      i % 2 ? 1766 + w.r(-6, 8) : 1650 + w.r(-16, 13),
      815 + i * 4,
      1.43,
      w.r(-2, 2),
      ['sit', 'kneel', 'guard'][i % 3],
      i % 4
    )
}

function music(w) {
  // Lute, the wheel and keyboard of the hurdy-gurdy, drum and shawm.
  const m = new Study(w, 1540, 758, 'Колёсная лира', 1540, 763)
  m.cut(
    [
      [574, 1523, 1557, 7],
      [582, 1504, 1573, 14],
      [633, 1506, 1576, 19],
      [681, 1509, 1571, 16],
      [715, 1527, 1558, 12],
      [742, 1531, 1557, 7],
    ],
    0xc58c53
  )
  m.egg(1543, 747, 1, 19, 16, 9, 0xdeaa67)
  m.box(m.p(1541, 659, 18), [19, 132, 11], 0xba8349)
  m.egg(1542, 612, 26, 18, 18, 7, 0xca945b)
  for (let k = 0; k < 23; k++) {
    if (k < 12) m.box(m.p(1534, 631 + 6 * k, 24), [9, 2.7, 4], k % 4 ? cream : brown)
    m.rod(m.p(1538 + k * 0.43, 577, 25), m.p(1538 + k * 0.43, 731, 25), 0.119, 0.119, ivory, 5)
  }
  for (const i of [-1, 1]) {
    m.line(
      [
        [1541 + i * 20, 586, 1.2, 15],
        [1541 + i * 24, 590, 1.6, 14],
        [1541 + i * 22, 594, 1, 16],
        [1541 + i * 20, 591, 0.35, 16],
      ],
      ink,
      0
    )
    m.line(
      [
        [1541 + i * 7, 692, 1.61, 14],
        [1541 + i * 11, 721, 2, 14],
        [1541 + i * 18, 747, 1, 13],
      ],
      gold
    )
  }
  m.place(0.055, -0.147, 30)
  const b = new Model(w, 1414, 757, 'Лютня с раскрытой книгой')
  b.oval([0, 2.17, 0], [1.79, 2.78, 1.26], 0xb58240, [0, 0, -0.24], 32)
  b.oval([0, 2.29, 1.16], [1.51, 2.46, 0.217], 0xd4a04e, [0, 0, -0.24], 26)
  b.oval([0.23, 2.76, 1.37], [0.46, 0.51, 0.04], ink)
  b.ring([0.23, 2.76, 1.41], 0.493, 0.066, gold, [0, 0, 0])
  b.box([1.42, 6.39, 1.13], [0.53, 6.24, 0.41], brown, [0, 0, -0.296])
  for (let j = 0; j < 10; j++) {
    b.rod([-0.58 + j * 0.052, 0.82, 1.49], [2.03 + j * 0.052, 9.23, 1.48], 0.011, 0.011, cream, 5)
    b.rod(
      [1.47 + j * 0.057, 7.78 + j * 0.16, 1.11],
      [2.36 + j * 0.057, 7.78 + j * 0.16, 1.11],
      0.041,
      0.078,
      ink
    )
  }
  b.box([-0.21, 0.1, 2.42], [3.24, 0.172, 2.2], brown)
  b.wash(b.box([-0.21, 0.205, 2.45], [3.06, 0.064, 2.15], ivory, [0.3, 0, 0]), [1396, 747, 41, 22])
  b.place(1, 0.1, 1.44)
  const drum = new Model(w, 1594, 759, 'Барабан и шалмей')
  drum.rod([0, 1, 1], [0, 1, -1.63], 1, 1, teal, 23)
  for (const z of [1.01, -1.64]) {
    drum.rod([0, 1, z], [0, 1, z + 0.031], 0.96, 0.96, ivory, 23)
    drum.ring([0, 1, z], 0.99, 0.063, gold, [0, 0, 0])
  }
  radial(13, (dx, dz, a) =>
    drum.rod([dx, 1 + dz, 1], [Math.sin(a + 0.28), 1 + Math.cos(a + 0.28), -1.66], 0.023, 0.023, brown)
  )
  drum.rod([-1.31, 0, 0.31], [3.15, 6, 0.23], 0.084, 0.278, gold)
  drum.rod([3.15, 6, 0.23], [4.15, 7.41, 0.18], 0.281, 0.92, gold)
  drum.rod([4.15, 7.41, 0.18], [4.19, 7.44, 0.18], 0.871, 0.87, ink)
  for (let i = 0; i < 7; i++) drum.oval([i * 0.271, 1.81 + i * 0.36, 0.423], [0.064, 0.063, 0.056], ink)
  drum.place(1.14, 0.31, 1)
  person(w, 1465, 733, 2.33, -0.35, 'lift', 1, base(1465, 733) + 2.94, 0, -0.35)
  person(w, 1542, 758, 1.64, 0, 'sit', 1, base(1540, 758) + 10.36)
  for (let i = 0; i < 29; i++) {
    const u = w.r(1390, 1620),
      v = w.r(660, 792)
    if (Math.abs(u - 1540) < 32 && Math.abs(v - 758) < 31) continue
    person(
      w,
      u,
      v,
      w.r(0.98, 1.62),
      w.r(-3, 3),
      ['bend', 'guard', 'sit', 'reach', 'kneel', 'open'][i % 6],
      i % 5
    )
  }
}
function gaming(w) {
  const m = new Model(w, 1483, 936, 'Опрокинутый стол')
  m.box([0, 1.56, 0], [8.15, 3.96, 0.31], brown, [0.34, 0, 0.27])
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      m.rod([3.21 * i, 1.81 + j * 1.33, -0.46], [3.29 * i, 2.5 + j * 1.33, -3.48], 0.16, 0.117, brown)
  m.place(1, 0.11, 1.5)
  for (const [u, v, h, s] of [
    [1518, 872, 4.41, 0.89],
    [1574, 941, 0, 1.12],
    [1435, 963, 0, 0.62],
  ]) {
    const d = new Model(w, u, v, 'Игральная кость')
    d.box([0, 0.5, 0], [1, 1, 1], ivory)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 2; i++) {
        d.oval([-0.24 + j * 0.24, 0.28 + 0.44 * i, 0.501], [0.073, 0.071, 0.011], ink, [], 9)
        if (j !== 1) d.oval([0.501, 0.27 + j * 0.24, 0.21 - i * 0.42], [0.014, 0.069, 0.069], ink, [], 9)
        if (!i) d.oval([-0.26 + 0.26 * j, 1.007, -0.26 + 0.26 * j], [0.072, 0.012, 0.068], ink, [], 9)
      }
    const die = d.place(s, 0.4, h ? 0 : 0.6, base(u, v) + h)
    if (h)
      w.animate.push((t) => {
        die.rotation.z = 0.23 * Math.sin(t)
        die.rotation.y = t * 0.19
      })
  }
  const pig = new Model(w, 1742, 949, 'Свинья в белом покрывале')
  animal(pig, 'boar', 0xd49073)
  pig.oval([1.09, 1.18, 0], [0.421, 0.392, 0.41], ivory)
  pig.oval([0.87, 1, 0], [0.282, 0.737, 0.579], ink, [0, 0, -0.31])
  pig.oval([0.657, 0.668, 0], [0.243, 0.757, 0.617], ivory, [0, 0, -0.42])
  pig.box([1.6, 0.64, -0.64], [1.12, 0.044, 0.72], cream, [-0.11, 0, 0.08])
  pig.place(1.47, 3.39, 1)
  person(w, 1696, 955, 1.88, 0.93, 'sit', 1)
  for (let i = 0; i < 24; i++) {
    const u = w.r(1391, 1661),
      v = w.r(838, 974)
    if (Math.abs(u - 1483) < 54 && v > 904) continue
    person(w, u, v, w.r(1.08, 1.65), w.r(-2, 2), ['guard', 'sit', 'lift', 'bend', 'kneel'][i % 5], i % 4)
  }
  for (let j = 0; j < 8; j++) {
    const u = w.r(1402, 1500),
      v = w.r(966, 997)
    const card = new Model(w, u, v, 'Карты')
    card.box([0, 0, 0], [0.81, 0.037, 1.13], ivory)
    radial(j + 1, (x, z) =>
      card.box([x * 0.207, 0.025, z * 0.247], [0.092, 0.024, 0.109], j % 2 ? ink : coral, [0, 0.785, 0])
    )
    card.place(1, j, 0, base(u, v) + 0.071)
  }
}
export function hell(w) {
  ears(w)
  tavern(w)
  music(w)
  king(w)
  gaming(w)
}
