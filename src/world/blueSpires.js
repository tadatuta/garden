import * as T from 'three'
import { clamp, color, TAU } from '../paint.js'
import { rings } from './sculpt.js'
import { Model } from './art.js'
import { sceneRandom } from './identity.js'
import { saplings } from './saplings.js'
import { edenWoods } from './edenWoods.js'
import { smallBird } from './pond/bank.js'

// The skyline uses the horizontal atlas scale. In height the gold needle,
// the two hanging globes and the treetops have to share a horizon. Retain
// the older walking obstacles and unfold the obscured faces in depth.
const at = (m, u, v, z) => [(u - m.u) * 0.08, (196 - v) * 0.104, z]
const deep = 0x103450,
  slate = 0x285571
const midnight = 0x102937

// Sections [atlas row, left edge, right edge, centre depth, half depth].
// A separate profile per fold gives the crevices actual occlusion. Fade
// the painting onto the lit facets only, away from the sky and the foot.
function fold(m, sections, shadow, light, strength = 0.46) {
  const n = m.world.cpu ? 30 : 54,
    steps = m.world.cpu ? 4 : 7
  const rows = (sections.length - 1) * steps + 1
  const low = color(shadow),
    high = color(light)
  const ridge = rings(
    m,
    rows,
    n,
    (j, a) => {
      const k = Math.min(sections.length - 2, Math.floor(j / steps))
      const t = j / steps - k
      const [v, l, r, z, d] = sections[k].map((p, i) => T.MathUtils.lerp(p, sections[k + 1][i], t))
      const phi = a + 0.0036 * v
      const f =
        1 +
        0.045 * Math.sin(5 * phi) +
        0.028 * Math.sin(9 * phi + 0.02 * v) +
        0.014 * Math.sin(16 * a - 0.073 * v)
      const u = (l + r + (r - l) * Math.sin(a) * f) / 2
      return at(m, u, v, z + d * Math.cos(a) * f)
    },
    (x, y, z, i) => {
      const a = ((i % n) * TAU) / n
      const cut = 0.14 * Math.cos(a * 5 - 0.18 * y) + 0.06 * Math.sin(13 * a + y * 0.86)
      return low
        .clone()
        .lerp(high, clamp(0.34 + 0.03 * y - 0.27 * Math.sin(a) + cut))
        .multiplyScalar(0.82 + 0.17 * Math.cos(a) + 0.07 * Math.sin(31 * x + 2.37 * y + 9 * z))
    }
  )
  const { position: p } = ridge.attributes
  const wash = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  for (let i = 0; i < p.count; i++) {
    const u = m.u + p.getX(i) / 0.08,
      v = 196 - p.getY(i) / 0.104
    const front = clamp((Math.cos((i * TAU) / n) - 0.26) * 1.75)
    wash.setXYZ(i, u / 432, 1 - v / 1024, strength * front * clamp((170 - v) / 24))
  }
  ridge.setAttribute('art', wash)
  return ridge
}

function stem(m, stations, radii, dye) {
  return m.curl(
    stations.map((q) => at(m, ...q)),
    radii,
    dye,
    stations.length * 7,
    10
  )
}

// The ivory spots form slanting bands on the outer shell. Sample the
// actual triangles rather than guessing where the surface is at each LOD.
function flecks(m, face, patch, count, radius, tint) {
  const r = sceneRandom('horizon/shell/' + patch.join('/'), m.world.cpu)
  const stone = new T.Mesh(face, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const ray = new T.Raycaster()
  ray.ray.direction.set(0, 0, -1)
  const [u, v, w, h, drift] = patch
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const x = u + t * drift + r(-1, 1) * w * (0.27 + 0.73 * Math.sin(t * Math.PI))
    ray.ray.origin.set(...at(m, x, v + h * t, 9))
    const hit = ray.intersectObject(stone)[0]
    if (!hit) continue
    const b = radius * r(0.52, 1.16)
    m.oval(
      hit.point.toArray(),
      [b, b * r(1, 1.7), b * 0.87],
      i % 4 ? tint : 0x90a99b,
      [0, 0, r(-0.65, 0.2)],
      8
    )
  }
  stone.material.dispose()
}

