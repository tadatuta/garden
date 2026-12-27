import * as T from 'three'
import { color, TAU } from '../paint.js'
import { cream, ink, gold, teal } from './art.js'

// A cut through the wall, with separate faces on the jambs. The plate
// shows the bright outside and the dark return just inside each opening.
function chamber(m, sections, centre, upper) {
  const n = m.world.cpu ? 60 : 112
  const rows = sections.length - 1
  const ends = [[], []]
  const wall = (count, inside, point, paint) => {
    const g = new T.PlaneGeometry(1, 1, count, rows)
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= count; i++) {
        g.attributes.position.setXYZ(j * (count + 1) + i, ...point(i, j))
      }
    if (!inside) g.index.array.reverse()
    g.computeVertexNormals()
    m.ink(g, paint)
  }
  for (const inside of [false, true]) {
    const ochre = color(upper ? 0xb56535 : 0xb57336),
      light = color(0xe5a15c)
    const umber = color(0x331b11),
      honey = color(0x79421f)
    wall(
      n,
      inside,
      (i, j) => {
        const [y, r, width] = sections[j]
        const angle = centre + width + ((TAU - 2 * width) * i) / n
        const radius = r - (inside ? 0.128 : 0)
        const p = [Math.sin(angle) * radius, y, Math.cos(angle) * radius]
        if (i === 0 || i === n) ends[+(i === n)].push(p)
        return p
      },
      (x, y, z) => {
        const a = Math.atan2(x, z)
        const streak = 0.5 + 0.5 * Math.sin(24 * a + 0.5 * y + Math.sin(17 * a))
        if (inside) return umber.clone().lerp(honey, 0.17 + 0.32 * streak + (0.19 * z) / 3)
        const gleam = (0.5 + 0.5 * Math.cos(a * 3 - y * 0.45 + 0.64)) ** 12
        return ochre
          .clone()
          .lerp(light, 0.12 * streak + 0.48 * gleam)
          .multiplyScalar(0.89 + 0.13 * Math.cos(4 * a + y))
      }
    )
  }
  for (const [k, edge] of ends.entries()) {
    const [first, last] = [
      sections.findIndex((row) => row[2] > 0),
      sections.findLastIndex((row) => row[2] > 0),
    ]
    // Only cap the exposed cut, leaving no partitions across the cavity.
    const jamb = new T.PlaneGeometry(1, 1, 1, last - first + 2)
    for (let j = first - 1; j <= last + 1; j++)
      for (let side = 0; side < 2; side++) {
        jamb.attributes.position.setXYZ(
          2 * (j - first + 1) + side,
          ...edge[j + (side === k ? 0 : rows + 1)]
        )
      }
    jamb.computeVertexNormals()
    m.ink(jamb, (x, y, z, i) => color(i % 2 === k ? 0xe6a464 : 0x582913))
  }
}

