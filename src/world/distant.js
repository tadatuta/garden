import { color } from '../paint.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'
import { smallBird } from './pond/bank.js'
import { rings } from './sculpt.js'
import { sceneRandom } from './identity.js'
import * as T from 'three'

// Closed rings around the rock and the inside wall of each opening. The
// profiles run from the near lip around the outside and back along the bore.
function aperture(m, profiles, rock, shade, sides) {
  return rings(
    m,
    profiles.length + 1,
    sides,
    (row, a) => {
      const [x, y, z, rx, ry, square = 1] = profiles[row % profiles.length]
      const u = Math.cos(a),
        v = -Math.sin(a)
      const ripple = 1 + 0.033 * Math.sin(3 * a + 0.8) + 0.019 * Math.cos(7 * a + z)
      return [
        x + rx * Math.sign(u) * Math.abs(u) ** square * ripple,
        y + ry * Math.sign(v) * Math.abs(v) ** square * ripple,
        z + rx * (0.11 * u + 0.055 * v + 0.033 * Math.sin(3 * a)),
      ]
    },
    (x, y, z, i) => rock(x, y, z).lerp(shade, profiles[Math.floor(i / sides) % profiles.length].at(-1))
  )
}

// The two spindles overlap in the painting (103,49 and 108,28).
// Give the darker one its own foot behind the pale loop.
function finials(m, gilt) {
  const bronze = color(0x8d4b29)
  const shaded = (x, y, z) => gilt(x, y, z).lerp(bronze, 0.43)
  const sides = m.world.cpu ? 16 : 32
  function spindle(x, z, rows, dye) {
    rings(
      m,
      rows.length,
      sides,
      (i, a) => {
        const [y, r] = rows[i]
        const d = r * (1 + 0.043 * Math.cos(8 * a))
        return [x + d * Math.sin(a), y, z + d * Math.cos(a)]
      },
      (x, y, z, i) => dye(x, y, z).multiplyScalar(0.93 + 0.09 * Math.cos((16 * Math.PI * i) / sides))
    )
    for (const [y, r] of rows.slice(1, -1))
      if (r > 0.26) m.oval([x, y, z + r], [0.037, 0.046, 0.028], 0xffdb76, [], 7)
  }
  spindle(
    0.44,
    0.53,
    [
      [10.82, 0],
      [11.16, 0.34],
      [11.75, 0.5],
      [12.39, 0.53],
      [13.04, 0.47],
      [13.81, 0.32],
      [14.45, 0.24],
      [15.65, 0.067],
      [15.75, 0.1],
      [15.83, 0.069],
      [16.31, 0.161],
      [16.7, 0.166],
      [17.18, 0.055],
      [17.47, 0.021],
      [17.54, 0],
    ],
    shaded
  )
  spindle(
    0.015,
    1.18,
    [
      [10.48, 0],
      [10.92, 0.295],
      [11.29, 0.34],
      [11.74, 0.37],
      [12.23, 0.42],
      [12.68, 0.406],
      [13.09, 0.345],
      [13.53, 0.262],
      [14.31, 0.154],
      [15.42, 0.041],
      [15.58, 0],
    ],
    gilt
  )
  m.oval([0.015, 15.45, 1.18], [0.059, 0.059, 0.057], 0xf4d683, [], 10)
  m.curl(
    [
      [-0.16, 11.94, 1.14],
      [-0.95, 12.22, 1.03],
      [-1.18, 13.15, 0.91],
      [-0.78, 13.94, 0.94],
      [0.04, 14.22, 0.97],
      [0.96, 13.96, 1.12],
      [1.39, 13.14, 1.29],
      [1.21, 12.25, 1.38],
      [0.15, 11.39, 1.25],
    ],
    [0.032, 0.064, 0.098, 0.11, 0.135, 0.16, 0.18, 0.14, 0.055],
    (x, y, z) => gilt(x, y, z).lerp(bronze, Math.max(0, 1.05 - z) * 2),
    56,
    12
  )

  // Sections normal to the inclined tube, following the red hollow out
  // over its near rim, through the narrow neck to the pointed end.
  const tube = [
    [0.54, 0, 1],
    [0.36, 0.211, 0.92],
    [0.09, 0.283, 0.78],
    [0, 0.304, 0.55],
    [0.011, 0.344, 0.07],
    [0.17, 0.368, 0],
    [0.72, 0.472, 0],
    [1.47, 0.499, 0],
    [2.25, 0.471, 0],
    [3.31, 0.411, 0],
    [3.89, 0.328, 0.09],
    [3.98, 0.136, 0.23],
    [4.14, 0.178, 0.21],
    [4.53, 0.135, 0.19],
    [5.04, 0, 0.15],
  ]
  rings(
    m,
    tube.length,
    sides,
    (i, a) => {
      const [d, r] = tube[i]
      const u = r * Math.cos(a),
        v = r * Math.sin(a)
      return [
        -0.25 + 0.48 * d + 0.8 * u - 0.36 * v,
        9.69 + 0.64 * d - 0.6 * u - 0.48 * v,
        2.47 - 0.6 * d - 0.8 * v,
      ]
    },
    (x, y, z, i) => gilt(x, y, z).lerp(bronze, tube[Math.floor(i / sides)][2])
  )
}