function shell(m) {
  fold(
    m,
    [
      [215, 177, 256, -0.8, 2.8],
      [180, 186, 251, -0.4, 2.7],
      [145, 193, 230, 0, 2.5],
      [115, 202, 224, 0.12, 1.7],
      [93, 215, 223, 0.3, 0.49],
      [90, 222, 222, 0.4, 0],
    ],
    midnight,
    0x354e5d,
    0.28
  )
  const wing = fold(
    m,
    [
      [164, 187, 187, 2.3, 0],
      [160, 180, 195, 2.1, 1],
      [142, 182, 202, 2.1, 1.27],
      [124, 188, 211, 2.21, 1.42],
      [112, 196, 214, 2.05, 1.39],
      [102, 206, 216, 1.66, 1.02],
      [94, 216, 219, 1.07, 0.61],
      [91, 222, 222, 0.53, 0],
    ],
    0x214d68,
    0x789da7,
    0.65
  )
  fold(
    m,
    [
      [206, 212, 241, -0.1, 1.6],
      [178, 205, 251, 0.2, 2.3],
      [145, 211, 236, 0.5, 2.14],
      [129, 217, 230, 1, 1.45],
      [110, 217, 229, 0.89, 1.21],
      [97, 220, 228, 0.69, 0.8],
      [92, 221, 226, 0.55, 0.42],
      [90, 223, 223, 0.45, 0],
    ],
    deep,
    0x507688
  )
  flecks(m, wing, [212, 101, 8, 44, -21], 156, 0.045, 0xe0ddae)
  const gilt = fold(
    m,
    [
      [121, 194, 194, 2.4, 0],
      [116, 190, 196, 2.6, 0.34],
      [102, 182, 193, 2.4, 0.48],
      [93, 178, 186, 2.15, 0.2],
      [86, 174, 174, 2, 0],
    ],
    0xb89347,
    0xe7d28d,
    0.36
  )
  flecks(m, gilt, [182, 96, 2, 16, 9], 22, 0.031, 0xf5daad)
  const r = sceneRandom('horizon/tendrils', m.world.cpu)
  for (const [u, v, baseZ, spread] of [
    [194, 120, 2.38, 0.63],
    [216, 112, 1.28, 1],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const w = i * spread
      const top = v - spread * (61 - 4 * i * i)
      const branch = stem(
        m,
        [
          [u, v, baseZ],
          [u + 0.72 * w, v - 16 * spread, baseZ + 0.28],
          [u + 2 * w, top + 13, baseZ + 0.23],
          [u + 6 * w, top + 2, baseZ + 0.12],
          [u + 11 * w, top, baseZ],
        ],
        [0.062, 0.042, 0.018, 0.007],
        0xb18b54
      )
      for (let j = 0; j < 7; j++) {
        const p = branch.attributes.position
        const origin = new T.Vector3().fromBufferAttribute(
          p,
          Math.floor((p.count - 1) * (0.885 + j * 0.019))
        )
        const end = [origin.x + r(-0.097, 0.097), origin.y + r(0.07, 0.174), origin.z + r(-0.12, 0.12)]
        m.rod(origin.toArray(), end, 0.011, 0.008, 0xac894d, 5)
        m.oval(end, [0.026, 0.058, 0.023], 0xc3904c, [0, 0, r(-0.92, 0.82)], 7)
      }
    }
  }
  for (let i = 0; i < 15; i++) {
    const v = 129 + (i % 5) * 4.1,
      u = 205 + Math.floor(i / 5) * 7 + 2 * Math.sin(i * 3.1)
    const z = 2.36 + 0.39 * Math.cos(i)
    const side = i % 3 ? 1 : -1
    stem(
      m,
      [
        [u, v + 6, 0.91],
        [u, v + 2, z - 0.21],
        [u + side * 1.7, v, 3.1],
        [u + side * 3.54, v - 0.62, 3.19],
      ],
      [0.045, 0.14, 0.075, 0.003],
      i % 3 ? 0xceae51 : 0x93723a
    )
  }
}

