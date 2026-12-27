import { BufferAttribute, MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { X, Z } from '../map.js'
import { rings } from '../sculpt.js'

const { smoothstep } = MathUtils
// In the right-hand study (960 x 1728), use half-size source coordinates.
// The first 576 columns carry the blue stockings and their earthenware.
export function leaf(g, sample) {
  const p = g.attributes.position
  const attr = new BufferAttribute(new Float32Array(3 * p.count), 3)
  for (let i = 0; i < p.count; i++) {
    const [x, y, w] = sample(p.getX(i), p.getY(i), p.getZ(i), i)
    attr.setXYZ(i, (288 + x) / 1200, 1 - y / 864, w)
  }
  g.setAttribute('art', attr)
}

const honey = (x, y, z) => color(0xd69a32).multiplyScalar(0.95 + 0.09 * fb(19 * x + 11 * z, y * 4))
const gold = 0xf1c66f
// Square uprights in the painting. Keep the narrow bevel distinct from
// both the pale face and the dark return. Two butt joints near the foot.
function upright(m, x, z) {
  const corners = [
    [-0.87, 1],
    [0.87, 1],
    [1, 0.87],
    [1, -0.87],
    [0.87, -1],
    [-0.87, -1],
    [-1, -0.87],
    [-1, 0.87],
  ]
  const ys = [[-0.28, 1]]
  for (const joint of [1.12, 2.73]) {
    ys.push(
      [joint - 0.035, 1],
      [joint - 0.01, 0.975],
      [joint, 0.934],
      [joint + 0.008, 0.955],
      [joint + 0.023, 1]
    )
  }
  for (let k = 0; k <= 13; k++) ys.push([2.8 + (6.215 * k) / 13, 1])
  const beam = rings(
    m,
    ys.length,
    8,
    (j, a) => {
      const [u, v] = corners[Math.round((a * 4) / Math.PI)]
      const [y, r] = ys[j]
      return [x + u * 0.128 * r, y, z + v * 0.121 * r]
    },
    (a, b, c, i) =>
      honey(a, b, c).multiplyScalar(ys[Math.floor(i / 8)][1] < 0.98 ? 0.26 : c > z ? 1.13 : 0.63)
  )
  leaf(beam, (a, b, c, i) => {
    const r = ys[Math.floor(i / 8)][1]
    return [
      c > z ? 37 + (a - x) * 84 : 73 + (a - x) * 105,
      451 + 354 * (1 - Math.abs((b % 4.5) / 2.25 - 1)),
      r < 0.98 ? 0.05 : 0.82,
    ]
  })
  // The flat ear at each post extends into the lip. This bridge keeps
  // the two gold surfaces joined over the opening for the knees.
  const link = m.box([x * 0.84, 9.04, z * 1.044], [0.56, 0.177, 0.311], honey, [
    0,
    Math.sign(x * z) * 0.319,
    0,
  ])
  leaf(link, (a, b, c) => [151 + 104 * (a - x), 355 - 120 * (b - 9) + 43 * (c - z), 0.81])
  const cap = m.lathe(
    [x, 0, z],
    [
      [0, 8.958],
      [0.249, 8.958],
      [0.29, 8.972],
      [0.311, 9.004],
      [0.311, 9.119],
      [0.298, 9.143],
      [0.269, 9.149],
      [0, 9.149],
    ],
    gold,
    52
  )
  leaf(cap, (a, b, c) => [
    59 + 116 * (a - x),
    354 + 104 * (c - z) + (b < 9.12 ? 43 : 0),
    b > 9.12 ? 0.91 : 0.58,
  ])
}

// The back of the throne is hidden. Continue the dark inner face in
// turned wood. The bore follows the off-centre haunches at the top
// and the bell of the well below. The front falls away under the legs.
export function seatBoard(m) {
  const profile = [
    [1.773, 7.68],
    [1.777, 7.788],
    [1.675, 7.847],
    [1.48, 7.915],
    [1.07, 8.031],
    [0.81, 8.102],
    [0.637, 8.128],
    [0.508, 8.139],
    [0.353, 8.137],
    [0.324, 8.133],
    [0.306, 8.118],
    [0.301, 8.081],
    [0.313, 7.999],
    [0.417, 7.864],
    [0.687, 7.68],
    [1.773, 7.68],
  ]
  const board = rings(
    m,
    profile.length,
    m.world.cpu ? 48 : 96,
    (j, a) => {
      const [r, h] = profile[j]
      const shift = 1 - smoothstep(r, 0.53, 1.62)
      return [r * Math.sin(a) - 0.14 * shift, h, r * Math.cos(a) + 0.209 * shift]
    },
    (x, y, z) => {
      const edge = smoothstep(Math.hypot(x + 0.14, z - 0.209), 0.4, 1.63)
      const grain = fb(4 * x + 2 * z, 72 * z + Math.sin(x * 7))
      return color(0x45180a)
        .lerp(color(0xb96929), edge)
        .multiplyScalar(0.86 + 0.19 * grain)
    }
  )
  leaf(board, (x, y, z) => [277 + 64 * x, 728 + 17 * z, 0.44 * smoothstep(y, 7.82, 8.07)])
  return board
}

export function gildedSeat(m, w, u, v) {
  for (const x of [-1.59, 1.59]) {
    for (const z of [-1.52, 1.52]) {
      upright(m, x, z)
      w.block(X(u) + x, Z(v) + z, 0.204)
    }
    const rail = m.box([x, 3.646, 0], [0.148, 0.217, 3.03], honey)
    leaf(rail, (_a, b, c) => [246 + c * 77, 592 + (3.646 - b) * 115, 0.57])
  }
  // Lathed seat with two recessed strokes in the surface at the bottom
  // of the painted highlight. Only the leg opening dips below the lip.
  const wall = [
    [1.55, 6.295],
    [1.756, 6.309],
    [1.789, 6.331],
    [1.796, 6.374],
    [1.833, 6.819],
    [1.837, 6.882],
    [1.828, 6.89],
    [1.831, 6.913],
    [1.841, 6.922],
    [1.843, 6.959],
    [1.834, 6.967],
    [1.836, 6.98],
    [1.845, 6.989],
    [1.864, 7.24],
    [1.887, 7.55],
    [1.912, 7.88],
    [1.94, 8.24],
    [1.965, 8.57],
    [1.986, 8.819],
    [2.022, 8.839],
    [2.058, 8.862],
    [2.069, 8.883],
    [2.069, 8.92],
    [2.053, 8.93],
    [2.054, 8.945],
    [2.075, 8.966],
    [2.082, 9.086],
    [2.075, 9.11],
    [2.057, 9.129],
    [2.044, 9.132],
    [1.845, 9.132],
    [1.821, 9.117],
    [1.807, 9.08],
    [1.808, 8.899],
    [1.602, 6.484],
    [1.55, 6.295],
  ]
  const chamber = m.lathe(
    [0, 0, 0],
    wall,
    (x, y, z, i) => {
      const row = i % wall.length
      if (row > 31) return color(0x692c0f)
      if (row === 6 || row === 7 || row === 10 || row === 11 || row === 23) return color(0x60300f)
      return row > 26 ? color(gold) : honey(x, y, z)
    },
    152
  )
  leaf(chamber, (x, y, z, i) => {
    const row = i % wall.length
    const a = Math.atan2(x, z)
    const bright = 0.5 + 0.5 * Math.cos(3 * a + 1.1)
    const u = 292 - 149 * Math.cos(3 * a + 1.1)
    const edge = row > 18
    const dy = row < 5 ? 720 - 50 * (y - 6.3) : row < 13 ? 695 - 240 * (y - 6.82) : 609 - 83 * (y - 7)
    return [
      edge ? 177 + 50 * Math.sin(3 * a) : u,
      edge ? 350 + (21 * (9.132 - y)) / 0.3 : dy,
      row > 30 || [6, 7, 10, 11, 23].includes(row) ? 0 : edge ? 0.69 : 0.38 + 0.44 * bright,
    ]
  })
  const p = chamber.attributes.position
  for (let i = 0; i < p.count; i++) {
    const f = -p.getX(i) / Math.hypot(p.getX(i), p.getZ(i))
    const y = p.getY(i)
    p.setY(i, y - 1.24 * smoothstep(f, 0.597, 0.718) * smoothstep(y, 7.01, 8.97))
  }
  chamber.computeVertexNormals()
  seatBoard(m)
}