// Round crown rising from behind the right-hand buttress (127,113).
function ledgeTree(m) {
  const random = sceneRandom('horizon/gold/crown', m.world.cpu)
  const foliage = (x, y, z) =>
    color(0x272b0f).lerp(
      color(0xa99f36),
      T.MathUtils.clamp(
        0.14 + 0.29 * (y - 9.48) - 0.16 * (x - 2.46) + 0.19 * Math.sin(23 * x + 17 * z + 13 * y),
        0,
        1
      )
    )
  const trunk = [2.28, 6.49, 1.01]
  for (const bend of [-0.47, 0.08, 0.53]) {
    m.curl(
      [trunk, [2.38, 7.78, 1.04], [2.42 + 0.6 * bend, 8.34, 1.2], [2.23 + bend, 9.84, 1.72]],
      [0.122, 0.086, 0.052, 0.012],
      0x433315,
      14,
      7
    )
  }
  m.oval([2.23, 9.39, 1.54], [0.64, 1.78, 0.59], foliage, [0, 0, -0.066], 24)
  const n = m.world.cpu ? 64 : 118
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n
    const r = Math.sqrt(1 - y * y),
      a = i * 2.39996
    const size = random(0.085, 0.147)
    m.oval(
      [2.23 + 0.64 * r * Math.sin(a) + 0.115 * y, 9.39 + 1.775 * y, 1.54 + 0.59 * r * Math.cos(a)],
      [1.45 * size, 0.88 * size, 0.73 * size],
      (x, y, z) => foliage(x, y, z).multiplyScalar(0.84 + Math.max(0, y - 9) * 0.25),
      [0, a, 0.28 * Math.sin(a)],
      7
    )
  }
}