function globe(m, u, v, z, r, tip) {
  const dye = (x, y, d) =>
    color(0x153853).lerp(
      color(0x71959b),
      clamp(0.52 + 0.6 * (y - (196 - v) * 0.104) + 0.11 * Math.sin(x * 21 + 7 * y + 13 * d))
    )
  m.oval(at(m, u, v, z), [r, r * 1.04, r], dye, [], 26)
  stem(m, [[u, v, z], tip], [r * 0.21, 0.007], deep)
}

function steeple(m) {
  fold(
    m,
    [
      [215, 256, 359, -0.1, 2.8],
      [181, 268, 352, 0, 3.6],
      [154, 276, 342, 0.1, 2.94],
      [129, 286, 333, -0.01, 2.27],
      [108, 294, 319, -0.12, 1.81],
      [103, 305, 305, -0.15, 0],
    ],
    0x0d253c,
    0x265375,
    0.39
  )
  fold(
    m,
    [
      [211, 255, 313, -0.6, 2.29],
      [190, 256, 311, 0.11, 2.27],
      [153, 264, 307, 0.3, 2.48],
      [128, 273, 306, 0.65, 2.2],
      [119, 284, 299, 1.17, 1.35],
      [112, 293, 293, 1.25, 0],
    ],
    slate,
    0x89a09b
  )
  const blue = fold(
    m,
    [
      [130, 304, 304, 1.94, 0],
      [127, 292, 315, 1.84, 1.17],
      [110, 297, 315, 1.73, 1.48],
      [95, 299, 312, 1.39, 1.17],
      [78, 301, 306, 1.05, 0.63],
      [60, 296, 296, 0.81, 0],
    ],
    0x0a2741,
    0x396b88,
    0.53
  )
  fold(
    m,
    [
      [131, 296, 296, 1.73, 0],
      [129, 292, 300, 2, 0.16],
      [125, 289, 304, 2.19, 1.08],
      [112, 293, 303, 2.11, 0.84],
      [103, 296, 300, 1.99, 0.39],
      [101, 298, 298, 1.91, 0],
    ],
    deep,
    0x577991
  )
  fold(
    m,
    [
      [119, 305, 305, 1.61, 0],
      [116, 299, 311, 1.97, 0.29],
      [96, 301, 311, 1.84, 0.85],
      [84, 303, 307, 1.49, 0.46],
      [77, 306, 306, 1.3, 0],
    ],
    0x183856,
    0x346786,
    0.3
  )
  flecks(m, blue, [303, 97, 2, 20, 6], 14, 0.044, 0xa0b7ac)
  stem(
    m,
    [
      [296, 109, 1.46],
      [298, 84, 1.19],
      [301, 67, 1.04],
      [296, 58, 0.71],
    ],
    [0.17, 0.093, 0.119, 0.011],
    0x325f75
  )
  stem(
    m,
    [
      [301, 77, 1.12],
      [302, 66, 1.04],
      [307, 61, 1.36],
      ...perches.slice(0, 2),
      [318, 59, 1.35],
      [319, 65, 1.29],
    ],
    [0.071, 0.045, 0.034, 0.046],
    deep
  )
  globe(m, 319, 65, 1.29, 0.32, [316, 87, 1.31])
  stem(
    m,
    [
      [297, 128, 3.18],
      [295, 118, 3.16],
      [288, 113, 3.12],
      [281, 114, 3.11],
      [280, 123, 3.1],
    ],
    [0.093, 0.043, 0.03],
    slate
  )
  globe(m, 280, 123, 3.1, 0.326, [282, 139, 3.16])
}

