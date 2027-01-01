import { beginScene } from './identity.js'
import { reedWood } from './reedWood.js'
import { bowl } from './lute.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../paint.js'
import { BoxGeometry } from 'three'
import { placeParts } from './sculpt.js'
import { drumShell, resonator, shawm } from './chorus.js'
import { harp, crank, strings, stringsAndKeys, rose } from './instruments.js'
import { Study, Model, brown, ivory, gold, cream, ink, coral } from './art.js'
import { X, Z, base } from './map.js'
import { radial } from '../forms.js'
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
  const lute = b.place(1, 0.1, 1.5, base(1414, 757) + 0.41 + 1.213)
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
    if (i === 12) return
    drum.rod([dx, 1 + dz, 1], [Math.sin(a + 0.28), 1 + Math.cos(a + 0.28), -1.66], 0.023, 0.023, brown)
  })
  reedWood(drum)
  shawm(drum)
  resonator(w, 'reed', drum.place(1.14, 0.31, 1), [4.15, 7.41, 0.18])
}
export function diceTable(w) {
  const m = new Model(w, 1483, 936, 'Опрокинутый стол')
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

export function hell(w) {
  beginScene(w, 'music')
  harp(w)
  instruments(w)
  beginScene(w, 'dice')
  diceTable(w)
  for (const [u, v, s] of [
    [1574, 941, 1.12],
    [1435, 963, 0.62],
  ]) {
    const die = new Model(w, u, v, 'Игральная кость')
    carvedDie(die)
    die.place(s, 0.4, 0.6)
  }
}
