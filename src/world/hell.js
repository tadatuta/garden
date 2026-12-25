import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color } from '../paint.js'
import { placeParts } from './sculpt.js'
import { drones, huntsman, huntingCall, pilgrim, shell } from './revels.js'
import { frozenLake } from './ice.js'
import { cantor, drumShell, drummer, resonator, shawm, triangle } from './chorus.js'
import { prince } from './prince.js'
import { crank, strings, stringsAndKeys, rose } from './instruments.js'
import { portrait } from './portrait.js'
import { assign, attach, bind, blink, drift, pivot } from './rig.js'
import { expression } from './acting.js'
import { Study, Model, brown, ivory, gold, cream, ink, coral } from './art.js'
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
  shell(m)
  pilgrim(w)
  for (let i = 0; i < 6; i++) {
    const x = -2.12 + i * 0.62
    m.rod([x, 7.019, 4.001], [x, 7.261, 4.001], 0.052, 0.041, cream)
    m.luminous(m.oval([x, 7.328, 4.001], [0.063, 0.126, 0.059], 0xffbe37))
  }
  m.box([-0.65, 7, 4.079], [4, 0.12, 0.672], brown)
  m.box([-0.632, 6.375, 3.802], [3.597, 0.18, 0.621], brown)
  for (const d of [-1, 1])
    m.rod([-0.65 + d * 1.591, 6.311, 3.856], [-0.65 + d * 1.591, 6.954, 4.041], 0.099, 0.083, brown)
  m.rod([-1.89, 10.66, 0], [-2.2, 15.07, 0], 0.043, 0.029, ink)
  m.box([-2.88, 14.02, 0.01], [1.39, 1.33, 0.041], ash)
  m.oval([-2.87, 14.01, 0.041], [0.29, 0.31, 0.05], coral)
  drones(w, m.place(0.95, 0, 0, 0))
  for (let i = 0; i < 4; i++) person(w, 1528 + i * 9, 554, 1.114, 0.4 - i * 0.22, 'sit', i, 6.121)
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * Math.PI) / 10
    const dancer = person(
      w,
      1563 + 57 * Math.sin(a),
      524 + 39 * Math.cos(a),
      0.87,
      a + 1.5,
      i % 2 ? 'open' : 'guard',
      i % 4,
      11.14
    )
    // Opposite feet alternate around the pipes on the platter.
    const stride = { weight: 1, feet: [{}, {}] }
    dancer.actor.stride = stride
    // The flared chanter touches the platter inside the brass ridge.
    const radius = 5.96
    function dance(t) {
      const angle = a + 0.0986 * t,
        step = t * 1.747 + i * 0.443
      dancer.position.set(
        X(1551) + 0.95 + radius * Math.sin(angle),
        11.14,
        Z(524) + radius * Math.cos(angle)
      )
      dancer.rotation.y = angle + Math.PI / 2
      const phase = Math.PI * step
      stride.swing = Math.cos(phase) * 0.21
      stride.rise = -0.034 - 0.013 * Math.cos(2 * phase)
      stride.shift = -0.032 * Math.sin(phase)
      stride.twist = 0.095 * Math.cos(phase)
      stride.chest = -0.123 * Math.cos(phase)
      for (let j = 0; j < 2; j++) {
        const f = (step + j) % 2,
          foot = stride.feet[j]
        const air = Math.max(0, f - 1),
          lift = Math.sin(Math.PI * air)
        foot.x = 0
        foot.y = 0.117 * lift
        foot.pitch = lift * 0.29
        foot.z = 0.386 * (0.5 - f + 2 * air * air * (3 - 2 * air))
      }
    }
    dance(0)
    w.animate.push(dance)
  }
  // One volume from the nape to the eyelids. Keep the crown tucked
  // beneath the disk and let the eyes follow the procession at its foot.
  const face = new Model(w, 1596, 549, 'Лицо человека-дерева')
  portrait(face, [0, 0, 0], 1, [0.19, -0.11, -0.058], {
    hero: true,
    size: 1.73,
    skin: 0xe2d4b4,
    wig: 0x594637,
    length: 0.94,
  })
  // On the right panel the mouth and lids take the ivory of the shell.
  for (const g of face.shapes) {
    const c = g.attributes.color
    for (let i = 0; i < c.count; i++) {
      const y = 0.3 * c.getX(i) + 0.57 * c.getY(i) + 0.13 * c.getZ(i)
      c.setXYZ(i, 0.34 * c.getX(i) + 0.71 * y, 0.34 * c.getY(i) + 0.67 * y, 0.34 * c.getZ(i) + 0.586 * y)
    }
  }
  const head = face.place(1, 0, 0, 9.64)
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
export function king(w) {
  const u = 1718,
    v = 835
  prince(w, u, v)
  for (let i = 0; i < 12; i++)
    person(
      w,
      i % 2 ? 1792 + w.r(-6, 8) : 1624 + w.r(-16, 13),
      748 + i * 5,
      1.43,
      w.r(-2, 2),
      ['sit', 'kneel', 'guard'][i % 3],
      i % 4
    )
}