// On the atlas the broad lower lintel is interrupted towards the right.
// Above the green shelf the round opening exposes both its clay-red bore
// and the distant sky. The thin upper curls are separate silhouettes.
export function gold(m) {
  const ochre = color(0xa9683f),
    straw = color(0xe4c569)
  const gilt = (x, y, z) =>
    ochre
      .clone()
      .lerp(
        straw,
        T.MathUtils.clamp(
          0.62 + 0.075 * z - 0.11 * x + 0.084 * Math.sin(5 * x - 8 * y) + 0.039 * Math.sin(29 * y),
          0,
          1
        )
      )
  const moss = (x, y, z) =>
    color(0x44470e).lerp(
      color(0x9f9327),
      0.47 + 0.18 * Math.sin(2.12 * x + 0.91 * z) + 0.1 * Math.sin(9 * y + 5 * x)
    )

  m.lathe(
    [0, 0, 0],
    [
      [6.1, -2],
      [5.91, 0],
      [4.94, 1.25],
      [4.33, 2.33],
      [3.94, 2.88],
      [3.18, 3.28],
      [0, 3.37],
    ],
    gilt,
    38
  )
  aperture(
    m,
    [
      [0.92, 4.46, 3.16, 1.23, 1.01, 0.37, 0.3],
      [0.93, 4.46, 3.38, 1.34, 1.03, 0.36, 0.03],
      [-0.22, 4.49, 3.53, 2.65, 1.6, 0.42, 0.16],
      [-0.24, 4.47, 3.28, 2.94, 1.76, 0.43, 0],
      [-0.29, 4.45, 1.21, 3.0, 1.91, 0.53, 0.02],
      [-0.21, 4.44, -1.76, 2.71, 1.82, 0.47, 0.07],
      [-0.03, 4.47, -2.86, 2.43, 1.56, 0.44, 0.09],
      [0.82, 4.39, -2.73, 1.22, 1.03, 0.55, 0.24],
      [0.72, 4.45, -1.38, 1.08, 0.91, 0.43, 0.91],
      [0.83, 4.52, 0.76, 1.05, 0.83, 0.39, 0.96],
      [0.9, 4.46, 2.43, 1.12, 0.91, 0.35, 0.86],
    ],
    (x, y, z) => gilt(x, y, z).lerp(color(0x703922), T.MathUtils.smoothstep(y, 5.44, 6.1) * 0.44),
    color(0x351913),
    48
  )
  m.oval([0.02, 6.5, 0.36], [3.39, 0.52, 3.35], moss, [-0.052, 0, 0.036], 40)

  const dots = 28
  const rim = aperture(
    m,
    [
      [-0.42, 8.03, 2.8, 0.87, 0.87, 0.94, 0.16],
      [-0.43, 8.04, 2.97, 0.97, 0.95, 0.93, 0.03],
      [-0.31, 8.09, 2.72, 1.35, 1.38, 0.96, 0.01],
      [-0.2, 8.1, 2.24, 1.65, 1.51, 0.96, 0.02],
      [-0.19, 8.13, 1.41, 1.73, 1.48, 0.95, 0.05],
      [0.04, 8.18, 0.34, 1.52, 1.43, 0.94, 0.07],
      [0.11, 8.28, -0.18, 1.16, 1.23, 0.93, 0.1],
      [0.15, 8.33, -0.07, 0.89, 0.97, 0.93, 0.31],
      [0.03, 8.19, 0.64, 0.82, 0.83, 0.94, 0.64],
      [-0.2, 8.14, 1.53, 0.81, 0.81, 0.95, 0.93],
      [-0.39, 8.07, 2.51, 0.84, 0.84, 0.95, 0.78],
    ],
    gilt,
    color(0x833f2a),
    dots * 2
  )

  // A stepped plinth and flat, sloping buttresses frame the rounded body.
  const umber = color(0x75412a)
  const slab = (x, y, z) => gilt(x, y, z).lerp(umber, 0.28)
  m.box([-0.18, 6.82, 1.48], [3.19, 0.28, 2.88], slab, [0, 0.09, 0])
  m.box([-1.37, 6.91, 1.59], [1.12, 0.25, 2.69], gilt, [0, 0.24, 0])
  m.box([-2.21, 7.5, 1.63], [0.45, 2.05, 1.52], slab, [0, 0.12, -0.74])
  m.box([1.78, 7.91, 1.69], [0.75, 2.53, 1.81], slab, [0, -0.21, 0.31])
  m.box([1.79, 7.97, 2.53], [0.115, 2.54, 0.16], gilt, [0, -0.21, 0.31])
  m.box([1.25, 8.6, 0.05], [0.85, 3.99, 1.12], slab, [0, -0.14, 0.08])
  m.oval([2.37, 8.56, 1.89], [0.28, 0.33, 0.25], slab, [], 16)
  m.box([2.44, 7.52, 1.48], [0.63, 1.57, 1.49], gilt, [0, -0.22, 0.17])
  ledgeTree(m)
  m.curl(
    [
      [-1.28, 9.01, 1.49],
      [-1.5, 9.58, 1.35],
      [-1.48, 10.28, 1.33],
      [-1.17, 10.86, 1.31],
      [-0.77, 11.06, 1.3],
      [-0.4, 10.91, 1.29],
      [-0.34, 10.53, 1.3],
      [-0.62, 10.36, 1.36],
      [-0.79, 10.55, 1.39],
    ],
    [0.28, 0.31, 0.25, 0.2, 0.161, 0.129, 0.096, 0.061, 0.009],
    (x, y, z) => gilt(x, y, z).lerp(umber, Math.max(0, 1.44 - z)),
    46,
    12
  )
  finials(m, gilt)
  // Recess beneath the perched black bird. It dies into the slope,
  // unlike the two through passages above.
  aperture(
    m,
    [
      [1.33, 1.29, 5.36, 0.43, 0.83, 0.91, 0.74],
      [1.36, 1.28, 5.38, 0.51, 0.92, 0.93, 0.18],
      [1.51, 1.3, 5.16, 0.79, 1.09, 0.97, 0.05],
      [1.81, 1.21, 4.51, 1.16, 1.36, 0.97, 0.03],
      [1.92, 1.11, 3.84, 1.25, 1.52, 0.98, 0.06],
      [1.86, 1.14, 3.41, 0.87, 0.88, 0.98, 0.31],
      [1.42, 1.25, 4.08, 0.32, 0.62, 0.91, 0.98],
      [1.34, 1.28, 4.95, 0.4, 0.76, 0.91, 0.95],
    ],
    gilt,
    umber,
    32
  )
  m.oval([1.93, 2.52, 3.94], [0.72, 0.221, 0.42], gilt, [], 22)

  // Seat the raised dots directly on alternate vertices of the lip.
  const point = new T.Vector3()
  for (let i = 0; i < dots; i++) {
    point.fromBufferAttribute(rim.attributes.position, 2 * (dots + i))
    m.oval(point.toArray(), [0.041, 0.041, 0.039], i % 5 ? 0xffdf73 : 0x9e542c, [], 7)
  }
}

