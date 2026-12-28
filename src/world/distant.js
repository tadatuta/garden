import { color } from '../paint.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'
import { smallBird } from './pond/bank.js'
import { rings } from './sculpt.js'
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

// On the atlas the broad lower lintel is interrupted towards the right.
// Above the green shelf the round opening exposes both its clay-red bore
// and the distant sky. The thin upper curls are separate silhouettes.
export function gold(m) {
  const ochre = color(0xb0824f),
    straw = color(0xe7c879)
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
    color(0x666124).lerp(
      color(0xaea345),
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
      [-0.22, 4.49, 3.53, 2.65, 1.6, 0.42, 0],
      [-0.24, 4.47, 3.28, 2.94, 1.76, 0.43, 0],
      [-0.29, 4.45, 1.21, 3.0, 1.91, 0.53, 0.02],
      [-0.21, 4.44, -1.76, 2.71, 1.82, 0.47, 0.07],
      [-0.03, 4.47, -2.86, 2.43, 1.56, 0.44, 0.09],
      [0.82, 4.39, -2.73, 1.22, 1.03, 0.55, 0.24],
      [0.72, 4.45, -1.38, 1.08, 0.91, 0.43, 0.64],
      [0.83, 4.52, 0.76, 1.05, 0.83, 0.39, 0.74],
      [0.9, 4.46, 2.43, 1.12, 0.91, 0.35, 0.61],
    ],
    gilt,
    color(0x70432e),
    48
  )
  m.oval([0.02, 6.5, 0.36], [3.21, 0.45, 3.29], moss, [-0.052, 0, 0.036], 40)

  aperture(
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
      [-0.2, 8.14, 1.53, 0.81, 0.81, 0.95, 0.75],
      [-0.39, 8.07, 2.51, 0.84, 0.84, 0.95, 0.58],
    ],
    gilt,
    color(0x9d593b),
    54
  )

  // Flanking slabs, the short C-shaped curl, and the narrow ring around
  // the needle. Each is rooted in the shelf or in the next visible fold.
  m.curl(
    [
      [-2.63, 6.67, 2.58],
      [-1.96, 7.19, 2.33],
      [-1.49, 7.97, 1.94],
    ],
    [0.16, 0.31, 0.19],
    gilt,
    23,
    10
  )
  m.curl(
    [
      [2.04, 6.75, 2.14],
      [1.72, 7.92, 1.9],
      [1.37, 9.24, 1.7],
    ],
    [0.49, 0.34, 0.09],
    gilt,
    25,
    12
  )
  m.curl(
    [
      [1.56, 6.79, -0.57],
      [1.57, 8.26, -0.37],
      [1.21, 9.69, -0.12],
      [0.78, 10.69, -0.15],
    ],
    [0.69, 0.57, 0.3, 0.17],
    gilt,
    24,
    12
  )
  m.curl(
    [
      [-1.36, 8.99, 1.41],
      [-1.83, 9.59, 1.32],
      [-1.87, 10.42, 1.2],
      [-1.36, 10.94, 1.08],
      [-0.69, 10.73, 1.07],
      [-0.66, 10.34, 1.08],
      [-0.92, 10.31, 1.07],
    ],
    [0.27, 0.24, 0.21, 0.18, 0.125, 0.086, 0.008],
    gilt,
    35,
    12
  )
  m.curl(
    [
      [-0.72, 9.24, 1.53],
      [-0.19, 10.31, 1.0],
      [0.78, 11.37, 0.57],
      [2.18, 12.63, 0.21],
    ],
    [0.42, 0.46, 0.34, 0.024],
    gilt,
    27,
    13
  )
  m.curl(
    [
      [-0.49, 10.79, 0.29],
      [-0.43, 12.66, 0.23],
      [-0.27, 14.47, 0.01],
      [-0.18, 16.3, -0.13],
    ],
    [0.36, 0.3, 0.16, 0.009],
    gilt,
    30,
    12
  )
  m.oval([-0.7, 9.58, 2.03], [0.19, 0.23, 0.16], gilt, [0, 0, 0.36], 19)
  m.oval([1.93, 2.52, 3.94], [0.72, 0.221, 0.42], gilt, [], 22)

  const loop = m.ring([-0.46, 12.6, 0.22], 1.36, 0.093, gilt, [0, -0.27, -0.09], 46)
  loop.translate(0.46, -12.6, -0.22).scale(0.72, 1.22, 1).translate(-0.46, 12.6, 0.22)
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI * 2) / 28
    m.oval(
      [
        -0.43 + 0.98 * Math.cos(a),
        8.04 + 0.96 * Math.sin(a),
        2.94 + 0.1 * Math.cos(a) - 0.05 * Math.sin(a),
      ],
      [0.039, 0.035, 0.031],
      i % 5 ? 0xe3c974 : 0xb79152,
      [],
      7
    )
  }
}

// Bright seams on the blue faces and the two sprays of branching filaments.
export function seam(t, i, h, face) {
  // Follow the actual, tessellated (and different on mobile) cliff.
  const stone = new T.Mesh(face, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const ray = new T.Raycaster()
  ray.ray.direction.set(0, 0, -1)
  for (let j = 0; j < 28; j++) {
    const u = j / 28,
      dx = 0.117 * Math.sin(j * 2.41),
      x = -1.9 + u * 2.14 + dx
    const y = (0.26 + u * 0.41) * h
    ray.ray.origin.set(x, y, 9)
    const hit = ray.intersectObject(stone)[0]
    if (hit)
      t.oval(hit.point.toArray(), [0.041, 0.096, 0.092], j % 3 ? 0xc9ceaa : 0xadc5bb, [0, 0, -0.42], 8)
  }
  stone.material.dispose()
  if (i !== 1 && i !== 4) return
  for (let j = 0; j < 5; j++) {
    const x = 0.86 * (j - 2),
      y = h - 0.6 + 0.81 * Math.sin(j * 2.3)
    t.curl(
      [
        [0.61, h * 0.66, 0],
        [0.52 + 0.21 * x, h * 0.83, 0.21],
        [x, y + 1.45, 0.24],
        [x * 1.52, y + 2, 0.17],
      ],
      [0.111, 0.047, 0.026, 0.003],
      0xc4a360,
      19,
      7
    )
    for (let k = 0; k < 8; k++) {
      const a = 0.2 * k,
        xx = x * (1 + 0.41 * a),
        yy = y + 1.41 + 0.57 * Math.sin(a)
      t.oval([xx, yy, 0.19], [0.021, 0.079, 0.028], 0xc58c45, [0, 0, 0.73 * x], 7)
    }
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