export function instruments(w) {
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
  stringsAndKeys(m)
  crank(w, m.place(0.055, -0.147, 30))
  const b = new Model(w, 1414, 757, 'Лютня с раскрытой книгой')
  b.oval([0, 2.17, 0], [1.79, 2.78, 1.26], 0xb58240, [0, 0, -0.24], 32)
  b.oval([0, 2.29, 1.16], [1.51, 2.46, 0.217], 0xd4a04e, [0, 0, -0.24], 26)
  b.oval([0.23, 2.76, 1.37], [0.46, 0.51, 0.04], ink)
  b.ring([0.23, 2.76, 1.41], 0.493, 0.066, gold, [0, 0, 0])
  b.box([1.42, 6.39, 1.13], [0.53, 6.24, 0.41], brown, [0, 0, -0.296])
  const courses = []
  for (let j = 0; j < 10; j++) {
    courses.push([[-0.58 + j * 0.052, 0.91, 1.49], [2.03 + j * 0.052, 9.23, 1.48], 0.011, cream])
    b.rod(
      [1.47 + j * 0.057, 7.78 + j * 0.16, 1.11],
      [2.36 + j * 0.057, 7.78 + j * 0.16, 1.11],
      0.041,
      0.078,
      ink
    )
  }
  folio(b)
  rose(b)
  strings(w, 'lute', b.place(1, 0.1, 1.44), [0.23, 2.76, 1.43], courses, 0.014)
  for (const x of [-0.998, 0.998]) w.block(X(1414) + x, Z(757) + 2.445, 1.019)
  const drum = new Model(w, 1594, 759, 'Барабан и шалмей')
  drumShell(drum)
  for (const z of [1.01, -1.64]) {
    drum.rod([0, 1, z], [0, 1, z + 0.031], 0.96, 0.96, ivory, 23)
    drum.ring([0, 1, z], 0.99, 0.063, gold, [0, 0, 0])
  }
  radial(13, (dx, dz, a, i) => {
    if (i === 12) return // leave the drummer's hatch accessible
    drum.rod([dx, 1 + dz, 1], [Math.sin(a + 0.28), 1 + Math.cos(a + 0.28), -1.66], 0.023, 0.023, brown)
  })
  drum.rod([-1.31, 0, 0.31], [3.15, 6, 0.23], 0.084, 0.278, gold)
  shawm(drum)
  for (let i = 0; i < 7; i++) drum.oval([i * 0.271, 1.81 + i * 0.36, 0.423], [0.064, 0.063, 0.056], ink)
  resonator(w, 'reed', drum.place(1.14, 0.31, 1), [4.15, 7.41, 0.18])
  cantor(w)
  triangle(w)
  drummer(w)
}