function groveArc(m) {
  fold(
    m,
    [
      [212, 337, 408, -0.3, 2.5],
      [168, 340, 390, 0.1, 2.97],
      [143, 345, 387, 0.92, 2.35],
      [133, 353, 383, 1.39, 1.63],
      [123, 357, 374, 1.45, 0.82],
      [121, 363, 363, 1.5, 0],
    ],
    0x163047,
    0x668792,
    0.52
  )
  stem(
    m,
    [
      [370, 137, 1.54],
      [380, 129, 1.82],
      [389, 114, 1.37],
      [391, 100, 1.18],
      [388, 88, 0.89],
      [381, 80, 0.76],
      [370, 75, 0.88],
      [360, 74, 1.1],
      [356, 79, 1.32],
    ],
    [0.125, 0.082, 0.046, 0.031, 0.018],
    0x28566a
  )
  stem(
    m,
    [
      [355, 87, 1.4],
      [357, 83, 1.32],
      [356, 79, 1.32],
      [351, 77, 1.42],
      [346, 81, 1.48],
    ],
    [0.013, 0.062, 0.044, 0.004],
    0x254b63
  )
  stem(
    m,
    [
      [381, 128, 1.71],
      [390, 122, 2],
      [398, 121, 2.19],
      [404, 123, 2.31],
    ],
    [0.078, 0.037, 0.024, 0.002],
    0x15384a
  )
  for (const [u, v, z, dx, dy] of [
    [391, 100, 1.18, -1, -6],
    [381, 80, 0.76, -2, -2],
    [398, 121, 2.19, 1, -4],
    [389, 114, 1.37, 3, -4],
    [366, 75, 1, 1, -1.5],
  ]) {
    stem(
      m,
      [
        [u, v, z],
        [u + dx * 0.41, v + dy * 0.51, z + 0.11],
        [u + dx, v + dy, z + 0.18],
      ],
      [0.023, 0.051, 0.002],
      0x234961
    )
  }
}

// Two close pairs on the blue peak. Keep the perches transverse to the
// feet, with the calls coming from the moving beaks as on the shore.
const perches = [
  [311, 58.7, 1.38],
  [313.4, 58.1, 1.4],
  [300, 129, 3.41],
  [302.7, 129.6, 3.42],
]
function pairs(m, root) {
  for (const [i, [u, v, z]] of perches.entries()) {
    const dark = i < 2
    smallBird(
      m.world,
      root,
      'На синей игле ' + (i + 1),
      i % 2,
      at(m, u, v, z + 0.222),
      1.04,
      dark ? 0.52 : 0.63,
      dark ? 0x142a37 : 0xede3b5,
      dark ? 0x234251 : 0xf8eed3,
      4.13 + i * 3.43,
      -0.08
    )
  }
}

export function blueSpires(w) {
  // Keep the stream used by the flocks and grazing animals after
  // removal of the old randomly scattered highlights.
  for (let j = 0; j < 5 * 34 * 3; j++) w.r()
  for (const [u, v] of [
    [193, 182],
    [223, 181],
    [315, 187],
    [366, 184],
    [279, 176],
  ]) {
    const m = new Model(w, u, v, 'Синие скалы')
    if (u === 193) {
      fold(
        m,
        [
          [215, 146, 223, -1, 3.2],
          [181, 157, 194, -1.3, 2.6],
          [151, 164, 181, -1.41, 1.27],
          [132, 170, 175, -1.51, 0.51],
          [115, 172, 172, -1.54, 0],
        ],
        0x304f62,
        0x809fa4
      )
    } else if (u === 223) shell(m)
    else if (u === 315) {
      steeple(m)
      stem(
        m,
        [[292, 125, 2.81], [297, 128, 3.18], ...perches.slice(2), [306, 130, 2.35]],
        [0.08, 0.047, 0.026],
        midnight
      )
      for (const [x, y, z] of perches) {
        m.rod(at(m, x, y, z - 0.021), at(m, x, y, z + 0.29), 0.014, 0.011, deep, 7)
      }
    } else if (u === 366) groveArc(m)
    else {
      fold(
        m,
        [
          [216, 221, 316, -1, 3],
          [184, 222, 288, 0, 3.12],
          [158, 224, 269, -0.17, 2.41],
          [134, 237, 255, 0.61, 1.4],
          [127, 247, 247, 1.15, 0],
        ],
        0x173044,
        0x4a6b72,
        0.32
      )
      const ledge = fold(
        m,
        [
          [165, 246, 246, 2.52, 0],
          [158, 239, 254, 2.4, 0.81],
          [151, 232, 255, 2.25, 1.33],
          [139, 234, 251, 1.84, 1.47],
          [126, 242, 248, 1.34, 0.56],
          [124, 245, 245, 1.16, 0],
        ],
        0x213f51,
        0x75939a
      )
      flecks(m, ledge, [239, 155, 6, 7, 11], 54, 0.037, 0xb2b8a2)
    }
    const root = m.place(1, 0, 4.11)
    if (u === 315) pairs(m, root)
  }
  saplings(w)
  edenWoods(w)
}
