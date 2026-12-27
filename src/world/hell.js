import { edge } from './wagers/edge.js'
import { behind } from './wagers/behind.js'
import { reedWood } from './reedWood.js'
import { luteKeeper } from './luteKeeper.js'
import { luteCinder } from './luteCinder.js'
import { pageVictim } from './pageVictim.js'
import { neckVictim } from './neckVictim.js'
import { gurdyLoad, gurdyLoadCue } from './gurdyLoad.js'
import { bowl } from './lute.js'
import { drawer } from './tavern/drawer.js'
import { beak } from './tavern/beak.js'
import { peeper } from './tavern/peeper.js'
import { lip } from './tavern/lip.js'
import { hounds } from './wagers/hounds.js'
import { fallen } from './wagers/fallen.js'
import { shield } from './wagers/shield.js'
import { sparks } from './wagers/smoke.js'
import { game } from './wagers/game.js'
import { courier } from './wagers/courier.js'
import { retinue } from './retinue/index.js'
import { listeners } from './choir/index.js'
import { gurdyRider } from './gurdyRider.js'
import { harpFigure } from './harpFigure.js'
import { skaters } from './skaters/index.js'
import { circleOfPipes } from './pipers/index.js'
import { supper } from './tavern/index.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../paint.js'
import { BoxGeometry } from 'three'
import { placeParts } from './sculpt.js'
import { drones, huntsman, huntingCall, pilgrim, shell } from './revels.js'
import { frozenLake } from './ice.js'
import { accents, cantor, drumShell, drummer, resonator, shawm, triangle } from './chorus.js'
import { prince } from './prince.js'
import { crank, strings, stringsAndKeys, rose } from './instruments.js'
import { treeFace } from './tavern/treeFace.js'
import { vault } from './tavern/vault.js'
import { Study, Model, brown, ivory, gold, cream, ink, coral } from './art.js'
import { bettors } from './bettors/index.js'
import { X, Z, base } from './map.js'
import { radial } from '../forms.js'
import { wimple } from './wagers/wimple.js'
import { debtor } from './wagers/debtor.js'
import { inkwell } from './wagers/ink.js'
import { charter } from './wagers/charter.js'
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
export function tavern(w) {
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
  vault(m)
  lip(m)
  pilgrim(w)
  supper(w, m)
  m.rod([-1.89, 10.66, 0], [-2.2, 15.07, 0], 0.043, 0.029, ink)
  m.box([-2.88, 14.02, 0.01], [1.39, 1.33, 0.041], ash)
  for (const side of [-1, 1]) {
    m.oval([-2.87, 14.01, 0.041 * side], [0.26, 0.29, 0.04], coral, [], 24)
    m.rod([-2.92, 14.2, 0.049 * side], [-3.341, 14.53, 0.049 * side], 0.084, 0.019, coral, 11)
    m.rod([-2.744, 14.19, 0.049 * side], [-2.561, 14.47, 0.049 * side], 0.058, 0.039, coral, 10)
  }
  drones(w, m.place(0.95, 0, 0, 0))
  circleOfPipes(w)
  treeFace(w)
  skaters(w)
}
// Register the three new portraits after the passengers and small
// animals. Their variation seeds depend on the order of additional actors.
export function tavernPortraits(w) {
  drawer(w)
  peeper(w)
  beak(w)
}
export function king(w) {
  const u = 1718,
    v = 835
  prince(w, u, v)
  retinue(w)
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
    // The atlas also contains the player and the triangle. Keep the
    // board independent so no second silhouette stays painted behind it.
    (x, y, z) =>
      color(0xeab16f).multiplyScalar(
        0.92 +
          0.078 * Math.sin(x * 1.93 + 0.073 * y + 0.6 * Math.sin(0.57 * z)) +
          0.043 * Math.cos(3 * x + 0.71 * y)
      ),
    0
  )
  m.egg(1543, 747, 1, 19, 16, 9, 0xdeaa67)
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
  const b = new Model(w, 1414, 757, 'Лютня над раскрытой книгой')
  bowl(b)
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
  rose(b)
  // The long neck is almost upright on the panel. Keep the pegs, courses
  // and the bound wrists together when canting the body back onto the book.
  const lute = b.place(1, 0.1, 1.5, base(1414, 757) + 1.623)
  lute.rotateZ(0.231)
  lute.position.x += 0.428
  strings(w, 'lute', lute, [0.23, 2.76, 1.43], courses, 0.014)
  const book = new Model(w, 1414, 757, 'Раскрытая книга')
  folio(book)
  const frame = book.place(1, 0.1)
  resonator(w, 'folio', frame, [1.02, 0.566, 0.57])
  for (const [x, z, r] of [
    [-1.25, 0.25, 1.02],
    [0.84, 0.31, 1.08],
    [-2.05, 0.06, 0.68],
    [-2.71, 0.83, 0.79],
    [-2.12, 1.69, 0.43],
    [1.915, 0.33, 0.61],
    [2.79, 0.54, 0.52],
  ])
    w.block(
      X(1414) + x * Math.cos(0.1) + z * Math.sin(0.1),
      Z(757) + z * Math.cos(0.1) - x * Math.sin(0.1),
      r
    )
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
  reedWood(drum)
  shawm(drum)
  resonator(w, 'reed', drum.place(1.14, 0.31, 1), [4.15, 7.41, 0.18])
  cantor(w)
  triangle(w)
  drummer(w)
}