// Individual dark and ivory silhouettes around the foot of the rock.
// Their occluded feet, folded bills and alternating calls are inferred.
export const clusters = [
  [41, 254, 6, 0xf4eed8],
  [66, 281, 7, 0xede3bc],
  [107, 278, 6, 0xe1daa7],
  [80, 260, 5, 0x272526],
  [122, 258, 6, 0x182128],
  [153, 251, 5, 0x211e18],
  [71, 270, 4, 0x443a2f],
  [125, 268, 4, 0x883d25],
  [285, 283, 3, 0x211e14],
  [316, 277, 1, 0x281c17],
  [280, 351, 1, 0x1b1811],
]
export function strands(w) {
  let index = 0
  const placed = []
  for (const [u, v, n, dye] of clusters) {
    for (let i = 0; i < n; i++) {
      const id = index++,
        a = u + 10.25 * (i - (n - 1) / 2)
      let b = v + 2.61 * Math.sin(i * 2.38 + u)
      // The groups overlap in projection. Walk out of the rock and
      // leave room for the feeding bills around each neighbouring pair.
      while (
        Math.hypot(X(a) - X(100), Z(b) - Z(202)) < 6.43 ||
        placed.some(([x, z]) => Math.hypot(X(a) - x, Z(b) - z) < 0.815)
      )
        b += 1.25
      placed.push([X(a), Z(b)])
      const root = new T.Group()
      w.scene.add(root)
      root.position.set(X(a), terrainY(w.ground, X(a), Z(b)), Z(b))
      root.rotation.y = (id % 3 === 1 ? Math.PI : 0) + 0.19 * Math.sin(id * 3)
      const isLight = dye > 0x999999,
        s = isLight ? 1.08 + 0.17 * Math.cos(id * 1.8) : 0.93 + 0.16 * Math.sin(id * 1.9)
      smallBird(
        w,
        root,
        'У золотой скалы ' + (id + 1),
        isLight ? 5 : 3,
        [0, 0, 0],
        isLight ? 0.28 + 0.41 * Math.sin(id) : 0.084 * Math.cos(id),
        s,
        dye,
        isLight ? 0xcfc8a5 : 0x312e26,
        7 + id * 1.14
      )
    }
  }
  const ledge = new T.Group()
  ledge.position.set(X(100), 0, Z(202))
  ledge.position.y = base(100, 202)
  w.scene.add(ledge)
  smallBird(
    w,
    ledge,
    'Чёрная птица на карнизе',
    1,
    [1.93, 2.74, 3.94],
    0.49,
    1.42,
    0x222229,
    0x817c64,
    6.01
  )
}
