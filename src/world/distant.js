import { color } from '../paint.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'
import { smallBird } from './pond/bank.js'
import * as T from 'three'

// A vaulted gold lintel, a round mouth in the rising volute, and a
// smaller loop viewed obliquely above it. Extend the ribs around the
// back of the opening instead of presenting a flat black patch.
export function gold(m) {
  const gilt = (x, y, z) =>
    color(0x94552f).lerp(
      color(0xffe395),
      0.49 + 0.101 * z + 0.09 * Math.sin(9 * x - 4 * y) + 0.037 * Math.sin(37 * y)
    )
  const shade = 0x271c16
  for (const d of [-1, 1]) {
    m.curl(
      [
        [d * 2.49, 0.11, 4.8],
        [d * 1.93, 1.91, 3.94],
        [d * 1.69, 3.71, 3.21],
        [d * 1.84, 5.84, 2.05],
        [d * 2.19, 6.51, 1.13],
      ],
      [1.01, 0.87, 0.43, 0.25, 0.13],
      gilt,
      29,
      14
    )
    m.curl(
      [
        [d * 1.84, 6.98, 0.4],
        [d * 1.76, 8.16, 0.86],
        [d * 0.68, 9.19, 1.12],
        [-d * 0.51, 9.41, 1.05],
        [-d * 2.4, 11.35, 0.29],
      ],
      [0.19, 0.23, 0.35, 0.31, 0.027],
      gilt,
      32,
      12
    )
  }
  m.oval([1.93, 2.52, 3.94], [0.72, 0.221, 0.42], gilt, [], 22)
  m.oval([0, 4.02, 3.36], [1.78, 1.38, 0.88], shade, [], 28)
  m.oval([0, 5.41, 3.06], [1.98, 0.29, 0.99], gilt, [0.22, 0, 0], 22)
  m.oval([0, 7.97, 1.49], [1.43, 1.27, 1.38], gilt, [], 30)
  m.oval([0, 8, 2.75], [0.84, 0.84, 0.234], shade, [], 24)
  m.ring([0, 8, 2.856], 0.858, 0.182, gilt, [0, 0, 0], 38)
  for (let i = 0; i < 37; i++) {
    const a = (i * Math.PI * 2) / 37
    m.oval(
      [0.901 * Math.cos(a), 8 + 0.901 * Math.sin(a), 3.014],
      [0.058, 0.057, 0.055],
      i % 4 ? 0xf3cb68 : 0x993923,
      [],
      8
    )
  }
  m.ring([-0.81, 9.56, 0.22], 1.27, 0.191, gilt, [0, 0.18, 0.29])
  m.ring([0.22, 12.14, 0.06], 1.43, 0.119, gilt, [0, -0.54, 0])
  m.oval([0.73, 9.43, 1.23], [0.226, 0.271, 0.21], 0xb57551, [], 16)
  for (let j = 0; j < 43; j++) {
    const a = j * 2.399,
      y = 0.21 + (j % 11) * 0.552,
      r = y < 4.32 ? 5.9 - y * 0.65 : 3.1 - (y - 4.32) * 0.4
    m.oval(
      [Math.sin(a) * r, y, Math.cos(a) * r],
      [0.061, 0.114, 0.044],
      j % 2 ? 0xf6d684 : 0x794324,
      [0, a, -0.27],
      8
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