export function amberHouse(m) {
  const centre = -0.31
  const lower = [
    [-0.48, 2.74, 0],
    [0.41, 3.1, 0],
    [0.64, 3.04, 0],
  ]
  // A long narrow doorway turns into a rounded arch under the crescent.
  const radius = (y) =>
    y < 1.33
      ? 3.1 - (0.23 * (y - 0.41)) / 0.92
      : y < 4.69
        ? 2.87 + (0.24 * (y - 1.33)) / 3.36
        : 3.11 - (0.23 * (y - 4.69)) / 1.62
  for (let i = 1; i <= 12; i++) {
    const a = (i * Math.PI) / 24,
      y = 1.33 - 0.69 * Math.cos(a)
    lower.push([y, radius(y), 0.49 * Math.sin(a)])
  }
  lower.push([3.74, radius(3.74), 0.49])
  for (let i = 1; i <= 16; i++) {
    const a = (i * Math.PI) / 32,
      y = 3.74 + 1.33 * Math.sin(a)
    lower.push([y, radius(y), i === 16 ? 0 : 0.49 * Math.cos(a)])
  }
  lower.push([5.6, 2.98, 0], [6.12, 2.86, 0], [6.32, 2.48, 0])
  chamber(m, lower, centre, false)
  const upper = [
    [6.32, 2.48, 0],
    [6.38, 2.52, 0],
    [6.42, 2.53, 0.51],
    [6.63, 2.63, 0.72],
    [7.15, 2.75, 0.76],
    [7.87, 2.72, 0.72],
    [8.26, 2.64, 0.57],
    [8.36, 2.61, 0.39],
    [8.43, 2.57, 0],
    [8.68, 2.49, 0],
  ]
  chamber(m, upper, 0, true)
  // The hidden floor continues the dark, upturned lip below the faces.
  m.lathe(
    [0, 0, 0],
    [
      [0, 6.19],
      [2.55, 6.19],
      [2.62, 6.27],
      [2.6, 6.32],
      [0, 6.32],
    ],
    0x57311b,
    80
  )
  m.lathe(
    [0, 0, 0],
    [
      [0, 0.51],
      [2.96, 0.51],
      [2.96, 0.64],
      [0, 0.64],
    ],
    0x542a16,
    64
  )
  for (const side of [-1, 1]) {
    m.curl(
      [
        [0, 6.21, 2.64],
        [side * 0.8, 6.33, 2.54],
        [side * 1.51, 6.55, 2.17],
        [side * 1.95, 7.17, 1.93],
      ],
      [0.08, 0.12, 0.096, 0.018],
      ink,
      30,
      8
    )
    for (let row = 0; row < 6; row++)
      for (let j = 0; j < 13; j++) {
        const y = 1.3 + j * 0.19 + 0.09 * (row % 2),
          a = centre + side * (0.53 + 0.049 * row),
          r = radius(y)
        const s = 0.037 - row * 0.002
        m.oval([Math.sin(a) * r, y, Math.cos(a) * r], [s, 1.09 * s, s], j % 3 ? cream : gold, [], 6)
      }
  }
  // Tiles 153–154: two courses of blue rosettes under a scale-patterned cap.
  const cap = m.lathe(
    [0, 0, 0],
    [
      [0, 8.61],
      [2.64, 8.61],
      [2.89, 8.77],
      [2.41, 9.26],
      [1.77, 9.68],
      [0.88, 9.96],
      [0, 10.03],
    ],
    0xcd8042,
    72
  )
  m.wash(cap, [1036, 585, 93, 39], 0.61)
  for (let i = 0; i < 2; i++) {
    const r = i ? 2.26 : 2.69,
      y = i ? 9.37 : 8.98,
      n = i ? 21 : 26
    for (let j = 0; j < n; j++) {
      const a = (TAU * (j + 0.4 * i)) / n
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r
      for (let k = 0; k < 5; k++) {
        const along = 0.101 * Math.cos((TAU * k) / 5),
          up = 0.082 * Math.sin((TAU * k) / 5)
        m.oval(
          [
            x + Math.cos(a) * along - Math.sin(a) * up,
            y + up,
            z - Math.sin(a) * along - Math.cos(a) * up,
          ],
          [0.078, 0.082, 0.064],
          k % 2 ? teal : 0x548b86,
          [],
          7
        )
      }
      m.oval([x, y, z], [0.092, 0.094, 0.092], 0x47392d, [], 8)
    }
  }
  for (let j = 0; j < 84; j++) {
    const a = (TAU * j) / 84
    m.oval(
      [2.84 * Math.sin(a), 8.22, 2.84 * Math.cos(a)],
      [0.058, 0.058, 0.058],
      j % 2 ? cream : teal,
      [],
      6
    )
  }
  m.ring([0, 8.22, 0], 2.84, 0.037, gold, undefined, 92)
  for (let i = 0; i < 14; i++) {
    const a = (TAU * (i + 0.5)) / 14
    m.rod(
      [2.84 * Math.sin(a), 8.22, 2.84 * Math.cos(a)],
      [2.63 * Math.sin(a), 8.64, 2.63 * Math.cos(a)],
      0.014,
      0.02,
      cream,
      6
    )
  }

  // The dark tines turn together behind the ochre loop above the crown.
  m.curl(
    [
      [-0.76, 9.83, 0.28],
      [-0.96, 10.52, 0.18],
      [-0.56, 10.74, 0.21],
      [0.08, 10.53, 0.11],
      [0.3, 9.93, 0.12],
    ],
    [0.05, 0.09, 0.077, 0.12, 0.14],
    0x8d441b,
    35,
    9
  )
  for (let k = 0; k < 3; k++) {
    const d = k * 0.18
    m.curl(
      [
        [0.07 + d, 9.94, 0],
        [0.54 + d, 10.4, -0.14],
        [1.16 + d, 11.28, -0.19],
        [0.87 + d, 12.06, -0.31],
        [0.49 + d, 12.55, -0.46],
      ],
      [0.095, 0.088, 0.061, 0.032, 0.002],
      ink,
      36,
      8
    )
  }
}