function music(w) {
  instruments(w)
  // Fix both wrists to the same two courses throughout each breath.
  harpFigure(w)
  w.liraRider = gurdyRider(w)
  listeners(w)
}

// Attach after the earlier portraits so that adding the two high figures
// cannot change the random seeds of the mounted passengers or tavern.
export function captives(w, rider = w.liraRider) {
  const { lute, folio } = w.resonators
  const captive = pageVictim(w, folio.parent)
  luteKeeper(w, folio.parent, captive.getObjectByName('Перехваченное запястье'))
  neckVictim(w, lute.parent)
  luteCinder(w, lute.parent)
  gurdyLoad(w, rider)
  for (const [key, name, cue, pitch, gain] of [
    ['neckBreath', 'groan', [12.8, 4.28], 0.79, 0.126],
    ['loadBreath', 'sigh', gurdyLoadCue, 0.91, 0.119],
  ]) {
    const anchor = w.resonators[key]
    const actor = w.cast.find((a) => a.o === anchor.parent)
    actor.trackMount = true
    actor.breathSource = { anchor, name, cue, pitch, gain }
  }
}
export function diceTable(w) {
  const m = new Model(w, 1483, 936, 'Опрокинутый стол')
  // Along-grain scumbling and the dark rubbed area around the cheek.
  // Sample in board space, before tipping the whole table.
  const wood = (x, y, z) => {
    const grain = y + 0.021 * fb(0.45 * x, 2 * y)
    const curl = fb(x * 0.71, 19 * grain)
    const knot = Math.hypot(x + 2.18, 3.84 * (y - 0.53))
    const stain = Math.exp(-((x + 0.61) ** 2 + (y - 0.87) ** 2) * 2.1)
    const scuff = Math.sin(31 * knot) * Math.exp(-knot * 2)
    return color(0x995934).multiplyScalar(
      0.895 + 0.093 * curl + 0.075 * scuff + 0.14 * fb(0.16 * x, 0.78 * y) - 0.21 * stain + 0.044 * z
    )
  }
  const plank = (p, size, shade, r = 0.024) =>
    m.ink(mergeVertices(new RoundedBoxGeometry(...size, 2, r)).translate(...p), shade)
  for (let j = -3; j <= 3; j++) {
    const g = m.ink(
      new BoxGeometry(7.935, 0.521, 0.295, w.cpu ? 44 : 86, w.cpu ? 6 : 12, 1).translate(0, 0.523 * j, 0),
      wood
    )
    // Unmarked honey-brown wood just below the tally on the right wing.
    m.wash(g, [1440, 929 + j, 10, 5], 0.24)
  }
  for (const d of [-1, 1]) {
    plank([0, d * 1.88, -0.029], [8.148, 0.22, 0.356], wood)
    plank([3.993 * d, 0, -0.029], [0.167, 3.593, 0.356], wood)
    for (const j of [-1, 1]) {
      for (let k = 0; k < 3; k++)
        m.oval([d * (3.94 - k * 0.13), 1.831 * j, -0.206], [0.029, 0.029, 0.014], 0x614432, [], 9)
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
  // Four strokes and their cross-cut, then a single ring. Each has
  // a pale exposed lip just above the shadow of the blade.
  const score = (x, y, u, v, r) => {
    for (const [dy, shade] of [
      [-0.008, 0x492811],
      [0, 0xe9d6ad],
    ])
      m.curl(
        [
          [x, y + dy, 0.15],
          [(x + u) / 2 + 0.005, (y + v) / 2 + dy, 0.152],
          [u, v + dy, 0.149],
        ],
        [0.001, r, 0.002],
        shade,
        7,
        5
      )
  }
  for (let i = 0; i < 4; i++) {
    const x = -2.84 + 0.087 * i
    score(x, 1.08 + 0.02 * Math.sin(i * 2), x - 0.036 + 0.009 * i, 1.43 - 0.011 * i, 0.012)
  }
  score(-3.08, 1.205, -2.484, 1.296, 0.012)
  m.ring([-3.165, 1.052, 0.15], 0.042, 0.007, 0xe1c694, [0, 0, 0.27], 16)
  score(-3.61, 0.59, -2.34, 0.812, 0.005)
  score(-2.32, 0.812, -1.97, 0.9, 0.004)
  placeParts(m, 0, [0, 1.56, 0], [0.34, 0, 0.27])
  const table = m.place(1, 0.11, 1.5)
  for (const d of [-1, 1]) w.block(X(1483) + 2.745 * d, Z(936) - 0.4 * d, 1.251)
  return table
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
  for (const g of b.shapes.slice(start)) g.translate(0, 0, -2.411).rotateX(0.16).translate(0, 0.25, 0.227)
  // A thick gathering under the open leaves. Compress the fore-edge and
  // carry the lower board down into the uneven soil on the left.
  for (let j = 0; j < 18; j++) {
    const u = j / 18,
      v = (j + 1) / 18
    const board = j < 4
    const layer = b.box(
      [-0.21, 0, 0.254],
      [board ? 3.24 : 3.15 + 0.008 * Math.sin(3 * j), 2, board ? 2.21 : 2.148 + 0.006 * Math.cos(j * 2)],
      board ? 0x58331c : j % 5 === 0 ? 0x976338 : j % 3 ? 0xba894a : 0xe4ba74
    )
    const pos = layer.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const z = pos.getZ(k)
      const top = 0.341 - 0.161 * (z - 0.25)
      const t = pos.getY(k) > 0 ? v : u
      const low = -0.47
      pos.setY(
        k,
        t <= 0.2223 ? low + (0.027 - low) * t * 4.5 : 0.027 + ((top - 0.027) * (t - 4 / 18) * 18) / 14
      )
    }
    layer.computeVertexNormals()
  }
}
// A posed sculpture is not a standard crowd rig. Read the lip joint
// after its animation so a playing voice follows the mouth as it opens.
function exhale(w, name, actor, period, at) {
  const source = resonator(w, name, actor, actor.userData.mouth.toArray())
  const cue = accents(w, name, source, period, [at])
  w.animate.push((time) => {
    source.position.copy(actor.userData.mouth)
    cue(time)
  })
}
export function gaming(w) {
  const table = diceTable(w)
  behind(w, table)
  const { root } = edge(w, table)
  const player = fallen(w)
  const beast = shield(w)
  exhale(w, 'player', player, 21, 3.17)
  const nose = beast.getObjectByName('Мышь под капюшоном')
  const hand = beast.getObjectByName('Рука и игральная кость на щите')
  const knife = beast.getObjectByName('Нож на щите')
  w.animate.push(accents(w, 'mouse', nose, 21, [7.16, 18.51], [-0.65, -0.25, 0]))
  w.animate.push(accents(w, 'pip', hand, 21, [2.43], [-0.483, 0.985, -0.017]))
  w.animate.push(accents(w, 'badge', knife, 21, [14.12], [0, 0.48, -0.09]))
  for (const [x, z, r] of [
    [-0.65, 0.62, 0.52],
    [0.32, 1.38, 0.74],
    [1.51, 1.67, 0.83],
    [2.32, 0.63, 0.72],
    [3.66, 0.64, 0.47],
    [4.68, 0.48, 0.39],
  ]) {
    w.block(player.position.x + x, player.position.z + z, r)
  }
  const hare = huntsman(w)
  huntingCall(w, hare)
  const captive = game(w, hare.parent)
  exhale(w, 'hunted', captive, 12, 2.185)
  sparks(w, captive)
  w.animate.push(accents(w, 'sling', hare.parent, 12, [1.36, 5.86], [-0.29, 1.17, 0.44]))
  // Leave the barb free above the walker, block the low shaft end and
  // the actual swing of the captive just beneath the bell.
  hare.parent.updateWorldMatrix(true, false)
  for (const [x, z, r] of [
    [0.15, 0.75, 0.471],
    [0.67, 0.729, 0.292],
    [1.04, 0.742, 0.228],
    [1.426, 0.754, 0.205],
  ]) {
    const p = hare.parent.localToWorld(hare.position.clone().set(x, 0, z))
    w.block(p.x, p.z, r)
  }
  let thrown
  for (const [u, v, h, s] of [
    [1518, 872, 4.41, 0.89],
    [1574, 941, 0, 1.12],
    [1435, 963, 0, 0.62],
  ]) {
    const d = new Model(w, u, v, 'Игральная кость')
    carvedDie(d)
    if (h) {
      for (const g of d.shapes) g.translate(0, -0.5, 0)
      thrown = d.place(s, 0.4, 0, base(u, v) + h)
    } else d.place(s, 0.4, 0.6)
  }
  hounds(w)
  wimple(w)
  const man = debtor(w)
  const helm = inkwell(w)
  w.animate.push(accents(w, 'visor', helm, 21, [3.12, 13.42], [0.46, 0.1, 0]))
  const contract = charter(w)
  const wax = contract.getObjectByName('Нижняя печать')
  w.animate.push(accents(w, 'vellum', wax, 21, [2.89, 13.76], [0.208, -0.083, 0.071]))
  const brace = accents(w, 'wimple', man, 21, [2.37, 12.58], [-1.05, 2.254, 0.54])
  w.accents.wimple.emitter.bone = man.actor.b[15]
  w.animate.push(brace)
  const messenger = courier(w)
  const lips = messenger.getObjectByName('Лицо гонца')
  const throat = messenger.getObjectByName('Горло спутника гонца')
  w.animate.push(accents(w, 'gulp', throat, 21, [16.28], [-0.01, -0.02, 0.048]))
  const seal = messenger.getObjectByName('Письмо в ладони')
  w.animate.push(accents(w, 'messenger', lips, 21, [2.743], lips.userData.mouth))
  w.animate.push(accents(w, 'seal', seal, 21, [7.66, 14.33], seal.userData.seal))
  bettors(w, thrown, root)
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