function music(w) {
  instruments(w)
  // Bind the player's feet to the slope of the harp's forepillar.
  const musician = person(w, 1465, 733, 2.33, 0.13, 'lift', 1, base(1459, 729) + 3.41, 0, -0.198)
  musician.position.x = X(1459) - 0.09
  musician.position.z = Z(729) + 0.202
  person(w, 1542, 758, 1.64, 0, 'sit', 1, base(1540, 758) + 10.36)
  for (let i = 0; i < 29; i++) {
    const u = w.r(1390, 1620),
      v = w.r(660, 792)
    if (Math.abs(u - 1540) < 32 && Math.abs(v - 758) < 31) continue
    // Leave the soundboard and the open book clear on both detail levels.
    const atLute = Math.abs(u - 1414) < 31 && v > 737
    person(
      w,
      atLute ? 1446 + (i % 4) * 9 : u,
      atLute ? 767 + i * 0.753 : v,
      w.r(0.98, 1.62),
      w.r(-3, 3),
      ['bend', 'guard', 'sit', 'reach', 'kneel', 'open'][i % 6],
      i % 5
    )
  }
}
function diceTable(w) {
  const m = new Model(w, 1483, 936, 'Опрокинутый стол')
  const wood = (x, y, z) =>
    color(0x9b542b).multiplyScalar(
      0.81 + 0.12 * Math.cos(33 * y + 0.37 * x) + 0.093 * Math.cos(59 * y + 1.22 * x + z * 12)
    )
  const plank = (p, size, shade, r = 0.024) =>
    m.ink(mergeVertices(new RoundedBoxGeometry(...size, 2, r)).translate(...p), shade)
  for (let j = -3; j <= 3; j++) plank([0, j * 0.523, 0], [7.935, 0.519, 0.295], wood)
  for (let d of [-1, 1]) {
    plank([0, d * 1.88, 0.012], [8.148, 0.22, 0.396], brown)
    plank([3.993 * d, 0, 0], [0.167, 3.593, 0.393], brown)
    for (const j of [-1, 1]) {
      plank([0, d * (1.734 + j * 0.019), 0.149], [7.911, 0.016, 0.019], j < 0 ? cream : gold, 0.005)
      plank([d * (3.841 + j * 0.019), 0, 0.149], [0.016, 3.591, 0.019], j < 0 ? cream : gold, 0.005)
      for (let k = 0; k < 5; k++)
        m.oval([d * (3.944 - k * 0.103), 1.831 * j, 0.207], [0.034, 0.034, 0.021], gold, [], 9)
      // Turned legs and rails on the reverse of the table.
      const i = m.shapes.length
      m.lathe(
        [0, 0, 0],
        [
          [0.21, 0],
          [0.217, 0.23],
          [0.163, 0.31],
          [0.193, 0.41],
          [0.132, 0.561],
          [0.104, 1.24],
          [0.181, 1.366],
          [0.122, 1.538],
          [0.157, 2.241],
          [0.199, 2.54],
          [0.135, 2.814],
          [0.103, 3.1],
          [0.141, 3.183],
          [0, 3.24],
        ],
        wood,
        22
      )
      for (const part of m.shapes.slice(i)) part.rotateX(-1.571).translate(d * 3.47, j * 1.36, -0.121)
    }
    plank([3.49 * d, 0, -0.383], [0.105, 2.77, 0.4], wood)
    plank([0, 1.35 * d, -0.383], [6.937, 0.137, 0.397], wood)
  }
  // Inscribed merels board and a few surviving round-headed nails.
  for (let i = 0; i < 3; i++) {
    const r = 0.466 + i * 0.413
    for (const s of [-1, 1]) {
      m.rod([-r, r * s, 0.151], [r, r * s, 0.151], 0.011, 0.011, ink, 6)
      m.rod([r * s, -r, 0.151], [r * s, r, 0.151], 0.011, 0.011, ink, 6)
      for (const a of [0, r, -r]) m.oval([a, r * s, 0.158], [0.027, 0.027, 0.012], gold, [], 10)
      m.oval([r * s, 0, 0.158], [0.027, 0.027, 0.012], gold, [], 10)
    }
  }
  for (const d of [-1, 1]) {
    m.rod([0.469 * d, 0, 0.154], [1.282 * d, 0, 0.154], 0.009, 0.009, ink)
    m.rod([0, 0.469 * d, 0.154], [0, 1.282 * d, 0.154], 0.009, 0.009, ink)
    for (let i = -3; i <= 3; i++)
      m.oval([3.665 * d, 0.523 * i, 0.15], [0.046, 0.048, 0.018], gold, [], 12)
  }
  placeParts(m, 0, [0, 1.56, 0], [0.34, 0, 0.27])
  m.place(1, 0.11, 1.5)
  for (const d of [-1, 1]) w.block(X(1483) + 2.745 * d, Z(936) - 0.4 * d, 1.251)
}
const faces = [
  [[0, 0]],
  [
    [-1, 1],
    [1, -1],
  ],
  [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
]
faces.push([...faces[3], [0, 0]], [...faces[3], [0, -1], [0, 1]])
function carvedDie(d) {
  const bone = (x, y, z) =>
    color(0xefd9aa).multiplyScalar(0.953 + 0.053 * Math.sin(x * 6.7 + 19 * z + y * 4.15))
  d.ink(mergeVertices(new RoundedBoxGeometry(1, 1, 1, 4, 0.083)).translate(0, 0.5, 0), bone)
  for (const [id, angles] of [
    [6, [0, 0, 0]],
    [1, [0, Math.PI, 0]],
    [4, [0, 1.571, 0]],
    [3, [0, -1.571, 0]],
    [2, [-1.571, 0, 0]],
    [5, [1.571, 0, 0]],
  ]) {
    const first = d.shapes.length
    for (const [x, y] of faces[id - 1]) {
      const p = [x * 0.272, y * 0.259, 0.501]
      d.oval(p, [0.069, 0.069, 0.006], id === 1 ? coral : ink, [], 15)
      d.ring(p, 0.071, 0.006, 0x9f7744, [0, 0, 0], 12)
    }
    placeParts(d, first, [0, 0.5, 0], angles)
  }
}
function playingCard(card, j) {
  card.ink(mergeVertices(new RoundedBoxGeometry(0.862, 0.026, 1.289, 2, 0.011)), ivory)
  for (const d of [-1, 1]) {
    card.box([0.391 * d, 0.014, 0], [0.009, 0.004, 1.204], 0xb68247)
    card.box([0, 0.015, 0.602 * d], [0.795, 0.004, 0.009], 0xb68247)
  }
  const tone = j % 2 ? 0x262422 : 0xbb4623
  const marks =
    j < 6
      ? faces[j]
      : [
          ...faces[5],
          ...(j === 6
            ? [[0, 0]]
            : [
                [-1, 0],
                [1, 0],
              ]),
        ]
  for (const [a, b] of marks) {
    const x = a * 0.255,
      z = b * 0.339
    if (j % 3 === 0) {
      for (let d of [-1, 1])
        card.oval([x + d * 0.033, 0.018, z - 0.028], [0.052, 0.005, 0.056], tone, [], 12)
      card.box([x, 0.017, z + 0.01], [0.117, 0.004, 0.117], tone, [0, 0.785, 0])
    } else {
      card.oval([x, 0.017, z], [0.079, 0.005, 0.088], tone, [], 16)
      card.ring([x, 0.018, z], 0.059, 0.005, gold, undefined, 14)
    }
  }
}
// A bound folio propped at the foot of the lute. Thread, ruling and ink
// flecks are geometry, so the book retains relief from a grazing angle.
function folio(b) {
  const start = b.shapes.length
  const dye = 0x8f3120,
    soot = 0x3f2c1f
  // Bevelled bookboards with brass clasps, rag paper and a pitched spine.
  b.box([-0.21, 0.147, 2.412], [3.24, 0.125, 2.21], 0x62371c)
  for (const d of [-1, 1]) {
    const x = -0.21 + 0.776 * d
    const root = b.shapes.length
    for (let i = 0; i < 9; i++)
      b.box(
        [0, -0.141 + i * 0.016, 0.002 * i],
        [1.521, 0.016, 2.117 - 0.006 * (i % 3)],
        i % 3 ? 0xe2c690 : ivory
      )
    for (const a of [-1, 1]) {
      b.box([a * 0.639, 0.003, 0], [0.006, 0.005, 1.853], dye)
      b.box([0, 0.003, a * 0.926], [1.288, 0.005, 0.008], dye)
      b.box([d * 0.775, -0.065, a * 0.821], [0.096, 0.16, 0.116], gold)
    }
    // Short independent pen strokes over red rules.
    for (let j = 0; j < 5; j++) {
      const z = -0.764 + j * 0.341
      const margin = j === 0 || j === 3 ? 0.225 : 0
      for (let i = 0; i < 4; i++)
        b.rod(
          [-0.584 + margin, 0.004, z + 0.046 * i],
          [0.583, 0.004, z + 0.046 * i],
          0.003,
          0.003,
          0xa14f35,
          5
        )
      if (margin) {
        b.box([-0.481, 0.006, z + 0.074], [0.194, 0.005, 0.213], dye)
        b.ring([-0.48, 0.011, z + 0.074], 0.076, 0.009, gold, undefined, 22)
        b.curl(
          [
            [-0.45, 0.009, z + 0.161],
            [-0.51, 0.01, z + 0.061],
            [-0.426, 0.01, z + 0.044],
          ],
          [0.02, 0.013, 0.004],
          cream,
          11,
          5
        )
      }
      for (let i = 0; i < 14; i++) {
        const seed = i * 72 + j * 47 + d * 9
        const l = -0.552 + i * 0.079 + margin + 0.012 * Math.cos(seed)
        if (l > 0.55 || Math.sin(seed * 1.15) > 0.843) continue
        const t = z + 0.061 + 0.043 * Math.sin(seed * 5.43)
        b.oval([l, 0.008, t], [0.021, 0.005, 0.015], soot, [0, 0.55, 0], 9)
        b.rod(
          [l + 0.014, 0.007, t],
          [l + 0.022, 0.007, t - 0.071 * Math.sin(seed)],
          0.004,
          0.003,
          soot,
          5
        )
        b.curl(
          [
            [l - 0.026, 0.007, z + 0.201],
            [l, 0.007, z + 0.212 + 0.013 * Math.sin(seed)],
            [l + 0.024, 0.007, z + 0.183],
          ],
          [0.004, 0.008, 0.003],
          soot,
          5,
          4
        )
      }
    }
    placeParts(b, root, [x, 0.318, 2.411], [0, 0, 0.066 * d])
  }
  for (const g of b.shapes.slice(start)) g.translate(0, 0, -3.52).rotateX(0.178).translate(0, 0, 3.52)
  for (const d of [-1, 1]) b.box([-0.21 + 1.219 * d, 0.063, 1.83], [0.173, 0.573, 0.31], brown)
}
function gaming(w) {
  diceTable(w)
  huntingCall(w, huntsman(w))
  for (const [u, v, h, s] of [
    [1518, 872, 4.41, 0.89],
    [1574, 941, 0, 1.12],
    [1435, 963, 0, 0.62],
  ]) {
    const d = new Model(w, u, v, 'Игральная кость')
    carvedDie(d)
    const die = d.place(s, 0.4, h ? 0 : 0.6, base(u, v) + h)
    if (h)
      w.animate.push((t) => {
        die.rotation.z = 0.23 * Math.sin(t)
        die.rotation.y = t * 0.19
      })
  }
  const pig = new Model(w, 1742, 949, 'Свинья в белом покрывале')
  animal(pig, 'boar', 0xd49073)
  // Leave the muzzle and eyes exposed. The front of the wimple turns
  // with the head while the far end hangs over the shoulders.
  const veil = pig.shapes.length
  pig.oval([0.953, 1.427, 0], [0.315, 0.17, 0.375], ivory, [0, 0, 0.26], 24)
  assign(pig, veil, 4)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const a = j / 9,
        z = side * (0.301 + 0.057 * Math.sin(j * 1.46))
      const cloth = pig.curl(
        [
          [1.067 - 0.28 * a, 1.509, side * 0.088],
          [1.021 - 0.326 * a, 1.411, z],
          [1.015 - 0.51 * a, 1.173, z * 1.52],
          [0.972 - 0.65 * a, 0.753, z * 1.67],
          [0.953 - 0.741 * a, 0.551 - 0.063 * Math.cos(j * 1.26), z * 1.83],
        ],
        [0.078, 0.089, 0.086, 0.08, 0.059],
        j < 2 || j > 7 ? ivory : ink,
        16,
        7
      )
      bind(cloth, 2, 4, (_, y) => Math.min(1, y - 0.473))
    }
  }
  const paper = pig.shapes.length
  pig.box([0, 0, 0], [1.12, 0.044, 0.72], cream)
  for (let i = 0; i < 6; i++) {
    pig.rod(
      [-0.462, 0.024, -0.258 + 0.076 * i],
      [0.36 + 0.095 * Math.sin(i), 0.024, -0.258 + 0.076 * i],
      0.005,
      0.004,
      brown,
      5
    )
  }
  for (const x of [-0.31, 0.37]) {
    pig.oval([x, 0.036, 0.26], [0.076, 0.022, 0.074], coral, [], 16)
    pig.ring([x, 0.052, 0.26], 0.047, 0.008, 0x7f2820, undefined, 15)
  }
  placeParts(pig, paper, [1.6, 0.64, -0.64], [-0.11, 0, 0.08])
  pig.place(1.47, 3.39, 1)
  person(w, 1703, 955, 1.88, 0.93, 'sit', 1)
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
    playingCard(card, j)
    card.place(1, j, 0, base(u, v) + 0.071)
  }
}
export function hell(w) {
  ears(w)
  tavern(w)
  music(w)
  king(w)
  gaming(w)
  frozenLake(w)
}
